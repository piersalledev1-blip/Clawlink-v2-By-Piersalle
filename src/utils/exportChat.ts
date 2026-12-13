import type { Chat, Message } from '../types';
import { buildZip, downloadBlob, downloadText, urlToBytes, type ZipEntry } from './zip';

export interface ExportOptions {
  withMedia: boolean;
}

function slug(name: string) {
  return (
    name
      .replace(/[^a-zA-Z0-9-_ ]+/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'chat'
  );
}

function dateOf(message: Message): Date {
  if (message.timestamp) return new Date(message.timestamp);
  return new Date();
}

function dayKey(message: Message): string {
  const d = dateOf(message);
  const month = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function fullTime(message: Message): string {
  const d = dateOf(message);
  return `${d.toISOString().slice(0, 10)} ${message.time || d.toTimeString().slice(0, 5)}`;
}

function whoOf(message: Message, chat: Chat): string {
  if (message.from === 'out') return message.aiGenerated ? 'Clawlink (AI)' : 'You';
  return message.sender || chat.name;
}

function mediaLine(message: Message, mediaPaths?: Map<string, string>): string[] {
  const media = message.media;
  if (!media) return [];
  const lines: string[] = [];
  const label =
    media.type === 'poll'
      ? `poll "${media.pollQuestion || 'Poll'}"`
      : `${media.type}${media.name ? ` "${media.name}"` : ''}`;
  lines.push(`  - Attachment: ${label} · sha256: ${media.sha256}`);
  if (media.fileSizeLabel) lines.push(`  - Size: ${media.fileSizeLabel}`);
  if (media.durationSec) lines.push(`  - Duration: ${media.durationSec}s`);
  if (media.visionDescription) lines.push(`  - Description: ${media.visionDescription}`);
  if (media.meaning) lines.push(`  - Meaning: ${media.meaning}${media.mood ? ` (${media.mood})` : ''}`);
  if (media.keywords?.length) lines.push(`  - Keywords: ${media.keywords.join(', ')}`);
  if (media.pollOptions?.length) {
    const total = media.pollOptions.reduce((sum, option) => sum + option.votes, 0) || 1;
    lines.push(
      `  - Votes: ${media.pollOptions
        .map((option) => `${option.label} ${Math.round((option.votes / total) * 100)}% (${option.votes})`)
        .join(' · ')}`
    );
  }
  const savedPath = mediaPaths?.get(message.id);
  if (savedPath) lines.push(`  - File: media/${savedPath}`);
  return lines;
}

export function buildExportMarkdown(chat: Chat, mediaPaths?: Map<string, string>): string {
  const lines: string[] = [];
  const dated = chat.messages.filter((message) => !message.deleted);

  lines.push(`# ${chat.name}`);
  lines.push('');
  lines.push(`- Type: ${chat.isGroup ? 'Group' : chat.kind === 'channel' ? 'Channel' : 'Private chat'}`);
  if (chat.phone) lines.push(`- Phone / handle: ${chat.phone}`);
  if (chat.membersLabel) lines.push(`- Members: ${chat.membersLabel}`);
  lines.push(`- Messages: ${dated.length}`);
  lines.push(`- Exported: ${new Date().toISOString()}`);
  lines.push(`- Media included: ${mediaPaths ? 'yes' : 'no'}`);
  lines.push('');

  let currentDay = '';
  for (const message of chat.messages) {
    if (message.deleted) {
      lines.push(`- \`${fullTime(message)}\` _Message deleted_`);
      continue;
    }
    const day = dayKey(message);
    if (day !== currentDay) {
      currentDay = day;
      lines.push('');
      lines.push(`## ${day}`);
      lines.push('');
    }
    const reply = message.replyTo
      ? ` *(replying to ${message.replyTo.sender}: "${message.replyTo.text.slice(0, 80)}")*`
      : '';
    const body = message.text ? message.text : '(no text)';
    lines.push(`- **[${message.time}] ${whoOf(message, chat)}:** ${body}${reply}`);
    if (message.reaction) lines.push(`  - Reaction: ${message.reaction}`);
    lines.push(...mediaLine(message, mediaPaths));
  }

  return lines.join('\n');
}

function safeExt(name: string | undefined, fallback: string) {
  const ext = name?.split('.').pop();
  return ext && ext.length <= 5 ? ext.toLowerCase() : fallback;
}

export async function exportChat(chat: Chat, options: ExportOptions): Promise<'zip' | 'md'> {
  const base = slug(chat.name);

  if (!options.withMedia) {
    downloadText(buildExportMarkdown(chat), `${base}.md`, 'text/markdown;charset=utf-8');
    return 'md';
  }

  const entries: ZipEntry[] = [];
  const mediaPaths = new Map<string, string>();

  // Guard against duplicated identical media by hashing once.
  const written = new Map<string, string>();
  for (const message of chat.messages) {
    const media = message.media;
    if (!media?.url) continue;
    const key = media.sha256 || message.id;
    if (written.has(key)) {
      mediaPaths.set(message.id, written.get(key)!);
      continue;
    }
    const bytes = await urlToBytes(media.url);
    if (!bytes) continue;
    const ext = safeExt(media.name, bytes.ext === 'jpeg' ? 'jpg' : bytes.ext);
    const filename = `${key.slice(0, 12)}.${ext}`;
    entries.push({ name: `media/${filename}`, data: bytes.bytes });
    written.set(key, filename);
    mediaPaths.set(message.id, filename);
  }

  const markdown = buildExportMarkdown(chat, mediaPaths);
  entries.unshift({ name: 'chat.md', data: new TextEncoder().encode(markdown) });

  downloadBlob(buildZip(entries), `${base}.zip`);
  return 'zip';
}
