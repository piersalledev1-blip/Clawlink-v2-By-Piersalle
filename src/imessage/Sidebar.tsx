import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Database,
  Eye,
  LifeBuoy,
  Palette,
  Shield,
  BellOff,
  Calendar,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  Headphones,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Mic,
  Sticker,
  User,
  UserX,
  Video,
  MoreVertical,
  Pin,
  Plus,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Chat, CustomFilterList, UserProfile } from '../types';
import { COUNTRY_CODES, flagOf } from './countries';
import { ClawMark, PresenceAvatar } from './ui';
import { useSfx } from './sounds';


const FILTER_COLORS = ['#0a84ff', '#32d74b', '#bf5af2', '#ff9f0a', '#ff375f', '#5e5ce6', '#64d2ff'];

function previewOf(chat: Chat) {
  const last = chat.messages.at(-1);
  if (!last) return chat.about;
  if (last.deleted) return 'Message deleted';
  if (last.media) {
    switch (last.media.type) {
      case 'photo':
        return last.text || 'Photo';
      case 'sticker':
        return 'Sticker';
      case 'voice':
        return 'Voice message';
      case 'poll':
        return last.media.pollQuestion || 'Poll';
      default:
        return last.media.name || 'Document';
    }
  }
  const body = last.text || '';
  if (last.from === 'in' && chat.isGroup && last.sender) return `${last.sender}: ${body}`;
  return body;
}

function dateLabelOf(chat: Chat): string {
  const last = chat.messages.at(-1);
  if (!last) return '';
  const d = new Date(last.timestamp || Date.now());
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  if (sameDay) return last.time || '';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  )
    return 'Yesterday';
  return `${d.getMonth() + 1}/${d.getDate()}/${`${d.getFullYear()}`.slice(2)}`;
}

const SEARCH_CATEGORY_LABELS: Record<string, string> = {
  photos: 'Photos',
  videos: 'Videos',
  links: 'Links',
  gifs: 'GIFs',
  audio: 'Audio',
  documents: 'Documents',
  stickers: 'Stickers',
  polls: 'Polls',
  events: 'Events',
  contacts: 'Contacts',
  'non-contacts': 'Non-contacts',
  'unread-cat': 'Unread',
};

const TAG_STYLES: Record<string, { label: string; className: string }> = {
  friends: { label: 'FRIENDS', className: 'bg-[#3883f8]/20 text-[#6db3f2]' },
  vip: { label: 'VIP', className: 'bg-[#a855f7]/25 text-[#d8b4fe]' },
  ai: { label: 'AI', className: 'bg-[#e5484d]/20 text-[#ff8a8e]' },
  pending: { label: 'PENDING', className: 'bg-surface-3 text-muted' },
};

function sortChats(chats: Chat[]) {
  return [...chats].sort((a, b) => {
    if (!!b.pinned !== !!a.pinned) return Number(!!b.pinned) - Number(!!a.pinned);
    const aLast = a.messages.at(-1)?.timestamp ?? 0;
    const bLast = b.messages.at(-1)?.timestamp ?? 0;
    return bLast - aLast;
  });
}

export function Sidebar({
  chats,
  selectedChatId,
  userProfile,
  customLists,
  onSelectChat,
  onCreateChat,
  onCreateCustomList,
  onOpenAssistant,
  onOpenBriefing,
  onOpenSettings,
  onResetWorkspace,
  onNotify,
}: {
  chats: Chat[];
  selectedChatId: string | null;
  userProfile: UserProfile;
  customLists: CustomFilterList[];
  onSelectChat: (id: string) => void;
  onCreateChat: (contact: { name: string; phone: string; handle: string; isGroup: boolean; participants?: string[] }) => void;
  onCreateCustomList: (list: Omit<CustomFilterList, 'id'>) => string;
  onOpenAssistant: () => void;
  onOpenBriefing: () => void;
  onOpenSettings: () => void;
  onResetWorkspace: () => void;
  onNotify: (message: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const sfx = useSfx();
  const [mediaCategory, setMediaCategory] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [filterColor, setFilterColor] = useState(FILTER_COLORS[0]);
  const [filterChatIds, setFilterChatIds] = useState<Set<string>>(new Set());
  const [composeOpen, setComposeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsPageOpen, setSettingsPageOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [country, setCountry] = useState(() => COUNTRY_CODES.find((c) => c.code === 'GH') || COUNTRY_CODES[0]);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');
  const [newIsGroup, setNewIsGroup] = useState(false);
  const [groupMembers, setGroupMembers] = useState<Set<string>>(new Set());
  const [filterQuery, setFilterQuery] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const chipsRef = useRef<HTMLDivElement | null>(null);
  const chipsDragRef = useRef({ down: false, startX: 0, startScroll: 0, moved: false });

  React.useEffect(() => {
    const focusSearch = () => {
      setSearchOpen(true);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    };
    window.addEventListener('clawlink:focus-search', focusSearch);
    return () => window.removeEventListener('clawlink:focus-search', focusSearch);
  }, []);

  const [initialLoading, setInitialLoading] = useState(true);
  const [skeleton, setSkeleton] = useState(false);
  React.useEffect(() => {
    // Local data is instant, so this normally never shows: the skeleton only
    // appears if loading takes longer than 450ms, and disappears with the data.
    const showTimer = window.setTimeout(() => setSkeleton(true), 450);
    const doneTimer = window.setTimeout(() => {
      setSkeleton(false);
      setInitialLoading(false);
    }, 950);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const messageHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: Array<{ chat: Chat; message: Chat['messages'][number] }> = [];
    for (const chat of chats) {
      if (chat.isAi) continue;
      for (const message of chat.messages) {
        if (message.deleted) continue;
        if (
          message.text.toLowerCase().includes(q) ||
          (message.media?.visionDescription || '').toLowerCase().includes(q)
        ) {
          hits.push({ chat, message });
        }
      }
    }
    return hits
      .sort((a, b) => (b.message.timestamp || 0) - (a.message.timestamp || 0))
      .slice(0, 8);
  }, [chats, query]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, '');
    let list = chats.filter((chat) => !chat.isAi && (filter === 'archived' ? chat.archived : !chat.archived));

    if (mediaCategory) {
      const hasMedia = (types: string[]) =>
        list.filter((chat) => chat.messages.some((m) => m.media && types.includes(m.media.type)));
      switch (mediaCategory) {
        case 'photos': list = hasMedia(['photo']); break;
        case 'videos': list = hasMedia(['video' as never]); break;
        case 'links': list = list.filter((chat) => chat.messages.some((m) => /https?:\/\//.test(m.text))); break;
        case 'gifs': list = hasMedia(['sticker']); break;
        case 'audio': list = hasMedia(['voice']); break;
        case 'documents': list = hasMedia(['document']); break;
        case 'stickers': list = hasMedia(['sticker']); break;
        case 'polls': list = hasMedia(['poll']); break;
        case 'events': list = []; break;
        case 'contacts': list = list.filter((chat) => !chat.isGroup && chat.kind !== 'channel'); break;
        case 'non-contacts': list = list.filter((chat) => chat.isGroup || chat.kind === 'channel'); break;
        case 'unread-cat': list = list.filter((chat) => chat.unread > 0); break;
      }
    }
    if (filter === 'unread') list = list.filter((chat) => chat.unread > 0);
    else if (filter === 'ai-handoff') list = list.filter((chat) => chat.aiEnabled || chat.aiMode === 'AI agent');
    else if (filter === 'favorites') list = list.filter((chat) => chat.pinned || chat.tags.includes('vip'));
    else if (filter === 'starred') list = list.filter((chat) => chat.messages.some((m) => m.starred));
    else if (filter === 'groups') list = list.filter((chat) => chat.isGroup || chat.kind === 'group');
    else if (filter === 'channels') list = list.filter((chat) => chat.kind === 'channel');
    else if (filter.startsWith('list:')) {
      const target = customLists.find((entry) => entry.id === filter.slice(5));
      list = target ? list.filter((chat) => target.chatIds.includes(chat.id)) : [];
    }

    if (!q) return sortChats(list);

    const scored = list
      .map((chat) => {
        const name = chat.name.toLowerCase();
        const handle = (chat.handle || '').toLowerCase().replace(/^@/, '');
        const phone = (chat.phone || '').toLowerCase();
        let score = -1;
        if (name.startsWith(q)) score = 0;
        else if (name.split(/\s+/).some((word) => word.startsWith(q))) score = 1;
        else if (name.includes(q)) score = 2;
        else if (handle.startsWith(q) || phone.replace(/[^0-9]/g, '').startsWith(q.replace(/[^0-9]/g, ''))) score = 3;
        else if (handle.includes(q) || phone.includes(q)) score = 4;
        else if (chat.messages.some((m) => m.text.toLowerCase().startsWith(q))) score = 5;
        else if (
          chat.messages.some(
            (m) =>
              m.text.toLowerCase().includes(q) ||
              (m.media?.visionDescription || '').toLowerCase().includes(q) ||
              (m.media?.meaning || '').toLowerCase().includes(q) ||
              (m.media?.keywords || []).some((k) => k.toLowerCase().includes(q))
          )
        )
          score = 6;
        return { chat, score };
      })
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => {
        if (a.score !== b.score) return a.score - b.score;
        if (!!b.chat.pinned !== !!a.chat.pinned) return Number(!!b.chat.pinned) - Number(!!a.chat.pinned);
        return (b.chat.messages.at(-1)?.timestamp ?? 0) - (a.chat.messages.at(-1)?.timestamp ?? 0);
      });
    return scored.map((entry) => entry.chat);
  }, [chats, query, filter, customLists, mediaCategory]);

  const unreadTotal = chats.filter((c) => !c.isAi).reduce((sum, chat) => sum + chat.unread, 0);

  const submitNewChat = () => {
    if (!newName.trim()) return;
    const digits = newPhone.replace(/[^0-9]/g, '');
    const phone =
      newIsGroup || digits ? `${country.dial} ${digits}`.trim() : 'No number saved';
    const handle = newUsername.trim()
      ? `@${newUsername.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9._]/g, '')}`
      : `@${newName.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'contact'}`;
    onCreateChat({
      name: newName.trim(),
      phone: newIsGroup ? phone : phone,
      handle,
      isGroup: newIsGroup,
      participants: newIsGroup ? Array.from(groupMembers) : undefined,
    });
    setNewName('');
    setNewPhone('');
    setNewUsername('');
    setNewIsGroup(false);
    setGroupMembers(new Set());
    setComposeOpen(false);
  };

  return (
    <aside className="relative flex min-h-0 w-full shrink-0 flex-col overflow-hidden bg-background">
      {/* Header — reference layout: title left, search + overflow right */}
      {searchOpen ? (
        <>
        <div className="flex shrink-0 items-center gap-1 px-2 pb-2 pt-3">
          <div className="flex h-11 flex-1 items-center gap-1.5 rounded-full bg-surface px-2">
            <button
              type="button"
              aria-label="Close search"
              onClick={() => {
                setSearchOpen(false);
                setQuery('');
              }}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:text-foreground"
            >
              <ArrowLeft className="size-5" />
            </button>
            {mediaCategory ? (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-accent py-1 pl-2.5 pr-1.5 text-[11px] font-medium text-accent-foreground">
                {SEARCH_CATEGORY_LABELS[mediaCategory]}
                <button
                  type="button"
                  aria-label="Clear category"
                  onClick={() => setMediaCategory(null)}
                  className="flex size-4 items-center justify-center rounded-full hover:bg-black/20"
                >
                  <X className="size-3" strokeWidth={3} />
                </button>
              </span>
            ) : null}
            <input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
                          placeholder={
                filter === 'groups'
                  ? 'Search group chats'
                  : filter === 'channels'
                    ? 'Search channels'
                    : 'Search...'
              }
              className="h-full min-w-0 flex-1 bg-transparent pr-2 text-[15px] outline-none placeholder:text-muted"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="shrink-0 pr-1 text-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 border-b border-border px-4 pb-3 pt-1">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'photos', label: 'Photos', Icon: ImageIcon },
                { id: 'videos', label: 'Videos', Icon: Video },
                { id: 'links', label: 'Links', Icon: Link2 },
                { id: 'gifs', label: 'GIFs', Icon: null },
                { id: 'audio', label: 'Audio', Icon: Headphones },
                { id: 'documents', label: 'Documents', Icon: FileText },
                { id: 'stickers', label: 'Stickers', Icon: Sticker },
                { id: 'polls', label: 'Polls', Icon: BarChart3 },
                { id: 'events', label: 'Events', Icon: Calendar },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = mediaCategory === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { sfx('tick'); setMediaCategory(active ? null : id); }}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] transition-all active:scale-95 ${
                    active ? 'bg-surface-2 font-medium text-foreground' : 'bg-surface text-foreground/75 hover:text-foreground'
                  }`}
                >
                  {Icon ? <Icon className="size-4 opacity-70" /> : <span className="text-[9px] font-bold opacity-60">GIF</span>}
                  {label}
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {(
              [
                { id: 'contacts', label: 'Contacts', Icon: User },
                { id: 'non-contacts', label: 'Non-contacts', Icon: UserX },
                { id: 'unread-cat', label: 'Unread', Icon: MessageSquare },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = mediaCategory === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { sfx('tick'); setMediaCategory(active ? null : id); }}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] transition-all active:scale-95 ${
                    active ? 'bg-surface-2 font-medium text-foreground' : 'bg-surface text-foreground/75 hover:text-foreground'
                  }`}
                >
                  <Icon className="size-4 opacity-70" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        </>
      ) : (
        <div className="flex shrink-0 items-center justify-between px-[18px] pb-3.5 pt-[18px]">
          <p className="truncate text-[23px] font-bold tracking-[0.1px]">Clawlink</p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="More options"
              onClick={() => { sfx('tick'); setProfileOpen((v) => !v); }}
              className="flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface active:bg-surface-2"
            >
              <MoreVertical className="size-[22px]" />
            </button>
          </div>

          {profileOpen ? (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
              <div className="claw-fade-up absolute right-3 top-16 z-50 w-64 rounded-md border border-border bg-surface p-1.5 shadow-2xl">
                <div className="px-3 pb-1.5 pt-1.5">
                  <p className="truncate text-[14px] font-semibold">{userProfile.name}</p>
                  <p className="truncate text-[11px] text-muted">{userProfile.about}</p>
                </div>
                <div className="my-1 h-px bg-border" />
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); setSettingsPageOpen(true); }}
                  className="flex w-full items-center gap-2 rounded px-2 py-2 text-[13px] hover:bg-surface-2"
                >
                  <SettingsIcon className="size-4 text-accent" /> Settings
                </button>
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); onOpenBriefing(); }}
                  className="flex w-full items-center gap-2 rounded px-2 py-2 text-[13px] hover:bg-surface-2"
                >
                  <Sparkles className="size-4 text-accent" /> Catch me up
                </button>
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); onOpenSettings(); }}
                  className="flex w-full items-center gap-2 rounded px-2 py-2 text-[13px] hover:bg-surface-2"
                >
                  <SettingsIcon className="size-4 text-accent" /> Sync &amp; settings
                </button>
                <button
                  type="button"
                  onClick={() => { setProfileOpen(false); onResetWorkspace(); }}
                  className="flex w-full items-center gap-2 rounded px-2 py-2 text-[13px] text-danger hover:bg-surface-2"
                >
                  <X className="size-4 text-danger" /> Reset workspace
                </button>
              </div>
            </>
          ) : null}
        </div>
      )}


      {!searchOpen ? (
        <button
          type="button"
          aria-label="Search chats"
          onClick={() => {
            sfx('pop');
            setSearchOpen(true);
            window.setTimeout(() => inputRef.current?.focus(), 30);
          }}
          className="mx-4 mb-2 flex h-11 shrink-0 items-center gap-2.5 rounded-full bg-surface px-4 text-left text-[15px] text-muted transition-colors hover:bg-surface-2"
        >
          <Search className="size-[18px] shrink-0" />
          <span className="truncate">
            {filter === 'groups'
              ? 'Search group chats'
              : filter === 'channels'
                ? 'Search channels'
                : 'Search...'}
          </span>
        </button>
      ) : null}

      {/* Conversation rows */}
      <div className="claw-scroll flex-1 overflow-y-auto overflow-x-hidden outline-none">
      {!searchOpen ? (
      <div
        ref={chipsRef}
        className="no-scrollbar flex shrink-0 cursor-grab items-center gap-2 overflow-x-auto px-4 pb-3 pt-1 active:cursor-grabbing"
        onPointerDown={(e) => {
          const el = chipsRef.current;
          if (!el) return;
          // No capture yet: a plain tap must reach the chip button untouched.
          // Capture engages only once the drag passes the threshold below.
          chipsDragRef.current = { down: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const drag = chipsDragRef.current;
          const el = chipsRef.current;
          if (!drag.down || !el) return;
          const dx = e.clientX - drag.startX;
          if (!drag.moved && Math.abs(dx) > 6) {
            drag.moved = true;
            try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          }
          if (drag.moved) el.scrollLeft = drag.startScroll - dx;
        }}
        onPointerUp={() => { chipsDragRef.current.down = false; }}
        onPointerCancel={() => { chipsDragRef.current.down = false; }}
        onClickCapture={(e) => {
          if (chipsDragRef.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            chipsDragRef.current.moved = false;
          }
        }}
      >
        {[
          { id: 'all', label: 'All', count: chats.filter((c) => !c.isAi).length },
          { id: 'ai-handoff', label: 'AI handoff', count: chats.filter((c) => c.aiEnabled).length, dot: '#e5484d' },
          { id: 'unread', label: 'Unread', count: unreadTotal },
          { id: 'favorites', label: 'Favorites', count: chats.filter((c) => c.pinned || c.tags.includes('vip')).length },
          { id: 'starred', label: 'Starred', count: chats.filter((c) => c.messages.some((m) => m.starred)).length },
          { id: 'groups', label: 'Groups', count: chats.filter((c) => c.isGroup).length },
          { id: 'channels', label: 'Channels', count: chats.filter((c) => c.kind === 'channel').length },
          ...(chats.some((c) => c.archived)
            ? [{ id: 'archived', label: 'Archived', count: chats.filter((c) => c.archived).length }]
            : []),
        ].map((preset) => {
          const active = filter === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => { sfx('tick'); setFilter(preset.id); }}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] transition-all ${
                active
                  ? 'border-transparent bg-surface-2 font-medium text-foreground'
                  : 'border-border text-muted hover:text-foreground'
              }`}
            >
              {'dot' in preset && preset.dot ? (
                <span className="mr-1.5 inline-block size-2 shrink-0 rounded-full" style={{ backgroundColor: preset.dot }} />
              ) : null}
              {preset.label}
              {preset.count > 0 ? <span className="ml-1 text-[11px] tabular-nums opacity-70">{preset.count}</span> : null}
            </button>
          );
        })}

        {customLists.map((list) => {
          const active = filter === `list:${list.id}`;
          return (
            <button
              key={list.id}
              type="button"
              onClick={() => setFilter(`list:${list.id}`)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] transition-all ${
                active ? 'border-transparent bg-surface-2 font-medium text-foreground' : 'border-border text-muted hover:text-foreground'
              }`}
            >
              <span className="size-2 rounded-sm" style={{ backgroundColor: list.dotColor }} />
              {list.label}
              <span className="text-[11px] tabular-nums opacity-70">{list.chatIds.length}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label="Add filter"
          className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted transition-colors hover:text-foreground"
        >
          <Plus className="size-3.5" />
        </button>
      </div>
      ) : null}


        {initialLoading && skeleton ? (
          <div className="px-[18px] py-3" aria-hidden>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-[15px] py-3">
                <span className="claw-shimmer size-12 shrink-0 rounded-full" />
                <span className="min-w-0 flex-1">
                  <span className="claw-shimmer block h-3.5 w-2/5 rounded" />
                  <span className="claw-shimmer mt-2 block h-3 w-4/5 rounded" />
                </span>
                <span className="claw-shimmer h-3 w-10 shrink-0 rounded" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm text-muted">
              {filter === 'ai-handoff'
                ? 'No AI handoff chats'
                : filter === 'archived'
                  ? 'No archived chats'
                  : filter === 'starred'
                    ? 'No starred messages yet'
                : query || mediaCategory
                  ? 'No conversations match your search.'
                  : 'No conversations yet.'}
            </p>
            {filter !== 'all' || query || mediaCategory ? (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                  setMediaCategory(null);
                }}
                className="mt-2 text-[13.5px] font-semibold text-success"
              >
                View all chats
              </button>
            ) : null}
          </div>
        ) : (
          rows.map((chat, idx) => {
            const staggerStep = Math.min(35, Math.max(8, 220 / Math.max(rows.length, 1)));
            const last = chat.messages.at(-1);
            const selected = chat.id === selectedChatId;
            const unread = chat.unread > 0;
            return (
              <button
                key={`${filter}:${mediaCategory}:${chat.id}`}
                type="button"
                style={{ animationDelay: `${idx * staggerStep}ms`, animationDuration: `${Math.max(180, 320 - staggerStep * 2)}ms` }}
                onClick={() => { sfx('click'); onSelectChat(chat.id); }}
                className={`claw-row-in relative flex w-full items-center gap-[15px] px-[18px] py-3 text-left transition-colors ${
                  selected ? 'bg-accent-soft' : 'hover:bg-surface/70'
                }`}
              >
                {selected ? (
                  <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" aria-hidden />
                ) : null}
                {chat.isAi ? (
                  <ClawMark size={44} className="rounded-full" />
                ) : chat.hasStatusRing ? (
                  <span className="shrink-0 rounded-full outline-2 outline-success outline-offset-2">
                    <PresenceAvatar name={chat.name} src={chat.avatarUrl} size={48} isGroup={chat.isGroup} />
                  </span>
                ) : (
                  <PresenceAvatar
                    name={chat.name}
                    src={chat.avatarUrl}
                    size={48}
                    isGroup={chat.isGroup}
                  />
                )}
                <span className="min-w-0 flex-1">
                  {chat.communityParent ? (
                    <span className="mb-px flex items-center gap-0.5 truncate text-[12px] text-muted">
                      <span className="truncate">{chat.communityParent}</span>
                      <ChevronRight className="size-3 shrink-0" />
                    </span>
                  ) : null}
                  <span className="flex items-baseline gap-2">
                    <span
                      className={`min-w-0 flex-1 truncate text-[16px] ${
                        unread ? 'font-semibold' : 'font-normal'
                      }`}
                    >
                      {chat.name}
                      {chat.isAi ? (
                        <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-px align-middle text-[9px] font-semibold uppercase tracking-wider text-accent">
                          AI
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-muted">
                      {last?.from === 'out' ? (
                        <span className="mr-1 inline-flex items-center align-middle text-muted">
                          {last.status === 'read' ? (
                            <CheckCheck className="size-3.5 text-accent" strokeWidth={2.5} />
                          ) : last.status === 'delivered' ? (
                            <CheckCheck className="size-3.5 opacity-70" strokeWidth={2.5} />
                          ) : (
                            <Check className="size-3" />
                          )}
                        </span>
                      ) : null}
                      {last?.media ? (
                        <span className="mr-1 inline-flex align-[-2px] text-muted">
                          {last.media.type === 'photo' ? (
                            <ImageIcon className="size-3.5" />
                          ) : last.media.type === 'sticker' ? (
                            <Sticker className="size-3.5" />
                          ) : last.media.type === 'voice' ? (
                            <Mic className="size-3.5" />
                          ) : last.media.type === 'poll' ? (
                            <BarChart3 className="size-3.5" />
                          ) : (
                            <FileText className="size-3.5" />
                          )}
                        </span>
                      ) : null}
                      {previewOf(chat)}
                    </span>
                    {chat.muted ? <BellOff className="size-3 shrink-0 text-muted" /> : null}
                  </span>
                  {chat.tags.length > 0 ? (
                    <span className="mt-1 flex flex-wrap gap-1">
                      {chat.tags.map((tag) => {
                        const style = TAG_STYLES[tag];
                        if (!style) return null;
                        return (
                          <span
                            key={tag}
                            className={`rounded-[4px] px-1.5 py-px text-[9px] font-semibold tracking-[0.08em] ${style.className}`}
                          >
                            {style.label}
                          </span>
                        );
                      })}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5 self-start pt-0.5">
                  <span className={`text-[12px] tabular-nums ${unread ? 'font-medium text-success' : 'text-muted'}`}>
                    {dateLabelOf(chat)}
                  </span>
                  <span className="flex items-center gap-1">
                    {chat.mention ? (
                      <span className="flex size-4 items-center justify-center rounded-full bg-success text-[10px] font-bold leading-none text-[#0b141a]">
                        @
                      </span>
                    ) : null}
                    {unread ? (
                      <span className="flex min-w-5 items-center justify-center rounded-full bg-success px-1.5 py-px text-[11px] font-bold leading-4 text-[#0b141a] tabular-nums">
                        {chat.unread}
                      </span>
                    ) : chat.pinned ? (
                      <Pin className="size-3.5 rotate-45 text-muted" />
                    ) : null}
                  </span>
                </span>
              </button>
            );
          })
        )}

        {!(initialLoading && skeleton) && messageHits.length > 0 ? (
          <div className="pb-2 pt-3">
            <p className="px-[18px] pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Messages
            </p>
            {messageHits.map(({ chat, message }) => (
              <button
                key={`${chat.id}-${message.id}`}
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className="flex w-full items-center gap-3 px-[18px] py-2.5 text-left transition-colors hover:bg-surface/70"
              >
                <PresenceAvatar name={chat.name} src={chat.avatarUrl} size={40} isGroup={chat.isGroup} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold">{chat.name}</span>
                  <span className="block truncate text-[12.5px] text-muted">
                    {message.from === 'out' ? 'You' : message.sender ? `${message.sender}: ` : ''}
                    {message.text || message.media?.visionDescription || 'Media'}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-muted">{message.time}</span>
              </button>
            ))}
          </div>
        ) : null}

        {filter === 'ai-handoff' || filter.startsWith('list:') ? (
          <button
            type="button"
            onClick={() => {
              if (filter === 'ai-handoff') onOpenAssistant();
              else setFilterOpen(true);
            }}
            className="w-full py-5 text-center text-[15px] font-semibold text-success transition-transform active:scale-[0.99]"
          >
            {filter === 'ai-handoff'
              ? 'Manage AI handoff'
              : `Manage ${customLists.find((entry) => entry.id === filter.slice(5))?.label || 'filter'}`}
          </button>
        ) : null}
      </div>

      {/* Floating actions, WhatsApp-style: Clawlink on top, new chat below */}
      <div className="pointer-events-none absolute bottom-[18px] right-[18px] z-30 flex flex-col items-center gap-2.5">
        <button
          type="button"
          aria-label="Open Clawlink chat"
          title="Clawlink AI"
          onClick={() => { sfx('pop'); onOpenAssistant(); }}
          className="pointer-events-auto flex size-12 items-center justify-center overflow-hidden rounded-[14px] border border-border bg-black shadow-lg transition-transform active:scale-95"
        >
          <ClawMark size={48} className="rounded-none" />
        </button>
        <button
          type="button"
          aria-label="New conversation"
          title="New chat"
          onClick={() => { sfx('open'); setComposeOpen(true); }}
          className="pointer-events-auto flex size-14 items-center justify-center rounded-[16px] bg-[#e9edef] text-[#0b141a] shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
        >
          <Plus className="size-6" strokeWidth={2.25} />
        </button>
      </div>


      {/* Settings page (shell for now; sub-pages built later) */}
      {settingsPageOpen ? (
        <div className="phone-overlay z-50 flex flex-col bg-background">
          <header className="flex shrink-0 items-center gap-1 border-b border-border px-1.5 py-2">
            <button
              type="button"
              aria-label="Back"
              onClick={() => setSettingsPageOpen(false)}
              className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
            >
              <ChevronLeft className="size-6" />
            </button>
            <h3 className="text-[16px] font-semibold">Settings</h3>
          </header>

          <div className="claw-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">
            <button
              type="button"
              onClick={() => onNotify('Profile page coming soon')}
              className="flex w-full items-center gap-3 rounded-md border border-border bg-surface/50 px-3 py-3 text-left"
            >
              <PresenceAvatar name={userProfile.name} size={44} showPresence={false} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{userProfile.name}</span>
                <span className="block truncate text-[12px] text-muted">{userProfile.about}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted" />
            </button>

            <div className="mt-4 overflow-hidden rounded-md border border-border">
              {(
                [
                  { label: 'Account', Icon: User },
                  { label: 'Chats', Icon: MessageSquare },
                  { label: 'Notifications', Icon: Bell },
                  { label: 'Storage and data', Icon: Database },
                  { label: 'Sync & settings', Icon: SettingsIcon, action: () => { setSettingsPageOpen(false); onOpenSettings(); } },
                  { label: 'Accessibility', Icon: Eye },
                  { label: 'Appearance', Icon: Palette },
                  { label: 'Privacy', Icon: Shield },
                  { label: 'Help', Icon: LifeBuoy },
                ] as const
              ).map(({ label, Icon, ...rest }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    const action = 'action' in rest ? rest.action : undefined;
                    if (action) action();
                    else onNotify(`${label} page coming soon`);
                  }}
                  className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-3.5 text-left last:border-0 hover:bg-surface/60"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-2 text-accent">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="flex-1 text-[14px]">{label}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted" />
                </button>
              ))}
            </div>

            <p className="mt-4 text-center text-[11px] text-muted">
              More settings pages are on the way.
            </p>
          </div>
        </div>
      ) : null}

      {/* Create filter — WhatsApp-style sheet */}
      {filterOpen ? (
        <div className="phone-overlay z-50 flex flex-col bg-background">
          <header className="flex shrink-0 items-center gap-1 border-b border-border px-1.5 py-2">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setFilterOpen(false)}
              className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
            >
              <ChevronLeft className="size-6" />
            </button>
            <h3 className="flex-1 text-[16px] font-semibold">New filter</h3>
            <button
              type="button"
              aria-label="Create filter"
              disabled={!filterName.trim()}
              onClick={() => {
                const id = onCreateCustomList({
                  label: filterName.trim(),
                  dotColor: filterColor,
                  chatIds: Array.from(filterChatIds),
                });
                setFilterName('');
                setFilterChatIds(new Set());
                setFilterQuery('');
                setFilterOpen(false);
                setFilter(`list:${id}`);
              }}
              className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-foreground transition-all enabled:active:scale-95 disabled:opacity-30"
            >
              <Check className="size-5" strokeWidth={2.5} />
            </button>
          </header>

          <div className="claw-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Filter name
              </span>
              <input
                autoFocus
                value={filterName}
                onChange={(event) => setFilterName(event.target.value)}
                placeholder="e.g. Family, Work, Studies"
                className="h-11 w-full rounded-md border border-border bg-surface px-3 text-[14px] outline-none focus:border-accent"
              />
            </label>

            <div className="mt-4 flex items-center gap-2.5">
              <span className="text-[12px] text-muted">Colour</span>
              {FILTER_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Colour ${color}`}
                  onClick={() => setFilterColor(color)}
                  className={`size-6 rounded-sm transition-transform ${
                    filterColor === color
                      ? 'scale-110 ring-2 ring-foreground/60 ring-offset-2 ring-offset-background'
                      : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <div className="mt-5 flex h-10 items-center gap-2 rounded-md bg-surface px-3">
              <Search className="size-4 shrink-0 text-muted" />
              <input
                value={filterQuery}
                onChange={(event) => setFilterQuery(event.target.value)}
                placeholder="Search chats and groups"
                className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted"
              />
              {filterQuery ? (
                <button type="button" aria-label="Clear" onClick={() => setFilterQuery('')} className="text-muted hover:text-foreground">
                  <X className="size-4" />
                </button>
              ) : null}
            </div>

            <p className="mb-1 mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              Add conversations · {filterChatIds.size} selected
            </p>

            {(
              [
                {
                  title: 'Chats',
                  items: chats.filter((c) => !c.isAi && !c.isGroup && c.kind !== 'channel'),
                },
                {
                  title: 'Groups',
                  items: chats.filter((c) => !c.isAi && (c.isGroup || c.kind === 'group')),
                },
                {
                  title: 'Channels',
                  items: chats.filter((c) => !c.isAi && c.kind === 'channel'),
                },
              ] as const
            ).map((section) => {
              const visible = section.items.filter((chat) =>
                chat.name.toLowerCase().includes(filterQuery.trim().toLowerCase())
              );
              if (visible.length === 0) return null;
              return (
                <div key={section.title} className="mt-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {section.title}
                  </p>
                  <div className="overflow-hidden rounded-md border border-border">
                    {visible.map((chat) => {
                      const checked = filterChatIds.has(chat.id);
                      return (
                        <button
                          key={chat.id}
                          type="button"
                          onClick={() =>
                            setFilterChatIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(chat.id)) next.delete(chat.id);
                              else next.add(chat.id);
                              return next;
                            })
                          }
                          className="flex w-full items-center gap-3 border-b border-border/60 bg-background px-3 py-2.5 text-left last:border-0 hover:bg-surface/60"
                        >
                          <PresenceAvatar name={chat.name} src={chat.avatarUrl} size={40} isGroup={chat.isGroup} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium">{chat.name}</span>
                            <span className="block truncate text-[11px] text-muted">
                              {chat.kind === 'channel' ? 'Channel' : chat.isGroup ? 'Group' : chat.phone}
                            </span>
                          </span>
                          <span
                            className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                              checked ? 'border-accent bg-accent text-accent-foreground' : 'border-border'
                            }`}
                          >
                            {checked ? <Check className="size-3" strokeWidth={3} /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {chats.filter((c) => !c.isAi && c.name.toLowerCase().includes(filterQuery.trim().toLowerCase())).length ===
            0 ? (
              <p className="py-8 text-center text-[13px] text-muted">No conversations match “{filterQuery}”.</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* New contact / new group — WhatsApp-style sheet */}
      {composeOpen ? (
        <div className="phone-overlay z-50 flex flex-col bg-background">
          <header className="flex shrink-0 items-center gap-1 border-b border-border px-1.5 py-2">
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                setComposeOpen(false);
                setCountryOpen(false);
              }}
              className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
            >
              <ChevronLeft className="size-6" />
            </button>
            <h3 className="flex-1 text-[16px] font-semibold">{newIsGroup ? 'New group' : 'New contact'}</h3>
            <button
              type="button"
              aria-label={newIsGroup ? 'Create group' : 'Save contact'}
              disabled={
                !newName.trim() ||
                (newIsGroup
                  ? groupMembers.size === 0
                  : !newPhone.replace(/[^0-9]/g, '') && !newUsername.trim())
              }
              onClick={submitNewChat}
              className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-foreground transition-all enabled:active:scale-95 disabled:opacity-30"
            >
              <Check className="size-5" strokeWidth={2.5} />
            </button>
          </header>

          <div className="claw-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-3">
            <div className="overflow-hidden rounded-md border border-border">
              <button
                type="button"
                onClick={() => setNewIsGroup(false)}
                className={`flex w-full items-center gap-3 px-3 py-3 text-left ${!newIsGroup ? 'bg-accent-soft' : 'hover:bg-surface'}`}
              >
                <span className="flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <UserPlus className="size-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-[14px] font-medium">New contact</span>
                  <span className="block text-[11.5px] text-muted">Add a person by name, number and username</span>
                </span>
                {!newIsGroup ? <Check className="size-4 text-accent" /> : null}
              </button>
              <div className="h-px bg-border" />
              <button
                type="button"
                onClick={() => setNewIsGroup(true)}
                className={`flex w-full items-center gap-3 px-3 py-3 text-left ${newIsGroup ? 'bg-accent-soft' : 'hover:bg-surface'}`}
              >
                <span className="flex size-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <Users className="size-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-[14px] font-medium">New group</span>
                  <span className="block text-[11.5px] text-muted">Name the group, then add participants</span>
                </span>
                {newIsGroup ? <Check className="size-4 text-accent" /> : null}
              </button>
            </div>

            {!newIsGroup ? (
              <div className="mt-5 space-y-4">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Name
                  </span>
                  <input
                    autoFocus
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="Contact name"
                    className="h-11 w-full rounded-md border border-border bg-surface px-3 text-[14px] outline-none focus:border-accent"
                  />
                </label>

                <div>
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Phone
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCountryQuery('');
                        setCountryOpen(true);
                      }}
                      className="flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-[13px] hover:bg-surface-2"
                      aria-label="Choose country code"
                    >
                      <span aria-hidden>{flagOf(country.code)}</span>
                      <span className="tabular-nums">{country.dial}</span>
                      <span className="text-muted">▾</span>
                    </button>
                    <input
                      value={newPhone}
                      inputMode="tel"
                      onChange={(event) => setNewPhone(event.target.value.replace(/[^0-9 ]/g, ''))}
                      placeholder="Phone number"
                      className="h-11 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-[14px] outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Username
                  </span>
                  <div className="flex h-11 items-center rounded-md border border-border bg-surface px-3 focus-within:border-accent">
                    <span className="shrink-0 text-[14px] text-muted">@</span>
                    <input
                      value={newUsername}
                      onChange={(event) =>
                        setNewUsername(event.target.value.replace(/[^a-zA-Z0-9._]/g, ''))
                      }
                      placeholder="username"
                      className="h-full min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none"
                    />
                  </div>
                </label>
              </div>
            ) : (
              <div className="mt-5">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Group name
                  </span>
                  <input
                    autoFocus
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="e.g. Family, Project X"
                    className="h-11 w-full rounded-md border border-border bg-surface px-3 text-[14px] outline-none focus:border-accent"
                  />
                </label>

                <div className="mt-4 flex h-10 items-center gap-2 rounded-md bg-surface px-3">
                  <Search className="size-4 shrink-0 text-muted" />
                  <input
                    value={memberQuery}
                    onChange={(event) => setMemberQuery(event.target.value)}
                    placeholder="Search people"
                    className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted"
                  />
                </div>
                <p className="mb-1 mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Add participants · {groupMembers.size} selected
                </p>
                <div className="overflow-hidden rounded-md border border-border">
                  {chats
                    .filter((c) => !c.isAi && !c.isGroup && c.kind !== 'channel')
                    .filter((c) => c.name.toLowerCase().includes(memberQuery.trim().toLowerCase()))
                    .map((person) => {
                      const checked = groupMembers.has(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() =>
                            setGroupMembers((prev) => {
                              const next = new Set(prev);
                              if (next.has(person.id)) next.delete(person.id);
                              else next.add(person.id);
                              return next;
                            })
                          }
                          className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-2.5 text-left last:border-0 hover:bg-surface/60"
                        >
                          <PresenceAvatar name={person.name} src={person.avatarUrl} size={40} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium">{person.name}</span>
                            <span className="block truncate text-[11px] text-muted">
                              {person.handle} · {person.phone}
                            </span>
                          </span>
                          <span
                            className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                              checked ? 'border-accent bg-accent text-accent-foreground' : 'border-border'
                            }`}
                          >
                            {checked ? <Check className="size-3" strokeWidth={3} /> : null}
                          </span>
                        </button>
                      );
                    })}
                </div>
                {chats.filter(
                  (c) =>
                    !c.isAi &&
                    !c.isGroup &&
                    c.kind !== 'channel' &&
                    c.name.toLowerCase().includes(memberQuery.trim().toLowerCase())
                ).length === 0 ? (
                  <p className="py-6 text-center text-[12.5px] text-muted">
                    No contacts match “{memberQuery}”.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {/* Country picker */}
          {countryOpen ? (
            <div className="phone-overlay z-50 flex flex-col bg-background">
              <header className="flex shrink-0 items-center gap-1 border-b border-border px-1.5 py-2">
                <button
                  type="button"
                  aria-label="Back"
                  onClick={() => setCountryOpen(false)}
                  className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <h3 className="text-[16px] font-semibold">Country</h3>
              </header>
              <div className="shrink-0 border-b border-border px-3 py-2.5">
                <div className="flex h-10 items-center gap-2 rounded-md bg-surface px-3">
                  <Search className="size-4 shrink-0 text-muted" />
                  <input
                    autoFocus
                    value={countryQuery}
                    onChange={(event) => setCountryQuery(event.target.value)}
                    placeholder="Search countries or +254"
                    className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted"
                  />
                  {countryQuery ? (
                    <button type="button" aria-label="Clear" onClick={() => setCountryQuery('')} className="text-muted hover:text-foreground">
                      <X className="size-4" />
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="claw-scroll min-h-0 flex-1 overflow-y-auto">
                {COUNTRY_CODES.filter((c) => {
                  const q = countryQuery.trim().toLowerCase();
                  return (
                    !q ||
                    c.label.toLowerCase().includes(q) ||
                    c.code.toLowerCase().includes(q) ||
                    c.dial.includes(q.replace('+', ''))
                  );
                }).map((c) => {
                  const selected = country.code === c.code && country.dial === c.dial;
                  return (
                    <button
                      key={`${c.code}-${c.dial}-${c.label}`}
                      type="button"
                      onClick={() => {
                        setCountry(c);
                        setCountryOpen(false);
                      }}
                      className="flex w-full items-center gap-3 border-b border-border/60 px-4 py-3 text-left hover:bg-surface"
                    >
                      <span className="text-[20px] leading-none" aria-hidden>
                        {flagOf(c.code)}
                      </span>
                      <span className="flex-1 truncate text-[14px]">{c.label}</span>
                      <span className="tabular-nums text-[13px] text-muted">{c.dial}</span>
                      {selected ? <Check className="size-4 shrink-0 text-accent" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
