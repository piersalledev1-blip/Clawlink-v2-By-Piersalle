import type { Chat, Message } from '../types';
import { getAsset, putAsset } from '../imessage/appearance';

/* ------------------------------------------------------------------ */
/* Folder archive (File System Access API)                             */
/* ------------------------------------------------------------------ */

const ROOT_KEY = 'archive-root';
const MONTHS = [
  '01 January',
  '02 February',
  '03 March',
  '04 April',
  '05 May',
  '06 June',
  '07 July',
  '08 August',
  '09 September',
  '10 October',
  '11 November',
  '12 December',
];

export function supportsFolderArchive() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function getArchiveRoot(): Promise<FileSystemDirectoryHandle | undefined> {
  return getAsset<FileSystemDirectoryHandle>(ROOT_KEY);
}

export async function pickArchiveRoot(): Promise<FileSystemDirectoryHandle> {
  if (!window.showDirectoryPicker) {
    throw new Error('This browser cannot write to a folder. Use Chrome, Edge or a desktop browser.');
  }
  const handle = await window.showDirectoryPicker({ id: 'clawlink-archive', mode: 'readwrite' });
  await putAsset(ROOT_KEY, handle);
  return handle;
}

export async function archiveRootName(): Promise<string | null> {
  const handle = await getArchiveRoot();
  return handle?.name ?? null;
}

async function dir(
  parent: FileSystemDirectoryHandle,
  name: string
): Promise<FileSystemDirectoryHandle> {
  return parent.getDirectoryHandle(name, { create: true });
}

function safeSegment(name: string) {
  return (
    name
      .replace(/[/\\:*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Untitled'
  );
}

function bucketOf(chat: Chat) {
  if (chat.kind === 'channel') return 'Channels';
  if (chat.isGroup) return 'Groups';
  return 'Private chats';
}

function dateOf(message: Message) {
  return message.timestamp ? new Date(message.timestamp) : new Date();
}

function dayStamp(message: Message) {
  const d = dateOf(message);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
}

function timeStamp(message: Message) {
  const d = dateOf(message);
  return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`;
}

function whoOf(message: Message, chat: Chat) {
  if (message.from === 'out') return message.aiGenerated ? 'Clawlink (AI)' : 'You';
  return message.sender || chat.name;
}

function describeMedia(message: Message): string[] {
  const media = message.media;
  if (!media) return [];
  const lines: string[] = [];
  const kind =
    media.type === 'poll'
      ? `Poll — ${media.pollQuestion || 'untitled'}`
      : media.type === 'sticker'
        ? 'Sticker'
        : media.type === 'voice'
          ? `Voice note${media.durationSec ? ` (${media.durationSec}s)` : ''}`
          : media.type === 'photo'
            ? 'Image'
            : `Document${media.name ? ` (${media.name})` : ''}`;
  lines.push(`  > ${kind}`);

  if (media.type === 'sticker' && (media.meaning || media.visionDescription)) {
    lines.push(`  > Meaning: ${media.meaning || media.visionDescription}`);
    if (media.mood) lines.push(`  > Mood: ${media.mood}`);
  } else if (media.visionDescription) {
    lines.push(`  > Description: ${media.visionDescription}`);
  }
  if (media.keywords?.length) lines.push(`  > Keywords: ${media.keywords.join(', ')}`);
  lines.push(`  > Hash: ${media.sha256}`);

  if (media.pollOptions?.length) {
    const total = media.pollOptions.reduce((sum, option) => sum + option.votes, 0) || 1;
    for (const option of media.pollOptions) {
      lines.push(`  > - ${option.label}: ${option.votes} (${Math.round((option.votes / total) * 100)}%)`);
    }
  }
  return lines;
}

function dayMarkdown(chat: Chat, day: string, messages: Message[]) {
  const lines: string[] = [];
  lines.push(`# ${chat.name} — ${day}`);
  lines.push('');
  lines.push(`- Chat type: ${chat.kind === 'channel' ? 'Channel' : chat.isGroup ? 'Group' : 'Private'}`);
  if (chat.phone) lines.push(`- Handle: ${chat.phone}`);
  if (chat.membersLabel) lines.push(`- Members: ${chat.membersLabel}`);
  lines.push(`- Messages today: ${messages.length}`);
  lines.push('');

  let lastSender = '';
  for (const message of messages) {
    if (message.deleted) {
      lines.push(`- [${message.time}] Message deleted`);
      continue;
    }
    const sender = whoOf(message, chat);
    const reply = message.replyTo
      ? ` (reply to ${message.replyTo.sender}: "${message.replyTo.text.slice(0, 90)}")`
      : '';
    const header = sender !== lastSender ? `**${sender}** · ${message.time}` : message.time;
    lastSender = sender;

    if (message.text) {
      lines.push(`- ${header}${reply}: ${message.text}`);
    } else if (message.media) {
      lines.push(`- ${header}${reply}:`);
    }
    lines.push(...describeMedia(message));
    if (message.reaction) lines.push(`  > Reaction: ${message.reaction}`);
  }

  return lines.join('\n');
}

/** Cache of what was last written, so we only touch files that changed. */
const written = new Map<string, string>();

export interface ArchiveResult {
  written: number;
  skipped: number;
  mediaPayloads: string[]; // message ids whose binary was safely archived
}

export async function archiveChat(chat: Chat, root: FileSystemDirectoryHandle): Promise<ArchiveResult> {
  const result: ArchiveResult = { written: 0, skipped: 0, mediaPayloads: [] };
  if (chat.messages.length === 0) return result;

  const bucket = await dir(root, bucketOf(chat));
  const chatFolder = await dir(bucket, safeSegment(chat.name));

  const byDay = new Map<string, Message[]>();
  for (const message of chat.messages) {
    const day = dayStamp(message);
    const list = byDay.get(day);
    if (list) list.push(message);
    else byDay.set(day, [message]);
  }

  for (const [day, messages] of byDay) {
    const date = dateOf(messages[0]);
    const yearFolder = await dir(chatFolder, String(date.getFullYear()));
    const monthFolder = await dir(yearFolder, MONTHS[date.getMonth()]);

    const markdown = dayMarkdown(chat, day, messages);
    const path = `${bucketOf(chat)}/${chatFolder.name}/${yearFolder.name}/${monthFolder.name}/${day}.md`;
    if (written.get(path) === markdown) {
      result.skipped += 1;
      continue;
    }

    const fileHandle = await monthFolder.getFileHandle(`${day}.md`, { create: true });
    const writable = await (
      fileHandle as unknown as { createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }> }
    ).createWritable();
    await writable.write(markdown);
    await writable.close();
    written.set(path, markdown);
    result.written += 1;

    // Save any media that still lives in memory as a real file, then allow the
    // caller to drop the payload (analysed images/stickers are not kept in RAM).
    for (const message of messages) {
      const media = message.media;
      if (!media?.url) continue;
      const ext = media.url.startsWith('data:image/png')
        ? 'png'
        : media.url.startsWith('data:image/webp')
          ? 'webp'
          : media.url.startsWith('data:image/gif')
            ? 'gif'
            : media.type === 'voice'
              ? 'ogg'
              : 'jpg';
      const mediaName = `${day}_${timeStamp(message).replace(':', '')}_${media.sha256.slice(0, 8)}.${ext}`;
      try {
        const response = await fetch(media.url);
        const blob = await response.blob();
        const mediaFile = await monthFolder.getFileHandle(mediaName, { create: true });
        const mediaWritable = await (
          mediaFile as unknown as {
            createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
          }
        ).createWritable();
        await mediaWritable.write(blob);
        await mediaWritable.close();
        result.mediaPayloads.push(message.id);
      } catch {
        /* leave the payload in memory if it could not be archived */
      }
    }
  }

  return result;
}

export async function archiveAll(chats: Chat[], root: FileSystemDirectoryHandle) {
  let writtenFiles = 0;
  const archived: string[] = [];
  for (const chat of chats) {
    if (chat.isAi) continue;
    const result = await archiveChat(chat, root);
    writtenFiles += result.written;
    archived.push(...result.mediaPayloads);
  }
  return { writtenFiles, archived };
}

/** Canonical snapshot used by Obsidian and Notion so all three routes agree. */
export function archiveSnapshot(chat: Chat): Array<{ day: string; markdown: string }> {
  const byDay = new Map<string, Message[]>();
  for (const message of chat.messages) {
    const day = dayStamp(message);
    const list = byDay.get(day);
    if (list) list.push(message);
    else byDay.set(day, [message]);
  }
  return Array.from(byDay.entries()).map(([day, messages]) => ({
    day,
    markdown: dayMarkdown(chat, day, messages),
  }));
}

export function dayPath(chat: Chat, day: string) {
  const [year, month] = day.split('-');
  const monthFolder = MONTHS[Number(month) - 1] || month;
  return `${bucketOf(chat)}/${safeSegment(chat.name)}/${year}/${monthFolder}/${day}.md`;
}
