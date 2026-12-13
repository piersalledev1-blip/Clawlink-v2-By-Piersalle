export type ChatTag = 'ai' | 'vip' | 'friends' | 'pending';

export type MessageStatus = 'sent' | 'delivered' | 'read';

export type MediaType = 'photo' | 'sticker' | 'voice' | 'document' | 'poll';

export type AiMode = 'My reply' | 'Suggestions' | 'AI agent';

export type ChatPermission = 'Trusted' | 'Standard' | 'Restricted' | 'Blocked';

export type WallpaperPresetId = 'default' | 'theme-1' | 'theme-2' | 'custom';
export type BubbleColorId = 'emerald' | 'teal' | 'gold';

export interface ChatThemeSettings {
  wallpaper: WallpaperPresetId;
  customWallpaperUrl?: string;
  bubbleColor: BubbleColorId;
  fontSize: 'small' | 'medium' | 'large';
  enterToSend: boolean;
}

export interface UserProfile {
  name: string;
  about: string;
  phone: string;
  avatarUrl?: string;
}

export interface PollOption {
  label: string;
  votes: number;
  voted?: boolean;
}

export interface MediaAttachment {
  type: MediaType;
  url?: string;
  name?: string;
  sha256: string;
  visionDescription: string;
  meaning?: string;
  mood?: string;
  keywords: string[];
  durationSec?: number;
  fileSizeLabel?: string;
  pollQuestion?: string;
  pollOptions?: PollOption[];
  packName?: string;
  packCount?: number;
  viewOnce?: boolean;
  viewedOnce?: boolean;
}

export interface ReplyContext {
  id: string;
  sender: string;
  text: string;
  previewType?: 'photo' | 'sticker' | 'voice' | 'document';
}

export interface Message {
  id: string;
  from: 'in' | 'out';
  sender?: string;
  text: string;
  day?: string;
  time: string;
  timestamp: number;
  status?: MessageStatus;
  reaction?: string;
  replyTo?: ReplyContext;
  media?: MediaAttachment;
  aiGenerated?: boolean;
  deleted?: boolean;
  starred?: boolean;
  editedAt?: string;
  forwarded?: boolean;
}

export interface Chat {
  id: string;
  isAi?: boolean;
  kind?: 'private' | 'group' | 'channel';
  name: string;
  phone: string;
  handle: string;
  about: string;
  isGroup: boolean;
  isBusiness?: boolean;
  membersLabel?: string;
  communityParent?: string;
  avatarColor: string;
  avatarUrl?: string;
  hasStatusRing?: boolean;
  unread: number;
  mention?: boolean;
  pinned?: boolean;
  archived?: boolean;
  pinnedMessageId?: string | null;
  muted?: boolean;
  blocked?: boolean;
  aiEnabled: boolean;
  aiMode: AiMode;
  permission: ChatPermission;
  chatTheme?: WallpaperPresetId;
  customChatWallpaperUrl?: string;
  /** Per-chat theme overrides; undefined = follow the global (all-chats) setting. */
  themeWallpaperId?: string;
  themeBubbleColor?: string;
  themeIncomingBubbleColor?: string;
  themeBubbleCustom?: boolean;
  themeAccentId?: string;
  tags: ChatTag[];
  notes: string;
  messages: Message[];
}

export interface CallRecord {
  id: string;
  name: string;
  handle?: string;
  direction: 'in' | 'out' | 'missed';
  kind: 'voice' | 'video';
  time: string;
  duration?: string;
  avatarColor: string;
  avatarUrl?: string;
}

export interface StatusUpdate {
  id: string;
  author: string;
  chatId?: string;
  avatarUrl?: string;
  timeAgo: string;
  caption: string;
  imageUrl?: string;
  gradient?: string;
  viewed: boolean;
  likes: number;
  liked?: boolean;
  isOwn?: boolean;
}

export interface ChannelPost {
  id: string;
  text: string;
  imageUrl?: string;
  time: string;
  reactions: Record<string, number>;
  myReaction?: string;
}

export interface ChannelItem {
  id: string;
  name: string;
  description: string;
  followersCount: number;
  following: boolean;
  verified?: boolean;
  muted?: boolean;
  isOwned?: boolean;
  avatarColor: string;
  avatarUrl?: string;
  posts: ChannelPost[];
}

export type ReplyStyle = 'casual' | 'concise' | 'professional' | 'custom';

export interface AiCapabilities {
  globalAutoReply: boolean;
  directMessages: boolean;
  groupChats: boolean;
  mentionOnlyInGroups: boolean;
  humanTypingDelay: boolean;
  photosVision: boolean;
  stickers: boolean;
  documents: boolean;
  voiceNotes: boolean;
  autoArchiveVault: boolean;
}

export interface KeywordRule {
  id: string;
  keyword: string;
  matchType: 'contains' | 'exact';
  action: 'auto_reply' | 'tag_vip' | 'ai_handoff';
  responseText: string;
  enabled: boolean;
}

export interface ScheduledMessage {
  id: string;
  chatId: string;
  chatName: string;
  text: string;
  scheduledFor: string;
  status: 'queued' | 'sent';
  media?: MediaAttachment;
}

export interface AwayModeConfig {
  enabled: boolean;
  quietStart: string;
  quietEnd: string;
  vipBypass: boolean;
  awayMessage: string;
}

export type StickerDetailLevel = 'concise' | 'detailed' | 'emoji_only' | 'literal';

export type VaultNoteGrouping = 'per_chat_daily' | 'single_daily_digest' | 'per_chat_continuous';

export interface VaultSyncConfig {
  localPhoneArchive: boolean;
  obsidianEnabled: boolean;
  notionEnabled: boolean;
  vaultName: string;
  noteGrouping: VaultNoteGrouping;
  includeFrontmatter: boolean;
  includeVisionNotes: boolean;
  capturePersonal: boolean;
  captureGroups: boolean;
  captureMediaOnly: boolean;
  lastSyncedAt?: string;
}

export interface CustomFilterList {
  id: string;
  label: string;
  dotColor: string;
  chatIds: string[];
}

export interface StickerRecord {
  id: string;
  sha256: string;
  url: string;
  name: string;
  mediaType: 'sticker' | 'photo';
  meaning: string;
  description: string;
  mood: string;
  keywords: string[];
  usageCount: number;
  firstSeen: string;
  lastSender: string;
}

export type MainNavTab = 'Chats' | 'Calls' | 'Updates' | 'Tools';

export type SyncCadence = 'every_message' | 'every_n_messages' | 'every_minutes' | 'daily';

export interface SyncSettings {
  local: {
    enabled: boolean;
    folderName: string | null;
  };
  obsidian: {
    enabled: boolean;
    mode: 'rest' | 'paid';
    url: string;
    apiKey: string;
    folder: string;
    cadence: SyncCadence;
    value: number;
  };
  notion: {
    enabled: boolean;
    token: string;
    databaseId: string;
    cadence: SyncCadence;
    value: number;
  };
}
