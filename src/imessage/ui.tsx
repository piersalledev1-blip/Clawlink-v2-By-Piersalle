import React, { useEffect, useRef, useState } from 'react';
import { Check, Image as ImageIcon, Moon, Palette, Plus, Sun, Volume2, VolumeX } from 'lucide-react';
import { ACCENT_PRESETS, WALLPAPERS, useAppearance } from './appearance';
import { playSfx } from './sounds';

/* ------------------------------------------------------------------ */
/* Brand mark                                                          */
/* ------------------------------------------------------------------ */

export function ClawMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-black ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <img
        src="/logo.png"
        alt="Clawlink logo"
        width={size}
        height={size}
        className="h-full w-full object-cover"
        draggable={false}
      />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar with presence dot                                            */
/* ------------------------------------------------------------------ */

const AVATAR_TINTS = [
  'linear-gradient(135deg, #ff9a9e, #fad0c4)',
  'linear-gradient(135deg, #a1c4fd, #c2e9fb)',
  'linear-gradient(135deg, #84fab0, #8fd3f4)',
  'linear-gradient(135deg, #fbc2eb, #a6c1ee)',
  'linear-gradient(135deg, #f6d365, #fda085)',
  'linear-gradient(135deg, #d4fc79, #96e6a1)',
  'linear-gradient(135deg, #cd9cf2, #f6f3ff)',
];

function tintFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  return AVATAR_TINTS[hash % AVATAR_TINTS.length];
}

export function initialsOf(name: string) {
  return name
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface PresenceAvatarProps {
  name: string;
  src?: string;
  size?: number;
  online?: boolean;
  showPresence?: boolean;
  isGroup?: boolean;
  className?: string;
}

export function PresenceAvatar({
  name,
  src,
  size = 48,
  online = true,
  showPresence = false,
  isGroup = false,
  className = '',
}: PresenceAvatarProps) {
  const [failed, setFailed] = useState(false);
  const dot = Math.max(9, Math.round(size * 0.24));

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center rounded-full font-semibold text-[#2b2b33]"
          style={{
            background: tintFor(name),
            fontSize: Math.max(11, size * 0.34),
            letterSpacing: '-0.02em',
          }}
          aria-label={name}
        >
          {isGroup ? '👥' : initialsOf(name)}
        </span>
      )}
      {showPresence ? (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-background ${online ? 'bg-success' : 'bg-muted/60'}`}
          style={{ width: dot, height: dot }}
          aria-hidden
        />
      ) : null}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Popover shell                                                       */
/* ------------------------------------------------------------------ */

function useDismiss(onDismiss: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onDismiss();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onDismiss]);
  return ref;
}

function Popover({
  trigger,
  label,
  children,
  align = 'right',
  width = 268,
}: {
  trigger: (open: boolean) => React.ReactNode;
  label: string;
  children: React.ReactNode;
  align?: 'left' | 'right';
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(() => setOpen(false));

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-8 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-surface hover:text-foreground sm:size-9"
      >
        {trigger(open)}
      </button>

      {open ? (
        <div
          className={`claw-fade-up absolute top-11 z-50 rounded-md border border-border bg-background p-3 shadow-2xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
          style={{ width }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Theme toggle (light / dark pill, like imessab)                      */
/* ------------------------------------------------------------------ */

export function ThemeToggle() {
  const { theme, setTheme, soundEnabled } = useAppearance();
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface p-1">
      <button
        type="button"
        aria-label="Light mode"
        aria-pressed={theme === 'light'}
        onClick={() => { playSfx('tick', soundEnabled); setTheme('light'); }}
        className={`flex size-7 items-center justify-center rounded-full transition-all ${
          theme === 'light' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted hover:text-foreground'
        }`}
      >
        <Sun className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Dark mode"
        aria-pressed={theme === 'dark'}
        onClick={() => { playSfx('tick', soundEnabled); setTheme('dark'); }}
        className={`flex size-7 items-center justify-center rounded-full transition-all ${
          theme === 'dark' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted hover:text-foreground'
        }`}
      >
        <Moon className="size-4" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Wallpaper picker                                                    */
/* ------------------------------------------------------------------ */

export function WallpaperPicker({
  value,
  onPick,
}: { value?: string; onPick?: (id: string) => void } = {}) {
  const appearance = useAppearance();
  const { setWallpaperId, customWallpaperUrl, setCustomWallpaper } = appearance;
  const wallpaperId = value ?? appearance.wallpaperId;
  const pick = (id: string) => (onPick ? onPick(id) : setWallpaperId(id));
  const uploadRef = useRef<HTMLInputElement | null>(null);

  return (
    <Popover
      label="Chat wallpaper"
      width={286}
      trigger={() => <ImageIcon className="size-[18px] sm:size-5" strokeWidth={2} />}
    >
      <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        Chat wallpaper
      </p>
      <div className="grid grid-cols-3 gap-2">
        {WALLPAPERS.map((wallpaper) => (
          <button
            key={wallpaper.id}
            type="button"
            title={wallpaper.label}
            onClick={() => pick(wallpaper.id)}
            className={`group relative aspect-[9/16] overflow-hidden rounded-lg border transition-all ${
              wallpaperId === wallpaper.id
                ? 'border-accent ring-2 ring-accent/30'
                : 'border-border hover:border-foreground/30'
            }`}
          >
            <span
              className="absolute inset-0 bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
              style={{ backgroundImage: `url("${wallpaper.url}")` }}
            />
            {wallpaperId === wallpaper.id ? (
              <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Check className="size-2.5" strokeWidth={3} />
              </span>
            ) : null}
          </button>
        ))}

        <button
          type="button"
          onClick={() => uploadRef.current?.click()}
          className={`relative aspect-[9/16] overflow-hidden rounded-lg border border-dashed transition-all ${
            wallpaperId === 'custom'
              ? 'border-accent ring-2 ring-accent/30'
              : 'border-border hover:border-foreground/30'
          }`}
          title="Upload wallpaper"
        >
          {customWallpaperUrl ? (
            <span
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url("${customWallpaperUrl}")` }}
            />
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-1 text-muted">
              <Plus className="size-4" />
              <span className="text-[9px] uppercase tracking-wide">Upload</span>
            </span>
          )}
          {wallpaperId === 'custom' ? (
            <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Check className="size-2.5" strokeWidth={3} />
            </span>
          ) : null}
        </button>
      </div>
      <input
        ref={uploadRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) {
          void setCustomWallpaper(file);
          if (onPick) onPick('custom');
        }
        }}
      />
      <p className="px-1 pt-2.5 text-[10.5px] leading-snug text-muted">
        Portrait images work best. Upload your own and it is saved on this device.
      </p>
    </Popover>
  );
}

/* ------------------------------------------------------------------ */
/* Accent preset picker                                                */
/* ------------------------------------------------------------------ */

export function AccentPicker({
  value,
  onPick,
}: { value?: string; onPick?: (id: string) => void } = {}) {
  const appearance = useAppearance();
  const accentId = value ?? appearance.accentId;
  const setAccentId = (id: string) => (onPick ? onPick(id) : appearance.setAccentId(id));

  return (
    <Popover
      label="Theme colour"
      width={248}
      trigger={() => <Palette className="size-[18px] sm:size-5" strokeWidth={2} />}
    >
      <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        Theme
      </p>
      <div className="grid grid-cols-4 gap-2">
        {ACCENT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            title={preset.label}
            onClick={() => setAccentId(preset.id)}
            className={`relative flex aspect-square items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-all ${
              accentId === preset.id ? 'ring-2 ring-foreground/70' : 'hover:scale-105'
            }`}
            style={{ background: preset.swatch }}
            aria-label={preset.label}
          >
            {accentId === preset.id ? <Check className="size-4 text-white drop-shadow" strokeWidth={3} /> : null}
          </button>
        ))}
      </div>
      <p className="px-1 pt-2.5 text-[11px] text-muted">
        {ACCENT_PRESETS.find((p) => p.id === accentId)?.label ?? 'Default'}
      </p>
    </Popover>
  );
}

/* ------------------------------------------------------------------ */
/* Sound toggle                                                        */
/* ------------------------------------------------------------------ */

export function SoundToggle() {
  const { soundEnabled, setSoundEnabled } = useAppearance();
  return (
    <button
      type="button"
      aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
      aria-pressed={soundEnabled}
      onClick={() => {
        if (soundEnabled) {
          playSfx('toggleOff', true);
          setSoundEnabled(false);
        } else {
          setSoundEnabled(true);
          window.setTimeout(() => playSfx('success', true), 30);
        }
      }}
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-surface hover:text-foreground sm:size-9"
    >
      {soundEnabled ? (
        <Volume2 className="size-[18px] sm:size-5" />
      ) : (
        <VolumeX className="size-[18px] sm:size-5" />
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Small icon button                                                   */
/* ------------------------------------------------------------------ */

export function IconButton({
  label,
  onClick,
  children,
  active = false,
  className = '',
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors sm:size-9 ${
        active
          ? 'bg-accent text-accent-foreground'
          : 'text-foreground/70 hover:bg-surface hover:text-foreground'
      } ${className}`}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Bubble colour picker                                                */
/* ------------------------------------------------------------------ */

const BUBBLE_PRESETS = [
  '#2478ff',
  '#0a84ff',
  '#32d74b',
  '#ff453a',
  '#ff9f0a',
  '#bf5af2',
  '#ff375f',
  '#64d2ff',
  '#5e5ce6',
  '#30d158',
  '#ffd60a',
  '#8e8e93',
];

export function BubbleColorPicker({
  value,
  onPick,
  title = 'Bubble colour',
}: { value?: string; onPick?: (hex: string) => void; title?: string } = {}) {
  const appearance = useAppearance();
  const bubbleColor = value ?? appearance.bubbleColor;
  const setBubbleColor = (hex: string) => (onPick ? onPick(hex) : appearance.setBubbleColor(hex));
  const [custom, setCustom] = useState(bubbleColor);
  const [rgb, setRgb] = useState(() => {
    const clean = bubbleColor.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ] as [number, number, number];
  });

  const applyRgb = (next: [number, number, number]) => {
    setRgb(next);
    const hex = `#${next.map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0')).join('')}`;
    setCustom(hex);
    setBubbleColor(hex);
  };

  return (
    <Popover
      label="Bubble colour"
      width={260}
      trigger={() => (
        <span className="flex items-center gap-2">
          <span
            className="size-5 rounded-full border border-border"
            style={{ backgroundColor: bubbleColor }}
          />
          <Palette className="size-[18px]" strokeWidth={2} />
        </span>
      )}
    >
      <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        {title}
      </p>
      <div className="grid grid-cols-6 gap-2">
        {BUBBLE_PRESETS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Bubble colour ${color}`}
            onClick={() => {
              setBubbleColor(color);
              setCustom(color);
              const clean = color.replace('#', '');
              setRgb([
                parseInt(clean.slice(0, 2), 16),
                parseInt(clean.slice(2, 4), 16),
                parseInt(clean.slice(4, 6), 16),
              ]);
            }}
            className={`relative flex size-8 items-center justify-center rounded-md border transition-transform ${
              bubbleColor.toLowerCase() === color.toLowerCase()
                ? 'scale-105 border-foreground/60'
                : 'border-transparent hover:scale-105'
            }`}
            style={{ backgroundColor: color }}
          >
            {bubbleColor.toLowerCase() === color.toLowerCase() ? (
              <Check className="size-3.5 text-white drop-shadow" strokeWidth={3} />
            ) : null}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2 border-t border-border pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Custom
          </span>
          <span className="font-mono text-[11px] text-muted">{custom.toUpperCase()}</span>
        </div>
        {(
          [
            ['R', 0],
            ['G', 1],
            ['B', 2],
          ] as const
        ).map(([label, index]) => (
          <label key={label} className="flex items-center gap-2">
            <span className="w-3 text-[11px] text-muted">{label}</span>
            <input
              type="range"
              min={0}
              max={255}
              value={rgb[index]}
              onChange={(event) => {
                const next = [...rgb] as [number, number, number];
                next[index] = Number(event.target.value);
                applyRgb(next);
              }}
              className="h-1.5 flex-1 accent-[var(--accent)]"
            />
            <input
              type="number"
              min={0}
              max={255}
              value={rgb[index]}
              onChange={(event) => {
                const next = [...rgb] as [number, number, number];
                next[index] = Number(event.target.value) || 0;
                applyRgb(next);
              }}
              className="h-7 w-12 rounded-md border border-border bg-background px-1.5 text-[11px] tabular-nums outline-none focus:border-accent"
            />
          </label>
        ))}
        <button
          type="button"
          onClick={() => {
            setBubbleColor('#2478ff');
            setCustom('#2478ff');
            setRgb([36, 120, 255]);
          }}
          className="w-full rounded-md border border-border py-1.5 text-[11.5px] text-muted hover:bg-surface hover:text-foreground"
        >
          Reset to default blue
        </button>
      </div>
    </Popover>
  );
}
