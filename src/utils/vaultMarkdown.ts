import type { Chat, VaultSyncConfig } from '../types';

export async function computeSha256(input: string | ArrayBuffer): Promise<string> {
  try {
    const data =
      typeof input === 'string'
        ? new TextEncoder().encode(input)
        : new Uint8Array(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // Fallback deterministic hash if crypto.subtle is unavailable
    const str = typeof input === 'string' ? input : String(input.byteLength);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h).toString(16).padStart(16, '0').repeat(4).slice(0, 64);
  }
}

export function sanitizeFileSlug(name: string): string {
  return name.replace(/[^a-zA-Z0-9-_ ]+/g, '').trim().replace(/\s+/g, '-') || 'chat';
}

export function buildChatMarkdown(chat: Chat, config: VaultSyncConfig): string {
  const dateStr = '2026-12-12';
  const lines: string[] = [];

  if (config.includeFrontmatter) {
    lines.push('---');
    lines.push(`title: "${chat.name}"`);
    lines.push(`date: ${dateStr}`);
    lines.push(`type: ${chat.isGroup ? 'group' : 'personal'}`);
    lines.push(`tags: [${['threadvault', ...chat.tags].join(', ')}]`);
    lines.push(`ai_auto_reply: ${chat.aiEnabled}`);
    lines.push(`message_count: ${chat.messages.length}`);
    lines.push('---');
    lines.push('');
  }

  lines.push(`# ${chat.name} — ${dateStr}`);
  lines.push('');
  if (chat.notes) {
    lines.push(`> Contact Note: ${chat.notes}`);
    lines.push('');
  }

  for (const m of chat.messages) {
    if (m.deleted) continue;
    const who = m.from === 'out' ? (m.aiGenerated ? 'Claw-link (AI)' : 'You') : m.sender || chat.name;
    const replyNote = m.replyTo ? ` *(replying to ${m.replyTo.sender}: "${m.replyTo.text.slice(0, 48)}")*` : '';
    lines.push(`- **[${m.time}] ${who}:** ${m.text || '(media attachment)'}${replyNote}`);

    if (m.media && config.includeVisionNotes) {
      lines.push(`  - Attachment: \`${m.media.type}\` · sha256: \`${m.media.sha256.slice(0, 12)}\``);
      lines.push(`  - Vision Index: ${m.media.visionDescription}`);
      if (m.media.meaning) {
        lines.push(`  - Meaning: ${m.media.meaning}${m.media.mood ? ` (${m.media.mood})` : ''}`);
      }
    }
  }

  return lines.join('\n');
}

export function buildDailyDigestMarkdown(chats: Chat[], config: VaultSyncConfig): string {
  const active = chats.filter((c) => {
    if (c.isGroup && !config.captureGroups) return false;
    if (!c.isGroup && !config.capturePersonal) return false;
    return c.messages.length > 0;
  });

  const header = [
    ...(config.includeFrontmatter
      ? [
          '---',
          'title: "Claw-link Daily Vault Digest"',
          'date: 2026-12-12',
          `vault: "${config.vaultName}"`,
          `chats_archived: ${active.length}`,
          '---',
          '',
        ]
      : []),
    '# Claw-link Daily Digest — 2026-12-12',
    '',
  ];

  const body = active.map((chat) => {
    const subLines = [`## ${chat.name} (${chat.isGroup ? 'Group' : 'Direct'})`];
    for (const m of chat.messages.slice(-6)) {
      if (m.deleted) continue;
      const who = m.from === 'out' ? (m.aiGenerated ? 'Claw-link AI' : 'You') : m.sender || chat.name;
      subLines.push(`- \`${m.time}\` **${who}**: ${m.text || `[${m.media?.type}]`}`);
      if (m.media && config.includeVisionNotes) {
        subLines.push(`  - *Vision*: ${m.media.visionDescription}`);
      }
    }
    subLines.push('');
    return subLines.join('\n');
  });

  return [...header, ...body].join('\n');
}
