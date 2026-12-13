import React, { useState } from 'react';
import {
  ArrowLeft,
  MessageSquare,
  Phone,
  Video,
  Users,
  FileText,
  BellOff,
  Ban,
  Shield,
  FolderArchive,
  Palette,
} from 'lucide-react';
import type { Chat, ChatPermission, ChatTag, WallpaperPresetId } from '../types';
import { THEME_WALLPAPERS } from '../data/seedData';
import { Avatar } from './Avatar';

interface ContactInfoPaneProps {
  chat: Chat;
  onClose: () => void;
  onStartCall: (name: string, kind: 'voice' | 'video', color: string, avatarUrl?: string) => void;
  onUpdateChat: (
    chatId: string,
    patch: Partial<Pick<Chat, 'muted' | 'blocked' | 'notes' | 'tags' | 'permission' | 'chatTheme'>>
  ) => void;
  onOpenObsidianSettings: () => void;
  onNotify: (msg: string) => void;
}

const PERMISSIONS: ChatPermission[] = ['Trusted', 'Standard', 'Restricted', 'Blocked'];

export const ContactInfoPane: React.FC<ContactInfoPaneProps> = ({
  chat,
  onClose,
  onStartCall,
  onUpdateChat,
  onOpenObsidianSettings,
  onNotify,
}) => {
  const [notes, setNotes] = useState(chat.notes);

  const mediaItems = chat.messages.filter((m) => m.media?.url);

  const toggleTag = (tag: ChatTag) => {
    const exists = chat.tags.includes(tag);
    onUpdateChat(chat.id, {
      tags: exists ? chat.tags.filter((t) => t !== tag) : [...chat.tags, tag],
    });
  };

  return (
    <aside className="h-full flex flex-col bg-[#0B1014] text-[#e9edef] border-l border-[#1f2c33] overflow-y-auto claw-scroll">
      <header className="h-[60px] px-3 flex items-center gap-3 bg-[#0B1014] border-b border-[#1f2c33] shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close contact info"
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-medium text-[17px]">Contact info</span>
      </header>

      <div className="p-4 space-y-3 pb-12">
        {/* Hero Avatar */}
        <div className="text-center py-3">
          <div className="inline-block">
            <Avatar
              src={chat.avatarUrl}
              name={chat.name}
              isGroup={chat.isGroup}
              size="xl"
              bgColor={chat.avatarColor}
            />
          </div>
          <h2 className="text-2xl font-semibold mt-3">{chat.name}</h2>
          <p className="text-sm text-[#8696a0] mt-0.5">
            {chat.handle} · {chat.phone}
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#141A1E] hover:bg-[#23323a] rounded-2xl py-3.5 flex flex-col items-center gap-1.5 text-xs transition-colors"
          >
            <MessageSquare className="w-5 h-5 text-[#25d366]" />
            <span>Message</span>
          </button>
          <button
            type="button"
            onClick={() => onStartCall(chat.name, 'voice', chat.avatarColor, chat.avatarUrl)}
            className="bg-[#141A1E] hover:bg-[#23323a] rounded-2xl py-3.5 flex flex-col items-center gap-1.5 text-xs transition-colors"
          >
            <Phone className="w-5 h-5 text-[#25d366]" />
            <span>Voice</span>
          </button>
          <button
            type="button"
            onClick={() => onStartCall(chat.name, 'video', chat.avatarColor, chat.avatarUrl)}
            className="bg-[#141A1E] hover:bg-[#23323a] rounded-2xl py-3.5 flex flex-col items-center gap-1.5 text-xs transition-colors"
          >
            <Video className="w-5 h-5 text-[#25d366]" />
            <span>Video</span>
          </button>
        </div>

        {/* Chat Theme Selector */}
        <div className="bg-[#141A1E] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Palette className="w-4 h-4 text-[#00a884]" />
            <span>Chat Theme Wallpaper</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['default', 'theme-1', 'theme-2'] as const).map((presetKey) => {
              const active = (chat.chatTheme || 'default') === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => {
                    onUpdateChat(chat.id, { chatTheme: presetKey as WallpaperPresetId });
                    onNotify(`Chat theme set to ${THEME_WALLPAPERS[presetKey].name}`);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#25d366] text-[#0b141a]'
                      : 'bg-[#20272B] text-[#c0cdd4] border border-white/[0.06]'
                  }`}
                >
                  {THEME_WALLPAPERS[presetKey].name}
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Permission Level */}
        <div className="bg-[#141A1E] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Shield className="w-4 h-4 text-[#25d366]" />
            <span>AI Permission Level</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {PERMISSIONS.map((perm) => (
              <button
                key={perm}
                type="button"
                onClick={() => {
                  onUpdateChat(chat.id, { permission: perm });
                  onNotify(`Set AI permission to ${perm}`);
                }}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                  chat.permission === perm
                    ? 'bg-[#25d366] text-[#0b141a]'
                    : 'bg-[#2a3942]/70 text-[#c0cdd4] hover:bg-[#2a3942]'
                }`}
              >
                {perm}
              </button>
            ))}
          </div>
        </div>

        {/* Lists */}
        <div className="bg-[#141A1E] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="w-4 h-4 text-[#8696a0]" />
            <span>Lists</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['vip', 'ai', 'friends', 'pending'] as ChatTag[]).map((t) => {
              const active = chat.tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTag(t)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    active ? 'bg-[#25d366] text-[#0b141a]' : 'bg-[#2a3942] text-[#aebac1]'
                  }`}
                >
                  {t === 'ai' ? 'AI handoff' : t.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div className="bg-[#141A1E] rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <FileText className="w-4 h-4 text-[#8696a0]" />
            <span>Contact Notes (synced to Obsidian)</span>
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add context for replies & Obsidian…"
            className="w-full p-2.5 rounded-xl bg-[#20272B] text-xs text-white placeholder:text-[#8696a0] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              onUpdateChat(chat.id, { notes });
              onNotify('Notes saved');
            }}
            className="px-3 py-1.5 rounded-lg bg-[#25d366] text-[#0b141a] text-xs font-semibold"
          >
            Save Note
          </button>
        </div>

        {/* Media Strip */}
        <div className="bg-[#141A1E] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Media, links and docs</span>
            <span className="text-xs text-[#8696a0] tabular-nums">{mediaItems.length}</span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {mediaItems.map((m) => (
              <img
                key={m.id}
                src={m.media!.url}
                alt={m.media!.visionDescription}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#20272B]"
              />
            ))}
            {mediaItems.length === 0 && (
              <span className="text-xs text-[#8696a0]">No shared images yet.</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="bg-[#141A1E] rounded-2xl divide-y divide-[#2a3942]">
          <button
            type="button"
            onClick={onOpenObsidianSettings}
            className="w-full px-4 py-3.5 flex items-center gap-3 text-sm hover:bg-[#2a3942]/60 rounded-t-2xl transition-colors"
          >
            <FolderArchive className="w-4 h-4 text-[#25d366]" />
            <span>Obsidian Sync &amp; Local Storage Settings</span>
          </button>

          <label className="w-full px-4 py-3.5 flex items-center justify-between text-sm cursor-pointer">
            <span className="flex items-center gap-3">
              <BellOff className="w-4 h-4 text-[#8696a0]" />
              <span>Mute notifications</span>
            </span>
            <input
              type="checkbox"
              checked={!!chat.muted}
              onChange={() => {
                onUpdateChat(chat.id, { muted: !chat.muted });
                onNotify(!chat.muted ? 'Notifications muted' : 'Notifications enabled');
              }}
              className="accent-[#25d366] w-4 h-4"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              onUpdateChat(chat.id, { blocked: !chat.blocked });
              onNotify(chat.blocked ? 'Contact unblocked' : 'Contact blocked');
            }}
            className="w-full px-4 py-3.5 flex items-center gap-3 text-sm text-[#f15c6d] hover:bg-[#2a3942]/60 rounded-b-2xl transition-colors"
          >
            <Ban className="w-4 h-4" />
            <span>{chat.blocked ? 'Unblock contact' : 'Block contact'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
