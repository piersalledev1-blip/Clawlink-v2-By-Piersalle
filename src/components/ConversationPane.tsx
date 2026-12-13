import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  PhoneCall,
  MoreVertical,
  Smile,
  Paperclip,
  Camera,
  Mic,
  Send,
  Check,
  CheckCheck,
  ChevronsDown,
  CornerUpLeft,
  Trash2,
  Copy,
  Forward,
  X,
  Play,
  Pause,
  UserPlus,
  Sparkles,
  Palette,
  ImagePlus,
  Pencil,
  Wand2,
} from 'lucide-react';
import type {
  AiCapabilities,
  AiMode,
  AwayModeConfig,
  BubbleColorId,
  Chat,
  ChatThemeSettings,
  KeywordRule,
  Message,
  ReplyStyle,
  StickerRecord,
  VaultSyncConfig,
  WallpaperPresetId,
} from '../types';
import { THEME_WALLPAPERS } from '../data/seedData';
import { buildChatMarkdown, computeSha256, sanitizeFileSlug } from '../utils/vaultMarkdown';
import { Avatar } from './Avatar';

interface ConversationPaneProps {
  chat: Chat;
  allChats: Chat[];
  themeSettings: ChatThemeSettings;
  onBackMobile: () => void;
  onOpenContact: () => void;
  onStartCall: (name: string, kind: 'voice' | 'video', color: string, avatarUrl?: string) => void;
  onSendMessage: (
    chatId: string,
    msg: Omit<Message, 'id' | 'time' | 'timestamp'>,
    options?: { markUnread?: number }
  ) => void;
  onSetAiMode: (chatId: string, mode: AiMode) => void;
  onUpdateChatTheme: (
    chatId: string,
    wallpaper: WallpaperPresetId,
    customWallpaperUrl?: string
  ) => void;
  onUpdateGlobalTheme: (patch: Partial<ChatThemeSettings>) => void;
  onClearChat: (chatId: string) => void;
  onDeleteMessages: (chatId: string, ids: string[]) => void;
  onForwardMessages: (targetChatId: string, msgs: Message[]) => void;
  onReactMessage: (chatId: string, msgId: string, emoji: string) => void;
  onVotePoll: (chatId: string, msgId: string, optionIdx: number) => void;
  onIndexMedia: (record: Omit<StickerRecord, 'id' | 'usageCount' | 'firstSeen'>) => void;
  onOpenSettings: () => void;
  onOpenSimulate: () => void;
  replyStyle: ReplyStyle;
  customPersona: string;
  capabilities: AiCapabilities;
  awayMode: AwayModeConfig;
  keywordRules: KeywordRule[];
  vaultConfig: VaultSyncConfig;
  aiTyping: boolean;
  onNotify: (msg: string) => void;
}

const EMOJIS =
  '😀 😁 😂 🤣 😊 😍 😘 😎 🤔 😴 😭 😡 👍 👎 🙏 👏 🔥 ❤️ 💯 🎉 🎂 ☀️ 🌙 ⭐ ✅ 👀 💪 😅 🤗 🎵 📸 ✈️ 🍕 ☕ 💡 🐱 🌹 🎁 🏆'.split(
    ' '
  );

const BUBBLE_COLORS: Record<BubbleColorId, { out: string; accent: string; accentText: string; label: string }> = {
  emerald: { out: '#005c4b', accent: '#00a884', accentText: '#25d366', label: 'Classic Green' },
  teal: { out: '#0d7a67', accent: '#00bfa5', accentText: '#2ee6cf', label: 'Ocean Teal' },
  gold: { out: '#7a6000', accent: '#d4ab17', accentText: '#f2d13d', label: 'Warm Amber' },
};

export const ConversationPane: React.FC<ConversationPaneProps> = ({
  chat,
  allChats,
  themeSettings,
  onBackMobile,
  onOpenContact,
  onStartCall,
  onSendMessage,
  onSetAiMode,
  onUpdateChatTheme,
  onUpdateGlobalTheme,
  onClearChat,
  onDeleteMessages,
  onForwardMessages,
  onReactMessage,
  onVotePoll,
  onIndexMedia,
  onOpenSettings,
  onOpenSimulate,
  replyStyle,
  vaultConfig,
  aiTyping,
  onNotify,
}) => {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [aiSheetOpen, setAiSheetOpen] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [reactTarget, setReactTarget] = useState<Message | null>(null);
  const [activeMsgId, setActiveMsgId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [recording, setRecording] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [voiceProgress, setVoiceProgress] = useState(0);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [chatSummary, setChatSummary] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const themeFileRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeWallpaperId: WallpaperPresetId = chat.chatTheme || themeSettings.wallpaper || 'default';
  const customWallpaperSrc = chat.customChatWallpaperUrl || themeSettings.customWallpaperUrl;

  const wallpaperUrl =
    activeWallpaperId === 'custom' && customWallpaperSrc
      ? customWallpaperSrc
      : activeWallpaperId === 'theme-1'
      ? THEME_WALLPAPERS['theme-1'].url
      : activeWallpaperId === 'theme-2'
      ? THEME_WALLPAPERS['theme-2'].url
      : THEME_WALLPAPERS.default.url;

  const isDefaultDoodle = activeWallpaperId === 'default' || (activeWallpaperId === 'custom' && !customWallpaperSrc);
  const palette = BUBBLE_COLORS[themeSettings.bubbleColor] || BUBBLE_COLORS.emerald;
  const textSizeClass =
    themeSettings.fontSize === 'small'
      ? 'text-[13.5px]'
      : themeSettings.fontSize === 'large'
      ? 'text-[16.5px]'
      : 'text-[15px]';

  useEffect(() => {
    setSelectedIds(new Set());
    setActiveMsgId(null);
    setReplyTo(null);
    setSuggestions([]);
    setChatSummary(null);
    setPlayingVoiceId(null);
    setVoiceProgress(0);
    requestAnimationFrame(() => {
      if (feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    });
  }, [chat.id]);

  useEffect(() => {
    requestAnimationFrame(() => {
      if (feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    });
  }, [chat.messages.length, aiTyping]);

  useEffect(() => {
    if (!playingVoiceId) {
      setVoiceProgress(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVoiceProgress((p) => {
        if (p >= 100) {
          setPlayingVoiceId(null);
          return 0;
        }
        return p + 5;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [playingVoiceId]);

  const handleSendText = () => {
    if (!draft.trim()) return;
    if (chat.blocked) {
      onNotify('Contact is blocked. Unblock in Contact Info first.');
      return;
    }
    onSendMessage(chat.id, {
      from: 'out',
      day: 'TODAY',
      text: draft.trim(),
      status: 'delivered',
      replyTo: replyTo
        ? {
            id: replyTo.id,
            sender: replyTo.from === 'out' ? 'You' : replyTo.sender || chat.name,
            text: replyTo.text || '(media)',
            previewType: replyTo.media?.type === 'photo' ? 'photo' : undefined,
          }
        : undefined,
    });
    setDraft('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setReplyTo(null);
    setSuggestions([]);
    setEmojiOpen(false);
  };

  const fetchSuggestions = async () => {
    setLoadingSuggest(true);
    try {
      const res = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: chat.name,
          replyStyle,
          recentMessages: chat.messages.slice(-8).map((m) => ({
            from: m.from,
            sender: m.sender,
            text: m.media ? `${m.text} [${m.media.visionDescription}]` : m.text,
          })),
        }),
      });
      const data = (await res.json()) as { suggestions?: string[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not draft suggestions');
      setSuggestions(data.suggestions || []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Suggestion failed');
    } finally {
      setLoadingSuggest(false);
    }
  };

  const handleSummarizeChat = async () => {
    setLoadingSummary(true);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Summarize this conversation with ${chat.name} in 3 bullet points: key topics, any open questions/commitments, and suggested next step.`,
          contextSummary: chat.messages
            .slice(-15)
            .map(
              (m) =>
                `[${m.time}] ${m.from === 'out' ? 'You' : m.sender || chat.name}: ${
                  m.text
                }${m.media ? ` [Media: ${m.media.visionDescription}]` : ''}`
            )
            .join('\n'),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Summary failed');
      setChatSummary(data.reply || '');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to summarize chat');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const sha = await computeSha256(dataUrl);
      if (file.type.startsWith('image/')) {
        onNotify('Indexing image with Gemini Vision…');
        try {
          const res = await fetch('/api/ai/analyze-media', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageDataUrl: dataUrl,
              mediaType: file.name.toLowerCase().includes('sticker') ? 'sticker' : 'picture',
              detailLevel: 'concise',
            }),
          });
          const analyzed = (await res.json()) as {
            description?: string;
            meaning?: string;
            mood?: string;
            keywords?: string[];
            error?: string;
          };
          if (!res.ok) throw new Error(analyzed.error || 'Vision analysis failed');

          const isSticker = file.name.toLowerCase().includes('sticker');
          const desc = analyzed.description || file.name;
          onSendMessage(chat.id, {
            from: 'out',
            day: 'TODAY',
            text: draft.trim(),
            status: 'delivered',
            media: {
              type: isSticker ? 'sticker' : 'photo',
              url: dataUrl,
              name: file.name,
              sha256: sha,
              visionDescription: desc,
              meaning: analyzed.meaning,
              mood: analyzed.mood,
              keywords: analyzed.keywords || ['photo'],
            },
          });
          onIndexMedia({
            sha256: sha,
            url: dataUrl,
            name: file.name,
            mediaType: isSticker ? 'sticker' : 'photo',
            meaning: analyzed.meaning || 'Shared image',
            description: desc,
            mood: analyzed.mood || 'Neutral',
            keywords: analyzed.keywords || ['photo'],
            lastSender: 'You',
          });
          setDraft('');
        } catch (err) {
          onNotify(err instanceof Error ? err.message : 'Vision failed');
        }
      } else {
        onSendMessage(chat.id, {
          from: 'out',
          day: 'TODAY',
          text: file.name,
          status: 'delivered',
          media: {
            type: 'document',
            name: file.name,
            fileSizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
            sha256: sha,
            visionDescription: `Document "${file.name}"`,
            keywords: ['document', file.name.toLowerCase()],
          },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadCustomWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      onUpdateChatTheme(chat.id, 'custom', dataUrl);
      setThemePickerOpen(false);
      onNotify('Custom chat wallpaper applied');
    };
    reader.readAsDataURL(file);
  };

  const handleExport = () => {
    const md = buildChatMarkdown(chat, vaultConfig);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFileSlug(chat.name)}-chat.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Chat exported to Markdown.');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  let lastDay = '';
  let prevSpeaker = '';

  return (
    <div className="relative h-full flex flex-col bg-[#0B1014] text-[#e9edef] overflow-hidden">
      {/* Chat AppBar */}
      <header className="h-[60px] px-2 flex items-center gap-1 bg-[#0B1014] border-b border-[#1B2226] z-30 shrink-0">
        {selectedIds.size > 0 ? (
          <div className="flex items-center gap-1 w-full px-1">
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-lg font-semibold tabular-nums ml-2">{selectedIds.size}</span>
            <span className="flex-1" />
            {selectedIds.size === 1 && (
              <button
                type="button"
                onClick={() => {
                  const id = Array.from(selectedIds)[0];
                  const m = chat.messages.find((x) => x.id === id);
                  if (m) setReplyTo(m);
                  setSelectedIds(new Set());
                }}
                aria-label="Reply"
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10"
              >
                <CornerUpLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onDeleteMessages(chat.id, Array.from(selectedIds));
                setSelectedIds(new Set());
                onNotify('Deleted selected message(s).');
              }}
              aria-label="Delete"
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const txt = chat.messages
                  .filter((m) => selectedIds.has(m.id))
                  .map((m) => m.text)
                  .filter(Boolean)
                  .join('\n');
                navigator.clipboard?.writeText(txt);
                setSelectedIds(new Set());
                onNotify('Copied to clipboard.');
              }}
              aria-label="Copy"
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <Copy className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setForwardOpen(true)}
              aria-label="Forward"
              className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <Forward className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back"
              className="md:hidden w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-95 transition-transform shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenContact}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left py-1 px-1.5 rounded-xl hover:bg-white/[0.04] transition-colors"
            >
              <Avatar
                src={chat.avatarUrl}
                name={chat.name}
                isGroup={chat.isGroup}
                size="sm"
                bgColor={chat.avatarColor}
              />
              <div className="min-w-0">
                <div className="text-[16px] font-semibold truncate wa-title-glow">{chat.name}</div>
                <div className="text-[12px] text-[#8696a0] truncate">
                  {aiTyping ? (
                    <span className="text-[#25d366] font-medium">typing…</span>
                  ) : chat.isBusiness ? (
                    `Business Account · ${chat.aiMode}`
                  ) : chat.isGroup ? (
                    chat.membersLabel || 'Group chat'
                  ) : (
                    `online · ${chat.aiMode}`
                  )}
                </div>
              </div>
            </button>

            <div className="flex items-center shrink-0 relative">
              <button
                type="button"
                onClick={handleSummarizeChat}
                disabled={loadingSummary}
                title="Summarize chat with Gemini AI"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#d6dde3] hover:bg-white/10 transition-colors"
              >
                <Sparkles className={`w-5 h-5 ${loadingSummary ? 'animate-pulse text-[#25d366]' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onOpenContact}
                title="Contact & AI permissions"
                className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-[#d6dde3] hover:bg-white/10 transition-colors"
              >
                <UserPlus className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onStartCall(chat.name, 'voice', chat.avatarColor, chat.avatarUrl)}
                title="Voice call"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#d6dde3] hover:bg-white/10 transition-colors"
              >
                <PhoneCall className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                title="More options"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#d6dde3] hover:bg-white/10 transition-colors"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-1 top-12 z-50 w-60 rounded-2xl bg-[#1f2c33] shadow-2xl border border-[#2a3942] py-2 text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenContact();
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-[#2a3942] transition-colors"
                    >
                      View contact
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSimulate();
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-[#2a3942] transition-colors"
                    >
                      Simulate incoming message
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setThemePickerOpen(true);
                      }}
                      className="w-full px-5 py-3 text-left flex items-center justify-between hover:bg-[#2a3942] transition-colors"
                    >
                      <span>Chat theme</span>
                      <Palette className="w-4 h-4 text-[#00a884]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        handleExport();
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-[#2a3942] transition-colors"
                    >
                      Export chat (.md)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-[#2a3942] transition-colors"
                    >
                      Storage &amp; Obsidian settings
                    </button>
                    <div className="h-px bg-[#2a3942] my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onClearChat(chat.id);
                      }}
                      className="w-full px-5 py-3 text-left text-[#f15c6d] hover:bg-[#2a3942] transition-colors"
                    >
                      Clear chat
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </header>

      {/* Authentic WhatsApp Business Wallpaper Backdrop */}
      <div className="absolute inset-0 top-[60px] pointer-events-none z-0 bg-[#0B1014] overflow-hidden">
        {isDefaultDoodle ? (
          <div
            className="w-full h-full opacity-[0.22]"
            style={{
              backgroundImage: `url(${wallpaperUrl})`,
              backgroundSize: '390px auto',
              backgroundRepeat: 'repeat',
              backgroundPosition: 'center',
            }}
          />
        ) : (
          <>
            <img
              src={wallpaperUrl}
              alt="Chat theme wallpaper"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-[#0B1014]/45" />
          </>
        )}
      </div>

      {/* Inline AI Summary Banner */}
      {chatSummary && (
        <div className="relative z-20 mx-4 mt-3 p-3.5 rounded-2xl bg-[#182229]/95 backdrop-blur-md border border-[#2a3942] text-xs leading-relaxed text-[#e9edef] shadow-xl">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-semibold text-[#25d366]">Gemini Conversation Summary</span>
            <button type="button" onClick={() => setChatSummary(null)} className="text-[#8696a0] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="whitespace-pre-wrap">{chatSummary}</div>
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={feedRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setShowScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 140);
        }}
        className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden claw-scroll px-3 sm:px-4 md:px-7 py-3 space-y-1"
      >
        <div className="flex justify-center my-2">
          {chat.isBusiness ? (
            <div className="bg-[#182229]/95 text-[#25d366] text-[12.5px] leading-snug text-center rounded-xl px-4 py-2 max-w-[340px] shadow-sm">
              Business messaging active · Permission: {chat.permission}. Claw-link archives permitted chats locally.
            </div>
          ) : (
            <div className="bg-[#182229]/95 text-[#ffd279] text-[12px] leading-snug text-center rounded-xl px-4 py-2 max-w-[340px] shadow-sm">
              🔒 Messages are stored locally · AI mode: <strong>{chat.aiMode}</strong> ({chat.permission})
            </div>
          )}
        </div>

        {chat.messages.map((m) => {
          const day = m.day || 'TODAY';
          const showDay = day !== lastDay;
          if (showDay) {
            lastDay = day;
            prevSpeaker = '';
          }
          const speakerKey = m.from + (m.sender || '');
          const isGroupStart = prevSpeaker !== speakerKey;
          prevSpeaker = speakerKey;

          const isOut = m.from === 'out';
          const isSelected = selectedIds.has(m.id);
          const isPlaying = playingVoiceId === m.id;

          return (
            <React.Fragment key={m.id}>
              {showDay && (
                <div className="flex justify-center my-3">
                  <span className="bg-[#182229]/95 text-[#8696a0] text-[11.5px] font-semibold px-3 py-1 rounded-lg shadow-sm">
                    {day}
                  </span>
                </div>
              )}

              <div
                className={`flex ${isOut ? 'justify-end' : 'justify-start'} ${
                  isGroupStart ? 'mt-2.5' : 'mt-0.5'
                } group relative`}
              >
                <div
                  onClick={() => {
                    if (selectedIds.size > 0) {
                      toggleSelect(m.id);
                    } else if (!m.deleted) {
                      setActiveMsgId((cur) => (cur === m.id ? null : m.id));
                    }
                  }}
                  onDoubleClick={() => {
                    if (!m.deleted) setReactTarget(m);
                  }}
                  className={`relative max-w-[84%] md:max-w-[65%] rounded-xl px-3 py-2 ${textSizeClass} leading-[1.36] shadow-sm cursor-pointer transition-all ${
                    m.media?.type === 'sticker' && !m.text
                      ? 'bg-transparent shadow-none p-0'
                      : isOut
                      ? 'wa-bubble-out text-[#e9edef]'
                      : 'wa-bubble-in bg-[#20262A] text-[#e9edef]'
                  } ${isSelected ? 'ring-2 ring-[#25d366]' : ''}`}
                  style={
                    m.media?.type === 'sticker' && !m.text
                      ? undefined
                      : isOut
                      ? { backgroundColor: palette.out }
                      : undefined
                  }
                >
                  {chat.isGroup && !isOut && m.sender && isGroupStart && m.media?.type !== 'sticker' && (
                    <div className="text-[13px] font-semibold mb-0.5 text-[#53bdeb]">
                      {m.sender}
                    </div>
                  )}

                  {m.replyTo && !m.deleted && (
                    <div
                      className="rounded-lg px-2.5 py-1.5 mb-1.5 text-[13px] flex items-center gap-2 bg-black/25"
                      style={{ borderLeft: `4px solid ${isOut ? '#fff' : palette.accent}` }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold" style={{ color: isOut ? '#fff' : palette.accentText }}>
                          {m.replyTo.sender}
                        </div>
                        <div className="truncate opacity-80">{m.replyTo.text}</div>
                      </div>
                    </div>
                  )}

                  {m.deleted ? (
                    <span className="italic text-[#aebac1] text-sm">⊘ You deleted this message</span>
                  ) : m.media ? (
                    <div className="space-y-1.5">
                      {m.media.type === 'sticker' && m.media.url && (
                        <div className="flex flex-col items-center">
                          <img
                            src={m.media.url}
                            alt={m.media.visionDescription}
                            referrerPolicy="no-referrer"
                            className="w-36 h-36 object-contain rounded-xl"
                          />
                        </div>
                      )}

                      {m.media.type === 'photo' && m.media.url && (
                        <div className="rounded-lg overflow-hidden bg-black/25">
                          <img
                            src={m.media.url}
                            alt={m.media.visionDescription}
                            referrerPolicy="no-referrer"
                            className="w-full max-w-[290px] max-h-[220px] object-cover"
                          />
                          <div className="px-2.5 py-1.5 text-[11px] text-[#c0cdd4] bg-black/45">
                            Vision: {m.media.visionDescription}
                          </div>
                        </div>
                      )}

                      {m.media.type === 'voice' && (
                        <div className="flex items-center gap-2.5 w-[215px] sm:w-[235px] max-w-full py-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVoiceProgress(0);
                              setPlayingVoiceId((cur) => (cur === m.id ? null : m.id));
                            }}
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
                              isOut ? 'bg-white text-[#005c4b]' : 'bg-[#00a884] text-white'
                            }`}
                          >
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                          </button>
                          <div className="flex-1 flex items-center gap-0.5 h-6">
                            {Array.from({ length: 22 }, (_, i) => {
                              const pct = ((i + 1) / 22) * 100;
                              const activeBar = isPlaying && pct <= voiceProgress;
                              return (
                                <span
                                  key={i}
                                  className={`w-[2.5px] rounded-full transition-colors ${
                                    activeBar ? 'bg-[#25d366]' : 'bg-white/60'
                                  }`}
                                  style={{ height: `${6 + ((i * 7) % 16)}px` }}
                                />
                              );
                            })}
                          </div>
                          <span className="text-[11px] tabular-nums opacity-85">
                            0:{String(m.media.durationSec || 12).padStart(2, '0')}
                          </span>
                        </div>
                      )}

                      {m.media.type === 'document' && (
                        <div className="flex items-center gap-3 w-[215px] sm:w-[235px] max-w-full py-1">
                          <div className="w-10 h-10 rounded-lg bg-black/25 flex items-center justify-center text-lg shrink-0">
                            📄
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-sm truncate">{m.media.name}</div>
                            <div className="text-[11px] opacity-75">{m.media.fileSizeLabel || 'Document'}</div>
                          </div>
                        </div>
                      )}

                      {m.media.type === 'poll' && m.media.pollOptions && (
                        <div className="w-[225px] sm:w-[250px] max-w-full space-y-1.5">
                          <div className="font-semibold text-sm">📊 {m.media.pollQuestion}</div>
                          {m.media.pollOptions.map((opt, idx) => {
                            const total = m.media!.pollOptions!.reduce((a, b) => a + b.votes, 0) || 1;
                            const pct = Math.round((opt.votes / total) * 100);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onVotePoll(chat.id, m.id, idx);
                                }}
                                className="w-full text-left p-2 rounded-lg border border-white/20 hover:bg-black/20 transition-colors"
                              >
                                <div className="flex justify-between text-xs">
                                  <span>{opt.label}</span>
                                  <span className="tabular-nums">{opt.votes} votes</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-black/30 mt-1 overflow-hidden">
                                  <div className="h-full bg-[#25d366]" style={{ width: `${pct}%` }} />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {m.text && m.media.type !== 'document' && (
                        <div className="whitespace-pre-wrap">{m.text}</div>
                      )}
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap">{m.text}</span>
                  )}

                  {/* Timestamp & Ticks */}
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[11px] tabular-nums ${
                      isOut ? 'text-white/75' : 'text-[#8696a0]'
                    }`}
                  >
                    {m.aiGenerated && <span className="text-[#a6f4c5]">AI ·</span>}
                    <span>{m.time}</span>
                    {isOut &&
                      !m.deleted &&
                      (m.status === 'read' ? (
                        <CheckCheck className="w-4 h-4 text-[#53bdeb]" />
                      ) : m.status === 'delivered' ? (
                        <CheckCheck className="w-4 h-4 text-white/70" />
                      ) : (
                        <Check className="w-4 h-4 text-white/70" />
                      ))}
                  </div>

                  {m.reaction && (
                    <span
                      className={`absolute -bottom-3 ${
                        isOut ? 'right-2' : 'left-2'
                      } min-w-[26px] h-[26px] px-1 rounded-full bg-[#202c33] border border-white/15 flex items-center justify-center text-sm shadow`}
                    >
                      {m.reaction}
                    </span>
                  )}
                </div>

                {/* Quick actions: floating pill on mobile tap, inline hover on desktop */}
                {!m.deleted && (
                  <div
                    className={`${
                      activeMsgId === m.id
                        ? `flex md:hidden absolute -top-9 ${
                            isOut ? 'right-0' : 'left-0'
                          } z-30 bg-[#1F1F1F] border border-[#2A2A2A] rounded-full px-1.5 py-1 shadow-xl`
                        : 'hidden'
                    } md:flex md:opacity-0 md:group-hover:opacity-100 transition-opacity items-center gap-1 md:mx-2 self-center shrink-0`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReplyTo(m);
                        setActiveMsgId(null);
                      }}
                      className="px-2 py-1 rounded-full md:rounded-md bg-[#2A2A2A] md:bg-[#202c33]/95 text-xs text-[#e9edef] hover:text-white"
                    >
                      Reply
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReactTarget(m);
                        setActiveMsgId(null);
                      }}
                      className="px-2 py-1 rounded-full md:rounded-md bg-[#2A2A2A] md:bg-[#202c33]/95 text-xs text-[#e9edef] hover:text-white"
                    >
                      React
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(m.id);
                        setActiveMsgId(null);
                      }}
                      className="px-2 py-1 rounded-full md:rounded-md bg-[#2A2A2A] md:bg-[#202c33]/95 text-xs text-[#e9edef] hover:text-white"
                    >
                      Select
                    </button>
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}

        {aiTyping && (
          <div className="flex justify-start mt-2">
            <div className="wa-bubble-in bg-[#202c33] rounded-xl px-4 py-3 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#8696a0] animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-[#8696a0] animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 rounded-full bg-[#8696a0] animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
      </div>

      {/* Scroll to Bottom Button */}
      {showScrollDown && (
        <button
          type="button"
          onClick={() =>
            feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' })
          }
          className="absolute right-4 bottom-24 z-20 w-9 h-9 rounded-full bg-[#20272B] text-[#aebac1] shadow-lg border border-white/[0.06] flex items-center justify-center hover:bg-[#2a3338] transition-colors"
        >
          <ChevronsDown className="w-5 h-5" />
        </button>
      )}

      {/* Reaction Picker */}
      {reactTarget && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)] overflow-x-auto no-scrollbar flex items-center gap-1 sm:gap-1.5 bg-[#1f2c33] border border-[#2a3942] rounded-full px-2.5 sm:px-3 py-1.5 shadow-2xl">
          {['👍', '❤️', '😂', '😮', '😢', '🙏'].map((emo) => (
            <button
              key={emo}
              type="button"
              onClick={() => {
                onReactMessage(chat.id, reactTarget.id, emo);
                setReactTarget(null);
              }}
              className="w-9 h-9 rounded-full hover:bg-[#2a3942] text-xl flex items-center justify-center"
            >
              {emo}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setReactTarget(null)}
            className="w-8 h-8 rounded-full text-[#8696a0] hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* AI Mode Bottom Sheet (matching screen-06) */}
      {aiSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAiSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-2xl bg-[#182024] border-t sm:border border-[#2A3237] px-3 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl space-y-1"
          >
            <div className="w-10 h-1 rounded-full bg-[#4A5359] mx-auto mb-3" />
            {(
              [
                {
                  mode: 'My reply' as const,
                  Icon: Pencil,
                  desc: 'No AI assistance',
                },
                {
                  mode: 'Suggestions' as const,
                  Icon: Wand2,
                  desc: 'AI suggests, you send',
                },
                {
                  mode: 'AI agent' as const,
                  Icon: Sparkles,
                  desc: 'AI writes and sends messages for you',
                },
              ]
            ).map((item) => {
              const active = chat.aiMode === item.mode;
              const SheetIcon = item.Icon;
              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => {
                    onSetAiMode(chat.id, item.mode);
                    setAiSheetOpen(false);
                    if (item.mode === 'Suggestions') void fetchSuggestions();
                  }}
                  className={`w-full px-4 py-3.5 rounded-2xl flex items-center gap-4 text-left transition-colors ${
                    active ? 'bg-[#222B30]' : 'hover:bg-[#1E262B]'
                  }`}
                >
                  <SheetIcon
                    className={`w-5 h-5 shrink-0 ${
                      active ? 'text-[#25D366]' : 'text-[#9AA3A8]'
                    }`}
                  />
                  <span className="flex-1 min-w-0">
                    <b className="block text-[16px] font-medium text-white">{item.mode}</b>
                    <small className="block text-[13.5px] text-[#8A949A] mt-0.5 leading-snug">
                      {item.desc}
                    </small>
                  </span>
                  {active && (
                    <span className="text-xs text-[#25D366] font-semibold shrink-0">Active</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Attachment Sheet */}
      {attachSheetOpen && (
        <div className="relative z-30 mx-3 mb-2 rounded-2xl bg-[#182229] border border-[#2a3942] p-4 shadow-2xl">
          <div className="grid grid-cols-4 gap-3 text-center text-xs text-[#c0cdd4]">
            {[
              { label: 'Photos', icon: '🖼️', fn: () => fileRef.current?.click() },
              { label: 'Document', icon: '📄', fn: () => fileRef.current?.click() },
              {
                label: 'Quick Reply',
                icon: '⚡',
                fn: () => setDraft('Thanks for reaching out — I will follow up shortly!'),
              },
              {
                label: 'Poll',
                icon: '📊',
                fn: () =>
                  onSendMessage(chat.id, {
                    from: 'out',
                    day: 'TODAY',
                    text: '',
                    status: 'delivered',
                    media: {
                      type: 'poll',
                      sha256: `poll-${Date.now()}`,
                      visionDescription: 'Poll: Confirm meeting time?',
                      keywords: ['poll'],
                      pollQuestion: 'Confirm meeting time?',
                      pollOptions: [
                        { label: '2:30 PM Today', votes: 1 },
                        { label: '10:00 AM Tomorrow', votes: 0 },
                      ],
                    },
                  }),
              },
            ].map((it) => (
              <button
                key={it.label}
                type="button"
                onClick={() => {
                  setAttachSheetOpen(false);
                  it.fn();
                }}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#202c33] hover:bg-[#2a3942] flex items-center justify-center text-xl transition-colors">
                  {it.icon}
                </span>
                <span>{it.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Gemini Suggestions Strip */}
      {(suggestions.length > 0 || loadingSuggest) && (
        <div className="relative z-20 mx-3 mb-2 p-2.5 rounded-2xl bg-[#182229]/95 border border-[#2a3942] flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#25d366] font-medium px-1">
            {loadingSuggest ? 'Drafting Gemini replies…' : 'Suggestions:'}
          </span>
          {suggestions.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setDraft(s);
                setSuggestions([]);
              }}
              className="px-3 py-1.5 rounded-full text-xs bg-[#202c33] hover:bg-[#2a3942] text-white border border-white/10 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Emoji Panel */}
      {emojiOpen && (
        <div className="relative z-30 mx-3 mb-2 rounded-2xl bg-[#182229] border border-[#2a3942] p-3">
          <div className="grid grid-cols-9 sm:grid-cols-12 gap-1">
            {EMOJIS.map((emo) => (
              <button
                key={emo}
                type="button"
                onClick={() => setDraft((d) => d + emo)}
                className="h-9 rounded-lg hover:bg-[#2a3942] text-xl flex items-center justify-center"
              >
                {emo}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Modern WhatsApp Mobile Composer */}
      <footer className="relative z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1 shrink-0">
        {replyTo && (
          <div className="flex items-center gap-2.5 bg-[#202c33] rounded-xl px-3 py-2 mb-1.5 text-xs shadow-md">
            <span className="w-1 self-stretch rounded-full bg-[#25d366]" />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[#25d366]">
                {replyTo.from === 'out' ? 'You' : replyTo.sender || chat.name}
              </div>
              <div className="text-[#8696a0] truncate">{replyTo.text || '(media)'}</div>
            </div>
            <button type="button" onClick={() => setReplyTo(null)} className="text-[#8696a0] hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="bg-[#1E2428] rounded-[26px] px-3.5 py-2 shadow-lg border border-white/[0.05]">
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 112)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && themeSettings.enterToSend) {
                e.preventDefault();
                handleSendText();
              }
            }}
            placeholder={recording ? 'Recording voice note… tap mic to send' : 'Message'}
            className="w-full bg-transparent text-[15.5px] text-white placeholder:text-[#8696a0] resize-none focus:outline-none py-1 max-h-28 overflow-y-auto"
          />

          <div className="flex items-center gap-1 mt-1">
            <button
              type="button"
              onClick={() => {
                setAiSheetOpen((v) => !v);
                setAttachSheetOpen(false);
                setEmojiOpen(false);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
                chat.aiMode === 'AI agent'
                  ? 'border-[#25d366] text-[#25d366] bg-[#25d366]/10'
                  : chat.aiMode === 'Suggestions'
                  ? 'border-[#53bdeb] text-[#53bdeb] bg-[#53bdeb]/10'
                  : 'border-[#37464f] text-[#aebac1]'
              }`}
            >
              {chat.aiMode}
            </button>

            <span className="flex-1" />

            <button
              type="button"
              aria-label="Emoji"
              onClick={() => {
                setEmojiOpen((v) => !v);
                setAttachSheetOpen(false);
                setAiSheetOpen(false);
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#aebac1] hover:bg-white/10 transition-colors"
            >
              <Smile className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Attach"
              onClick={() => {
                setAttachSheetOpen((v) => !v);
                setEmojiOpen(false);
                setAiSheetOpen(false);
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#aebac1] hover:bg-white/10 transition-colors"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Camera or Photo"
              onClick={() => fileRef.current?.click()}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#aebac1] hover:bg-white/10 transition-colors"
            >
              <Camera className="w-5 h-5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf,.txt,.md,.doc,.docx"
              onChange={handleFileChosen}
              className="hidden"
            />

            {draft.trim() ? (
              <button
                type="button"
                onClick={handleSendText}
                aria-label="Send"
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#0b141a] ml-1 shrink-0 active:scale-95 transition-transform"
                style={{ backgroundColor: '#25d366' }}
              >
                <Send className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!recording) {
                    setRecording(true);
                    return;
                  }
                  setRecording(false);
                  onSendMessage(chat.id, {
                    from: 'out',
                    day: 'TODAY',
                    text: '',
                    status: 'delivered',
                    media: {
                      type: 'voice',
                      sha256: `voice-${Date.now()}`,
                      visionDescription: 'Recorded voice note (0:11)',
                      keywords: ['voice'],
                      durationSec: 11,
                    },
                  });
                }}
                aria-label="Voice message"
                className={`w-11 h-11 rounded-full flex items-center justify-center ml-1 shrink-0 active:scale-95 transition-transform ${
                  recording ? 'bg-[#f15c6d] text-white' : 'bg-[#00a884] text-[#0b141a]'
                }`}
              >
                <Mic className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Chat Theme Picker Modal */}
      {themePickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#1F1F1F] border-t sm:border border-[#2A2A2A] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Chat theme</h3>
              <button
                type="button"
                onClick={() => setThemePickerOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#232d33]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <div className="text-xs text-[#8696a0] mb-2">Wallpaper</div>
              <div className="grid grid-cols-4 gap-2.5">
                {(['default', 'theme-1', 'theme-2'] as const).map((presetKey) => {
                  const item = THEME_WALLPAPERS[presetKey];
                  const active = activeWallpaperId === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => {
                        onUpdateChatTheme(chat.id, presetKey);
                        onNotify(`Applied ${item.name} theme`);
                      }}
                      className={`group flex flex-col items-center gap-1.5`}
                    >
                      <div
                        className={`w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#0b141a] border-2 transition-all ${
                          active ? 'border-[#25d366] scale-[1.03]' : 'border-[#2a3942]'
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
                      <span className={`text-[11px] ${active ? 'text-[#25d366] font-semibold' : 'text-[#aebac1]'}`}>
                        {item.name}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => themeFileRef.current?.click()}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div
                    className={`w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#202c33] border-2 border-dashed flex flex-col items-center justify-center gap-1 transition-all ${
                      activeWallpaperId === 'custom'
                        ? 'border-[#25d366]'
                        : 'border-[#3b4a54] hover:border-[#25d366]'
                    }`}
                  >
                    {customWallpaperSrc && activeWallpaperId === 'custom' ? (
                      <img src={customWallpaperSrc} alt="Custom theme" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <ImagePlus className="w-5 h-5 text-[#25d366]" />
                        <span className="text-[10px] text-[#aebac1]">Upload</span>
                      </>
                    )}
                  </div>
                  <span className="text-[11px] text-[#aebac1]">Custom</span>
                </button>
                <input
                  ref={themeFileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCustomWallpaper}
                  className="hidden"
                />
              </div>
            </div>

            <div>
              <div className="text-xs text-[#8696a0] mb-2">Outgoing bubble color</div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(BUBBLE_COLORS) as BubbleColorId[]).map((cid) => {
                  const c = BUBBLE_COLORS[cid];
                  const active = themeSettings.bubbleColor === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onUpdateGlobalTheme({ bubbleColor: cid })}
                      className={`py-2 px-2.5 rounded-xl text-xs font-medium flex items-center gap-2 border transition-colors ${
                        active
                          ? 'border-[#25d366] bg-[#202c33] text-white'
                          : 'border-[#2a3942] bg-[#141e25] text-[#aebac1]'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: c.out }} />
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forward Modal */}
      {forwardOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm max-h-[85dvh] overflow-y-auto rounded-2xl bg-[#1F1F1F] border border-[#2A2A2A] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">Forward to…</h3>
              <button type="button" onClick={() => setForwardOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#2a3942] max-h-60 overflow-y-auto">
              {allChats
                .filter((c) => c.id !== chat.id)
                .map((target) => (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => {
                      const msgs = chat.messages.filter((m) => selectedIds.has(m.id));
                      onForwardMessages(target.id, msgs);
                      setForwardOpen(false);
                      setSelectedIds(new Set());
                      onNotify(`Forwarded to ${target.name}`);
                    }}
                    className="w-full py-3 px-2 text-left text-sm hover:bg-[#202c33] flex justify-between"
                  >
                    <span>{target.name}</span>
                    <span className="text-[#25d366] text-xs font-semibold">Send</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
