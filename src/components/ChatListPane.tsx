import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Search,
  MoreVertical,
  Pin,
  Check,
  CheckCheck,
  MessageSquarePlus,
  X,
  Users,
  Plus,
  ArrowLeft,
  Sparkles,
  Settings,
  Radio,
  Bot,
  UserPlus,
  Image as ImageIcon,
  Headphones,
  FileText,
  Sticker,
  BarChart3,
  MessageSquareDot,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Chat, ChatTag, CustomFilterList } from '../types';
import { Avatar } from './Avatar';
import { ClawlinkAiIcon } from './ClawlinkAiIcon';

interface ChatListPaneProps {
  chats: Chat[];
  selectedChatId: string;
  customLists: CustomFilterList[];
  onCreateCustomList: (list: Omit<CustomFilterList, 'id'>) => void;
  onUpdateCustomListChats: (listId: string, chatIds: string[]) => void;
  onCreateChat: (name: string, phone: string, isGroup: boolean) => void;
  onSelectChat: (id: string) => void;
  onOpenAssistant: () => void;
  onOpenBriefing: () => void;
  onOpenSimulate: () => void;
  onOpenSettings: () => void;
  onOpenToolsBroadcast: () => void;
  onTogglePin: (id: string) => void;
  onToggleUnread: (id: string) => void;
}

type BaseFilterKey =
  | 'all'
  | 'ai'
  | 'unread'
  | 'favourites'
  | 'groups'
  | 'friends'
  | 'vip'
  | 'pending';

type FilterKey = BaseFilterKey | `custom:${string}`;
type MediaFilterKey = 'all' | 'photo' | 'sticker' | 'voice' | 'document' | 'poll' | 'unread';

const BASE_CHIPS: Array<{ key: BaseFilterKey; label: string; dot?: string }> = [
  { key: 'all', label: 'All' },
  { key: 'ai', label: 'AI handoff', dot: '#FF3B30' },
  { key: 'unread', label: 'Unread' },
  { key: 'favourites', label: 'Favorite' },
  { key: 'groups', label: 'Groups' },
  { key: 'friends', label: 'Friends', dot: '#00A0DC' },
  { key: 'vip', label: 'VIP', dot: '#E040FB' },
  { key: 'pending', label: 'Pending testing', dot: '#9E9E9E' },
];

const MEDIA_FILTERS: Array<{ key: MediaFilterKey; label: string; Icon: React.FC<{ className?: string }> }> = [
  { key: 'photo', label: 'Photos', Icon: ImageIcon },
  { key: 'voice', label: 'Audio', Icon: Headphones },
  { key: 'document', label: 'Documents', Icon: FileText },
  { key: 'sticker', label: 'Stickers', Icon: Sticker },
  { key: 'poll', label: 'Polls', Icon: BarChart3 },
  { key: 'unread', label: 'Unread', Icon: MessageSquareDot },
];

const TAG_BADGE_MAP: Record<ChatTag, { label: string; colorClass: string }> = {
  ai: { label: 'AI HANDOFF', colorClass: 'bg-[#3D1418] text-[#FF6B6B]' },
  vip: { label: 'VIP', colorClass: 'bg-[#2A0A2A] text-[#E040FB]' },
  friends: { label: 'FRIENDS', colorClass: 'bg-[#0A2A3A] text-[#00A0DC]' },
  pending: { label: 'PENDING TESTING', colorClass: 'bg-[#2A2A2A] text-[#A8A8A8]' },
};

const LIST_COLORS = ['#25d366', '#1e9bf0', '#c86ae0', '#f43f5e', '#f59e0b', '#00a884'];

export const ChatListPane: React.FC<ChatListPaneProps> = ({
  chats,
  selectedChatId,
  customLists,
  onCreateCustomList,
  onUpdateCustomListChats,
  onCreateChat,
  onSelectChat,
  onOpenAssistant,
  onOpenBriefing,
  onOpenSimulate,
  onOpenSettings,
  onOpenToolsBroadcast,
  onTogglePin,
  onToggleUnread,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [mediaFilter, setMediaFilter] = useState<MediaFilterKey>('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [contextChatId, setContextChatId] = useState<string | null>(null);

  // New chat / action sheet from primary FAB
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatName, setNewChatName] = useState('');
  const [newChatPhone, setNewChatPhone] = useState('');
  const [newChatIsGroup, setNewChatIsGroup] = useState(false);

  // New custom list/group filter modal (+ button in filter bar)
  const [newListOpen, setNewListOpen] = useState(false);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [newListName, setNewListName] = useState('');
  const [newListColor, setNewListColor] = useState(LIST_COLORS[0]);
  const [newListChatIds, setNewListChatIds] = useState<Set<string>>(new Set());

  const chipsRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ down: boolean; x: number; scrollLeft: number; moved: boolean }>({
    down: false,
    x: 0,
    scrollLeft: 0,
    moved: false,
  });

  const countFor = (key: FilterKey): number | '' => {
    if (key === 'ai') return chats.filter((c) => c.tags.includes('ai')).length;
    if (key === 'unread') return chats.reduce((a, c) => a + c.unread, 0);
    if (key === 'groups') return chats.filter((c) => c.isGroup).length;
    if (key === 'friends') return chats.filter((c) => c.tags.includes('friends')).length;
    if (key === 'vip') return chats.filter((c) => c.tags.includes('vip')).length;
    if (key === 'pending') return chats.filter((c) => c.tags.includes('pending')).length;
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      const found = customLists.find((l) => l.id === id);
      return found ? found.chatIds.length : 0;
    }
    return '';
  };

  const activeFilterLabel = useMemo(() => {
    if (filter.startsWith('custom:')) {
      return customLists.find((l) => l.id === filter.slice(7))?.label || 'List';
    }
    return BASE_CHIPS.find((c) => c.key === filter)?.label || 'All';
  }, [filter, customLists]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chats
      .filter((c) => {
        if (searchOpen) return true;
        if (filter === 'unread') return c.unread > 0;
        if (filter === 'groups') return c.isGroup;
        if (filter === 'favourites') return c.pinned || c.tags.includes('friends');
        if (filter.startsWith('custom:')) {
          const list = customLists.find((l) => l.id === filter.slice(7));
          return list ? list.chatIds.includes(c.id) : false;
        }
        if (filter !== 'all') return c.tags.includes(filter as ChatTag);
        return true;
      })
      .filter((c) => {
        if (mediaFilter === 'all') return true;
        if (mediaFilter === 'unread') return c.unread > 0;
        return c.messages.some((m) => m.media?.type === mediaFilter);
      })
      .map((c) => {
        if (!q) return { chat: c, visualHit: null as string | null };
        const nameHit = c.name.toLowerCase().includes(q);
        const textHit = c.messages.some((m) => m.text.toLowerCase().includes(q));
        const mediaHit = c.messages.find(
          (m) =>
            m.media &&
            (m.media.visionDescription.toLowerCase().includes(q) ||
              m.media.keywords.some((k) => k.toLowerCase().includes(q)) ||
              (m.media.meaning && m.media.meaning.toLowerCase().includes(q)))
        );
        if (nameHit || textHit || mediaHit) {
          return { chat: c, visualHit: mediaHit?.media?.visionDescription || null };
        }
        return null;
      })
      .filter((item): item is { chat: Chat; visualHit: string | null } => item !== null)
      .sort((a, b) => Number(!!b.chat.pinned) - Number(!!a.chat.pinned));
  }, [chats, filter, customLists, mediaFilter, search, searchOpen]);

  const openCreateListModal = () => {
    setEditingListId(null);
    setNewListName('');
    setNewListColor(LIST_COLORS[0]);
    setNewListChatIds(new Set());
    setNewListOpen(true);
  };

  const openManageActiveCustomList = () => {
    if (!filter.startsWith('custom:')) return;
    const list = customLists.find((l) => l.id === filter.slice(7));
    if (!list) return;
    setEditingListId(list.id);
    setNewListName(list.label);
    setNewListColor(list.dotColor);
    setNewListChatIds(new Set(list.chatIds));
    setNewListOpen(true);
  };

  return (
    <div className="relative h-full flex flex-col bg-white dark:bg-[#0B1014] text-[#111b21] dark:text-white select-none overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {searchOpen ? (
          <motion.div
            key="search-mode"
            initial={{ opacity: 0.7, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0.7, y: 8 }}
            transition={{ duration: 0.14 }}
            className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#0B1014]"
          >
            {/* WhatsApp Search Top Bar */}
            <div className="mx-3 mt-2.5 h-[50px] rounded-full bg-[#f0f2f5] dark:bg-[#20272B] flex items-center gap-1.5 pl-1.5 pr-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearch('');
                  setMediaFilter('all');
                }}
                aria-label="Close search"
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-[#d6dde3] active:bg-white/10 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="flex-1 bg-transparent text-[15.5px] text-[#111b21] dark:text-white placeholder:text-[#8A949A] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#8A949A]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Media Filter Pills (matching screen-09) */}
            <div className="flex flex-wrap gap-2 px-4 pt-3.5 pb-3 border-b border-slate-200 dark:border-[#1B2226] shrink-0">
              {MEDIA_FILTERS.map((mf) => {
                const active = mediaFilter === mf.key;
                const FilterIcon = mf.Icon;
                return (
                  <button
                    key={mf.key}
                    type="button"
                    onClick={() => setMediaFilter(active ? 'all' : mf.key)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[13.5px] transition-colors ${
                      active
                        ? 'bg-[#d9fdd3] dark:bg-[#1F2B26] ring-1 ring-[#25d366] text-[#111b21] dark:text-white font-medium'
                        : 'bg-[#f0f2f5] dark:bg-[#20272B] text-slate-700 dark:text-[#D5DCE0]'
                    }`}
                  >
                    <FilterIcon className="w-4 h-4 text-[#9AA3A8]" />
                    <span>{mf.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Results */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden claw-scroll pb-24">
              <div className="px-4 py-2 text-[12px] font-semibold tracking-wider text-[#8A949A] uppercase bg-white dark:bg-[#0B1014] sticky top-0 z-10">
                {search.trim() ? 'Matching Chats & Media' : 'Chats'}
              </div>
              {rows.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#8696a0]">No results found</div>
              ) : (
                rows.map(({ chat, visualHit }) => (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => onSelectChat(chat.id)}
                    className="w-full px-4 py-3 flex items-center gap-3.5 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] active:bg-[#202c33] transition-colors"
                  >
                    <Avatar
                      src={chat.avatarUrl}
                      name={chat.name}
                      isGroup={chat.isGroup}
                      size="md"
                      bgColor={chat.avatarColor}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[16.5px] font-medium truncate">{chat.name}</div>
                      <div className="text-[14px] text-[#8696a0] truncate">
                        {visualHit
                          ? `🖼️ ${visualHit}`
                          : chat.messages[chat.messages.length - 1]?.text || chat.about}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="list-mode"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.14 }}
            className="flex-1 flex flex-col min-h-0"
          >
            {/* AppBar matching WhatsApp Business */}
            <header className="h-[60px] pl-4 pr-1.5 flex items-center justify-between bg-[#f0f2f5] dark:bg-[#0B1014] shrink-0">
              <span className="font-display text-[25px] font-extrabold tracking-[-0.5px] wa-title-glow">
                Claw-link
              </span>
              <div className="flex items-center relative">
                <button
                  type="button"
                  onClick={onOpenSimulate}
                  title="Camera / Test incoming photo"
                  aria-label="Camera"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-black/5 dark:hover:bg-white/[0.06] active:scale-95 transition-all"
                >
                  <Camera className="w-[22px] h-[22px]" />
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  title="More options"
                  aria-label="More options"
                  className="w-11 h-11 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-black/5 dark:hover:bg-white/[0.06] active:scale-95 transition-all"
                >
                  <MoreVertical className="w-[22px] h-[22px]" />
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-2 top-12 z-50 w-60 rounded-2xl bg-white dark:bg-[#1A2024] shadow-2xl border border-slate-200 dark:border-[#2A3237] py-2 text-[15px]">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setNewChatIsGroup(true);
                          setNewChatOpen(true);
                        }}
                        className="w-full px-5 py-3 text-left flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-[#2a3942] transition-colors"
                      >
                        <Users className="w-4 h-4 text-[#8696a0]" />
                        <span>New group</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openCreateListModal();
                        }}
                        className="w-full px-5 py-3 text-left flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-[#2a3942] transition-colors"
                      >
                        <Plus className="w-4 h-4 text-[#8696a0]" />
                        <span>New list</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenToolsBroadcast();
                        }}
                        className="w-full px-5 py-3 text-left flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-[#2a3942] transition-colors"
                      >
                        <Radio className="w-4 h-4 text-[#8696a0]" />
                        <span>New broadcast</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenBriefing();
                        }}
                        className="w-full px-5 py-3 text-left flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-[#2a3942] transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-[#25d366]" />
                        <span>Catch-up briefing</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenSimulate();
                        }}
                        className="w-full px-5 py-3 text-left flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-[#2a3942] transition-colors"
                      >
                        <Bot className="w-4 h-4 text-[#00a884]" />
                        <span>Simulate incoming</span>
                      </button>
                      <div className="h-px bg-slate-200 dark:bg-[#2a3942] my-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenSettings();
                        }}
                        className="w-full px-5 py-3 text-left flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-[#2a3942] font-medium transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#8696a0]" />
                        <span>Settings</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </header>

            {/* Scrollable Chat List Body */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden claw-scroll pb-28">
              {/* Pill Search Bar */}
              <div className="px-4 pt-1 pb-3">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="w-full h-[48px] rounded-[28px] bg-[#f0f2f5] dark:bg-[#20272B] flex items-center gap-3 px-4 text-[#8A949A] text-[16px] text-left hover:dark:bg-[#262E33] transition-colors"
                >
                  <Search className="w-[20px] h-[20px] text-[#9AA3A8] shrink-0" />
                  <span className="truncate">{filter === 'groups' ? 'Search group chats' : 'Search...'}</span>
                </button>
              </div>

              {/* Filter Chips + Plus Button */}
              <div
                ref={chipsRef}
                onPointerDown={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  const el = chipsRef.current;
                  if (!el) return;
                  dragState.current = {
                    down: true,
                    x: e.clientX,
                    scrollLeft: el.scrollLeft,
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  if (e.pointerType !== 'mouse') return;
                  const el = chipsRef.current;
                  if (!el || !dragState.current.down) return;
                  const dx = e.clientX - dragState.current.x;
                  if (Math.abs(dx) > 4) dragState.current.moved = true;
                  el.scrollLeft = dragState.current.scrollLeft - dx;
                }}
                onPointerUp={() => {
                  dragState.current.down = false;
                  setTimeout(() => {
                    dragState.current.moved = false;
                  }, 0);
                }}
                onPointerCancel={() => {
                  dragState.current.down = false;
                  dragState.current.moved = false;
                }}
                className="flex items-center gap-2 px-4 pt-0.5 pb-3 overflow-x-auto no-scrollbar touch-pan-x"
              >
                {BASE_CHIPS.map((chip) => {
                  const active = filter === chip.key;
                  const cnt = chip.key !== 'all' ? countFor(chip.key) : '';
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => {
                        if (!dragState.current.moved) setFilter(chip.key);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[20px] text-[14px] whitespace-nowrap shrink-0 border transition-all duration-150 ${
                        active
                          ? 'bg-[#d9fdd3] text-[#005c4b] border-[#25D366]/40 dark:bg-[#2A2A2A] dark:border-[#4A4A4A] dark:text-white font-medium'
                          : 'bg-transparent border-slate-300 dark:border-[#3A3A3A] text-slate-600 dark:text-[#B0B0B0] hover:dark:text-white'
                      }`}
                    >
                      {chip.dot && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: chip.dot }}
                        />
                      )}
                      <span>{chip.label}</span>
                      {cnt !== '' && cnt !== 0 && (
                        <span className="text-[13px] tabular-nums opacity-85">{cnt}</span>
                      )}
                    </button>
                  );
                })}

                {customLists.map((list) => {
                  const key: FilterKey = `custom:${list.id}`;
                  const active = filter === key;
                  return (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => {
                        if (!dragState.current.moved) setFilter(key);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[20px] text-[14px] whitespace-nowrap shrink-0 border transition-all duration-150 ${
                        active
                          ? 'bg-[#d9fdd3] text-[#005c4b] border-[#25D366]/40 dark:bg-[#2A2A2A] dark:border-[#4A4A4A] dark:text-white font-medium'
                          : 'bg-transparent border-slate-300 dark:border-[#3A3A3A] text-slate-600 dark:text-[#B0B0B0]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: list.dotColor }}
                      />
                      <span>{list.label}</span>
                      {list.chatIds.length > 0 && (
                        <span className="text-[13px] tabular-nums opacity-85">
                          {list.chatIds.length}
                        </span>
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={openCreateListModal}
                  aria-label="Add list or group filter"
                  title="Create new list filter"
                  className="w-8 h-8 rounded-full border border-slate-300 dark:border-[#3A3A3A] bg-transparent dark:bg-[#1F1F1F] text-slate-600 dark:text-[#B0B0B0] flex items-center justify-center shrink-0 hover:dark:bg-[#2A2A2A] active:scale-95 transition-all"
                >
                  <Plus className="w-[17px] h-[17px]" />
                </button>
              </div>

              {/* Chat Rows */}
              {rows.length === 0 ? (
                <div className="py-14 text-center text-sm text-[#8696a0]">No chats found</div>
              ) : (
                <div>
                  {rows.map(({ chat }) => {
                    const last = chat.messages[chat.messages.length - 1];
                    const isSelected = chat.id === selectedChatId;
                    const isUnread = chat.unread > 0;

                    const previewText = last
                      ? last.deleted
                        ? '⊘ You deleted this message'
                        : last.media
                        ? last.media.type === 'sticker'
                          ? 'Sticker'
                          : last.media.type === 'photo'
                          ? last.text || 'Photo'
                          : last.media.type === 'voice'
                          ? 'Voice message'
                          : last.media.type === 'poll'
                          ? last.media.pollQuestion || 'Poll'
                          : last.media.name || 'Document'
                        : last.text
                      : chat.about;

                    const mediaGlyph =
                      last?.media?.type === 'sticker'
                        ? '🖼️ '
                        : last?.media?.type === 'photo'
                        ? '🖼️ '
                        : last?.media?.type === 'voice'
                        ? '🎤 '
                        : last?.media?.type === 'document'
                        ? '▤ '
                        : last?.media?.type === 'poll'
                        ? '📊 '
                        : '';

                    return (
                      <div key={chat.id} className="relative">
                        {chat.communityParent && (
                          <div className="px-4 pt-2.5 pb-0.5 text-[13px] text-[#8696a0] flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            <span className="truncate">{chat.communityParent}</span>
                            <span>›</span>
                          </div>
                        )}

                        <div
                          onClick={() => onSelectChat(chat.id)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setContextChatId(chat.id);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') onSelectChat(chat.id);
                          }}
                          className={`px-4 py-3 min-h-[78px] flex items-center gap-3.5 cursor-pointer transition-colors duration-150 active:bg-[#141A1E] ${
                            isSelected
                              ? 'md:bg-[#e9edef] md:dark:bg-[#141A1E]'
                              : 'hover:bg-[#f5f6f6] dark:hover:bg-[#11171B]'
                          }`}
                        >
                          {/* Avatar (real profile photo OR fallback default person/group silhouette) */}
                          {chat.communityParent ? (
                            <div className="relative w-14 h-14 shrink-0">
                              <div className="absolute left-0 top-1.5 w-10 h-10 rounded-[12px] bg-[#20272B] -rotate-6 border border-white/[0.06]" />
                              <div className="relative w-11 h-11 rounded-[13px] bg-[#3A1A2A] text-[#FF8A80] flex items-center justify-center shadow-sm">
                                <Users className="w-5 h-5" />
                              </div>
                              <div className="absolute right-0 bottom-0 rounded-full border-2 border-[#0B1014]">
                                <Avatar
                                  src={chat.avatarUrl}
                                  name={chat.name}
                                  isGroup={chat.isGroup}
                                  size="xs"
                                  bgColor={chat.avatarColor}
                                />
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`rounded-full shrink-0 ${
                                chat.hasStatusRing
                                  ? 'p-[2px] border-[2px] border-[#25D366]'
                                  : ''
                              }`}
                            >
                              <Avatar
                                src={chat.avatarUrl}
                                name={chat.name}
                                isGroup={chat.isGroup}
                                size={chat.hasStatusRing ? 'md' : 'lg'}
                                bgColor={chat.avatarColor}
                              />
                            </div>
                          )}

                          {/* Metadata */}
                          <div className="min-w-0 flex-1 flex flex-col">
                            <div className="flex items-baseline gap-2">
                              <span
                                className={`flex-1 text-[16.5px] truncate ${
                                  isUnread
                                    ? 'wa-unread-name text-[#111b21] dark:text-white'
                                    : 'font-medium text-[#111b21] dark:text-white'
                                }`}
                              >
                                {chat.name}
                              </span>
                              <span
                                className={`text-[12.5px] tabular-nums shrink-0 ${
                                  isUnread
                                    ? 'wa-unread-time text-[#25D366]'
                                    : 'text-slate-500 dark:text-[#9E9E9E]'
                                }`}
                              >
                                {last?.time || ''}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                              {last?.from === 'out' && !last.deleted && (
                                <span className="shrink-0">
                                  {last.status === 'read' ? (
                                    <CheckCheck className="w-4 h-4 text-[#00A0DC]" />
                                  ) : last.status === 'delivered' ? (
                                    <CheckCheck className="w-4 h-4 text-[#9E9E9E]" />
                                  ) : (
                                    <Check className="w-4 h-4 text-[#9E9E9E]" />
                                  )}
                                </span>
                              )}

                              <p className="text-[14px] text-slate-500 dark:text-[#9E9E9E] truncate flex-1">
                                {chat.isGroup && last?.from === 'in' && last.sender
                                  ? `~ ${last.sender}: ${mediaGlyph}${previewText}`
                                  : `${mediaGlyph}${previewText}`}
                              </p>

                              {chat.mention && isUnread && (
                                <span className="w-[20px] h-[20px] rounded-full bg-[#25d366] text-[#111] text-[11.5px] font-extrabold flex items-center justify-center shrink-0">
                                  @
                                </span>
                              )}
                              {isUnread && (
                                <span className="min-w-[21px] h-[20px] px-1.5 rounded-full bg-[#25d366] text-[#111] text-[11.5px] font-bold inline-flex items-center justify-center gap-0.5 tabular-nums shrink-0">
                                  <span>{chat.unread}</span>
                                  {chat.communityParent && <span className="text-[12px] leading-none">›</span>}
                                </span>
                              )}
                              {chat.pinned && !isUnread && (
                                <Pin className="w-3.5 h-3.5 text-[#8696a0] shrink-0 rotate-45" />
                              )}
                            </div>

                            {chat.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {chat.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className={`px-1.5 py-0.5 rounded-[5px] text-[10px] font-bold tracking-wide ${TAG_BADGE_MAP[tag].colorClass}`}
                                  >
                                    {TAG_BADGE_MAP[tag].label}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {contextChatId === chat.id && (
                          <div className="absolute right-4 top-12 z-40 w-44 rounded-xl bg-white dark:bg-[#1f2c33] shadow-xl border border-slate-200 dark:border-[#2a3942] py-1 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                onTogglePin(chat.id);
                                setContextChatId(null);
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                            >
                              {chat.pinned ? 'Unpin chat' : 'Pin chat'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onToggleUnread(chat.id);
                                setContextChatId(null);
                              }}
                              className="w-full px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                            >
                              {chat.unread > 0 ? 'Mark as read' : 'Mark as unread'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setContextChatId(null)}
                              className="w-full px-4 py-2.5 text-left text-slate-400 hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                            >
                              Close
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {filter !== 'all' && filter !== 'unread' && filter !== 'groups' && (
                <button
                  type="button"
                  onClick={() => {
                    if (filter.startsWith('custom:')) {
                      openManageActiveCustomList();
                    } else {
                      openCreateListModal();
                    }
                  }}
                  className="w-full mt-4 pt-4 pb-2 border-t border-slate-200 dark:border-[#1a242b] text-center text-[#25d366] text-[15px] font-semibold"
                >
                  Manage {activeFilterLabel}
                </button>
              )}
            </div>

            {/* Compact Clawlink AI FAB (rounded-[14px] #232A2E above square white FAB matching screenshots) */}
            <button
              type="button"
              onClick={onOpenAssistant}
              aria-label="Ask Claw-link AI"
              title="Ask Claw-link AI"
              className="absolute right-5 bottom-[90px] w-[46px] h-[46px] rounded-[14px] bg-[#232A2E] text-white wa-fab-shadow border border-white/[0.08] flex items-center justify-center hover:bg-[#2C3439] active:scale-95 transition-all z-20"
            >
              <ClawlinkAiIcon className="w-[22px] h-[22px]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setNewChatIsGroup(false);
                setNewChatOpen(true);
              }}
              aria-label="New chat"
              title="New chat or group"
              className="absolute right-4 bottom-[18px] w-[56px] h-[56px] rounded-[16px] bg-[#25D366] dark:bg-white text-[#0B1014] wa-fab-shadow flex items-center justify-center active:scale-95 transition-all z-20"
            >
              <MessageSquarePlus className="w-[24px] h-[24px]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Chat / Group Modal */}
      {newChatOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#1F1F1F] border-t sm:border border-[#2A2A2A] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#25d366]" />
                <span>{newChatIsGroup ? 'New group' : 'New chat'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#232d33]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNewChatIsGroup(false)}
                className={`flex-1 py-2 rounded-full text-xs font-medium transition-colors ${
                  !newChatIsGroup ? 'bg-[#25d366] text-[#111]' : 'bg-[#202c33] text-[#aebac1]'
                }`}
              >
                Direct Chat
              </button>
              <button
                type="button"
                onClick={() => setNewChatIsGroup(true)}
                className={`flex-1 py-2 rounded-full text-xs font-medium transition-colors ${
                  newChatIsGroup ? 'bg-[#25d366] text-[#111]' : 'bg-[#202c33] text-[#aebac1]'
                }`}
              >
                Group Chat
              </button>
            </div>

            <input
              type="text"
              value={newChatName}
              onChange={(e) => setNewChatName(e.target.value)}
              placeholder={newChatIsGroup ? 'Group subject…' : 'Contact name…'}
              className="w-full h-11 px-4 rounded-xl bg-[#202c33] text-sm focus:outline-none focus:ring-1 focus:ring-[#25d366]"
            />

            {!newChatIsGroup && (
              <input
                type="tel"
                value={newChatPhone}
                onChange={(e) => setNewChatPhone(e.target.value)}
                placeholder="Phone number (e.g. +1 415 555 0188)"
                className="w-full h-11 px-4 rounded-xl bg-[#202c33] text-sm focus:outline-none focus:ring-1 focus:ring-[#25d366]"
              />
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setNewChatOpen(false);
                  onOpenSimulate();
                }}
                className="px-4 py-3 rounded-full bg-[#202c33] text-xs font-medium text-[#00a884] hover:bg-[#2a3942]"
              >
                Test Incoming
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newChatName.trim()) return;
                  onCreateChat(
                    newChatName.trim(),
                    newChatPhone.trim() || '+1 (555) 010-2400',
                    newChatIsGroup
                  );
                  setNewChatName('');
                  setNewChatPhone('');
                  setNewChatOpen(false);
                }}
                className="flex-1 py-3 rounded-full bg-[#25d366] text-[#111b21] font-semibold text-sm"
              >
                Start Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Manage Custom List Modal (+ Button) */}
      {newListOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#1F1F1F] border-t sm:border border-[#2A2A2A] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingListId ? 'Manage list' : 'New list filter'}
              </h3>
              <button
                type="button"
                onClick={() => setNewListOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#232d33]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingListId && (
              <>
                <input
                  type="text"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="List name (e.g. Clients, Study, Family)…"
                  className="w-full h-11 px-4 rounded-xl bg-[#202c33] text-sm focus:outline-none focus:ring-1 focus:ring-[#25d366]"
                />
                <div className="flex items-center gap-2.5">
                  <span className="text-xs text-[#8696a0]">Color:</span>
                  {LIST_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setNewListColor(col)}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        newListColor === col ? 'scale-125 ring-2 ring-white' : ''
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </>
            )}

            <div>
              <div className="text-xs text-[#8696a0] mb-2">Include chats &amp; groups:</div>
              <div className="max-h-52 overflow-y-auto claw-scroll space-y-1">
                {chats.map((c) => {
                  const checked = newListChatIds.has(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#1f2c33] cursor-pointer"
                    >
                      <span className="text-sm truncate">{c.name}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setNewListChatIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(c.id)) next.delete(c.id);
                            else next.add(c.id);
                            return next;
                          });
                        }}
                        className="accent-[#25d366] w-4 h-4"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (editingListId) {
                  onUpdateCustomListChats(editingListId, Array.from(newListChatIds));
                  setNewListOpen(false);
                  return;
                }
                if (!newListName.trim()) return;
                onCreateCustomList({
                  label: newListName.trim(),
                  dotColor: newListColor,
                  chatIds: Array.from(newListChatIds),
                });
                setNewListOpen(false);
              }}
              className="w-full py-3 rounded-full bg-[#25d366] text-[#111b21] font-semibold text-sm"
            >
              {editingListId ? 'Save list' : 'Create list'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
