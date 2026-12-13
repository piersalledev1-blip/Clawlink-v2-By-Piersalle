import type { SyncSettings } from '../types';

const KEY = 'claw-sync-settings';

export const DEFAULT_SYNC_SETTINGS: SyncSettings = {
  local: { enabled: true, folderName: null },
  obsidian: {
    enabled: false,
    mode: 'rest',
    url: '',
    apiKey: '',
    folder: 'Clawlink',
    cadence: 'every_message',
    value: 1,
  },
  notion: {
    enabled: false,
    token: '',
    databaseId: '',
    cadence: 'every_minutes',
    value: 30,
  },
};

export function loadSyncSettings(): SyncSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SYNC_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SyncSettings>;
    return {
      local: { ...DEFAULT_SYNC_SETTINGS.local, ...(parsed.local || {}) },
      obsidian: { ...DEFAULT_SYNC_SETTINGS.obsidian, ...(parsed.obsidian || {}) },
      notion: { ...DEFAULT_SYNC_SETTINGS.notion, ...(parsed.notion || {}) },
    };
  } catch {
    return DEFAULT_SYNC_SETTINGS;
  }
}

export function saveSyncSettings(settings: SyncSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}

export const CADENCE_LABEL: Record<SyncSettings['notion']['cadence'], string> = {
  every_message: 'After every message',
  every_n_messages: 'Every N messages',
  every_minutes: 'Every N minutes',
  daily: 'Once a day',
};
