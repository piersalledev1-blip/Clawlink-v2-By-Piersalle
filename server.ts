import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Model not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  // Never surface provider/key details to the user: an unconfigured or
  // unauthorised model simply reads as "Model not configured."
  if (
    msg.includes('Model not configured') ||
    msg.includes('GEMINI_API_KEY') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('403') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('UNAUTHENTICATED')
  ) {
    return { status: 500, message: 'Model not configured.' };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'The model is busy right now. Please try again in a moment.',
    };
  }
  return { status: 500, message: 'Failed to reach the model. Please try again.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL });
  });

  // 1. Generate AI Auto-Reply for an incoming chat message (supports text + optional image)
  app.post('/api/ai/reply', async (req, res) => {
    try {
      const {
        contactName,
        isGroup,
        replyStyle = 'casual',
        customPersona = '',
        recentMessages = [],
        incomingText = '',
        imageDataUrl,
        mediaDescription,
      } = req.body as {
        contactName: string;
        isGroup?: boolean;
        replyStyle?: 'casual' | 'concise' | 'professional' | 'custom';
        customPersona?: string;
        recentMessages?: Array<{ from: 'in' | 'out'; sender?: string; text: string; time?: string }>;
        incomingText?: string;
        imageDataUrl?: string;
        mediaDescription?: string;
      };

      const ai = getAiClient();

      const styleMap: Record<string, string> = {
        casual:
          'Talk like a sharp, warm human friend on WhatsApp. Keep it natural, conversational, zero corporate boilerplate, match the room energy, 1-3 short sentences max.',
        concise:
          'Be crisp, direct, and under 20 words. Friendly and practical, no fluff.',
        professional:
          'Polite, clear, and helpful business tone while still feeling like a real person on messaging.',
        custom: customPersona.trim() || 'Helpful, natural human tone.',
      };

      const historyBlock = recentMessages
        .slice(-10)
        .map((m) => `${m.from === 'out' ? 'You' : m.sender || contactName}: ${m.text}`)
        .join('\n');

      const systemInstruction = [
        `You are Claw-link, replying on behalf of the user in a ${isGroup ? 'group' : 'direct'} WhatsApp chat with "${contactName}".`,
        styleMap[replyStyle] || styleMap.casual,
        customPersona.trim() && replyStyle !== 'custom' ? `Extra user style note: ${customPersona.trim()}` : '',
        'Never say "As an AI". Reply directly as the message text only.',
      ]
        .filter(Boolean)
        .join('\n');

      const promptLines = [
        historyBlock ? `Recent conversation:\n${historyBlock}` : '',
        mediaDescription ? `Visual context in the latest attachment: ${mediaDescription}` : '',
        `Latest incoming message: ${incomingText || '(sent an image/sticker)'}`,
        'Write the exact next reply message:',
      ]
        .filter(Boolean)
        .join('\n\n');

      const parsed = imageDataUrl ? parseDataUrl(imageDataUrl) : null;
      const contents = parsed
        ? {
            parts: [
              { inlineData: { mimeType: parsed.mimeType, data: parsed.data } },
              { text: promptLines },
            ],
          }
        : promptLines;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: { systemInstruction },
      });

      res.json({ reply: (response.text ?? '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Generate 3 quick reply suggestions for the composer
  app.post('/api/ai/suggest', async (req, res) => {
    try {
      const { contactName, recentMessages = [], replyStyle = 'casual' } = req.body as {
        contactName: string;
        recentMessages?: Array<{ from: 'in' | 'out'; sender?: string; text: string }>;
        replyStyle?: string;
      };

      const ai = getAiClient();
      const transcript = recentMessages
        .slice(-8)
        .map((m) => `${m.from === 'out' ? 'Me' : m.sender || contactName}: ${m.text}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Chat with ${contactName}:\n${transcript || '(no messages yet)'}\n\nProvide 3 natural, distinct WhatsApp reply options (${replyStyle} tone) the user can tap to send immediately.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exactly 3 short, ready-to-send reply strings.',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as { suggestions?: string[] };
      res.json({ suggestions: (parsed.suggestions ?? []).slice(0, 3) });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Analyze uploaded photo or sticker (ThreadVault Vision + Clawlink Media Search Index)
  app.post('/api/ai/analyze-media', async (req, res) => {
    try {
      const {
        imageDataUrl,
        mediaType = 'picture',
        detailLevel = 'concise',
        customInstructions = '',
      } = req.body as {
        imageDataUrl: string;
        mediaType?: 'picture' | 'sticker';
        detailLevel?: 'concise' | 'detailed' | 'emoji_only' | 'literal';
        customInstructions?: string;
      };

      const parsed = parseDataUrl(imageDataUrl || '');
      if (!parsed) {
        return res.status(400).json({ error: 'Valid base64 image data URL is required.' });
      }

      const ai = getAiClient();
      const detailGuide: Record<string, string> = {
        concise: '1-2 crisp sentences describing the key visual subject, text, and vibe for search indexing.',
        detailed: 'Rich visual breakdown including objects, colors, text inside the image, setting, and context.',
        emoji_only: 'Express the sticker or image meaning primarily using 1-3 emojis plus a 3-word label.',
        literal: 'Objective literal inventory of visible items and any readable text.',
      };

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: {
          parts: [
            { inlineData: { mimeType: parsed.mimeType, data: parsed.data } },
            {
              text: [
                `Analyze this WhatsApp ${mediaType} for visual search indexing and ThreadVault archiving.`,
                `Detail level: ${detailGuide[detailLevel] || detailGuide.concise}`,
                customInstructions ? `Additional user instructions: ${customInstructions}` : '',
              ]
                .filter(Boolean)
                .join('\n'),
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              description: {
                type: Type.STRING,
                description: 'Searchable description of what is inside the photo or sticker.',
              },
              meaning: {
                type: Type.STRING,
                description: 'Short 3-6 word intent or sticker meaning.',
              },
              mood: {
                type: Type.STRING,
                description: 'One-word or two-word emotional tone (e.g., Playful, Focused, Warm).',
              },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '5-8 single-word search keywords for visual search.',
              },
            },
          },
        },
      });

      const result = JSON.parse((response.text ?? '{}').trim());
      res.json(result);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. One-tap Catch-Up Briefing across chats & ThreadVault media
  app.post('/api/ai/briefing', async (req, res) => {
    try {
      const { chats = [] } = req.body as {
        chats: Array<{
          name: string;
          unread: number;
          aiEnabled: boolean;
          tags: string[];
          messages: Array<{ from: 'in' | 'out'; sender?: string; text: string; time: string; mediaDesc?: string }>;
        }>;
      };

      const ai = getAiClient();
      const digest = chats
        .slice(0, 12)
        .map((c) => {
          const tail = c.messages
            .slice(-3)
            .map((m) => `  - [${m.time}] ${m.from === 'out' ? 'You' : m.sender || c.name}: ${m.text}${m.mediaDesc ? ` [Image: ${m.mediaDesc}]` : ''}`)
            .join('\n');
          return `Chat: ${c.name} (Unread: ${c.unread}, AI Auto-Reply: ${c.aiEnabled ? 'ON' : 'OFF'}, Tags: ${c.tags.join(', ') || 'none'})\n${tail}`;
        })
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Create a crisp, actionable Catch-Up Briefing for the user based on their latest WhatsApp chats and archived media:\n\n${digest}`,
        config: {
          systemInstruction:
            'You are Claw-link. Write a scannable executive catch-up briefing in plain text with clean section headings (Priority Follow-Ups, AI Handoffs, Visual Highlights). Keep it practical and concise.',
        },
      });

      res.json({ briefing: (response.text ?? '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Text AI Assistant (Ask Claw-link across all chats, vault records, or attached image)
  app.post('/api/ai/assistant', async (req, res) => {
    try {
      const {
        prompt,
        history = [],
        contextSummary = '',
        imageDataUrl,
      } = req.body as {
        prompt: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        contextSummary?: string;
        imageDataUrl?: string;
      };

      if (!prompt?.trim() && !imageDataUrl) {
        return res.status(400).json({ error: 'Prompt or image attachment is required.' });
      }

      const ai = getAiClient();
      const convo = history
        .slice(-8)
        .map((h) => `${h.role === 'user' ? 'User' : 'Claw-link'}: ${h.text}`)
        .join('\n');

      const textPrompt = [
        contextSummary ? `Current workspace context:\n${contextSummary}` : '',
        convo ? `Previous assistant turns:\n${convo}` : '',
        `User request: ${prompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const parsed = imageDataUrl ? parseDataUrl(imageDataUrl) : null;
      const contents = parsed
        ? {
            parts: [
              { inlineData: { mimeType: parsed.mimeType, data: parsed.data } },
              { text: textPrompt },
            ],
          }
        : textPrompt;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: {
          systemInstruction:
            'You are Claw-link Assistant, an intelligent messaging and ThreadVault archiver assistant. You help summarize chats, draft replies, locate visual media by description, and organize Obsidian Markdown notes. Be concise, direct, and grounded strictly in the provided workspace context.',
        },
      });

      res.json({ reply: (response.text ?? '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Claw-link server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Claw-link server:', err);
  process.exit(1);
});
