import React, { useRef, useState } from 'react';
import {
  Check,
  Cloud,
  FolderOpen,
  HardDrive,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Volume2,
  Play,
  Upload,
  X,
  ChevronLeft,
  AlertCircle,
} from 'lucide-react';
import type { SyncCadence, SyncSettings } from '../types';
import { CADENCE_LABEL } from '../sync/settings';
import { useSfx } from './sounds';

const CADENCES: SyncCadence[] = ['every_message', 'every_n_messages', 'every_minutes', 'daily'];
const CADENCE_VALUE_LABEL: Record<SyncCadence, string> = {
  every_message: '',
  every_n_messages: 'messages',
  every_minutes: 'minutes',
  daily: '',
};

function Section({
  icon,
  title,
  subtitle,
  enabled,
  onToggle,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  enabled: boolean;
  onToggle: (value: boolean) => void;
  children?: React.ReactNode;
}) {
  const sfx = useSfx();
  return (
    <section className="rounded-md border border-border bg-surface/50">
      <div className="flex items-center gap-3 px-3.5 py-3">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-md ${
            enabled ? 'bg-accent text-accent-foreground' : 'bg-surface-2 text-muted'
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-tight">{title}</p>
          <p className="text-[11.5px] leading-snug text-muted">{subtitle}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={`Toggle ${title}`}
          onClick={() => { sfx(enabled ? 'toggleOff' : 'toggleOn'); onToggle(!enabled); }}
          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
            enabled ? 'bg-accent' : 'bg-surface-3'
          }`}
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${
              enabled ? 'translate-x-[18px]' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      {enabled ? <div className="space-y-2.5 border-t border-border px-3.5 py-3">{children}</div> : null}
    </section>
  );
}

function CadencePicker({
  value,
  count,
  onChange,
}: {
  value: SyncCadence;
  count: number;
  onChange: (cadence: SyncCadence, count: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Sync timing</p>
      <div className="grid grid-cols-2 gap-1.5">
        {CADENCES.map((cadence) => (
          <button
            key={cadence}
            type="button"
            onClick={() => onChange(cadence, count)}
            className={`rounded-lg border px-2 py-1.5 text-[11.5px] leading-tight transition-colors ${
              value === cadence
                ? 'border-accent bg-accent-soft font-medium text-accent'
                : 'border-border text-muted hover:text-foreground'
            }`}
          >
            {CADENCE_LABEL[cadence]}
          </button>
        ))}
      </div>
      {CADENCE_VALUE_LABEL[value] ? (
        <label className="flex items-center gap-2 text-[12px]">
          <span className="text-muted">Every</span>
          <input
            type="number"
            min={1}
            value={count}
            onChange={(event) => onChange(value, Math.max(1, Number(event.target.value) || 1))}
            className="h-8 w-16 rounded-lg border border-border bg-background px-2 text-[12px] outline-none focus:border-accent"
          />
          <span className="text-muted">{CADENCE_VALUE_LABEL[value]}</span>
        </label>
      ) : null}
    </div>
  );
}

function Field({
  label,
  value,
  placeholder,
  type = 'text',
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] outline-none focus:border-accent"
      />
    </label>
  );
}

export function SettingsSheet({
  settings,
  onChange,
  onClose,
  folderName,
  onPickFolder,
  pendingCounts,
  lastAt,
  lastError,
  busy,
  onSyncNow,
  onOpenFolder,
  soundEnabled,
  onToggleSound,
  typingSoundMode,
  onTypingSoundMode,
  receiveSoundMode,
  onReceiveSoundMode,
  customTypingName,
  onUploadTypingSound,
  onPreviewTypingSound,
}: {
  settings: SyncSettings;
  onChange: (next: SyncSettings) => void;
  onClose: () => void;
  folderName: string | null;
  onPickFolder: () => void;
  pendingCounts: { obsidian: number; notion: number };
  lastAt: { local?: number; obsidian?: number; notion?: number };
  lastError?: string;
  busy: string | null;
  onSyncNow: () => void;
  onOpenFolder: () => void;
  soundEnabled?: boolean;
  onToggleSound?: (enabled: boolean) => void;
  typingSoundMode?: 'messenger' | 'imessab' | 'custom';
  onTypingSoundMode?: (mode: 'messenger' | 'imessab' | 'custom') => void;
  receiveSoundMode?: 'pop' | 'messenger' | 'synth' | 'off';
  onReceiveSoundMode?: (mode: 'pop' | 'messenger' | 'synth' | 'off') => void;
  customTypingName?: string | null;
  onUploadTypingSound?: (file: File) => void;
  onPreviewTypingSound?: () => void;
}) {
  const typingFileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'sync' | 'about'>('sync');
  const patch = (mutate: (draft: SyncSettings) => void) => {
    const draft: SyncSettings = JSON.parse(JSON.stringify(settings));
    mutate(draft);
    onChange(draft);
  };

  const time = (value?: number) => (value ? new Date(value).toLocaleString() : 'Never');

  return (
    <div className="phone-overlay z-50 flex justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="claw-fade-up flex h-full w-full flex-col overflow-hidden bg-background sm:h-[min(880px,calc(100dvh-2rem))] sm:max-w-md sm:rounded-md sm:border sm:border-border sm:shadow-2xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-border px-2 py-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
          >
            <ChevronLeft className="size-5" />
          </button>
          <h2 className="text-[16px] font-semibold">Sync &amp; settings</h2>
          <div className="ml-auto flex rounded-full bg-surface p-0.5 text-[11.5px]">
            {(['sync', 'about'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-full px-2.5 py-1 capitalize transition-colors ${
                  tab === id ? 'bg-background font-medium text-foreground shadow-sm' : 'text-muted'
                }`}
              >
                {id}
              </button>
            ))}
          </div>
        </header>

        <div className="claw-scroll flex-1 space-y-3 overflow-y-auto px-3 py-3">
          {tab === 'about' ? (
            <div className="space-y-3 px-1 py-2 text-[13px] leading-relaxed text-muted">
              <p className="text-[15px] font-semibold text-foreground">One archive, three routes.</p>
              <p>
                Every message is written to your chosen folder the moment it arrives or sends — private chats,
                groups and channels, sorted by year, month and day. Images and stickers are analysed once,
                stored with their meaning and hash, and dropped from memory afterwards so the app stays light.
              </p>
              <p>
                Obsidian and Notion receive exactly the same file content, just through a different route. If
                either is unreachable the messages wait in the queue and retry — nothing is processed twice.
              </p>
              <div className="rounded-md border border-border bg-surface/60 p-3 font-mono text-[11px] leading-relaxed text-foreground">
                Archive/
                <br />
                ├─ Private chats/&lt;Name&gt;/&lt;Year&gt;/&lt;Month&gt;/&lt;day&gt;.md
                <br />
                ├─ Groups/&lt;Name&gt;/&lt;Year&gt;/&lt;Month&gt;/&lt;day&gt;.md
                <br />
                └─ Channels/&lt;Name&gt;/&lt;Year&gt;/&lt;Month&gt;/&lt;day&gt;.md
              </div>
            </div>
          ) : (
            <>
              {lastError ? (
                <div className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-[12px] text-danger">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{lastError}</span>
                </div>
              ) : null}

              <Section
                icon={<HardDrive className="size-4" />}
                title="Local sync"
                subtitle="Automatic, private, always on device"
                enabled={settings.local.enabled}
                onToggle={(value) => patch((draft) => void (draft.local.enabled = value))}
              >
                <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2">
                  <FolderOpen className="size-4 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">
                    {folderName || 'No folder chosen yet'}
                  </span>
                  <button
                    type="button"
                    onClick={onPickFolder}
                    className="shrink-0 rounded-lg bg-accent px-2.5 py-1 text-[11.5px] font-semibold text-accent-foreground"
                  >
                    Choose
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={onSyncNow}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-1.5 text-[12px] font-medium hover:bg-surface"
                  >
                    <RefreshCw className="size-3.5" /> Sync now
                  </button>
                  <button
                    type="button"
                    onClick={onOpenFolder}
                    disabled={!folderName}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-1.5 text-[12px] font-medium hover:bg-surface disabled:opacity-40"
                  >
                    <FolderOpen className="size-3.5" /> Open folder
                  </button>
                </div>
                <p className="text-[11px] text-muted">Last local write: {time(lastAt.local)}</p>
              </Section>


              <Section
                icon={<Volume2 className="size-4" />}
                title="Sounds"
                subtitle="Typing taps and message rings"
                enabled={soundEnabled ?? true}
                onToggle={(value) => onToggleSound?.(value)}
              >
                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Typing sound (other person)
                  </p>
                  <div className="space-y-1">
                    {(
                      [
                        { id: 'messenger' as const, label: 'Messenger tap', desc: 'Single extracted tap, per keystroke' },
                        { id: 'imessab' as const, label: 'Imessab keystrokes', desc: 'Four classic keyboard clicks' },
                        { id: 'custom' as const, label: 'My own sound', desc: customTypingName || 'Upload an audio file to use as the tap' },
                      ]
                    ).map((option) => {
                      const selected = (typingSoundMode ?? 'messenger') === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onTypingSoundMode?.(option.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                            selected ? 'border-accent bg-accent-soft' : 'border-border hover:bg-surface-2'
                          }`}
                        >
                          <span className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-accent bg-accent text-accent-foreground' : 'border-border'}`}>
                            {selected ? <span className="size-1.5 rounded-full bg-current" /> : null}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[12.5px] font-medium leading-tight">{option.label}</span>
                            <span className="block truncate text-[10.5px] text-muted">{option.desc}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => typingFileRef.current?.click()}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-1.5 text-[12px] font-medium hover:bg-surface-2"
                    >
                      <Upload className="size-3.5" /> Upload my sound
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreviewTypingSound?.()}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-1.5 text-[12px] font-medium hover:bg-surface-2"
                    >
                      <Play className="size-3.5" /> Preview
                    </button>
                  </div>
                  <input
                    ref={typingFileRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.ogg,.m4a"
                    className="sr-only"
                    aria-hidden
                    tabIndex={-1}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) onUploadTypingSound?.(file);
                    }}
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Message received sound
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'pop' as const, label: 'Message pop' },
                        { id: 'messenger' as const, label: 'Messenger ping' },
                        { id: 'synth' as const, label: 'Soft synth pop' },
                        { id: 'off' as const, label: 'Off' },
                      ]
                    ).map((option) => {
                      const selected = (receiveSoundMode ?? 'pop') === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onReceiveSoundMode?.(option.id)}
                          className={`rounded-lg border px-2 py-1.5 text-[11.5px] transition-colors ${
                            selected ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-border text-muted hover:text-foreground'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Section>

              <Section
                icon={<Cloud className="size-4" />}
                title="Obsidian sync"
                subtitle="Write notes straight into your vault"
                enabled={settings.obsidian.enabled}
                onToggle={(value) => patch((draft) => void (draft.obsidian.enabled = value))}
              >
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'rest' as const, label: 'Local REST API' },
                      { id: 'paid' as const, label: 'Obsidian Sync' },
                    ]
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => patch((draft) => void (draft.obsidian.mode = option.id))}
                      className={`flex-1 rounded-lg border px-2 py-1.5 text-[11.5px] transition-colors ${
                        settings.obsidian.mode === option.id
                          ? 'border-accent bg-accent-soft font-medium text-accent'
                          : 'border-border text-muted'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {settings.obsidian.mode === 'rest' ? (
                  <>
                    <Field
                      label="Vault URL"
                      value={settings.obsidian.url}
                      placeholder="https://127.0.0.1:27124"
                      onChange={(value) => patch((draft) => void (draft.obsidian.url = value))}
                    />
                    <Field
                      label="API key"
                      value={settings.obsidian.apiKey}
                      placeholder="Bearer token from the Local REST API plugin"
                      onChange={(value) => patch((draft) => void (draft.obsidian.apiKey = value))}
                    />
                  </>
                ) : (
                  <p className="rounded-lg bg-surface-2 px-2.5 py-2 text-[11.5px] leading-snug text-muted">
                    Paid Obsidian Sync writes through the Obsidian desktop app. Enable the Local REST API
                    community plugin in your vault to let Clawlink write directly.
                  </p>
                )}

                <Field
                  label="Folder inside the vault"
                  value={settings.obsidian.folder}
                  placeholder="Clawlink"
                  onChange={(value) => patch((draft) => void (draft.obsidian.folder = value))}
                />
                <CadencePicker
                  value={settings.obsidian.cadence}
                  count={settings.obsidian.value}
                  onChange={(cadence, count) =>
                    patch((draft) => {
                      draft.obsidian.cadence = cadence;
                      draft.obsidian.value = count;
                    })
                  }
                />
                <p className="text-[11px] text-muted">
                  Waiting: {pendingCounts.obsidian} · Last: {time(lastAt.obsidian)}
                </p>
              </Section>

              <Section
                icon={<ShieldCheck className="size-4" />}
                title="Notion sync"
                subtitle="Mirror the same notes into a Notion database"
                enabled={settings.notion.enabled}
                onToggle={(value) => patch((draft) => void (draft.notion.enabled = value))}
              >
                <Field
                  label="Integration token"
                  type="password"
                  value={settings.notion.token}
                  placeholder="secret_…"
                  onChange={(value) => patch((draft) => void (draft.notion.token = value))}
                />
                <Field
                  label="Database ID"
                  value={settings.notion.databaseId}
                  placeholder="32-character database id"
                  onChange={(value) => patch((draft) => void (draft.notion.databaseId = value))}
                />
                <CadencePicker
                  value={settings.notion.cadence}
                  count={settings.notion.value}
                  onChange={(cadence, count) =>
                    patch((draft) => {
                      draft.notion.cadence = cadence;
                      draft.notion.value = count;
                    })
                  }
                />
                <p className="text-[11px] text-muted">
                  Waiting: {pendingCounts.notion} · Last: {time(lastAt.notion)}
                </p>
              </Section>

              <button
                type="button"
                onClick={onSyncNow}
                disabled={busy !== null}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-accent py-2.5 text-[13.5px] font-semibold text-accent-foreground transition-transform active:scale-[0.99] disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                {busy || 'Sync everything now'}
              </button>

              <p className="flex items-center justify-center gap-1 px-4 pb-2 text-center text-[10.5px] leading-snug text-muted">
                <Check className="size-3 shrink-0" /> Media is analysed once, then removed from memory — the
                description, mood and hash stay with the message.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
