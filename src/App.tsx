import { useEffect, useRef, useState } from 'react';
import { Phone, Mic, MicOff, Volume2, Bot } from 'lucide-react';
import { Avatar } from './components/Avatar';
import { ClawMark } from './imessage/ui';
import { ChooseListSheet } from './imessage/ChooseListSheet';
import { playSfx, playTypingTap, startTypingLoop, stopTypingLoop } from './imessage/sounds';
import { Sidebar } from './imessage/Sidebar';
import { ChatHeader, Composer, MessageList, NoConversation, type ChatAppearancePatch } from './imessage/Conversation';
import { ProfileSheet } from './imessage/ProfileSheet';
import { buildClawChat, CLAW_CHAT_ID } from './imessage/clawChat';
import { SettingsSheet } from './imessage/SettingsSheet';
import { archiveAll, archiveRootName, getArchiveRoot, pickArchiveRoot, supportsFolderArchive } from './sync/localSync';
import { enqueueChat, flushQueue, loadQueue, loadSyncState, saveQueue, type PendingItem } from './sync/remote';
import { loadSyncSettings, saveSyncSettings } from './sync/settings';
import type { SyncSettings } from './types';
import { useAppearance, accentVarsFor, WALLPAPERS } from './imessage/appearance';
import type { SettingsSection } from './components/SettingsPane';
import type { ToolDrawerSection } from './components/ToolsPane';
import {
  AssistantModal,
  BriefingModal,
  SimulateIncomingModal,
} from './components/AssistantModal';
import {
  INITIAL_AWAY,
  INITIAL_CALLS,
  INITIAL_CAPABILITIES,
  INITIAL_CHANNELS,
  INITIAL_CHATS,
  INITIAL_RULES,
  INITIAL_SCHEDULED,
  INITIAL_STATUSES,
  INITIAL_STICKERS,
  INITIAL_THEME_SETTINGS,
  INITIAL_USER_PROFILE,
  INITIAL_VAULT_CONFIG,
} from './data/seedData';
import type {
  AiCapabilities,
  AiMode,
  AwayModeConfig,
  CallRecord,
  ChannelItem,
  Chat,
  ChatThemeSettings,
  CustomFilterList,
  KeywordRule,
  MainNavTab,
  Message,
  ReplyStyle,
  ScheduledMessage,
  StatusUpdate,
  StickerRecord,
  UserProfile,
  VaultSyncConfig,
  WallpaperPresetId,
} from './types';
import { computeSha256 } from './utils/vaultMarkdown';

const REMOVED_MESSAGE_IDS = new Set(['clawlink-ai-welcome', 'm-grp-2']);

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}


function localContactReply(chat: Chat, userText: string): string {
  const text = userText.trim();
  const lower = text.toLowerCase();
  const firstName = chat.name.split(' ')[0];
  const pick = (arr: string[]) =>
    arr[Math.abs([...text].reduce((a, c) => a + c.charCodeAt(0), 0)) % arr.length];
  if (!text) {
    return pick([
      'Got it, thanks for sharing.',
      'Seen it — thanks.',
      'Okay, got it.',
    ]);
  }
  if (/^(hi|hey|hello|yo)\b/.test(lower)) {
    return pick([
      `Hey ${firstName === 'You' ? 'there' : ''}! Good to hear from you.`,
      'Hey! What is up?',
      'Hello! How is it going on your side?',
    ]);
  }
  if (/thank/.test(lower)) return pick(['You are welcome!', 'Anytime.', 'No problem at all.']);
  if (/\b(bye|see you|later)\b/.test(lower)) return pick(['Okay, talk later!', 'See you soon.', 'Alright, bye for now.']);
  if (text.endsWith('?')) {
    return pick([
      'Yes, that works for me.',
      'Let me check and get back to you shortly.',
      'I think so — will confirm in a bit.',
      'Good question, let me look into it and reply properly.',
    ]);
  }
  if (/\bok\b|okay|sure|great|sounds good|perfect/.test(lower)) {
    return pick(['Perfect, settled then.', 'Great, that works.', 'Sounds good to me.']);
  }
  return pick([
    'Got it, thanks for letting me know.',
    'Okay, noted.',
    'Makes sense. I will pick it up from here.',
    'Alright, I will check that out and reply properly.',
    'True. Let us keep it moving from there.',
  ]);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MainNavTab>('Chats');
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadStored('clawlink_wa_dark_v2', true)
  );
  const [themeSettings, setThemeSettings] = useState<ChatThemeSettings>(() =>
    loadStored('clawlink_wa_theme_v2', INITIAL_THEME_SETTINGS)
  );
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadStored('clawlink_wa_profile_v2', INITIAL_USER_PROFILE)
  );
  const [chats, setChats] = useState<Chat[]>(() => {
    const storedRaw = loadStored<Chat[]>('clawlink_wa_chats_v2', INITIAL_CHATS);
    // Clean out removed starter/meta messages from previously saved data.
    const fixAssetUrl = (url?: string) =>
      url && url.startsWith('/src/assets/') ? url.replace('/src/assets/', '/assets/') : url;
    const stored = storedRaw.map((chat) => ({
      ...chat,
      avatarUrl: fixAssetUrl(chat.avatarUrl),
      messages: chat.messages
        .filter((m) => !REMOVED_MESSAGE_IDS.has(m.id))
        .map((m) =>
          m.media?.url ? { ...m, media: { ...m.media, url: fixAssetUrl(m.media.url) } } : m
        ),
    }));
    // Seeded chats added in later builds should still show up for existing users.
    const ids = new Set(stored.map((chat) => chat.id));
    const missing = INITIAL_CHATS.filter((chat) => !ids.has(chat.id));
    return missing.length > 0 ? [...stored, ...missing] : stored;
  });
  const [customLists, setCustomLists] = useState<CustomFilterList[]>(() =>
    loadStored('clawlink_wa_custom_lists_v2', [])
  );
  const [selectedChatId, setSelectedChatId] = useState<string>(() => INITIAL_CHATS[0].id);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [splashPhase, setSplashPhase] = useState<'in' | 'out' | 'done'>('in');
  const [chooseListOpen, setChooseListOpen] = useState(false);


  useEffect(() => {
    const t1 = window.setTimeout(() => setSplashPhase('out'), 850);
    const t2 = window.setTimeout(() => setSplashPhase('done'), 1200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);
  const [settingsInitialSection, setSettingsInitialSection] = useState<SettingsSection>('root');

  const [statuses, setStatuses] = useState<StatusUpdate[]>(() =>
    loadStored('clawlink_wa_statuses_v2', INITIAL_STATUSES)
  );
  const [channels, setChannels] = useState<ChannelItem[]>(() =>
    loadStored('clawlink_wa_channels_v2', INITIAL_CHANNELS)
  );
  const [calls, setCalls] = useState<CallRecord[]>(() =>
    loadStored('clawlink_wa_calls_v2', INITIAL_CALLS)
  );
  const [capabilities, setCapabilities] = useState<AiCapabilities>(() =>
    loadStored('clawlink_wa_caps_v2', INITIAL_CAPABILITIES)
  );
  const [replyStyle, setReplyStyle] = useState<ReplyStyle>(() =>
    loadStored('clawlink_wa_style_v2', 'casual')
  );
  const [customPersona, setCustomPersona] = useState<string>(() =>
    loadStored('clawlink_wa_persona_v2', '')
  );
  const [waConnected, setWaConnected] = useState<boolean>(true);
  const [scheduled, setScheduled] = useState<ScheduledMessage[]>(() =>
    loadStored('clawlink_wa_sched_v2', INITIAL_SCHEDULED)
  );
  const [awayMode, setAwayMode] = useState<AwayModeConfig>(() =>
    loadStored('clawlink_wa_away_v2', INITIAL_AWAY)
  );
  const [rules, setRules] = useState<KeywordRule[]>(() =>
    loadStored('clawlink_wa_rules_v2', INITIAL_RULES)
  );
  const [stickers, setStickers] = useState<StickerRecord[]>(() =>
    loadStored('clawlink_wa_stickers_v2', INITIAL_STICKERS)
  );
  const [vaultConfig, setVaultConfig] = useState<VaultSyncConfig>(() =>
    loadStored('clawlink_wa_vault_v2', INITIAL_VAULT_CONFIG)
  );

  const [activeTool, setActiveTool] = useState<ToolDrawerSection>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [simulateOpen, setSimulateOpen] = useState(false);
  const { frameStyle, theme, soundEnabled, setSoundEnabled, typingSoundMode, setTypingSoundMode, receiveSoundMode, setReceiveSoundMode, customTypingUrl, customTypingName, setCustomTypingSound, customWallpaperUrl } = useAppearance();

  // Preload every chat wallpaper up front so opening a chat never waits
  // on the background image — it is already decoded and ready.
  useEffect(() => {
    const preload = (url?: string | null) => {
      if (!url) return;
      const img = new Image();
      img.src = url;
      void img.decode().catch(() => undefined);
    };
    WALLPAPERS.forEach((w) => preload(w.url));
    preload(customWallpaperUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customWallpaperUrl]);
  const [typingSession, setTypingSession] = useState<{ chatId: string; active: boolean } | null>(null);
  const [readAnchor, setReadAnchor] = useState<{ chatId: string; messageId: string | null } | null>(null);
  const typingTokenRef = useRef(0);

  // Typing taps follow the typing bubble exactly — and only while you are
  // actually inside that chat. Leaving the conversation silences it at once.
  const viewingTypingChat =
    Boolean(typingSession?.active) &&
    mobileShowThread &&
    selectedChatId === typingSession?.chatId;
  useEffect(() => {
    if (!viewingTypingChat) {
      stopTypingLoop();
      return;
    }
    if (typingSoundMode !== 'imessab') {
      startTypingLoop(soundEnabled, typingSoundMode, customTypingUrl);
      return () => stopTypingLoop();
    }
    let stopped = false;
    let timer = 0;
    const burst = () => {
      if (stopped) return;
      const taps = 3 + Math.floor(Math.random() * 3);
      let i = 0;
      const tap = () => {
        if (stopped) return;
        playTypingTap(soundEnabled, typingSoundMode, customTypingUrl);
        i += 1;
        if (i < taps) {
          timer = window.setTimeout(tap, 125 + Math.random() * 35);
        } else {
          timer = window.setTimeout(burst, 280 + Math.random() * 220);
        }
      };
      tap();
    };
    burst();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [viewingTypingChat, typingSession?.chatId, soundEnabled, typingSoundMode, customTypingUrl]);

  /** Runs `work` while simulating human typing bursts with pauses. The
   *  bubble (and its sound) appear only during bursts; the reply is
   *  delivered after at least ~1.5s of typing activity. */
  const deliverWithTyping = async <T,>(chatId: string, work: () => Promise<T>): Promise<T> => {
    const token = ++typingTokenRef.current;
    const started = Date.now();
    let done = false;
    let result: T | undefined;
    let failure: unknown;
    let failed = false;
    const workPromise = (async () => {
      try {
        result = await work();
      } catch (err) {
        failed = true;
        failure = err;
      } finally {
        done = true;
      }
    })();
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    while (token === typingTokenRef.current) {
      setTypingSession({ chatId, active: true });
      await sleep(650 + Math.random() * 450);
      if (token !== typingTokenRef.current) break;
      if (done && Date.now() - started >= 1500) break;
      setTypingSession({ chatId, active: false });
      await sleep(320 + Math.random() * 380);
      if (token !== typingTokenRef.current) break;
      if (done && Date.now() - started >= 1500) break;
    }
    if (token === typingTokenRef.current) setTypingSession(null);
    await workPromise;
    if (failed) throw failure;
    return result as T;
  };
  const [activeCall, setActiveCall] = useState<{
    name: string;
    kind: 'voice' | 'video';
    color: string;
    avatarUrl?: string;
    muted: boolean;
    speaker: boolean;
  } | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<{ id: string; text: string } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [syncSettings, setSyncSettings] = useState<SyncSettings>(() => loadSyncSettings());
  const [archiveFolder, setArchiveFolder] = useState<string | null>(null);
  const [queue, setQueue] = useState<PendingItem[]>(() => loadQueue());
  const [syncState, setSyncState] = useState(() => loadSyncState());
  const [syncBusy, setSyncBusy] = useState<string | null>(null);


  // Clawlink is a first-class conversation, pinned at the top of the inbox.
  useEffect(() => {
    setChats((prev) =>
      prev.some((chat) => chat.id === CLAW_CHAT_ID) ? prev : [buildClawChat(), ...prev]
    );
  }, []);

  // Strip removed starter/meta messages even from state loaded earlier in this session.
  useEffect(() => {
    setChats((prev) => {
      let changed = false;
      const next = prev.map((chat) => {
        const messages = chat.messages.filter((m) => !REMOVED_MESSAGE_IDS.has(m.id));
        if (messages.length === chat.messages.length) return chat;
        changed = true;
        return { ...chat, messages };
      });
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      if (event.key.toLowerCase() === 'k') {
        event.preventDefault();
        window.dispatchEvent(new Event('clawlink:focus-search'));
      }
      if (event.key.toLowerCase() === 'j') {
        event.preventDefault();
        setAssistantOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    localStorage.setItem('clawlink_wa_theme_v2', JSON.stringify(themeSettings));
  }, [themeSettings]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_profile_v2', JSON.stringify(userProfile));
  }, [userProfile]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_chats_v2', JSON.stringify(chats));
  }, [chats]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_custom_lists_v2', JSON.stringify(customLists));
  }, [customLists]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_statuses_v2', JSON.stringify(statuses));
  }, [statuses]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_channels_v2', JSON.stringify(channels));
  }, [channels]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_calls_v2', JSON.stringify(calls));
  }, [calls]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_caps_v2', JSON.stringify(capabilities));
  }, [capabilities]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_style_v2', JSON.stringify(replyStyle));
  }, [replyStyle]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_persona_v2', JSON.stringify(customPersona));
  }, [customPersona]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_sched_v2', JSON.stringify(scheduled));
  }, [scheduled]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_away_v2', JSON.stringify(awayMode));
  }, [awayMode]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_rules_v2', JSON.stringify(rules));
  }, [rules]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_stickers_v2', JSON.stringify(stickers));
  }, [stickers]);
  useEffect(() => {
    localStorage.setItem('clawlink_wa_vault_v2', JSON.stringify(vaultConfig));
  }, [vaultConfig]);

  const notify = (msg: string) => {
    playSfx('tick', soundEnabled);
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  /* ---------------- Sync pipeline ---------------- */

  useEffect(() => {
    saveSyncSettings(syncSettings);
    setQueue((prev) => {
      const next = enqueueChat(chats, syncSettings, prev);
      saveQueue(next);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncSettings]);

  useEffect(() => {
    if (!supportsFolderArchive()) return;
    void archiveRootName().then((name) => {
      setArchiveFolder(name);
      if (name) {
        setSyncSettings((prev) =>
          prev.local.folderName === name
            ? prev
            : { ...prev, local: { ...prev.local, folderName: name } }
        );
      }
    });
  }, []);

  // Local archive: every incoming or outgoing message is written to the folder.
  useEffect(() => {
    if (!syncSettings.local.enabled || !supportsFolderArchive()) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const root = await getArchiveRoot();
          if (!root) return;
          const { writtenFiles, archived } = await archiveAll(chats, root);
          if (writtenFiles > 0) {
            const state = { ...loadSyncState(), lastLocalAt: Date.now() };
            localStorage.setItem('claw-sync-state', JSON.stringify(state));
            setSyncState(state);
          }
          if (archived.length > 0) {
            // Analyses are kept; the binary payload is not needed anymore.
            const ids = new Set(archived);
            setChats((prev) =>
              prev.map((chat) => ({
                ...chat,
                messages: chat.messages.map((message) =>
                  ids.has(message.id) && message.media
                    ? { ...message, media: { ...message.media, url: undefined } }
                    : message
                ),
              }))
            );
          }
        } catch {
          /* folder permission may have lapsed; user can re-pick it in Settings */
        }
      })();
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chats, syncSettings.local.enabled]);

  const runQueue = async (reason: string) => {
    if (queue.length === 0) {
      notify('Everything is already synced');
      return;
    }
    setSyncBusy(reason);
    try {
      const result = await flushQueue(syncSettings, queue);
      setQueue(result.queue);
      setSyncState(result.state);
      notify(
        result.sent > 0
          ? `Synced ${result.sent} file${result.sent === 1 ? '' : 's'}`
          : result.state.lastError || 'Nothing could be sent'
      );
    } finally {
      setSyncBusy(null);
    }
  };

  // Timed cadences (interval / daily). Per-message routes flush as they queue.
  useEffect(() => {
    const perMessage =
      (syncSettings.obsidian.enabled && syncSettings.obsidian.cadence === 'every_message') ||
      (syncSettings.notion.enabled && syncSettings.notion.cadence === 'every_message');
    if (perMessage && queue.length > 0 && !syncBusy) {
      const timer = window.setTimeout(() => void runQueue('Syncing…'), 1200);
      return () => window.clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue.length, syncSettings]);

  useEffect(() => {
    const intervalMinutes = Math.min(
      ...[syncSettings.obsidian, syncSettings.notion]
        .filter((route) => route.enabled && route.cadence === 'every_minutes')
        .map((route) => route.value)
    );
    if (!Number.isFinite(intervalMinutes)) return undefined;
    const timer = window.setInterval(
      () => void runQueue('Syncing…'),
      Math.max(1, intervalMinutes) * 60_000
    );
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncSettings]);

  const handlePickArchiveFolder = async () => {
    try {
      const handle = await pickArchiveRoot();
      setArchiveFolder(handle.name);
      setSyncSettings((prev) => ({
        ...prev,
        local: { ...prev.local, enabled: true, folderName: handle.name },
      }));
      notify(`Archiving to ${handle.name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Folder could not be opened';
      if (!/aborted|denied/i.test(message)) notify(message);
    }
  };

  const handleOpenArchiveFolder = async () => {
    try {
      const root = await getArchiveRoot();
      if (!root) {
        notify('Choose a folder first');
        return;
      }
      const permission = await root.queryPermission?.({ mode: 'readwrite' });
      if (permission !== 'granted') {
        const requested = await root.requestPermission?.({ mode: 'readwrite' });
        if (requested !== 'granted' && permission !== undefined) {
          notify('Folder permission is required');
          return;
        }
      }
      window.open(`file://${root.name}`, '_blank');
      notify('If nothing opened, use your file manager to browse the folder');
    } catch {
      notify('Could not open the folder');
    }
  };

  const nowTime = () =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const openSettingsAt = (sec: SettingsSection = 'root') => {
    setSettingsInitialSection(sec);
    setSettingsOpen(true);
    setContactOpen(false);
  };

  const activeChat = chats.find((c) => c.id === selectedChatId) || chats[0];
  const unreadTotal = chats.reduce((a, c) => a + c.unread, 0);

  const demoTypingPlayedRef = useRef(false);

  const handleSelectChat = (id: string) => {
    // Demo so the typing sound + bubble can be heard/seen: the first chat
    // (Maya Lin) "types" for a few seconds the first time it is opened.
    const firstChatId = chats.find((c) => !c.isAi)?.id;
    if (id === firstChatId && !demoTypingPlayedRef.current) {
      demoTypingPlayedRef.current = true;
      window.setTimeout(() => {
        void deliverWithTyping(id, async () => {
          await new Promise((r) => setTimeout(r, 600));
          return undefined;
        }).catch(() => undefined);
      }, 350);
    }
    // Land on the last read message when the chat has unread messages below it.
    const target = chats.find((c) => c.id === id);
    if (target) {
      const unreadCount = target.unread || 0;
      const anchorIndex =
        unreadCount > 0
          ? Math.max(0, target.messages.length - unreadCount - 1)
          : target.messages.length - 1;
      setReadAnchor({ chatId: id, messageId: target.messages[anchorIndex]?.id ?? null });
    }
    setSelectedChatId(id);
    setMobileShowThread(true);
    setContactOpen(false);
    setSettingsOpen(false);
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  };

  const handleCreateChat = (contact: {
    name: string;
    phone: string;
    handle: string;
    isGroup: boolean;
    participants?: string[];
  }) => {
    const { name, phone, handle, isGroup, participants } = contact;
    const memberNames = (participants || [])
      .map((id) => chats.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];
    const id = `chat-${Date.now()}`;
    const newChat: Chat = {
      id,
      name,
      phone: isGroup ? `Group · ${memberNames.length + 1} members` : phone,
      handle,
      kind: isGroup ? 'group' : 'private',
      about: isGroup ? 'New Claw-link group' : 'Available on Claw-link',
      isGroup,
      membersLabel: isGroup ? `You${memberNames.length ? `, ${memberNames.join(', ')}` : ''}` : undefined,
      avatarColor: isGroup ? '#00a884' : '#2a3942',
      unread: 0,
      aiEnabled: false,
      aiMode: 'My reply',
      permission: 'Standard',
      tags: [],
      notes: '',
      messages: [],
    };
    setChats((prev) => [newChat, ...prev]);
    setSelectedChatId(id);
    setMobileShowThread(true);
    setSettingsOpen(false);
    notify(`${isGroup ? 'Group' : 'Chat'} "${name}" created`);
  };

  const handleSendMessage = (
    chatId: string,
    msg: Omit<Message, 'id' | 'time' | 'timestamp'>,
    options?: { markUnread?: number }
  ) => {
    if (msg.from === 'in') playSfx('receive', soundEnabled);
    const full: Message = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: nowTime(),
      timestamp: Date.now(),
    };
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              unread: options?.markUnread !== undefined ? options.markUnread : 0,
              messages: [...c.messages, full],
            }
          : c
      )
    );
  };

  const applyAiMode = (mode: AiMode) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id ? { ...c, aiMode: mode, aiEnabled: mode === 'AI agent' } : c
      )
    );
    // No toast: the mode pill/glow already shows the current mode.
  };

  const handleSetAiMode = (mode: AiMode) => {
    if (mode === 'AI agent' && activeChat.aiMode !== 'AI agent') {
      playSfx('success', soundEnabled);
    }
    applyAiMode(mode);
  };

  const handleToggleMute = () => {
    playSfx(activeChat.muted ? 'toggleOn' : 'toggleOff', soundEnabled);
    setChats((prev) =>
      prev.map((c) => (c.id === activeChat.id ? { ...c, muted: !c.muted } : c))
    );
    notify(activeChat.muted ? 'Notifications unmuted' : 'Notifications muted');
  };

  const handleClearChat = () => {
    playSfx('delete', soundEnabled);
    setChats((prev) =>
      prev.map((c) => (c.id === activeChat.id ? { ...c, messages: [], unread: 0 } : c))
    );
    notify('Chat cleared');
  };

  const handleToggleChatTag = (tag: Chat['tags'][number], included: boolean) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== activeChat.id) return c;
        const tags = included ? [...new Set([...c.tags, tag])] : c.tags.filter((t) => t !== tag);
        return { ...c, tags };
      })
    );
  };

  const handleTogglePinned = (pinned: boolean) => {
    setChats((prev) =>
      prev.map((c) => (c.id === activeChat.id ? { ...c, pinned } : c))
    );
  };

  const handleToggleSuggestionList = (label: string, color: string, included: boolean) => {
    setCustomLists((prev) => {
      const existing = prev.find((entry) => entry.label === label);
      if (!existing) {
        return included
          ? [...prev, { id: `list-${Date.now()}`, label, dotColor: color, chatIds: [activeChat.id] }]
          : prev;
      }
      return prev.map((entry) =>
        entry.id === existing.id
          ? {
              ...entry,
              chatIds: included
                ? [...new Set([...entry.chatIds, activeChat.id])]
                : entry.chatIds.filter((id) => id !== activeChat.id),
            }
          : entry
      );
    });
  };

  const handleCreateNamedList = (label: string, color: string) => {
    const id = `list-${Date.now()}`;
    setCustomLists((prev) => [...prev, { id, label, dotColor: color, chatIds: [activeChat.id] }]);
    notify(`List "${label}" created`);
    return id;
  };

  const handleVotePoll = (messageId: string, label: string) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== activeChat.id) return chat;
        return {
          ...chat,
          messages: chat.messages.map((m) => {
            if (m.id !== messageId || m.media?.type !== 'poll' || !m.media.pollOptions) return m;
            const previous = m.media.pollOptions.find((o) => o.voted);
            const options = m.media.pollOptions.map((o) => {
              if (o.label === label) {
                return { ...o, voted: true, votes: previous?.label === label ? o.votes : o.votes + 1 };
              }
              return previous?.label === o.label
                ? { ...o, voted: false, votes: Math.max(0, o.votes - 1) }
                : o;
            });
            return { ...m, media: { ...m.media, pollOptions: options } };
          }),
        };
      })
    );
    playSfx('pop', soundEnabled);
  };

  const handleTogglePinMessage = (messageId: string | null) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== activeChat.id) return c;
        const nextPinned = messageId === null || c.pinnedMessageId === messageId ? null : messageId;
        return { ...c, pinnedMessageId: nextPinned };
      })
    );
  };

  const handleToggleStar = (messageId: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? { ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, starred: !m.starred } : m)) }
          : c
      )
    );
  };

  const handleEditMessage = (messageId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, text: trimmed, editedAt: nowTime() } : m
              ),
            }
          : c
      )
    );
    playSfx('pop', soundEnabled);
  };

  const handleToggleArchiveChat = () => {
    const next = !activeChat.archived;
    setChats((prev) =>
      prev.map((c) => (c.id === activeChat.id ? { ...c, archived: next } : c))
    );
    setMobileShowThread(false);
    notify(next ? 'Chat archived' : 'Chat unarchived');
  };

  const handleMarkViewed = (messageId: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId && m.media?.viewOnce
                  ? { ...m, media: { ...m.media, viewedOnce: true } }
                  : m
              ),
            }
          : c
      )
    );
  };

  const handleScheduleMessage = (text: string, media: Message['media'], whenISO: string) => {
    if (!text.trim() && !media) return;
    setScheduled((prev) => [
      ...prev,
      {
        id: `sched-${Date.now()}`,
        chatId: activeChat.id,
        chatName: activeChat.name,
        text: text.trim(),
        scheduledFor: whenISO,
        status: 'queued',
        media,
      },
    ]);
    playSfx('success', soundEnabled);
  };

  const handleDeleteMessagesById = (ids: string[]) => {
    const idSet = new Set(ids);
    setChats((prev) =>
      prev.map((c) => ({ ...c, messages: c.messages.filter((m) => !idSet.has(m.id)) }))
    );
    notify(`${ids.length} item${ids.length === 1 ? '' : 's'} deleted`);
  };

  const handleDeleteMessage = (message: Message, scope: 'me' | 'everyone') => {
    playSfx('delete', soundEnabled);
    setChats((prev) =>
      prev.map((chat) => {
        if (!chat.messages.some((m) => m.id === message.id)) return chat;
        if (scope === 'everyone') {
          return {
            ...chat,
            messages: chat.messages.map((m) =>
              m.id === message.id
                ? { ...m, deleted: true, text: '', media: undefined, reaction: undefined }
                : m
            ),
          };
        }
        return { ...chat, messages: chat.messages.filter((m) => m.id !== message.id) };
      })
    );
    notify(scope === 'everyone' ? 'Message deleted for everyone' : 'Message deleted');
  };

  const handleSetChatAppearance = (patch: ChatAppearancePatch | 'clear') => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== activeChat.id) return chat;
        if (patch === 'clear') {
          const { themeWallpaperId, themeBubbleColor, themeIncomingBubbleColor, themeBubbleCustom, themeAccentId, ...rest } = chat;
          return rest;
        }
        return { ...chat, ...patch };
      })
    );
    notify(patch === 'clear' ? 'This chat now follows the default theme' : 'Theme applied to this chat only');
  };

  const handleForwardMessage = (message: Message, targetChatId: string) => {
    const target = chats.find((c) => c.id === targetChatId);
    if (!target) return;
    handleSendMessage(targetChatId, {
      from: 'out',
      day: 'TODAY',
      text: message.text || '',
      status: 'delivered',
      media: message.media ? { ...message.media } : undefined,
      forwarded: true,
    });
    notify(`Forwarded to ${target.name}`);
  };

  // Deliver due scheduled messages (checked frequently while app is open).
  useEffect(() => {
    const deliverDue = () => {
      const now = Date.now();
      const due = scheduled.filter(
        (s) => s.status === 'queued' && new Date(s.scheduledFor).getTime() <= now
      );
      if (!due.length) return;
      for (const item of due) {
        handleSendMessage(item.chatId, {
          from: 'out',
          day: 'TODAY',
          text: item.text,
          status: 'delivered',
          media: item.media,
        });
      }
      setScheduled((prev) => prev.filter((s) => !due.some((d) => d.id === s.id)));
    };
    deliverDue();
    const id = window.setInterval(deliverDue, 10000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduled]);

  const handleReplyToStatus = (st: StatusUpdate, text: string) => {
    const targetChat =
      chats.find((c) => c.id === st.chatId) ||
      chats.find((c) => c.name.toLowerCase() === st.author.toLowerCase());

    if (targetChat) {
      handleSendMessage(targetChat.id, {
        from: 'out',
        day: 'TODAY',
        text,
        status: 'delivered',
        replyTo: {
          id: st.id,
          sender: `${st.author} · Status`,
          text: st.caption || 'Photo status',
          previewType: st.imageUrl ? 'photo' : undefined,
        },
      });
      setActiveTab('Chats');
      setSelectedChatId(targetChat.id);
      setMobileShowThread(true);
      notify(`Replied to ${st.author}`);
    } else {
      notify(`Reply sent to ${st.author}`);
    }
  };

  const handleIndexMedia = (
    record: Omit<StickerRecord, 'id' | 'usageCount' | 'firstSeen'>
  ) => {
    setStickers((prev) => {
      const existing = prev.find((s) => s.sha256 === record.sha256);
      if (existing) {
        return prev.map((s) =>
          s.id === existing.id
            ? { ...s, usageCount: s.usageCount + 1, lastSender: record.lastSender }
            : s
        );
      }
      return [
        {
          ...record,
          id: `stk-${Date.now()}`,
          usageCount: 1,
          firstSeen: '2026-12-12',
        },
        ...prev,
      ];
    });
  };

  const handleSimulateIncoming = async (
    text: string,
    imageUrl: string | null,
    imageName: string
  ) => {
    setSimulateOpen(false);
    if (!activeChat) return;

    let analyzedDesc = '';
    let mediaObj: Message['media'] | undefined;

    if (imageUrl) {
      const sha = await computeSha256(imageUrl);
      if (capabilities.photosVision) {
        try {
          const res = await fetch('/api/ai/analyze-media', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageDataUrl: imageUrl,
              mediaType: 'picture',
              detailLevel: 'concise',
            }),
          });
          const d = (await res.json()) as {
            description?: string;
            meaning?: string;
            mood?: string;
            keywords?: string[];
          };
          analyzedDesc = d.description || `Photo from ${activeChat.name}`;
          mediaObj = {
            type: 'photo',
            url: imageUrl,
            name: imageName,
            sha256: sha,
            visionDescription: analyzedDesc,
            meaning: d.meaning,
            mood: d.mood,
            keywords: d.keywords || ['photo'],
          };
          handleIndexMedia({
            sha256: sha,
            url: imageUrl,
            name: imageName,
            mediaType: 'photo',
            meaning: d.meaning || 'Incoming photo',
            description: analyzedDesc,
            mood: d.mood || 'Neutral',
            keywords: d.keywords || ['photo'],
            lastSender: activeChat.name,
          });
        } catch {
          analyzedDesc = `Uploaded photo (${imageName})`;
        }
      }
    }

    handleSendMessage(activeChat.id, {
      from: 'in',
      sender: activeChat.name,
      day: 'TODAY',
      text,
      media: mediaObj,
    });

    const isVip = activeChat.tags.includes('vip');
    if (awayMode.enabled && !(awayMode.vipBypass && isVip)) {
      handleSendMessage(activeChat.id, {
        from: 'out',
        day: 'TODAY',
        text: awayMode.awayMessage,
        status: 'delivered',
        aiGenerated: true,
      });
      notify('Away Mode reply dispatched');
      return;
    }

    const rule = rules.find(
      (r) =>
        r.enabled &&
        (r.matchType === 'exact'
          ? text.toLowerCase() === r.keyword.toLowerCase()
          : text.toLowerCase().includes(r.keyword.toLowerCase()))
    );
    if (rule && rule.action === 'auto_reply') {
      handleSendMessage(activeChat.id, {
        from: 'out',
        day: 'TODAY',
        text: rule.responseText,
        status: 'delivered',
        aiGenerated: true,
      });
      notify(`Keyword rule "${rule.keyword}" triggered`);
      return;
    }

    const mentionsUser = text.toLowerCase().includes('@you') || text.toLowerCase().includes('@claw');
    const groupAllowed =
      capabilities.groupChats && (!capabilities.mentionOnlyInGroups || mentionsUser);

    const canAutoReply =
      !activeChat.isAi &&
      capabilities.globalAutoReply &&
      activeChat.aiMode === 'AI agent' &&
      activeChat.permission !== 'Blocked' &&
      (activeChat.isGroup ? groupAllowed : capabilities.directMessages);

    if (!canAutoReply) {
      if (vaultConfig.localPhoneArchive) {
        notify('Saved to local phone archive');
      }
      return;
    }

    try {
      const reply = await deliverWithTyping(activeChat.id, async () => {
      const res = await fetch('/api/ai/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: activeChat.name,
          isGroup: activeChat.isGroup,
          replyStyle,
          customPersona,
          recentMessages: activeChat.messages.slice(-8).map((m) => ({
            from: m.from,
            sender: m.sender,
            text: m.media ? `${m.text} [${m.media.visionDescription}]` : m.text,
            time: m.time,
          })),
          incomingText: text,
          imageDataUrl: imageUrl || undefined,
          mediaDescription: analyzedDesc || undefined,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'AI reply failed');
      return data.reply;
      });
      if (reply) {
        handleSendMessage(activeChat.id, {
          from: 'out',
          day: 'TODAY',
          text: reply,
          status: 'delivered',
          aiGenerated: true,
        });
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'AI reply failed');
    }
  };

  const launchCall = (
    name: string,
    kind: 'voice' | 'video',
    color: string,
    avatarUrl?: string
  ) => {
    setActiveCall({ name, kind, color, avatarUrl, muted: false, speaker: false });
    setCalls((prev) => [
      {
        id: `call-${Date.now()}`,
        name,
        direction: 'out',
        kind,
        time: `Today, ${nowTime()}`,
        duration: '0m 12s',
        avatarColor: color,
        avatarUrl,
      },
      ...prev,
    ]);
  };

  const handleResetWorkspace = () => {
    setThemeSettings(INITIAL_THEME_SETTINGS);
    setUserProfile(INITIAL_USER_PROFILE);
    setChats(INITIAL_CHATS);
    setCustomLists([]);
    setStatuses(INITIAL_STATUSES);
    setChannels(INITIAL_CHANNELS);
    setCalls(INITIAL_CALLS);
    setCapabilities(INITIAL_CAPABILITIES);
    setReplyStyle('casual');
    setCustomPersona('');
    setScheduled(INITIAL_SCHEDULED);
    setAwayMode(INITIAL_AWAY);
    setRules(INITIAL_RULES);
    setStickers(INITIAL_STICKERS);
    setVaultConfig(INITIAL_VAULT_CONFIG);
    notify('Workspace reset to defaults');
  };

  const openClawChat = () => {
    setChats((prev) =>
      prev.some((chat) => chat.id === CLAW_CHAT_ID) ? prev : [buildClawChat(), ...prev]
    );
    setSelectedChatId(CLAW_CHAT_ID);
    setReadAnchor({ chatId: CLAW_CHAT_ID, messageId: null });
    setMobileShowThread(true);
    setChats((prev) =>
      prev.map((chat) => (chat.id === CLAW_CHAT_ID ? { ...chat, unread: 0 } : chat))
    );
  };

  const handleComposerSend = async (
    chat: Chat,
    text: string,
    media?: Message['media'],
    reply?: Message | null
  ) => {
    const replyContext = reply
      ? {
          id: reply.id,
          sender: reply.from === 'out' ? 'You' : reply.sender || chat.name,
          text: reply.text || reply.media?.name || 'Attachment',
          previewType: reply.media?.type as
            | 'photo'
            | 'sticker'
            | 'voice'
            | 'document'
            | undefined,
        }
      : undefined;

    handleSendMessage(chat.id, {
      from: 'out',
      day: 'TODAY',
      text,
      status: 'delivered',
      media,
      replyTo: replyContext,
    });

    if (!chat.isAi) {
      // Contacts answer back (after a realistic typing burst) so the typing
      // bubble + sound can be seen working — unless muted/blocked.
      if (!chat.muted && chat.permission !== 'Blocked') {
        const replyText = localContactReply(chat, text);
        const memberName = chat.isGroup
          ? (chat.membersLabel || '').split(',').map((n) => n.trim()).find((n) => n && n !== 'You') || chat.name
          : chat.name;
        void (async () => {
          await new Promise((r) => setTimeout(r, 450 + Math.random() * 500));
          await deliverWithTyping(chat.id, async () => {
            await new Promise((r) => setTimeout(r, 350));
            return replyText;
          });
          handleSendMessage(chat.id, {
            from: 'in',
            sender: memberName,
            day: 'TODAY',
            text: replyText,
          });
        })();
      }
      return;
    }

    const history = chat.messages
      .filter((message) => !message.deleted && message.text)
      .slice(-10)
      .map((message) => ({
        role: message.from === 'out' ? ('user' as const) : ('assistant' as const),
        text: message.text,
      }));

    const contextSummary = chats
      .filter((item) => !item.isAi)
      .map((item) => {
        const tail = item.messages
          .slice(-4)
          .map(
            (message) =>
              `${message.from === 'out' ? 'You' : message.sender || item.name}: ${message.text}${
                message.media ? ` [Media: ${message.media.visionDescription}]` : ''
              }`
          )
          .join(' | ');
        return `Chat "${item.name}" (Unread ${item.unread}, AI mode ${item.aiMode}): ${tail}`;
      })
      .concat(
        stickers.slice(0, 12).map((sticker) => `Indexed ${sticker.mediaType} "${sticker.name}": ${sticker.description}`)
      )
      .join('\n');

    try {
      const reply = await deliverWithTyping(chat.id, async () => {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text || 'Describe this image and suggest how to reply.',
          history,
          contextSummary,
          imageDataUrl: media?.url,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Clawlink could not answer');
      return data.reply;
      });
      if (reply) {
        // Delivered directly as an incoming message — this never re-enters
        // the send pipeline, so the AI can never text itself in a loop.
        handleSendMessage(chat.id, {
          from: 'in',
          sender: 'Clawlink',
          day: 'TODAY',
          text: reply,
        });
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Clawlink could not answer');
    }
  };


  // Only shrink the frame when the on-screen keyboard is actually open;
  // otherwise the CSS 100dvh height always tracks the browser window.
  const [keyboardHeight, setKeyboardHeight] = useState<number | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const update = () =>
      setKeyboardHeight(vv.height < window.innerHeight - 120 ? vv.height : null);
    update();
    vv.addEventListener('resize', update);
    window.addEventListener('resize', update);
    return () => {
      vv.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      className="claw-frame relative flex h-dvh w-full justify-center overflow-hidden p-0 sm:px-4 sm:py-0"
      style={{
        ...frameStyle,
        ...(keyboardHeight ? { height: keyboardHeight } : {}),
      }}
    >
      {splashPhase !== 'done' ? (
        <div
          className="phone-overlay z-[80] flex flex-col items-center justify-center gap-4 bg-background transition-opacity duration-300"
          style={{ opacity: splashPhase === 'out' ? 0 : 1 }}
          aria-hidden
        >
          <div className="claw-splash-logo">
            <ClawMark size={84} />
          </div>
          <p className="text-[20px] font-bold tracking-tight">Clawlink</p>
          <div className="h-1 w-24 overflow-hidden rounded-full bg-surface">
            <div className="claw-splash-bar h-full w-full bg-accent" />
          </div>
        </div>
      ) : null}

      {/* App window */}
      <div className="relative flex h-full w-full max-w-[412px] flex-col overflow-hidden border-border bg-background text-foreground shadow-2xl sm:w-[min(412px,94vw)] sm:rounded-[28px] sm:border">
        {/* Sidebar */}
        <div className={`${mobileShowThread ? 'hidden' : 'flex'} min-h-0 w-full flex-1`}>
          <Sidebar
            chats={chats}
            selectedChatId={mobileShowThread ? activeChat?.id ?? null : null}
            userProfile={userProfile}
            customLists={customLists}
            onSelectChat={handleSelectChat}
            onCreateChat={handleCreateChat}
            onCreateCustomList={(item) => {
              const id = `list-${Date.now()}`;
              setCustomLists((prev) => [...prev, { ...item, id }]);
              notify(`Filter "${item.label}" created`);
              return id;
            }}
            onOpenAssistant={openClawChat}
            onOpenBriefing={() => setBriefingOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onResetWorkspace={handleResetWorkspace}
            onNotify={notify}
          />
        </div>

        {/* Conversation pane */}
        <main
          className={`${mobileShowThread ? 'claw-page-in flex' : 'hidden'} min-h-0 min-w-0 flex-1 flex-col overflow-hidden`}
          style={activeChat?.themeAccentId ? accentVarsFor(activeChat.themeAccentId, theme) : undefined}
        >
          {activeChat ? (
            <>
              <ChatHeader
                chat={activeChat}
                onBack={() => setMobileShowThread(false)}
                onOpenAssistant={openClawChat}
                onOpenBriefing={() => setBriefingOpen(true)}
                onOpenProfile={() => setProfileOpen(true)}
                onSetChatAppearance={handleSetChatAppearance}
                onCall={() =>
                  setActiveCall({
                    name: activeChat.name,
                    kind: 'voice',
                    color: activeChat.avatarColor,
                    avatarUrl: activeChat.avatarUrl,
                    muted: false,
                    speaker: false,
                  })
                }
                onSetAiMode={handleSetAiMode}
                onToggleMute={handleToggleMute}
                onClearChat={handleClearChat}
                onOpenChooseList={() => setChooseListOpen(true)}
                onToggleArchiveChat={handleToggleArchiveChat}
                onNotify={notify}
              />

              <MessageList
                chat={activeChat}
                allChats={chats}
                aiTyping={typingSession?.chatId === activeChat.id && typingSession.active}
                onForward={handleForwardMessage}
                onDelete={handleDeleteMessage}
                onVotePoll={handleVotePoll}
                onPinMessage={handleTogglePinMessage}
                onToggleStar={handleToggleStar}
                onStartEdit={(m) => setEditingMessage({ id: m.id, text: m.text })}
                onMarkViewed={handleMarkViewed}
                readAnchorId={readAnchor?.chatId === activeChat.id ? readAnchor.messageId : null}
                onReact={(messageId, emoji) =>
                  setChats((prev) =>
                    prev.map((c) =>
                      c.id === activeChat.id
                        ? {
                            ...c,
                            messages: c.messages.map((m) =>
                              m.id === messageId
                                ? { ...m, reaction: m.reaction === emoji ? undefined : emoji }
                                : m
                            ),
                          }
                        : c
                    )
                  )
                }
                onReply={(message) => setReplyTo(message)}
              />

              <Composer
                chat={activeChat}
                replyTo={replyTo}
                onCancelReply={() => setReplyTo(null)}
                onOpenAssistant={() => setAssistantOpen(true)}
                onNotify={notify}
                onSetAiMode={handleSetAiMode}
                focusSignal={`${activeChat.id}:${mobileShowThread}`}
                editingMessage={editingMessage}
                onSubmitEdit={(text) => {
                  if (editingMessage) handleEditMessage(editingMessage.id, text);
                  setEditingMessage(null);
                }}
                onCancelEdit={() => setEditingMessage(null)}
                onSchedule={handleScheduleMessage}
                scheduledForChat={scheduled.filter((s) => s.chatId === activeChat.id && s.status === 'queued')}
                onCancelScheduled={(id) => setScheduled((prev) => prev.filter((x) => x.id !== id))}
                onSend={(text, media) => {
                  void handleComposerSend(activeChat, text, media, replyTo);
                  setReplyTo(null);
                }}
              />
            </>
          ) : (
            <NoConversation />
          )}
        </main>
      </div>

      {/* Profile / contact sheet */}
      {profileOpen && activeChat ? (
        <ProfileSheet
          chat={activeChat}
          onClose={() => setProfileOpen(false)}
          onOpenAssistant={() => {
            setProfileOpen(false);
            setAssistantOpen(true);
          }}
          onSimulate={() => {
            setProfileOpen(false);
            setSimulateOpen(true);
          }}
          onNotify={notify}
          onDeleteMessages={handleDeleteMessagesById}
        />
      ) : null}

      {chooseListOpen ? (
        <ChooseListSheet
          chat={activeChat}
          customLists={customLists}
          onClose={() => setChooseListOpen(false)}
          onToggleTag={handleToggleChatTag}
          onTogglePinned={handleTogglePinned}
          onToggleSuggestion={handleToggleSuggestionList}
          onCreateList={handleCreateNamedList}
          onNotify={notify}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsSheet
          settings={syncSettings}
          onChange={setSyncSettings}
          onClose={() => setSettingsOpen(false)}
          folderName={archiveFolder}
          onPickFolder={() => void handlePickArchiveFolder()}
          pendingCounts={{
            obsidian: queue.filter((item) => item.route === 'obsidian').length,
            notion: queue.filter((item) => item.route === 'notion').length,
          }}
          lastAt={{
            local: syncState.lastLocalAt,
            obsidian: syncState.lastObsidianAt,
            notion: syncState.lastNotionAt,
          }}
          lastError={syncState.lastError}
          busy={syncBusy}
          onSyncNow={() => void runQueue('Syncing…')}
          onOpenFolder={() => void handleOpenArchiveFolder()}
          soundEnabled={soundEnabled}
          onToggleSound={(enabled) => setSoundEnabled(enabled)}
          typingSoundMode={typingSoundMode}
          onTypingSoundMode={(mode) => setTypingSoundMode(mode)}
          receiveSoundMode={receiveSoundMode}
          onReceiveSoundMode={(mode) => setReceiveSoundMode(mode)}
          customTypingName={customTypingName}
          onUploadTypingSound={(file) => void setCustomTypingSound(file)}
          onPreviewTypingSound={() => playTypingTap(true, typingSoundMode, customTypingUrl)}
        />
      ) : null}

      {/* Overlays */}
      <AssistantModal
        open={assistantOpen}
        chats={chats}
        stickers={stickers}
        onClose={() => setAssistantOpen(false)}
        onNotify={notify}
      />

      <BriefingModal
        open={briefingOpen}
        chats={chats}
        onClose={() => setBriefingOpen(false)}
        onNotify={notify}
      />

      {activeChat && (
        <SimulateIncomingModal
          open={simulateOpen}
          chat={activeChat}
          onClose={() => setSimulateOpen(false)}
          onDeliver={handleSimulateIncoming}
        />
      )}

      {/* Call Screen Overlay */}
      {activeCall && (
        <div className="phone-overlay z-50 flex flex-col items-center justify-between bg-[#0c0c10] px-6 py-14 text-white">
          <div className="space-y-1 text-center">
            <div className="text-xs text-white/50">
              Clawlink {activeCall.kind === 'video' ? 'video call' : 'call'}
            </div>
            <div className="text-sm text-success">00:04</div>
          </div>

          <div className="space-y-4 text-center">
            <div className="inline-block">
              <Avatar
                src={activeCall.avatarUrl}
                name={activeCall.name}
                size="xl"
                bgColor={activeCall.color}
              />
            </div>
            <h2 className="text-2xl font-medium">{activeCall.name}</h2>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() =>
                setActiveCall((c) => (c ? { ...c, speaker: !c.speaker } : null))
              }
              className={`flex size-14 items-center justify-center rounded-full ${
                activeCall.speaker ? 'bg-white text-[#111]' : 'bg-white/10 text-white'
              }`}
            >
              <Volume2 className="size-6" />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveCall((c) => (c ? { ...c, muted: !c.muted } : null))
              }
              className={`flex size-14 items-center justify-center rounded-full ${
                activeCall.muted ? 'bg-white text-[#111]' : 'bg-white/10 text-white'
              }`}
            >
              {activeCall.muted ? <MicOff className="size-6" /> : <Mic className="size-6" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveCall(null);
                notify('Call ended');
              }}
              aria-label="End call"
              className="flex size-16 items-center justify-center rounded-full bg-[#ff3b30] text-white"
            >
              <Phone className="size-7 rotate-[135deg]" />
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="claw-fade-up fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-foreground shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
