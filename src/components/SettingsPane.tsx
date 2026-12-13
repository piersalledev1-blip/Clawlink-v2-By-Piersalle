import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  HardDrive,
  QrCode,
  Zap,
  Moon,
  Sun,
  ChevronRight,
  Download,
  Copy,
  RefreshCw,
  FileText,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  User,
  Camera,
  ImagePlus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type {
  AiCapabilities,
  AwayModeConfig,
  BubbleColorId,
  Chat,
  ChatThemeSettings,
  KeywordRule,
  ReplyStyle,
  ScheduledMessage,
  UserProfile,
  VaultNoteGrouping,
  VaultSyncConfig,
  WallpaperPresetId,
} from '../types';
import { THEME_WALLPAPERS } from '../data/seedData';
import {
  buildChatMarkdown,
  buildDailyDigestMarkdown,
  sanitizeFileSlug,
} from '../utils/vaultMarkdown';
import { Avatar } from './Avatar';

export type SettingsSection =
  | 'root'
  | 'profile'
  | 'agent'
  | 'storage_obsidian'
  | 'pairing'
  | 'automation'
  | 'appearance';

interface SettingsPaneProps {
  onClose: () => void;
  initialSection?: SettingsSection;
  chats: Chat[];
  userProfile: UserProfile;
  onUpdateUserProfile: (patch: Partial<UserProfile>) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  themeSettings: ChatThemeSettings;
  onUpdateThemeSettings: (patch: Partial<ChatThemeSettings>) => void;
  onApplyDefaultWallpaperEverywhere: (wallpaper: WallpaperPresetId, customUrl?: string) => void;
  capabilities: AiCapabilities;
  onToggleCapability: (key: keyof AiCapabilities) => void;
  replyStyle: ReplyStyle;
  onChangeReplyStyle: (style: ReplyStyle) => void;
  customPersona: string;
  onChangeCustomPersona: (val: string) => void;
  vaultConfig: VaultSyncConfig;
  onUpdateVaultConfig: (patch: Partial<VaultSyncConfig>) => void;
  awayMode: AwayModeConfig;
  onUpdateAwayMode: (patch: Partial<AwayModeConfig>) => void;
  rules: KeywordRule[];
  onAddRule: (rule: Omit<KeywordRule, 'id'>) => void;
  onToggleRule: (id: string) => void;
  onDeleteRule: (id: string) => void;
  scheduled: ScheduledMessage[];
  onAddScheduled: (item: Omit<ScheduledMessage, 'id' | 'status'>) => void;
  onDispatchScheduled: (id: string) => void;
  onDeleteScheduled: (id: string) => void;
  waConnected: boolean;
  onToggleWaConnected: () => void;
  onResetWorkspace: () => void;
  onNotify: (msg: string) => void;
}

const BUBBLE_OPTIONS: Array<{ id: BubbleColorId; label: string; color: string }> = [
  { id: 'emerald', label: 'Classic Green', color: '#005c4b' },
  { id: 'teal', label: 'Ocean Teal', color: '#0d7a67' },
  { id: 'gold', label: 'Warm Amber', color: '#7a6000' },
];

export const SettingsPane: React.FC<SettingsPaneProps> = ({
  onClose,
  initialSection = 'root',
  chats,
  userProfile,
  onUpdateUserProfile,
  darkMode,
  onToggleTheme,
  themeSettings,
  onUpdateThemeSettings,
  onApplyDefaultWallpaperEverywhere,
  capabilities,
  onToggleCapability,
  replyStyle,
  onChangeReplyStyle,
  customPersona,
  onChangeCustomPersona,
  vaultConfig,
  onUpdateVaultConfig,
  awayMode,
  onUpdateAwayMode,
  rules,
  onAddRule,
  onToggleRule,
  onDeleteRule,
  scheduled,
  onAddScheduled,
  onDispatchScheduled,
  onDeleteScheduled,
  waConnected,
  onToggleWaConnected,
  onResetWorkspace,
  onNotify,
}) => {
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [pairingMode, setPairingMode] = useState<'qr' | 'code'>('qr');
  const [previewTarget, setPreviewTarget] = useState<string>('digest');
  const [syncing, setSyncing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [aiStatusText, setAiStatusText] = useState<string | null>(null);
  const [testingAi, setTestingAi] = useState(false);

  // Profile local draft state
  const [profileName, setProfileName] = useState(userProfile.name);
  const [profileAbout, setProfileAbout] = useState(userProfile.about);
  const [profilePhone, setProfilePhone] = useState(userProfile.phone);

  // Rules & schedule inputs
  const [kwText, setKwText] = useState('');
  const [kwResp, setKwResp] = useState('');
  const [schedChatId, setSchedChatId] = useState(chats[0]?.id || '');
  const [schedText, setSchedText] = useState('');
  const [schedWhen, setSchedWhen] = useState('Today · 5:00 PM');

  const profilePhotoRef = useRef<HTMLInputElement | null>(null);
  const wallpaperFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setProfileName(userProfile.name);
    setProfileAbout(userProfile.about);
    setProfilePhone(userProfile.phone);
  }, [userProfile]);

  const totalMessagesSaved = useMemo(
    () => chats.reduce((acc, c) => acc + c.messages.filter((m) => !m.deleted).length, 0),
    [chats]
  );

  const previewMarkdown = useMemo(() => {
    if (previewTarget === 'digest') {
      return buildDailyDigestMarkdown(chats, vaultConfig);
    }
    const found = chats.find((c) => c.id === previewTarget) || chats[0];
    return found ? buildChatMarkdown(found, vaultConfig) : '';
  }, [chats, previewTarget, vaultConfig]);

  const previewFilename = useMemo(() => {
    if (previewTarget === 'digest') return '2026-12-12-Daily-Digest.md';
    const found = chats.find((c) => c.id === previewTarget);
    return found ? `${sanitizeFileSlug(found.name)}-2026-12-12.md` : 'chat.md';
  }, [chats, previewTarget]);

  const downloadMd = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Saved ${filename}`);
  };

  const triggerObsidianSync = () => {
    setSyncing(true);
    setTimeout(() => {
      const stamp = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      onUpdateVaultConfig({ lastSyncedAt: `Today, ${stamp}` });
      setSyncing(false);
      onNotify(`Synced ${totalMessagesSaved} messages to Obsidian (${vaultConfig.vaultName})`);
    }, 550);
  };

  const handleUploadProfilePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateUserProfile({ avatarUrl: String(reader.result || '') });
      onNotify('Profile photo updated');
    };
    reader.readAsDataURL(file);
  };

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      onApplyDefaultWallpaperEverywhere('custom', url);
      onNotify('Custom chat wallpaper applied');
    };
    reader.readAsDataURL(file);
  };

  const handleTestAiConnection = async () => {
    setTestingAi(true);
    setAiStatusText(null);
    try {
      const res = await fetch('/api/health');
      const data = (await res.json()) as { ok?: boolean; model?: string };
      if (!res.ok || !data.ok) throw new Error('Service offline');
      setAiStatusText(`Connected · Model ready (${data.model || 'Gemini'})`);
    } catch {
      setAiStatusText('Unable to reach server API. Ensure dev server is running.');
    } finally {
      setTestingAi(false);
    }
  };

  const sectionTitle: Record<SettingsSection, string> = {
    root: 'Settings',
    profile: 'Profile & Account',
    agent: 'AI Agent & Boundaries',
    storage_obsidian: 'Storage & Obsidian Sync',
    pairing: 'Linked Devices',
    automation: 'Away Mode, Rules & Schedule',
    appearance: 'Chats & Themes',
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#0B1014] text-[#111b21] dark:text-white overflow-hidden">
      <header className="h-[60px] px-2 flex items-center gap-2 bg-[#f0f2f5] dark:bg-[#0B1014] border-b border-slate-200/60 dark:border-[#2A2A2A] shrink-0">
        <button
          type="button"
          onClick={() => {
            if (section === 'root') onClose();
            else setSection('root');
          }}
          aria-label="Back"
          className="w-11 h-11 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-[19px] font-semibold wa-title-glow">
          {sectionTitle[section]}
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto overflow-x-hidden claw-scroll pb-12">
        {section === 'root' && (
          <div>
            {/* Profile Row */}
            <div className="px-4 py-4 flex items-center gap-4 border-b border-slate-200 dark:border-[#2A2A2A]">
              <button
                type="button"
                onClick={() => setSection('profile')}
                className="flex items-center gap-4 flex-1 min-w-0 text-left"
              >
                <Avatar
                  src={userProfile.avatarUrl}
                  name={userProfile.name}
                  size="lg"
                  bgColor="#008069"
                  className="!w-16 !h-16"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[18px] font-semibold truncate">{userProfile.name}</div>
                  <div className="text-[13.5px] text-slate-500 dark:text-[#8696a0] truncate">
                    {userProfile.about}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setSection('pairing')}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#25d366] hover:bg-white/5"
                title="QR pairing"
              >
                <QrCode className="w-5 h-5" />
              </button>
            </div>

            {/* Settings Rows */}
            <div className="divide-y divide-slate-100 dark:divide-[#2A2A2A]/70">
              {[
                {
                  id: 'profile' as const,
                  Icon: User,
                  title: 'Account & Profile',
                  sub: `${userProfile.phone} · Photo & status bio`,
                },
                {
                  id: 'appearance' as const,
                  Icon: darkMode ? Moon : Sun,
                  title: 'Chats & Themes',
                  sub: `Wallpaper: ${
                    themeSettings.wallpaper === 'custom'
                      ? 'Custom Upload'
                      : THEME_WALLPAPERS[themeSettings.wallpaper].name
                  } · Bubble & font size`,
                },
                {
                  id: 'storage_obsidian' as const,
                  Icon: HardDrive,
                  title: 'Storage & Obsidian Sync',
                  sub: `${
                    vaultConfig.localPhoneArchive ? 'Keeping messages on phone' : 'Phone archive paused'
                  } · ${
                    vaultConfig.obsidianEnabled
                      ? `Obsidian (${vaultConfig.vaultName})`
                      : 'Obsidian off'
                  }`,
                },
                {
                  id: 'agent' as const,
                  Icon: Bot,
                  title: 'AI Agent & Boundaries',
                  sub: `${capabilities.globalAutoReply ? 'Auto-reply On' : 'Manual only'} · Tone: ${replyStyle}`,
                },
                {
                  id: 'automation' as const,
                  Icon: Zap,
                  title: 'Away Mode, Rules & Schedule',
                  sub: `${awayMode.enabled ? 'Away active' : 'Away off'} · ${
                    rules.filter((r) => r.enabled).length
                  } rules · ${scheduled.filter((s) => s.status === 'queued').length} queued`,
                },
                {
                  id: 'pairing' as const,
                  Icon: QrCode,
                  title: 'Linked Devices',
                  sub: waConnected ? 'WhatsApp linked · Primary session' : 'Pairing required',
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className="w-full px-5 py-4 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#1F1F1F] active:bg-[#2A2A2A] transition-colors"
                >
                  <item.Icon className="w-5 h-5 text-[#8696a0] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-medium">{item.title}</div>
                    <div className="text-[13px] text-slate-500 dark:text-[#8696a0] truncate mt-0.5">
                      {item.sub}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8696a0] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PROFILE & ACCOUNT */}
        {section === 'profile' && (
          <div className="p-4 max-w-2xl mx-auto space-y-4">
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-5 flex flex-col items-center gap-3">
              <div className="relative">
                <Avatar
                  src={userProfile.avatarUrl}
                  name={userProfile.name}
                  size="xl"
                  bgColor="#008069"
                />
                <button
                  type="button"
                  onClick={() => profilePhotoRef.current?.click()}
                  className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shadow-lg"
                  title="Upload profile photo"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={profilePhotoRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadProfilePhoto}
                  className="hidden"
                />
              </div>
              {userProfile.avatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateUserProfile({ avatarUrl: undefined });
                    onNotify('Removed profile photo (showing default icon)');
                  }}
                  className="text-xs text-[#f15c6d] hover:underline"
                >
                  Remove photo
                </button>
              )}
            </div>

            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <div>
                <label className="text-xs text-[#8696a0] block mb-1">Display Name</label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-white dark:bg-[#20272B] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-[#8696a0] block mb-1">About</label>
                <input
                  type="text"
                  value={profileAbout}
                  onChange={(e) => setProfileAbout(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-white dark:bg-[#20272B] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-[#8696a0] block mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl text-sm bg-white dark:bg-[#20272B] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateUserProfile({
                    name: profileName.trim() || 'Claw-link Business',
                    about: profileAbout.trim() || 'Available',
                    phone: profilePhone.trim() || '+1 (415) 555-0142',
                  });
                  onNotify('Profile saved');
                }}
                className="w-full py-2.5 rounded-full bg-[#25d366] text-[#0b141a] text-sm font-semibold"
              >
                Save Profile
              </button>
            </div>
          </div>
        )}

        {/* CHATS & THEMES */}
        {section === 'appearance' && (
          <div className="p-4 max-w-2xl mx-auto space-y-4">
            {/* Wallpaper Gallery */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Default Chat Wallpaper</div>
                  <div className="text-xs text-[#8696a0]">
                    Always uses the classic default doodle theme unless changed
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                {(['default', 'theme-1', 'theme-2'] as const).map((presetKey) => {
                  const item = THEME_WALLPAPERS[presetKey];
                  const active = themeSettings.wallpaper === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => {
                        onApplyDefaultWallpaperEverywhere(presetKey);
                        onNotify(`Default wallpaper set to ${item.name}`);
                      }}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div
                        className={`w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#0b141a] border-2 transition-all ${
                          active ? 'border-[#25d366]' : 'border-[#2a3942]'
                        }`}
                      >
                        <img
                          src={item.url}
                          alt={item.name}
                          className={`w-full h-full object-cover ${
                            presetKey === 'default' ? 'opacity-65' : ''
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[11.5px] ${
                          active ? 'text-[#25d366] font-semibold' : 'text-[#aebac1]'
                        }`}
                      >
                        {item.name}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => wallpaperFileRef.current?.click()}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div
                    className={`w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#202c33] border-2 border-dashed flex flex-col items-center justify-center gap-1 ${
                      themeSettings.wallpaper === 'custom'
                        ? 'border-[#25d366]'
                        : 'border-[#3b4a54]'
                    }`}
                  >
                    {themeSettings.customWallpaperUrl ? (
                      <img
                        src={themeSettings.customWallpaperUrl}
                        alt="Custom wallpaper"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <ImagePlus className="w-5 h-5 text-[#25d366]" />
                        <span className="text-[10.5px] text-[#aebac1]">Upload</span>
                      </>
                    )}
                  </div>
                  <span className="text-[11.5px] text-[#aebac1]">Custom</span>
                </button>
                <input
                  ref={wallpaperFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadWallpaper}
                  className="hidden"
                />
              </div>
            </div>

            {/* Outgoing Bubble Color */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-2.5">
              <div className="text-sm font-semibold">Chat Bubble Color</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {BUBBLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateThemeSettings({ bubbleColor: opt.id })}
                    className={`py-2.5 px-3 rounded-xl text-xs font-medium flex items-center gap-2 border transition-colors ${
                      themeSettings.bubbleColor === opt.id
                        ? 'border-[#25d366] bg-[#202c33] text-white'
                        : 'border-transparent bg-white dark:bg-[#2a3942]/60 text-slate-700 dark:text-[#c0cdd4]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size & Enter to Send */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] divide-y divide-slate-200 dark:divide-[#2A2A2A]">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="text-sm font-semibold">Font Size</div>
                  <div className="text-xs text-[#8696a0]">Message bubble text size</div>
                </div>
                <div className="flex gap-1.5">
                  {(['small', 'medium', 'large'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onUpdateThemeSettings({ fontSize: sz })}
                      className={`px-3 py-1.5 rounded-lg text-xs capitalize font-medium ${
                        themeSettings.fontSize === sz
                          ? 'bg-[#25d366] text-[#0b141a]'
                          : 'bg-white dark:bg-[#20272B] text-slate-700 dark:text-[#c0cdd4]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <label className="p-4 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-semibold">Enter key sends message</div>
                  <div className="text-xs text-[#8696a0]">Press Shift + Enter for new line</div>
                </div>
                <input
                  type="checkbox"
                  checked={themeSettings.enterToSend}
                  onChange={() =>
                    onUpdateThemeSettings({ enterToSend: !themeSettings.enterToSend })
                  }
                  className="accent-[#25d366] w-4 h-4"
                />
              </label>

              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">App Appearance</div>
                  <div className="text-xs text-[#8696a0]">
                    {darkMode ? 'Dark (WhatsApp Business)' : 'Light'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="px-4 py-2 rounded-full bg-[#25d366] text-[#0b141a] text-xs font-semibold"
                >
                  Switch to {darkMode ? 'Light' : 'Dark'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STORAGE & OBSIDIAN SYNC */}
        {section === 'storage_obsidian' && (
          <div className="p-4 max-w-2xl mx-auto space-y-4">
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[15.5px] font-semibold">Keep messages on phone</div>
                  <p className="text-xs text-slate-500 dark:text-[#8696a0] mt-0.5">
                    Store normalized messages &amp; SHA-256 deduplicated media locally on your device in ThreadVault Markdown format.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={vaultConfig.localPhoneArchive}
                  onChange={() => {
                    onUpdateVaultConfig({ localPhoneArchive: !vaultConfig.localPhoneArchive });
                    onNotify(
                      !vaultConfig.localPhoneArchive
                        ? 'Local phone message archiving enabled'
                        : 'Local phone archiving paused'
                    );
                  }}
                  className="accent-[#25d366] w-5 h-5 shrink-0"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-[#25d366]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{totalMessagesSaved} messages stored locally on device</span>
              </div>
            </div>

            {/* Obsidian Sync Configuration */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[15.5px] font-semibold">Sync with Obsidian</div>
                  <p className="text-xs text-slate-500 dark:text-[#8696a0] mt-0.5">
                    Archive daily chat logs, summaries &amp; vision notes to your Obsidian vault.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={vaultConfig.obsidianEnabled}
                  onChange={() =>
                    onUpdateVaultConfig({ obsidianEnabled: !vaultConfig.obsidianEnabled })
                  }
                  className="accent-[#25d366] w-5 h-5 shrink-0"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <div>
                  <label className="text-xs text-[#8696a0] block mb-1">Obsidian Vault Folder</label>
                  <input
                    type="text"
                    value={vaultConfig.vaultName}
                    onChange={(e) => onUpdateVaultConfig({ vaultName: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl text-sm bg-white dark:bg-[#20272B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8696a0] block mb-1">Markdown Note Grouping</label>
                  <select
                    value={vaultConfig.noteGrouping}
                    onChange={(e) =>
                      onUpdateVaultConfig({ noteGrouping: e.target.value as VaultNoteGrouping })
                    }
                    className="w-full h-10 px-3 rounded-xl text-sm bg-white dark:bg-[#20272B] focus:outline-none"
                  >
                    <option value="per_chat_daily">One note per chat per day</option>
                    <option value="single_daily_digest">Single daily digest note</option>
                    <option value="per_chat_continuous">Continuous per-chat log</option>
                  </select>
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-[#2A2A2A] pt-1">
                {[
                  ['includeFrontmatter', 'Include YAML frontmatter'],
                  ['includeVisionNotes', 'Embed Gemini Vision media descriptions'],
                  ['capturePersonal', 'Archive direct messages'],
                  ['captureGroups', 'Archive group chats'],
                  ['notionEnabled', 'Also mirror to Notion database'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="py-2.5 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(vaultConfig[key as keyof VaultSyncConfig])}
                      onChange={() =>
                        onUpdateVaultConfig({
                          [key]: !vaultConfig[key as keyof VaultSyncConfig],
                        })
                      }
                      className="accent-[#25d366] w-4 h-4"
                    />
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#8696a0]">
                  Last synced: {vaultConfig.lastSyncedAt || 'Never'}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={triggerObsidianSync}
                    className="px-4 py-2 rounded-full bg-[#25d366] text-[#0b141a] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing…' : 'Sync now'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadMd(
                        buildDailyDigestMarkdown(chats, vaultConfig),
                        `${sanitizeFileSlug(vaultConfig.vaultName)}-2026-12-12.md`
                      )
                    }
                    className="px-4 py-2 rounded-full bg-[#202c33] text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export .md
                  </button>
                </div>
              </div>
            </div>

            {/* Live Markdown Log Preview */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-[#2a3942] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#25d366] shrink-0" />
                  <select
                    value={previewTarget}
                    onChange={(e) => setPreviewTarget(e.target.value)}
                    className="bg-transparent text-xs font-mono focus:outline-none truncate"
                  >
                    <option value="digest" className="bg-[#1f2c33]">
                      2026-12-12-Daily-Digest.md
                    </option>
                    {chats.map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#1f2c33]">
                        {sanitizeFileSlug(c.name)}-2026-12-12.md
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(previewMarkdown);
                      onNotify('Copied Markdown note');
                    }}
                    className="p-2 rounded-full hover:bg-white/10 text-[#8696a0] hover:text-white"
                    title="Copy Markdown"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadMd(previewMarkdown, previewFilename)}
                    className="p-2 rounded-full hover:bg-white/10 text-[#25d366]"
                    title="Download note"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <pre className="p-4 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap break-words max-h-64 overflow-y-auto overflow-x-auto claw-scroll text-slate-700 dark:text-[#c0cdd4]">
                {previewMarkdown}
              </pre>
            </div>

            {/* Reset Workspace Data */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Reset Local Data</div>
                <div className="text-xs text-[#8696a0]">
                  Restore default chats, channels, and settings
                </div>
              </div>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#f15c6d] text-white text-xs font-semibold"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-full bg-[#2a3942] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3.5 py-2 rounded-full bg-[#202c33] text-[#f15c6d] text-xs font-semibold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>
        )}

        {/* AI AGENT & BOUNDARIES */}
        {section === 'agent' && (
          <div className="p-4 max-w-2xl mx-auto space-y-4">
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-[15.5px] font-semibold">Master AI Auto-Reply</div>
                  <div className="text-xs text-[#8696a0]">
                    Enable Claw-link to reply automatically in chats set to AI agent mode
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={capabilities.globalAutoReply}
                  onChange={() => onToggleCapability('globalAutoReply')}
                  className="accent-[#25d366] w-5 h-5 shrink-0"
                />
              </label>

              <div className="pt-2 border-t border-slate-200 dark:border-[#2a3942] flex items-center justify-between gap-3">
                <span className="text-xs text-[#8696a0]">
                  {aiStatusText || 'Verify server AI service readiness'}
                </span>
                <button
                  type="button"
                  disabled={testingAi}
                  onClick={handleTestAiConnection}
                  className="px-3.5 py-1.5 rounded-full bg-[#202c33] text-[#25d366] text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${testingAi ? 'animate-spin' : ''}`} />
                  {testingAi ? 'Checking…' : 'Test AI'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <div className="text-sm font-semibold">Reply Style Preset</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'casual', label: 'Casual Friend' },
                    { id: 'concise', label: 'Concise' },
                    { id: 'professional', label: 'Professional' },
                    { id: 'custom', label: 'Custom' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChangeReplyStyle(p.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-medium ${
                      replyStyle === p.id
                        ? 'bg-[#25d366] text-[#0b141a]'
                        : 'bg-white dark:bg-[#20272B] text-slate-700 dark:text-[#c0cdd4]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={customPersona}
                onChange={(e) => onChangeCustomPersona(e.target.value)}
                placeholder="Optional tone guidance (e.g. Never make pricing commitments without confirming first)…"
                className="w-full p-3 rounded-xl text-xs bg-white dark:bg-[#20272B] focus:outline-none"
              />
            </div>

            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] divide-y divide-slate-200 dark:divide-[#2A2A2A]">
              {(
                [
                  ['directMessages', 'Direct messages', 'Allow AI drafting & auto-reply in 1:1 chats'],
                  ['groupChats', 'Group chats', 'Allow AI replies in group threads'],
                  ['mentionOnlyInGroups', 'Mention-only in groups', 'Only reply in groups when @mentioned'],
                  ['humanTypingDelay', 'Natural typing indicator', 'Show typing bubble briefly before AI sends'],
                  ['photosVision', 'Photos & Vision', 'Analyze incoming images with Gemini Vision'],
                  ['stickers', 'Stickers', 'Understand meme & animated stickers'],
                  ['documents', 'Documents & PDFs', 'Extract summaries from attached documents'],
                  ['voiceNotes', 'Voice notes', 'Transcribe audio messages when available'],
                ] as Array<[keyof AiCapabilities, string, string]>
              ).map(([key, title, desc]) => (
                <label key={key} className="p-4 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="text-sm font-medium">{title}</div>
                    <div className="text-xs text-slate-500 dark:text-[#8696a0]">{desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={capabilities[key]}
                    onChange={() => onToggleCapability(key)}
                    className="accent-[#25d366] w-4 h-4 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* AUTOMATION, AWAY MODE, RULES & SCHEDULE */}
        {section === 'automation' && (
          <div className="p-4 max-w-2xl mx-auto space-y-4">
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-semibold">Away Message &amp; Quiet Hours</div>
                  <div className="text-xs text-slate-500 dark:text-[#8696a0]">
                    Send instant away note and log messages locally
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={awayMode.enabled}
                  onChange={() => onUpdateAwayMode({ enabled: !awayMode.enabled })}
                  className="accent-[#25d366] w-5 h-5"
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs text-[#8696a0] block mb-1">Quiet Start</label>
                  <input
                    type="time"
                    value={awayMode.quietStart}
                    onChange={(e) => onUpdateAwayMode({ quietStart: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8696a0] block mb-1">Quiet End</label>
                  <input
                    type="time"
                    value={awayMode.quietEnd}
                    onChange={(e) => onUpdateAwayMode({ quietEnd: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
                  />
                </div>
              </div>
              <label className="flex items-center justify-between text-xs cursor-pointer py-1">
                <span className="text-[#c0cdd4]">Allow VIP contacts to bypass away message</span>
                <input
                  type="checkbox"
                  checked={awayMode.vipBypass}
                  onChange={() => onUpdateAwayMode({ vipBypass: !awayMode.vipBypass })}
                  className="accent-[#25d366] w-4 h-4"
                />
              </label>
              <textarea
                rows={2}
                value={awayMode.awayMessage}
                onChange={(e) => onUpdateAwayMode({ awayMessage: e.target.value })}
                className="w-full p-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
              />
            </div>

            {/* Keyword Rules */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <div className="text-sm font-semibold">Keyword Auto-Reply Rules</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={kwText}
                  onChange={(e) => setKwText(e.target.value)}
                  placeholder='Keyword (e.g. "price")'
                  className="flex-1 h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!kwText.trim()) return;
                    onAddRule({
                      keyword: kwText.trim(),
                      matchType: 'contains',
                      action: 'auto_reply',
                      responseText: kwResp.trim() || 'Got it — following up shortly!',
                      enabled: true,
                    });
                    setKwText('');
                    setKwResp('');
                    onNotify('Rule added');
                  }}
                  className="px-4 h-10 rounded-xl bg-[#25d366] text-[#0b141a] font-semibold text-xs"
                >
                  Add
                </button>
              </div>
              <input
                type="text"
                value={kwResp}
                onChange={(e) => setKwResp(e.target.value)}
                placeholder="Automated response…"
                className="w-full h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
              />
              <div className="divide-y divide-slate-200 dark:divide-[#2A2A2A]">
                {rules.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold">&quot;{r.keyword}&quot;</div>
                      <div className="text-xs text-[#8696a0]">{r.responseText}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleRule(r.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                          r.enabled ? 'bg-[#25d366]/20 text-[#25d366]' : 'bg-[#202c33] text-[#8696a0]'
                        }`}
                      >
                        {r.enabled ? 'On' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRule(r.id)}
                        className="p-1 text-[#8696a0] hover:text-[#f15c6d]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scheduled Outbox */}
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-4 space-y-3">
              <div className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#25d366]" />
                <span>Scheduled Outbox</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={schedChatId}
                  onChange={(e) => setSchedChatId(e.target.value)}
                  className="h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
                >
                  {chats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={schedWhen}
                  onChange={(e) => setSchedWhen(e.target.value)}
                  className="h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={schedText}
                  onChange={(e) => setSchedText(e.target.value)}
                  placeholder="Schedule message…"
                  className="flex-1 h-10 px-3 rounded-xl text-xs bg-white dark:bg-[#20272B]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const t = chats.find((c) => c.id === schedChatId);
                    if (!t || !schedText.trim()) return;
                    onAddScheduled({
                      chatId: t.id,
                      chatName: t.name,
                      text: schedText.trim(),
                      scheduledFor: schedWhen,
                    });
                    setSchedText('');
                    onNotify(`Queued for ${t.name}`);
                  }}
                  className="px-3.5 h-10 rounded-xl bg-[#25d366] text-[#0b141a] font-semibold text-xs flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Queue
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-[#2A2A2A]">
                {scheduled.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">
                        {s.chatName} · <span className="text-[#8696a0]">{s.scheduledFor}</span>
                      </div>
                      <div className="text-xs text-[#c0cdd4] truncate">{s.text}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {s.status === 'queued' ? (
                        <button
                          type="button"
                          onClick={() => onDispatchScheduled(s.id)}
                          className="px-2.5 py-1 rounded-full bg-[#25d366] text-[#0b141a] text-[11px] font-semibold"
                        >
                          Send
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#25d366]">Sent</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteScheduled(s.id)}
                        className="p-1 text-[#8696a0] hover:text-[#f15c6d]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LINKED DEVICES */}
        {section === 'pairing' && (
          <div className="p-4 max-w-2xl mx-auto space-y-4">
            <div className="rounded-2xl bg-[#f0f2f5] dark:bg-[#141A1E] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm">
                    {waConnected ? 'Connected · Primary Session' : 'Session Disconnected'}
                  </div>
                  <div className="text-xs text-[#8696a0]">
                    Link your WhatsApp mobile account via QR or 8-digit pairing code
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleWaConnected();
                    onNotify(waConnected ? 'Session disconnected' : 'Session connected');
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold ${
                    waConnected ? 'bg-[#2a3942] text-white' : 'bg-[#25d366] text-[#0b141a]'
                  }`}
                >
                  {waConnected ? 'Log out' : 'Connect'}
                </button>
              </div>

              {!waConnected && (
                <div className="pt-3 border-t border-[#2a3942] flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-32 h-32 rounded-xl bg-white p-2 flex items-center justify-center shrink-0">
                    {pairingMode === 'qr' ? (
                      <svg viewBox="0 0 21 21" className="w-full h-full text-slate-900" fill="currentColor">
                        <path d="M0 0h7v7H0V0zm1 1v5h5V1H1zm1 1h3v3H2V2zm12-2h7v7h-7V0zm1 1v5h5V1h-5zm1 1h3v3h-3V2zM0 14h7v7H0v-7zm1 1v5h5v-5H1zm1 1h3v3H2v-3zm7-14h2v2H9V2zm2 2h2v2h-2V4zm-2 2h2v2H9V6zm0 4h2v2H9v-2zm4-2h2v2h-2V8zm2 2h2v2h-2v-2zm2-2h2v2h-2V8zm-4 4h2v2h-2v-2zm4 2h2v2h-2v-2zm-8 0h2v2H9v-2zm2 2h2v2h-2v-2zm2 2h2v2h-2v-2zm4 0h2v2h-2v-2zm-6 2h2v2h-2v-2z" />
                      </svg>
                    ) : (
                      <span className="font-mono font-bold text-slate-900">CLAW-8492</span>
                    )}
                  </div>
                  <div className="space-y-2 text-xs text-[#c0cdd4]">
                    <p>Open WhatsApp → Linked Devices → Link a Device.</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPairingMode('qr')}
                        className={`px-3 py-1.5 rounded-lg ${
                          pairingMode === 'qr' ? 'bg-[#25d366] text-[#0b141a]' : 'bg-[#202c33]'
                        }`}
                      >
                        QR Code
                      </button>
                      <button
                        type="button"
                        onClick={() => setPairingMode('code')}
                        className={`px-3 py-1.5 rounded-lg ${
                          pairingMode === 'code' ? 'bg-[#25d366] text-[#0b141a]' : 'bg-[#202c33]'
                        }`}
                      >
                        8-Digit Code
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
