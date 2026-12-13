import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Paperclip, RefreshCw, Copy, Image as ImageIcon } from 'lucide-react';
import type { Chat, StickerRecord } from '../types';
import { ClawlinkAiIcon } from './ClawlinkAiIcon';

interface AssistantModalProps {
  open: boolean;
  chats: Chat[];
  stickers: StickerRecord[];
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const AssistantModal: React.FC<AssistantModalProps> = ({
  open,
  chats,
  stickers,
  onClose,
  onNotify,
}) => {
  const [turns, setTurns] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [input, setInput] = useState('');
  const [img, setImg] = useState<{ url: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const ask = async (customPrompt?: string) => {
    const q = (customPrompt ?? input).trim();
    if (!q && !img) return;
    const attached = img;
    setTurns((prev) => [...prev, { role: 'user', text: q || `Analyze ${attached?.name}` }]);
    if (!customPrompt) setInput('');
    setImg(null);
    setLoading(true);

    const contextSummary = [
      ...chats.map((c) => {
        const tail = c.messages
          .slice(-4)
          .map(
            (m) =>
              `${m.from === 'out' ? 'You' : m.sender || c.name}: ${m.text}${
                m.media ? ` [Media: ${m.media.visionDescription}]` : ''
              }`
          )
          .join(' | ');
        return `Chat "${c.name}" (Unread ${c.unread}, AI mode ${c.aiMode}, Permission ${c.permission}): ${tail}`;
      }),
      ...stickers.map((s) => `Indexed ${s.mediaType} "${s.name}": ${s.description}`),
    ].join('\n');

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q || 'Describe this image and suggest how to reply.',
          history: turns.slice(-6),
          contextSummary,
          imageDataUrl: attached?.url,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Assistant failed');
      setTurns((prev) => [...prev, { role: 'assistant', text: data.reply || '' }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant error';
      onNotify(msg);
      setTurns((prev) => [...prev, { role: 'assistant', text: msg }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="phone-overlay z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg h-[88dvh] sm:h-[600px] sm:max-h-[85dvh] rounded-t-3xl sm:rounded-2xl bg-background border-t sm:border border-border text-foreground flex flex-col overflow-hidden shadow-2xl">
        <header className="px-4 py-3.5 bg-background border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <ClawlinkAiIcon className="w-[18px] h-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="font-semibold text-base truncate">Ask Clawlink</div>
              <div className="text-xs text-accent truncate">Natural-language control &amp; media search</div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="px-4 py-2.5 bg-surface/60 border-b border-border flex sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {[
            'Catch me up on unread chats',
            'Find the photo where someone shared a laptop',
            'Draft a polite reply to HOLINESS PLUMBING LTD',
          ].map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => ask(qp)}
              className="px-3 py-1.5 rounded-full text-[11px] whitespace-nowrap bg-surface-2 hover:bg-surface-3 text-foreground/80 transition-colors shrink-0"
            >
              {qp}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto claw-scroll p-4 space-y-3">
          {turns.map((t, i) => (
            <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                  t.role === 'user' ? 'bg-accent text-foreground' : 'bg-surface text-foreground'
                }`}
              >
                {t.text}
              </div>
            </div>
          ))}
          {loading && <div className="text-xs text-muted">Thinking…</div>}
        </div>

        <div className="p-3 bg-background border-t border-border space-y-2">
          {img && (
            <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-surface">
              <span className="truncate">Image: {img.name}</span>
              <button type="button" onClick={() => setImg(null)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-foreground/80 shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const r = new FileReader();
                r.onload = () => setImg({ url: String(r.result || ''), name: file.name });
                r.readAsDataURL(file);
              }}
              className="hidden"
            />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void ask();
              }}
              placeholder="Ask Clawlink…"
              className="flex-1 h-10 px-4 rounded-full bg-surface text-sm text-foreground focus:outline-none"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => ask()}
              className="w-10 h-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BriefingModalProps {
  open: boolean;
  chats: Chat[];
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const BriefingModal: React.FC<BriefingModalProps> = ({
  open,
  chats,
  onClose,
  onNotify,
}) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await fetch('/api/ai/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chats: chats.map((c) => ({
            name: c.name,
            unread: c.unread,
            aiEnabled: c.aiEnabled,
            tags: c.tags,
            messages: c.messages.slice(-4).map((m) => ({
              from: m.from,
              sender: m.sender,
              text: m.text,
              time: m.time,
              mediaDesc: m.media?.visionDescription,
            })),
          })),
        }),
      });
      const data = (await res.json()) as { briefing?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to load briefing');
      setText(data.briefing || '');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && !text && !loading) void load();
  }, [open]);

  if (!open) return null;

  return (
    <div className="phone-overlay z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-background border border-border text-foreground overflow-hidden">
        <div className="px-5 py-4 bg-background border-b border-border flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">Catch-Up Briefing</h2>
            <p className="text-xs text-muted">Across unread threads &amp; indexed media</p>
          </div>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 max-h-[60vh] overflow-y-auto claw-scroll text-sm leading-relaxed whitespace-pre-wrap">
          {loading ? 'Generating briefing…' : err ? err : text}
        </div>
        <div className="px-5 py-3 bg-background border-t border-border flex justify-between">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="px-3.5 py-1.5 rounded-full bg-surface text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            disabled={!text}
            onClick={() => {
              navigator.clipboard?.writeText(text);
              onNotify('Briefing copied');
            }}
            className="px-4 py-1.5 rounded-full bg-accent text-accent-foreground text-xs font-semibold flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy
          </button>
        </div>
      </div>
    </div>
  );
};

interface SimulateIncomingModalProps {
  open: boolean;
  chat: Chat;
  onClose: () => void;
  onDeliver: (text: string, imageUrl: string | null, imageName: string) => void;
}

export const SimulateIncomingModal: React.FC<SimulateIncomingModalProps> = ({
  open,
  chat,
  onClose,
  onDeliver,
}) => {
  const [text, setText] = useState('');
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgName, setImgName] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  return (
    <div className="phone-overlay z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-background border border-border text-foreground p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base">Simulate Incoming Message</h3>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-muted">
          Deliver a test message or photo from <strong>{chat.name}</strong> (Mode:{' '}
          <strong>{chat.aiMode}</strong>, Permission: <strong>{chat.permission}</strong>).
        </p>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='e.g. "Hey, what do you think of this setup?" or "What is your pricing?"'
          className="w-full p-3 rounded-xl bg-surface-2 text-sm focus:outline-none"
        />
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3.5 py-2 rounded-full bg-surface-2 text-xs flex items-center gap-1.5"
          >
            <ImageIcon className="w-4 h-4 text-accent" />
            {imgName || 'Attach Photo'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                setImgUrl(String(r.result || ''));
                setImgName(f.name);
              };
              r.readAsDataURL(f);
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              if (!text.trim() && !imgUrl) return;
              onDeliver(text.trim(), imgUrl, imgName || 'photo.jpg');
              setText('');
              setImgUrl(null);
              setImgName('');
            }}
            className="px-4 py-2 rounded-full bg-accent text-accent-foreground text-xs font-semibold"
          >
            Deliver Event
          </button>
        </div>
      </div>
    </div>
  );
};
