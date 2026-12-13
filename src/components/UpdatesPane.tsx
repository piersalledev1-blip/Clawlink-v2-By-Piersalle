import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Plus,
  Heart,
  X,
  Send,
  Search,
  MoreVertical,
  Pencil,
  Camera,
  Settings,
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellOff,
  Trash2,
  ImagePlus,
  ChevronLeft,
  ChevronRight,
  Radio,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ChannelItem, StatusUpdate, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface UpdatesPaneProps {
  statuses: StatusUpdate[];
  channels: ChannelItem[];
  userProfile: UserProfile;
  onAddStatus: (caption: string, imageUrl?: string, gradient?: string) => void;
  onDeleteStatus: (id: string) => void;
  onMarkStatusViewed: (id: string) => void;
  onToggleLikeStatus: (id: string) => void;
  onReplyToStatus: (status: StatusUpdate, text: string) => void;
  onToggleFollowChannel: (id: string) => void;
  onToggleMuteChannel: (id: string) => void;
  onReactChannelPost: (channelId: string, postId: string, emoji: string) => void;
  onCreateChannel: (name: string, description: string, avatarUrl?: string) => void;
  onPublishChannelPost: (channelId: string, text: string, imageUrl?: string) => void;
  onNotify: (msg: string) => void;
  onOpenSettings: () => void;
  onOpenBroadcast: () => void;
}

const STORY_GRADIENTS = [
  'linear-gradient(155deg, #005c4b 0%, #0b141a 100%)',
  'linear-gradient(155deg, #1d4ed8 0%, #0f172a 100%)',
  'linear-gradient(155deg, #7c3aed 0%, #1e1b4b 100%)',
  'linear-gradient(155deg, #be185d 0%, #2a1020 100%)',
  'linear-gradient(155deg, #b45309 0%, #1c1917 100%)',
];

const CHANNEL_REACTION_EMOJIS = ['👍', '❤️', '🔥', '🎉'];

export const UpdatesPane: React.FC<UpdatesPaneProps> = ({
  statuses,
  channels,
  userProfile,
  onAddStatus,
  onDeleteStatus,
  onMarkStatusViewed,
  onToggleLikeStatus,
  onReplyToStatus,
  onToggleFollowChannel,
  onToggleMuteChannel,
  onReactChannelPost,
  onCreateChannel,
  onPublishChannelPost,
  onNotify,
  onOpenSettings,
  onOpenBroadcast,
}) => {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [storyProgress, setStoryProgress] = useState(0);
  const [storyPaused, setStoryPaused] = useState(false);

  const [addStatusOpen, setAddStatusOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [statusImageUrl, setStatusImageUrl] = useState<string | undefined>(undefined);
  const [statusGradient, setStatusGradient] = useState(STORY_GRADIENTS[0]);
  const [replyText, setReplyText] = useState('');

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  // Channels state
  const [channelFilter, setChannelFilter] = useState<'all' | 'following' | 'explore'>('all');
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [newChannelOpen, setNewChannelOpen] = useState(false);
  const [newChName, setNewChName] = useState('');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChAvatar, setNewChAvatar] = useState<string | undefined>(undefined);
  const [channelPostDraft, setChannelPostDraft] = useState('');

  const statusImgRef = useRef<HTMLInputElement | null>(null);
  const channelAvatarRef = useRef<HTMLInputElement | null>(null);

  const activeStory = viewerIndex !== null ? statuses[viewerIndex] || null : null;
  const activeChannel = channels.find((c) => c.id === activeChannelId) || null;
  const ownStatuses = statuses.filter((s) => s.isOwn);
  const contactStatuses = statuses.filter((s) => !s.isOwn);

  const filteredContactStatuses = contactStatuses.filter(
    (s) =>
      !searchQuery.trim() ||
      s.author.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      s.caption.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const filteredChannels = channels.filter((ch) => {
    const matchesSearch =
      !searchQuery.trim() ||
      ch.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      ch.description.toLowerCase().includes(searchQuery.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (channelFilter === 'following') return ch.following;
    if (channelFilter === 'explore') return !ch.following;
    return true;
  });

  // Mark story viewed when opened
  useEffect(() => {
    if (activeStory && !activeStory.viewed) {
      onMarkStatusViewed(activeStory.id);
    }
  }, [activeStory?.id]);

  // Auto-advance active story every 6 seconds
  useEffect(() => {
    if (viewerIndex === null || !activeStory || storyPaused) return;
    setStoryProgress(0);
    const interval = window.setInterval(() => {
      setStoryProgress((prev) => {
        if (prev >= 100) {
          if (viewerIndex < statuses.length - 1) {
            setViewerIndex(viewerIndex + 1);
            return 0;
          }
          setViewerIndex(null);
          return 0;
        }
        return prev + 2;
      });
    }, 120);
    return () => window.clearInterval(interval);
  }, [viewerIndex, activeStory?.id, storyPaused, statuses.length]);

  const handleStatusImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setStatusImageUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleChannelAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setNewChAvatar(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  // Dedicated Channel Feed View
  if (activeChannel) {
    return (
      <motion.div
        initial={{ opacity: 0.8, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.15 }}
        className="h-full flex flex-col bg-[#0b141a] text-[#e9edef] select-none overflow-hidden"
      >
        <header className="h-[60px] px-2 flex items-center gap-2 bg-[#0b141a] border-b border-[#1f2c33] shrink-0">
          <button
            type="button"
            onClick={() => setActiveChannelId(null)}
            aria-label="Back to Updates"
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Avatar
            src={activeChannel.avatarUrl}
            name={activeChannel.name}
            size="sm"
            bgColor={activeChannel.avatarColor}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-[15.5px] truncate">{activeChannel.name}</span>
              {activeChannel.verified && (
                <BadgeCheck className="w-4 h-4 text-[#00a884] shrink-0" />
              )}
            </div>
            <div className="text-[12px] text-[#8696a0] tabular-nums">
              {activeChannel.followersCount.toLocaleString()} followers
            </div>
          </div>
          {activeChannel.following && (
            <button
              type="button"
              onClick={() => {
                onToggleMuteChannel(activeChannel.id);
                onNotify(activeChannel.muted ? 'Channel unmuted' : 'Channel muted');
              }}
              aria-label="Toggle mute"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#aebac1] hover:bg-white/10"
            >
              {activeChannel.muted ? <BellOff className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleFollowChannel(activeChannel.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              activeChannel.following
                ? 'bg-[#202c33] text-[#e9edef] border border-[#2a3942]'
                : 'bg-[#25d366] text-[#0b141a]'
            }`}
          >
            {activeChannel.following ? 'Following' : 'Follow'}
          </button>
        </header>

        <div className="flex-1 overflow-y-auto claw-scroll p-4 space-y-3">
          <div className="rounded-2xl bg-[#182229] border border-[#202c33] p-3.5 text-xs text-[#aebac1] leading-relaxed">
            {activeChannel.description}
          </div>

          {activeChannel.posts.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#8696a0]">
              No updates posted yet.
            </div>
          ) : (
            activeChannel.posts.map((post) => (
              <div
                key={post.id}
                className="rounded-2xl bg-[#202c33] border border-white/[0.04] overflow-hidden shadow-sm"
              >
                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full max-h-52 object-cover"
                  />
                )}
                <div className="p-3.5 space-y-2.5">
                  <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap text-[#e9edef]">
                    {post.text}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {CHANNEL_REACTION_EMOJIS.map((emoji) => {
                        const count = post.reactions[emoji] || 0;
                        const active = post.myReaction === emoji;
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => onReactChannelPost(activeChannel.id, post.id, emoji)}
                            className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 transition-colors ${
                              active
                                ? 'bg-[#005c4b] text-white border border-[#25d366]/40'
                                : 'bg-[#141e25] text-[#aebac1] hover:bg-[#2a3942]'
                            }`}
                          >
                            <span>{emoji}</span>
                            {count > 0 && <span className="tabular-nums text-[11px]">{count}</span>}
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-[#8696a0] shrink-0">{post.time}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {activeChannel.isOwned && (
          <div className="p-3 bg-[#0b141a] border-t border-[#1f2c33] flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={channelPostDraft}
              onChange={(e) => setChannelPostDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && channelPostDraft.trim()) {
                  onPublishChannelPost(activeChannel.id, channelPostDraft.trim());
                  setChannelPostDraft('');
                }
              }}
              placeholder="Post an update to your channel…"
              className="flex-1 h-10 px-4 rounded-full bg-[#202c33] text-sm text-white placeholder:text-[#8696a0] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!channelPostDraft.trim()) return;
                onPublishChannelPost(activeChannel.id, channelPostDraft.trim());
                setChannelPostDraft('');
              }}
              className="w-10 h-10 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <div className="relative h-full flex flex-col bg-white dark:bg-[#0B1014] text-[#111b21] dark:text-white select-none overflow-hidden">
      <header className="h-[60px] pl-4 pr-1.5 flex items-center justify-between bg-[#f0f2f5] dark:bg-[#0B1014] shrink-0">
        {searchOpen ? (
          <div className="flex items-center gap-2 w-full pr-2">
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search status & channels…"
              className="flex-1 h-10 px-4 rounded-full bg-[#e9edef] dark:bg-[#20272B] text-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery('');
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            <span className="font-display text-[25px] font-extrabold tracking-[-0.5px] wa-title-glow">Updates</span>
            <div className="flex items-center relative">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search updates"
                className="w-11 h-11 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-white/[0.06] transition-colors"
              >
                <Search className="w-[22px] h-[22px]" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="More options"
                className="w-11 h-11 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-white/[0.06] transition-colors"
              >
                <MoreVertical className="w-[22px] h-[22px]" />
              </button>

              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-2 top-12 z-50 w-52 rounded-2xl bg-white dark:bg-[#1F1F1F] shadow-2xl border border-slate-200 dark:border-[#2A2A2A] py-2 text-[15px]">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setAddStatusOpen(true);
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                    >
                      Add status update
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setNewChannelOpen(true);
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                    >
                      Create channel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="w-full px-5 py-3 text-left flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                    >
                      <Settings className="w-4 h-4 text-[#8696a0]" />
                      <span>Settings</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </header>

      <div className="flex-1 overflow-y-auto overflow-x-hidden claw-scroll pb-28">
        {/* SECTION 1: STATUS (STORIES) */}
        <div className="px-4 pt-2 pb-1 flex items-center justify-between">
          <h2 className="text-[20px] font-medium">Status</h2>
          <span
            title="Private status updates"
            className="w-9 h-9 rounded-full bg-[#e9edef] dark:bg-[#2A2A2A] flex items-center justify-center"
          >
            <Lock className="w-4 h-4 text-[#9E9E9E]" />
          </span>
        </div>

        {/* My status row */}
        <div className="px-4 py-3 flex items-center gap-3.5 hover:bg-[#f5f6f6] dark:hover:bg-[#141A1E] transition-colors">
          <button
            type="button"
            onClick={() => {
              if (ownStatuses.length > 0) {
                const idx = statuses.findIndex((s) => s.id === ownStatuses[0].id);
                if (idx >= 0) setViewerIndex(idx);
              } else {
                setAddStatusOpen(true);
              }
            }}
            className="flex items-center gap-3.5 flex-1 min-w-0 text-left"
          >
            <div className="relative shrink-0">
              <div
                className={
                  ownStatuses.length > 0
                    ? 'p-[2px] rounded-full border-[2px] border-[#25d366]'
                    : ''
                }
              >
                <Avatar
                  src={ownStatuses[0]?.imageUrl || userProfile.avatarUrl}
                  name={userProfile.name}
                  size={ownStatuses.length > 0 ? 'md' : 'lg'}
                  bgColor="#2a3942"
                />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-[21px] h-[21px] rounded-full bg-[#25d366] text-[#0B1014] flex items-center justify-center border-2 border-[#0B1014]">
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-[16.5px] truncate">
                {ownStatuses.length > 0 ? 'My status' : 'Add status'}
              </div>
              <div className="text-[13.5px] text-slate-500 dark:text-[#8A949A] truncate">
                {ownStatuses.length > 0
                  ? `${ownStatuses.length} update(s) · ${ownStatuses[0].timeAgo}`
                  : 'Current mood?'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setAddStatusOpen(true)}
            className="px-3 py-1.5 rounded-full bg-[#e9edef] dark:bg-[#20272B] text-xs font-medium text-[#25D366] hover:dark:bg-[#2A3237] shrink-0"
          >
            + Add
          </button>
        </div>

        {/* Utility Quick Pills (Broadcast + New Channel, zero ads) */}
        <div className="px-4 pt-1 pb-3 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={onOpenBroadcast}
            className="flex-1 min-w-[130px] h-[42px] px-4 rounded-full border border-slate-300 dark:border-[#2C353B] bg-[#f8f9fa] dark:bg-[#12171A] text-[#25D366] text-[13.5px] font-medium flex items-center justify-center gap-2 hover:dark:bg-[#1A2126] active:scale-[0.98] transition-all"
          >
            <Radio className="w-4 h-4 shrink-0" />
            <span>Broadcast</span>
          </button>
          <button
            type="button"
            onClick={() => setNewChannelOpen(true)}
            className="flex-1 min-w-[130px] h-[42px] px-4 rounded-full border border-slate-300 dark:border-[#2C353B] bg-[#f8f9fa] dark:bg-[#12171A] text-[#25D366] text-[13.5px] font-medium flex items-center justify-center gap-2 hover:dark:bg-[#1A2126] active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New Channel</span>
          </button>
        </div>

        {/* Recent Contact Updates */}
        {filteredContactStatuses.length > 0 && (
          <>
            <h3 className="px-4 pt-3 pb-1 text-[13px] font-medium text-[#8696a0] uppercase tracking-wide">
              Recent updates
            </h3>
            <div>
              {filteredContactStatuses.map((st) => {
                const idx = statuses.findIndex((x) => x.id === st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setViewerIndex(idx)}
                    className="w-full px-4 py-3 flex items-center gap-3.5 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] active:bg-[#202c33] transition-colors"
                  >
                    <div
                      className={`p-[2px] rounded-full border-[2px] shrink-0 ${
                        st.viewed ? 'border-[#54656f]' : 'border-[#25d366]'
                      }`}
                    >
                      <Avatar
                        src={st.imageUrl || st.avatarUrl}
                        name={st.author}
                        size="md"
                        bgColor="#1f2c33"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[16.5px] truncate">{st.author}</div>
                      <div className="text-[13.5px] text-slate-500 dark:text-[#8696a0] truncate">
                        {st.timeAgo} · {st.caption}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* CLEAR VISUAL SEPARATION BETWEEN STATUS & CHANNELS */}
        <div className="my-3 border-t border-slate-200 dark:border-[#1f2c33]" />

        {/* SECTION 2: CHANNELS */}
        <div className="px-4 pt-2 pb-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[19px] font-semibold">Channels</h2>
            <p className="text-[12.5px] text-[#8696a0]">
              Stay updated on topics and creators you follow
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewChannelOpen(true)}
            className="px-3 py-1.5 rounded-full bg-[#e9edef] dark:bg-[#202c33] text-[#00a884] text-xs font-semibold flex items-center gap-1 hover:dark:bg-[#2a3942] shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        {/* Channel Filter Tabs */}
        <div className="px-4 pb-2 flex items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Channels' },
              { id: 'following', label: 'Following' },
              { id: 'explore', label: 'Explore' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChannelFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                channelFilter === tab.id
                  ? 'bg-[#d9fdd3] text-[#005c4b] dark:bg-[#0a332c] dark:text-[#25d366]'
                  : 'bg-[#f0f2f5] dark:bg-[#202c33] text-slate-600 dark:text-[#8696a0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div>
          {filteredChannels.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#8696a0]">
              No channels match this filter
            </div>
          ) : (
            filteredChannels.map((ch) => {
              const latestPost = ch.posts[0];
              return (
                <div
                  key={ch.id}
                  onClick={() => setActiveChannelId(ch.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setActiveChannelId(ch.id);
                  }}
                  className="px-4 py-3 flex items-center gap-3.5 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-[#182229] active:bg-[#202c33] transition-colors"
                >
                  <Avatar
                    src={ch.avatarUrl}
                    name={ch.name}
                    size="lg"
                    bgColor={ch.avatarColor}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 min-w-0">
                        <span className="font-medium text-[16.5px] truncate">{ch.name}</span>
                        {ch.verified && (
                          <BadgeCheck className="w-4 h-4 text-[#00a884] shrink-0" />
                        )}
                      </span>
                      <span className="text-[12px] text-slate-500 dark:text-[#8696a0] shrink-0">
                        {latestPost ? latestPost.time : `${ch.followersCount.toLocaleString()} followers`}
                      </span>
                    </div>
                    <div className="text-[13.5px] text-slate-500 dark:text-[#8696a0] truncate mt-0.5">
                      {latestPost ? latestPost.text : ch.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFollowChannel(ch.id);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                      ch.following
                        ? 'bg-[#202c33] text-[#aebac1]'
                        : 'bg-[#00a884]/15 text-[#25d366]'
                    }`}
                  >
                    {ch.following ? 'Following' : 'Follow'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Pencil + Camera FABs (matching screen-03) */}
      <button
        type="button"
        onClick={() => {
          setStatusImageUrl(undefined);
          setAddStatusOpen(true);
        }}
        aria-label="Text status"
        className="absolute right-5 bottom-[90px] w-[46px] h-[46px] rounded-[14px] bg-[#232A2E] text-white wa-fab-shadow border border-white/[0.08] flex items-center justify-center hover:bg-[#2C3439] active:scale-95 transition-all z-20"
      >
        <Pencil className="w-[19px] h-[19px]" />
      </button>

      <button
        type="button"
        onClick={() => {
          setAddStatusOpen(true);
          setTimeout(() => statusImgRef.current?.click(), 50);
        }}
        aria-label="Camera status"
        className="absolute right-4 bottom-[18px] w-[56px] h-[56px] rounded-[16px] bg-[#25D366] dark:bg-white text-[#0B1014] wa-fab-shadow flex items-center justify-center active:scale-95 transition-all z-20"
      >
        <Camera className="w-[24px] h-[24px]" />
      </button>

      {/* Interactive Story Viewer */}
      {activeStory && viewerIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-3 sm:p-4"
          onMouseDown={() => setStoryPaused(true)}
          onMouseUp={() => setStoryPaused(false)}
          onTouchStart={() => setStoryPaused(true)}
          onTouchEnd={() => setStoryPaused(false)}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0b141a] border border-[#2a3942] overflow-hidden text-white shadow-2xl">
            {/* Progress bars */}
            <div className="px-3 pt-2.5 flex gap-1">
              {statuses.map((s, idx) => (
                <div key={s.id} className="h-1 flex-1 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-[#25d366] transition-[width] duration-100"
                    style={{
                      width:
                        idx < viewerIndex
                          ? '100%'
                          : idx === viewerIndex
                          ? `${storyProgress}%`
                          : '0%',
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar
                  src={activeStory.avatarUrl || (activeStory.isOwn ? userProfile.avatarUrl : undefined)}
                  name={activeStory.author}
                  size="sm"
                />
                <div>
                  <div className="font-semibold text-sm">{activeStory.author}</div>
                  <div className="text-xs text-[#8696a0]">{activeStory.timeAgo}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {activeStory.isOwn && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteStatus(activeStory.id);
                      setViewerIndex(null);
                      onNotify('Status deleted');
                    }}
                    title="Delete status"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#f15c6d] hover:bg-white/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewerIndex(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative h-[46dvh] min-h-[250px] max-h-[380px] flex items-center justify-center bg-[#141e25]">
              {activeStory.imageUrl ? (
                <img
                  src={activeStory.imageUrl}
                  alt={activeStory.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center p-6 text-center text-lg font-medium"
                  style={{ background: activeStory.gradient || STORY_GRADIENTS[0] }}
                >
                  {activeStory.caption}
                </div>
              )}

              {/* Prev / Next Navigation Buttons */}
              {viewerIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setViewerIndex(viewerIndex - 1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/75"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {viewerIndex < statuses.length - 1 && (
                <button
                  type="button"
                  onClick={() => setViewerIndex(viewerIndex + 1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/75"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {activeStory.imageUrl && activeStory.caption && (
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/85 to-transparent text-sm">
                  {activeStory.caption}
                </div>
              )}
            </div>

            <div className="p-3 flex items-center gap-2">
              {!activeStory.isOwn ? (
                <>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && replyText.trim()) {
                        onReplyToStatus(activeStory, replyText.trim());
                        setReplyText('');
                        setViewerIndex(null);
                      }
                    }}
                    placeholder={`Reply to ${activeStory.author}…`}
                    className="flex-1 h-10 px-4 rounded-full bg-[#202c33] text-sm text-white placeholder:text-[#8696a0] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!replyText.trim()) return;
                      onReplyToStatus(activeStory, replyText.trim());
                      setReplyText('');
                      setViewerIndex(null);
                    }}
                    className="w-10 h-10 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="flex-1 text-xs text-[#8696a0] px-2">
                  Your status · {activeStory.likes} reaction(s)
                </div>
              )}

              <button
                type="button"
                onClick={() => onToggleLikeStatus(activeStory.id)}
                className={`px-3 h-10 rounded-full bg-[#202c33] flex items-center gap-1.5 text-xs ${
                  activeStory.liked ? 'text-[#f15c6d]' : 'text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${activeStory.liked ? 'fill-current' : ''}`} />
                <span className="tabular-nums">{activeStory.likes}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Status Modal (Text + Photo Upload) */}
      {addStatusOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-sm max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#1F1F1F] border-t sm:border border-[#2A2A2A] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-base">Add status update</span>
              <button type="button" onClick={() => setAddStatusOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {statusImageUrl ? (
              <div className="relative rounded-xl overflow-hidden bg-black/30">
                <img src={statusImageUrl} alt="Preview" className="w-full max-h-44 object-cover" />
                <button
                  type="button"
                  onClick={() => setStatusImageUrl(undefined)}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#8696a0]">Background:</span>
                {STORY_GRADIENTS.map((g, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStatusGradient(g)}
                    className={`w-6 h-6 rounded-full border ${
                      statusGradient === g ? 'ring-2 ring-white border-white' : 'border-white/20'
                    }`}
                    style={{ background: g }}
                  />
                ))}
              </div>
            )}

            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={statusImageUrl ? 'Add a caption…' : 'Type a status update…'}
              className="w-full p-3 rounded-xl bg-[#202c33] text-sm focus:outline-none"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => statusImgRef.current?.click()}
                className="px-3.5 py-2.5 rounded-full bg-[#202c33] text-xs font-medium text-[#e9edef] flex items-center gap-1.5 hover:bg-[#2a3942]"
              >
                <ImagePlus className="w-4 h-4 text-[#25d366]" />
                <span>{statusImageUrl ? 'Change photo' : 'Photo'}</span>
              </button>
              <input
                ref={statusImgRef}
                type="file"
                accept="image/*"
                onChange={handleStatusImageSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => {
                  if (!caption.trim() && !statusImageUrl) return;
                  onAddStatus(caption.trim(), statusImageUrl, statusGradient);
                  setCaption('');
                  setStatusImageUrl(undefined);
                  setAddStatusOpen(false);
                  onNotify('Status published');
                }}
                className="flex-1 py-2.5 rounded-full bg-[#25d366] text-[#0b141a] font-semibold text-sm"
              >
                Post Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Channel Modal */}
      {newChannelOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-sm max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#1F1F1F] border-t sm:border border-[#2A2A2A] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-base">Create channel</span>
              <button type="button" onClick={() => setNewChannelOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => channelAvatarRef.current?.click()}
                className="shrink-0"
              >
                <Avatar src={newChAvatar} name={newChName || 'New Channel'} size="lg" />
              </button>
              <input
                ref={channelAvatarRef}
                type="file"
                accept="image/*"
                onChange={handleChannelAvatarSelect}
                className="hidden"
              />
              <input
                type="text"
                value={newChName}
                onChange={(e) => setNewChName(e.target.value)}
                placeholder="Channel name…"
                className="flex-1 h-11 px-3.5 rounded-xl bg-[#202c33] text-sm focus:outline-none"
              />
            </div>

            <textarea
              rows={3}
              value={newChDesc}
              onChange={(e) => setNewChDesc(e.target.value)}
              placeholder="Describe your channel…"
              className="w-full p-3 rounded-xl bg-[#202c33] text-sm focus:outline-none"
            />

            <button
              type="button"
              onClick={() => {
                if (!newChName.trim()) return;
                onCreateChannel(
                  newChName.trim(),
                  newChDesc.trim() || 'Official Claw-link channel updates.',
                  newChAvatar
                );
                setNewChName('');
                setNewChDesc('');
                setNewChAvatar(undefined);
                setNewChannelOpen(false);
              }}
              className="w-full py-2.5 rounded-full bg-[#25d366] text-[#0b141a] font-semibold text-sm"
            >
              Create Channel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
