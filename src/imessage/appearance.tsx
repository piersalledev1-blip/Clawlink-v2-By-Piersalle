import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { setReceiveSoundModePref } from './sounds';

/* ------------------------------------------------------------------ */
/* Wallpapers — same set and names as the imessab reference app        */
/* ------------------------------------------------------------------ */

export type WallpaperCategory = 'portrait';

export interface Wallpaper {
  id: string;
  category: WallpaperCategory;
  label: string;
  url: string;
}

/** Portrait chat wallpapers supplied by the user (WhatsApp-Clone/assets). */
export const WALLPAPERS: Wallpaper[] = [
  { id: 'default', category: 'portrait', label: 'Default', url: '/chat-wallpapers/default.png' },
  { id: 'theme-1', category: 'portrait', label: 'Theme One', url: '/chat-wallpapers/theme-1.jpg' },
  { id: 'theme-2', category: 'portrait', label: 'Theme Two', url: '/chat-wallpapers/theme-2.jpg' },
];

export const CUSTOM_WALLPAPER_ID = 'custom';

export const DEFAULT_BUBBLE_COLOR = '#2478ff';

export function readableTextOn(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0b0b0f' : '#ffffff';
}

/* ------------------------------------------------------------------ */
/* Accent presets — same IDs as imessab's Theme Builder palette        */
/* ------------------------------------------------------------------ */

export interface AccentPreset {
  id: string;
  label: string;
  swatch: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'default', label: 'Default', swatch: 'radial-gradient(circle at 30% 25%, #7db6ff, #007aff 60%, #0057c8)' },
  { id: 'sky', label: 'Sky', swatch: 'radial-gradient(circle at 30% 25%, #d6eefc, #8ec5ea 60%, #4a9edb)' },
  { id: 'lavender', label: 'Lavender', swatch: 'radial-gradient(circle at 30% 25%, #e4dcff, #b7a3f0 60%, #7c5ce0)' },
  { id: 'mint', label: 'Mint', swatch: 'radial-gradient(circle at 30% 25%, #d4fff4, #6ee7c8 60%, #0f9d7a)' },
  { id: 'netflix', label: 'Netflix', swatch: 'radial-gradient(circle at 30% 25%, #ff8a8a, #e53535 60%, #a11212)' },
  { id: 'uber', label: 'Uber', swatch: 'radial-gradient(circle at 30% 25%, #6e6e78, #2c2c34 60%, #121216)' },
  { id: 'spotify', label: 'Spotify', swatch: 'radial-gradient(circle at 30% 25%, #8cf0b0, #1ed760 60%, #0d7a37)' },
  { id: 'coinbase', label: 'Coinbase', swatch: 'radial-gradient(circle at 30% 25%, #a3b4ff, #4d6bff 60%, #1652f0)' },
  { id: 'airbnb', label: 'Airbnb', swatch: 'radial-gradient(circle at 30% 25%, #ffb3c4, #ff6b81 60%, #c11a44)' },
  { id: 'discord', label: 'Discord', swatch: 'radial-gradient(circle at 30% 25%, #b3baff, #5865f2 60%, #3540c0)' },
  { id: 'rabbit', label: 'Rabbit', swatch: 'radial-gradient(circle at 30% 25%, #ffe4a3, #f5c04a 60%, #c98a13)' },
];

export const DEFAULT_WALLPAPER_ID = 'default';

/** Accent hex pairs per preset (mirrors index.css), for per-chat theming. */
const ACCENT_HEX: Record<string, { light: [string, string]; dark: [string, string] }> = {
  default: { light: ['#007aff', '#ffffff'], dark: ['#0a84ff', '#ffffff'] },
  sky: { light: ['#4a9edb', '#ffffff'], dark: ['#8ec5ea', '#0c0c10'] },
  lavender: { light: ['#7c5ce0', '#ffffff'], dark: ['#b7a3f0', '#0c0c10'] },
  mint: { light: ['#0f9d7a', '#ffffff'], dark: ['#6ee7c8', '#0c0c10'] },
  netflix: { light: ['#c11a1a', '#ffffff'], dark: ['#e53535', '#ffffff'] },
  uber: { light: ['#1c1c22', '#ffffff'], dark: ['#d4d4dd', '#0c0c10'] },
  spotify: { light: ['#149a4e', '#ffffff'], dark: ['#1ed760', '#06210f'] },
  coinbase: { light: ['#1652f0', '#ffffff'], dark: ['#7c96ff', '#ffffff'] },
  airbnb: { light: ['#e0245e', '#ffffff'], dark: ['#ff6b81', '#ffffff'] },
  discord: { light: ['#5865f2', '#ffffff'], dark: ['#97a0ff', '#0c0c10'] },
  rabbit: { light: ['#e8a020', '#2a1a00'], dark: ['#f5c04a', '#2a1a00'] },
};

export function accentVarsFor(
  id: string,
  theme: 'light' | 'dark'
): React.CSSProperties | undefined {
  const pair = ACCENT_HEX[id]?.[theme];
  if (!pair) return undefined;
  const [accent, foreground] = pair;
  return {
    ['--accent' as string]: accent,
    ['--accent-foreground' as string]: foreground,
    ['--accent-soft' as string]: `color-mix(in oklab, ${accent} ${theme === 'dark' ? 22 : 13}%, transparent)`,
  } as React.CSSProperties;
}
export const DEFAULT_ACCENT_ID = 'default';

/* ------------------------------------------------------------------ */
/* IndexedDB blob store (custom wallpaper, directory handles)          */
/* ------------------------------------------------------------------ */

const ASSET_DB = 'clawlink-assets';
const ASSET_STORE = 'blobs';

function openAssetDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(ASSET_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ASSET_STORE)) db.createObjectStore(ASSET_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putAsset(key: string, value: unknown) {
  const db = await openAssetDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, 'readwrite');
    tx.objectStore(ASSET_STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function deleteAsset(key: string) {
  const db = await openAssetDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, 'readwrite');
    tx.objectStore(ASSET_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getAsset<T>(key: string): Promise<T | undefined> {
  const db = await openAssetDb();
  const value = await new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, 'readonly');
    const req = tx.objectStore(ASSET_STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return value;
}

/* ------------------------------------------------------------------ */
/* Persistence helpers                                                 */
/* ------------------------------------------------------------------ */

function readStored(key: string, fallback: string, allowed: readonly string[]): string {
  try {
    const value = localStorage.getItem(key);
    if (!value) return fallback;
    if (allowed.length === 0 || allowed.includes(value)) return value;
  } catch {
    /* ignore */
  }
  return fallback;
}

function readStoredBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    /* ignore */
  }
  return fallback;
}

/* ------------------------------------------------------------------ */
/* Keyboard sounds — one extracted Messenger typing tap, played per key   */
/* ------------------------------------------------------------------ */

// One complete Messenger-style typing tap, extracted from the downloaded
// 3-burst typing recording. Played once per keystroke (see useKeyboardSound).
export const KEYSTROKE_SOUNDS = ['/sounds/typing-key.mp3'];

export function useKeyboardSound(enabled: boolean) {
  const poolRef = useRef<HTMLAudioElement[]>([]);
  const nextVoiceRef = useRef(0);
  const lastPlayRef = useRef(0);

  useEffect(() => {
    // Six voices of the same single tap: fast typing overlaps taps, and each
    // voice is left alone to finish, so no tap is ever cut off mid-sound.
    // When typing stops, no new voices start — the last tap plays out fully.
    poolRef.current = Array.from({ length: 6 }, () => {
      const audio = new Audio(KEYSTROKE_SOUNDS[0]);
      audio.volume = 0.55;
      audio.preload = 'auto';
      return audio;
    });
    return () => {
      poolRef.current.forEach((audio) => {
        audio.pause();
        audio.src = '';
      });
      poolRef.current = [];
    };
  }, []);

  return useCallback(() => {
    if (!enabled) return;
    const now = performance.now();
    if (now - lastPlayRef.current < 24) return;
    lastPlayRef.current = now;
    const pool = poolRef.current;
    if (!pool.length) return;
    const idle = pool.find((a) => a.paused || a.ended);
    let sound = idle;
    if (!sound) {
      sound = pool[nextVoiceRef.current % pool.length];
      nextVoiceRef.current += 1;
    }
    try {
      sound.currentTime = 0;
      void sound.play().catch(() => undefined);
    } catch {
      /* autoplay can be blocked until first gesture */
    }
  }, [enabled]);
}

/* ------------------------------------------------------------------ */
/* Appearance context: theme + accent + wallpaper + key sounds         */
/* ------------------------------------------------------------------ */

type ThemeMode = 'light' | 'dark';

interface AppearanceContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  accentId: string;
  setAccentId: (id: string) => void;
  wallpaperId: string;
  setWallpaperId: (id: string) => void;
  customWallpaperUrl: string | null;
  setCustomWallpaper: (file: File) => Promise<void>;
  wallpaper: Wallpaper | null;
  frameStyle: React.CSSProperties;
  chatStyle: React.CSSProperties;
  soundEnabled: boolean;
  setSoundEnabled: (value: boolean) => void;
  typingSoundMode: 'messenger' | 'imessab' | 'custom';
  setTypingSoundMode: (mode: 'messenger' | 'imessab' | 'custom') => void;
  receiveSoundMode: 'pop' | 'messenger' | 'synth' | 'off';
  setReceiveSoundMode: (mode: 'pop' | 'messenger' | 'synth' | 'off') => void;
  customTypingUrl: string | null;
  customTypingName: string | null;
  setCustomTypingSound: (file: File) => Promise<void>;
  bubbleColor: string;
  setBubbleColor: (value: string) => void;
  incomingBubbleColor: string;
  setIncomingBubbleColor: (value: string) => void;
  bubbleCustomEnabled: boolean;
  setBubbleCustomEnabled: (value: boolean) => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function getSystemTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem('claw-theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      /* ignore */
    }
    return 'dark';
  });

  const [bubbleColor, setBubbleColorState] = useState(() =>
    readStored('claw-bubble-color', DEFAULT_BUBBLE_COLOR, [])
  );
  const [incomingBubbleColor, setIncomingBubbleColorState] = useState(() =>
    readStored('claw-incoming-bubble-color', '#262626', [])
  );
  const [bubbleCustomEnabled, setBubbleCustomEnabledState] = useState(() =>
    readStoredBool('claw-bubble-custom-enabled', false)
  );

  const [accentId, setAccentIdState] = useState(() =>
    readStored('claw-theme-preset', DEFAULT_ACCENT_ID, ACCENT_PRESETS.map((p) => p.id))
  );

  const [wallpaperId, setWallpaperIdState] = useState(() =>
    readStored('claw-wallpaper', DEFAULT_WALLPAPER_ID, [...WALLPAPERS.map((w) => w.id), CUSTOM_WALLPAPER_ID])
  );
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);

  const [soundEnabled, setSoundEnabledState] = useState(() =>
    readStoredBool('claw-sound', true)
  );
  const [typingSoundMode, setTypingSoundModeState] = useState<'messenger' | 'imessab' | 'custom'>(() => {
    const v = readStored('claw-typing-sound-mode', 'messenger', ['messenger', 'imessab', 'custom']);
    return v as 'messenger' | 'imessab' | 'custom';
  });
  const [receiveSoundMode, setReceiveSoundModeState] = useState<'pop' | 'messenger' | 'synth' | 'off'>(() => {
    try {
      // One-time switch of the default receive ping to the Messenger sound.
      if (!localStorage.getItem('claw-receive-sound-v2')) return 'messenger';
    } catch {
      /* ignore */
    }
    const v = readStored('claw-receive-sound-mode', 'messenger', ['pop', 'messenger', 'synth', 'off']);
    return v as 'pop' | 'messenger' | 'synth' | 'off';
  });
  const [customTypingUrl, setCustomTypingUrl] = useState<string | null>(null);
  const [customTypingName, setCustomTypingName] = useState<string | null>(() => {
    try { return localStorage.getItem('claw-custom-typing-name'); } catch { return null; }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('claw-theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme-preset', accentId);
    try {
      localStorage.setItem('claw-theme-preset', accentId);
    } catch {
      /* ignore */
    }
  }, [accentId]);

  useEffect(() => {
    try {
      localStorage.setItem('claw-wallpaper', wallpaperId);
    } catch {
      /* ignore */
    }
  }, [wallpaperId]);

  useEffect(() => {
    try {
      localStorage.setItem('claw-sound', String(soundEnabled));
    } catch {
      /* ignore */
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('claw-typing-sound-mode', typingSoundMode);
      localStorage.setItem('claw-receive-sound-mode', receiveSoundMode);
      localStorage.setItem('claw-receive-sound-v2', 'messenger');
    } catch {
      /* ignore */
    }
    setReceiveSoundModePref(receiveSoundMode);
  }, [typingSoundMode, receiveSoundMode]);

  // Load a previously uploaded custom typing sound from IndexedDB.
  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    void getAsset<Blob>('custom-typing-sound').then((blob) => {
      if (!blob || cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setCustomTypingUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const setCustomTypingSound = useCallback(async (file: File) => {
    await putAsset('custom-typing-sound', file);
    try { localStorage.setItem('claw-custom-typing-name', file.name); } catch { /* ignore */ }
    setCustomTypingName(file.name);
    setCustomTypingUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });
    setTypingSoundModeState('custom');
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (bubbleCustomEnabled) {
      root.style.setProperty('--bubble-out', bubbleColor);
      root.style.setProperty('--bubble-out-text', readableTextOn(bubbleColor));
      root.style.setProperty('--bubble-in', incomingBubbleColor);
      root.style.setProperty('--bubble-in-text', readableTextOn(incomingBubbleColor));
    } else {
      root.style.removeProperty('--bubble-out');
      root.style.removeProperty('--bubble-out-text');
      root.style.removeProperty('--bubble-in');
      root.style.removeProperty('--bubble-in-text');
    }
    try {
      localStorage.setItem('claw-bubble-color', bubbleColor);
      localStorage.setItem('claw-incoming-bubble-color', incomingBubbleColor);
      localStorage.setItem('claw-bubble-custom-enabled', String(bubbleCustomEnabled));
    } catch {
      /* ignore */
    }
  }, [bubbleColor, incomingBubbleColor, bubbleCustomEnabled]);

  // Load a previously uploaded custom wallpaper from IndexedDB.
  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    void getAsset<Blob>('custom-wallpaper').then((blob) => {
      if (!blob || cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setCustomWallpaperUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const setCustomWallpaper = useCallback(async (file: File) => {
    await putAsset('custom-wallpaper', file);
    setCustomWallpaperUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });
    setWallpaperIdState(CUSTOM_WALLPAPER_ID);
  }, []);

  const wallpaper = useMemo(() => {
    if (wallpaperId === CUSTOM_WALLPAPER_ID) {
      return customWallpaperUrl
        ? { id: CUSTOM_WALLPAPER_ID, category: 'portrait' as const, label: 'Custom', url: customWallpaperUrl }
        : null;
    }
    return WALLPAPERS.find((w) => w.id === wallpaperId) ?? WALLPAPERS[0];
  }, [wallpaperId, customWallpaperUrl]);

  // The outer frame stays a quiet neutral gradient; the wallpaper lives inside the chat.
  const frameStyle = useMemo<React.CSSProperties>(
    () => ({
      backgroundImage:
        'radial-gradient(120% 100% at 15% 0%, color-mix(in oklab, var(--accent) 16%, var(--wallpaper-frame)) 0%, var(--wallpaper-frame) 58%, #000 130%)',
    }),
    []
  );

  const chatStyle = useMemo<React.CSSProperties>(
    () =>
      wallpaper
        ? {
            backgroundImage: `linear-gradient(rgba(0,0,0,0.10), rgba(0,0,0,0.10)), url("${wallpaper.url}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }
        : {},
    [wallpaper]
  );

  const value = useMemo<AppearanceContextValue>(
    () => ({
      theme,
      setTheme: setThemeState,
      toggleTheme: () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
      accentId,
      setAccentId: setAccentIdState,
      wallpaperId,
      setWallpaperId: setWallpaperIdState,
      customWallpaperUrl,
      setCustomWallpaper,
      wallpaper,
      frameStyle,
      chatStyle,
      soundEnabled,
      setSoundEnabled: setSoundEnabledState,
      typingSoundMode,
      setTypingSoundMode: setTypingSoundModeState,
      receiveSoundMode,
      setReceiveSoundMode: setReceiveSoundModeState,
      customTypingUrl,
      customTypingName,
      setCustomTypingSound,
      bubbleColor,
      setBubbleColor: setBubbleColorState,
      incomingBubbleColor,
      setIncomingBubbleColor: setIncomingBubbleColorState,
      bubbleCustomEnabled,
      setBubbleCustomEnabled: setBubbleCustomEnabledState,
    }),
    [
      theme,
      accentId,
      wallpaperId,
      customWallpaperUrl,
      wallpaper,
      frameStyle,
      chatStyle,
      soundEnabled,
      incomingBubbleColor,
      bubbleCustomEnabled,
      typingSoundMode,
      receiveSoundMode,
      customTypingUrl,
      customTypingName,
      setCustomTypingSound,
      bubbleColor,
    ]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error('useAppearance must be used inside AppearanceProvider');
  return ctx;
}
