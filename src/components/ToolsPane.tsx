import React, { useState } from 'react';
import {
  Sparkles,
  Bot,
  Clock,
  Moon,
  Zap,
  Radio,
  MoreVertical,
  MessageSquare,
  LayoutGrid,
  CircleDot,
  Info,
  X,
  Send,
  Settings,
  ArrowLeft,
  Users,
  Smile,
  Palette,
} from 'lucide-react';
import type { Chat, KeywordRule, ScheduledMessage, StatusUpdate } from '../types';
import type { SettingsSection } from './SettingsPane';
import { ClawlinkAiIcon } from './ClawlinkAiIcon';

export type ToolDrawerSection = 'broadcast' | null;

interface ToolsPaneProps {
  chats: Chat[];
  statuses: StatusUpdate[];
  activeTool: ToolDrawerSection;
  onSelectTool: (section: ToolDrawerSection) => void;
  onOpenBriefing: () => void;
  onOpenAssistant: () => void;
  onOpenSettingsSection: (section: SettingsSection) => void;
  scheduled: ScheduledMessage[];
  rules: KeywordRule[];
  awayEnabled: boolean;
  onBroadcast: (chatIds: string[], text: string) => void;
  onNotify: (msg: string) => void;
}

export const ToolsPane: React.FC<ToolsPaneProps> = ({
  chats,
  statuses,
  activeTool,
  onSelectTool,
  onOpenBriefing,
  onOpenAssistant,
  onOpenSettingsSection,
  scheduled,
  rules,
  awayEnabled,
  onBroadcast,
  onNotify,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [briefingBannerVisible, setBriefingBannerVisible] = useState(true);
  const [bcastIds, setBcastIds] = useState<Set<string>>(
    new Set(chats.slice(0, 2).map((c) => c.id))
  );
  const [bcastText, setBcastText] = useState('');

  const aiReplyCount = chats.reduce(
    (sum, c) => sum + c.messages.filter((m) => m.aiGenerated).length,
    0
  );
  const statusReactions = statuses.reduce((sum, s) => sum + s.likes, 0);

  if (activeTool === 'broadcast') {
    return (
      <div className="h-full flex flex-col bg-white dark:bg-[#0b141a] text-[#111b21] dark:text-[#e9edef]">
        <header className="h-[60px] px-2 flex items-center gap-2 bg-[#f0f2f5] dark:bg-[#0b141a] border-b border-[#1f2c33] shrink-0">
          <button
            type="button"
            onClick={() => onSelectTool(null)}
            className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-display text-[19px] font-semibold">Broadcast</span>
        </header>
        <div className="p-4 space-y-4 overflow-y-auto claw-scroll pb-24">
          <p className="text-xs text-[#8696a0]">
            Select contacts or groups to receive your announcement:
          </p>
          <div className="flex flex-wrap gap-2">
            {chats.map((c) => {
              const sel = bcastIds.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setBcastIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(c.id)) next.delete(c.id);
                      else next.add(c.id);
                      return next;
                    })
                  }
                  className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                    sel
                      ? 'bg-[#25d366] text-[#0b141a]'
                      : 'bg-[#f0f2f5] dark:bg-[#202c33] text-slate-700 dark:text-[#c0cdd4]'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
          <textarea
            rows={4}
            value={bcastText}
            onChange={(e) => setBcastText(e.target.value)}
            placeholder="Write announcement…"
            className="w-full p-3.5 rounded-2xl text-sm bg-[#f0f2f5] dark:bg-[#202c33] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (!bcastText.trim() || bcastIds.size === 0) return;
              onBroadcast(Array.from(bcastIds), bcastText.trim());
              setBcastText('');
              onNotify(`Broadcast sent to ${bcastIds.size} recipient(s)`);
              onSelectTool(null);
            }}
            className="w-full py-3 rounded-full bg-[#25d366] text-[#0b141a] font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            Send to {bcastIds.size} recipient(s)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full flex flex-col bg-white dark:bg-[#0B1014] text-[#111b21] dark:text-white select-none overflow-hidden">
      <header className="h-[60px] pl-4 pr-1.5 flex items-center justify-between bg-[#f0f2f5] dark:bg-[#0B1014] shrink-0">
        <span className="font-display text-[25px] font-extrabold tracking-[-0.5px] wa-title-glow">Tools</span>
        <div className="flex items-center relative">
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
              <div className="absolute right-2 top-12 z-50 w-52 rounded-2xl bg-white dark:bg-[#1A2024] shadow-2xl border border-slate-200 dark:border-[#2A3237] py-2 text-[15px]">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenBriefing();
                  }}
                  className="w-full px-5 py-3 text-left hover:bg-slate-100 dark:hover:bg-[#2A2A2A]"
                >
                  Catch-up briefing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettingsSection('root');
                  }}
                  className="w-full px-5 py-3 text-left flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-[#2A2A2A]"
                >
                  <Settings className="w-4 h-4 text-[#9E9E9E]" />
                  <span>Settings</span>
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto overflow-x-hidden claw-scroll pb-28">
        {/* Workspace Overview Metrics */}
        <div className="px-4 pt-2.5 pb-3 text-[15px] font-semibold text-slate-500 dark:text-[#8A949A] flex items-center gap-1.5">
          <span>Last 7 days performance</span>
          <Info className="w-4 h-4 text-[#8A949A] shrink-0" />
        </div>

        <div className="px-4 grid grid-cols-3 gap-2 sm:gap-2.5">
          <div className="min-w-0 rounded-[18px] border border-slate-200 dark:border-[#22292E] bg-[#f8f9fa] dark:bg-[#12171A] p-3 sm:p-3.5 flex flex-col justify-between min-h-[112px] sm:min-h-[124px]">
            <MessageSquare className="w-5 h-5 text-slate-800 dark:text-white shrink-0" />
            <div className="mt-2.5">
              <div className="text-[19px] sm:text-[22px] font-bold tabular-nums leading-tight">
                {chats.length} <span className="text-[#1EB85A] text-sm sm:text-base font-bold">↗</span>
              </div>
              <div className="text-[11.5px] sm:text-[13px] text-slate-600 dark:text-white/90 leading-snug mt-0.5 break-words">
                Conversations started
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-[18px] border border-slate-200 dark:border-[#22292E] bg-[#f8f9fa] dark:bg-[#12171A] p-3 sm:p-3.5 flex flex-col justify-between min-h-[112px] sm:min-h-[124px]">
            <LayoutGrid className="w-5 h-5 text-slate-800 dark:text-white shrink-0" />
            <div className="mt-2.5">
              <div className="text-[19px] sm:text-[22px] font-bold tabular-nums leading-tight">
                {aiReplyCount}
              </div>
              <div className="text-[11.5px] sm:text-[13px] text-slate-600 dark:text-white/90 leading-snug mt-0.5 break-words">
                AI replies
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-[18px] border border-slate-200 dark:border-[#22292E] bg-[#f8f9fa] dark:bg-[#12171A] p-3 sm:p-3.5 flex flex-col justify-between min-h-[112px] sm:min-h-[124px]">
            <CircleDot className="w-5 h-5 text-slate-800 dark:text-white shrink-0" />
            <div className="mt-2.5">
              <div className="text-[19px] sm:text-[22px] font-bold tabular-nums leading-tight">
                {statusReactions}
              </div>
              <div className="text-[11.5px] sm:text-[13px] text-slate-600 dark:text-white/90 leading-snug mt-0.5 break-words">
                Status views
              </div>
            </div>
          </div>
        </div>

        {/* For You / Daily Catch-Up Card (non-ad helpful feature) */}
        {briefingBannerVisible && (
          <div className="px-4 pt-5">
            <h3 className="pb-2.5 text-[18px] font-bold">For you</h3>
            <div className="relative rounded-[20px] border border-slate-200 dark:border-[#22292E] bg-[#f8f9fa] dark:bg-[#12171A] p-4 flex items-start gap-3.5">
              <button
                type="button"
                onClick={() => setBriefingBannerVisible(false)}
                aria-label="Dismiss"
                className="absolute top-3.5 right-3.5 text-[#8A949A] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="w-[48px] h-[48px] rounded-[14px] bg-[#163435] text-[#00C896] flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </span>
              <div className="min-w-0 flex-1 pr-4">
                <b className="text-[17px] leading-snug block font-bold">
                  Run today&apos;s Catch-Up Briefing
                </b>
                <p className="text-[14px] text-[#8A949A] leading-relaxed mt-1 mb-3">
                  Summarize unread chats, AI handoffs, and recent photos in one tap.
                </p>
                <button
                  type="button"
                  onClick={onOpenBriefing}
                  className="px-5 py-2 rounded-[24px] bg-[#111b21] dark:bg-white text-white dark:text-[#0B1014] text-[14px] font-bold active:scale-95 transition-transform"
                >
                  Get started
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Messaging & AI Tools */}
        <h3 className="px-4 pt-6 pb-1 text-[18px] font-semibold">Messaging &amp; AI</h3>
        <div>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#25d366] shrink-0">
              <ClawlinkAiIcon className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Claw-link AI Assistant</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                Search chats and photos in natural language
              </small>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTool('broadcast')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Radio className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Broadcast</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                Message multiple contacts at once
              </small>
            </span>
          </button>
        </div>

        {/* Automation & Scheduling */}
        <h3 className="px-4 pt-5 pb-1 text-[18px] font-semibold">Automation</h3>
        <div>
          <button
            type="button"
            onClick={() => onOpenSettingsSection('automation')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Scheduled messages</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                {scheduled.filter((s) => s.status === 'queued').length} queued in outbox
              </small>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettingsSection('agent')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Smile className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Greeting &amp; AI replies</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                Configure reply tone and group boundaries
              </small>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettingsSection('automation')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Moon className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Away message</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                {awayEnabled ? 'Active · Quiet hours enabled' : 'Reply automatically when away'}
              </small>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettingsSection('automation')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Zap className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Quick replies &amp; rules</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                {rules.filter((r) => r.enabled).length} active keyword rules
              </small>
            </span>
          </button>
        </div>

        {/* Account & Storage */}
        <h3 className="px-4 pt-5 pb-1 text-[18px] font-semibold">Storage &amp; Preferences</h3>
        <div>
          <button
            type="button"
            onClick={() => onOpenSettingsSection('storage_obsidian')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#25d366] shrink-0">
              <Bot className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Phone Archive &amp; Obsidian Sync</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                Keep messages on device &amp; export Markdown vaults
              </small>
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#25d366] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onOpenSettingsSection('appearance')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Palette className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Chat Wallpapers &amp; Themes</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                Default doodle, presets &amp; custom wallpaper upload
              </small>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettingsSection('profile')}
            className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-[#f5f6f6] dark:hover:bg-[#182229] transition-colors"
          >
            <span className="w-10 h-10 flex items-center justify-center text-[#8696a0] shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[16px] font-normal">Profile &amp; Linked Devices</b>
              <small className="block text-[13px] text-[#8696a0] truncate">
                Profile photo, bio &amp; QR session pairing
              </small>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
