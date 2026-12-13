import type { Chat, SyncSettings } from '../types';
import { archiveSnapshot } from './localSync';

/* ------------------------------------------------------------------ */
/* Pending queue (one shared pipeline for Obsidian + Notion)           */
/* ------------------------------------------------------------------ */

export interface PendingItem {
  id: string;
  route: 'obsidian' | 'notion';
  chatId: string;
  chatName: string;
  day: string;
  markdown: string;
  addedAt: number;
  lastError?: string;
}

const QUEUE_KEY = 'claw-sync-queue';
const STATE_KEY = 'claw-sync-state';

export function loadQueue(): PendingItem[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') as PendingItem[];
  } catch {
    return [];
  }
}

export function saveQueue(queue: PendingItem[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-500)));
  } catch {
    /* ignore */
  }
}

export interface SyncState {
  lastLocalAt?: number;
  lastObsidianAt?: number;
  lastNotionAt?: number;
  lastError?: string;
}

export function loadSyncState(): SyncState {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) || '{}') as SyncState;
  } catch {
    return {};
  }
}

export function saveSyncState(state: SyncState) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/** Builds pending jobs for whichever routes are enabled. */
export function enqueueChat(chats: Chat[], settings: SyncSettings, queue: PendingItem[]) {
  const known = new Set(queue.map((item) => item.id));
  const next = [...queue];

  for (const chat of chats) {
    if (chat.isAi) continue;
    for (const snapshot of archiveSnapshot(chat)) {
      if (settings.obsidian.enabled) {
        const id = `obsidian:${chat.id}:${snapshot.day}`;
        if (!known.has(id)) {
          next.push({
            id,
            route: 'obsidian',
            chatId: chat.id,
            chatName: chat.name,
            day: snapshot.day,
            markdown: snapshot.markdown,
            addedAt: Date.now(),
          });
          known.add(id);
        }
      }
      if (settings.notion.enabled) {
        const id = `notion:${chat.id}:${snapshot.day}`;
        if (!known.has(id)) {
          next.push({
            id,
            route: 'notion',
            chatId: chat.id,
            chatName: chat.name,
            day: snapshot.day,
            markdown: snapshot.markdown,
            addedAt: Date.now(),
          });
          known.add(id);
        }
      }
    }
  }
  return next;
}

/* ------------------------------------------------------------------ */
/* Obsidian — Local REST API plugin                                    */
/* ------------------------------------------------------------------ */

export function obsidianEndpoint(url: string, folder: string, day: string, chatName: string) {
  const base = url.replace(/\/+$/, '');
  const path = [folder, chatName, `${day}.md`]
    .filter(Boolean)
    .map((part) => encodeURIComponent(part))
    .join('/');
  return `${base}/vault/${path}`;
}

export async function pushObsidian(settings: SyncSettings, item: PendingItem): Promise<void> {
  if (!settings.obsidian.url) throw new Error('Obsidian URL is missing');
  if (settings.obsidian.mode === 'paid') {
    throw new Error('Obsidian Sync (paid) runs through the Obsidian app — enable the REST plugin for direct writes.');
  }
  const endpoint = obsidianEndpoint(settings.obsidian.url, settings.obsidian.folder, item.day, item.chatName);
  const response = await fetch(endpoint, {
    method: 'PUT',
    headers: {
      'Content-Type': 'text/markdown',
      Authorization: `Bearer ${settings.obsidian.apiKey}`,
    },
    body: item.markdown,
  });
  if (!response.ok) {
    throw new Error(`Obsidian rejected the write (${response.status})`);
  }
}

/* ------------------------------------------------------------------ */
/* Notion                                                              */
/* ------------------------------------------------------------------ */

export function markdownToBlocks(markdown: string) {
  return markdown
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .slice(0, 90)
    .map((line) => {
      if (line.startsWith('# ')) {
        return { object: 'block', type: 'heading_1', heading_1: { rich_text: [{ type: 'text', text: { content: line.slice(2) } }] } };
      }
      if (line.startsWith('## ')) {
        return { object: 'block', type: 'heading_2', heading_2: { rich_text: [{ type: 'text', text: { content: line.slice(3) } }] } };
      }
      if (line.startsWith('- ')) {
        return {
          object: 'block',
          type: 'bulleted_list_item',
          bulleted_list_item: { rich_text: [{ type: 'text', text: { content: line.slice(2).slice(0, 1800) } }] },
        };
      }
      return {
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: [{ type: 'text', text: { content: line.slice(0, 1800) } }] },
      };
    });
}

export async function pushNotion(settings: SyncSettings, item: PendingItem): Promise<void> {
  if (!settings.notion.token || !settings.notion.databaseId) {
    throw new Error('Notion token and database ID are required');
  }
  const response = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.notion.token}`,
      'Notion-Version': '2022-06-28',
    },
    body: JSON.stringify({
      parent: { database_id: settings.notion.databaseId },
      properties: {
        Name: {
          title: [{ type: 'text', text: { content: `${item.chatName} — ${item.day}` } }],
        },
      },
      children: markdownToBlocks(item.markdown),
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Notion rejected the page (${response.status}) ${detail.slice(0, 120)}`);
  }
}

/** Drains the queue; failures stay queued so nothing is lost while offline. */
export async function flushQueue(
  settings: SyncSettings,
  queue: PendingItem[],
  onProgress?: (item: PendingItem) => void
): Promise<{ queue: PendingItem[]; sent: number; state: SyncState }> {
  const remaining: PendingItem[] = [];
  let sent = 0;
  const state = loadSyncState();

  for (const item of queue) {
    try {
      if (item.route === 'obsidian') {
        await pushObsidian(settings, item);
        state.lastObsidianAt = Date.now();
      } else {
        await pushNotion(settings, item);
        state.lastNotionAt = Date.now();
      }
      sent += 1;
      onProgress?.(item);
    } catch (error) {
      remaining.push({ ...item, lastError: error instanceof Error ? error.message : 'Unknown error' });
      state.lastError = error instanceof Error ? error.message : 'Sync failed';
    }
  }

  saveSyncState(state);
  saveQueue(remaining);
  return { queue: remaining, sent, state };
}
