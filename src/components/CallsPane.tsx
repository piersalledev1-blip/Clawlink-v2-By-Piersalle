import React, { useState } from 'react';
import {
  Phone,
  Calendar,
  Grid,
  Search,
  MoreVertical,
  ArrowDownLeft,
  ArrowUpRight,
  X,
  Settings,
  PhoneCall,
} from 'lucide-react';
import type { CallRecord } from '../types';
import { Avatar } from './Avatar';

interface CallsPaneProps {
  calls: CallRecord[];
  onStartCall: (name: string, kind: 'voice' | 'video', color: string, avatarUrl?: string) => void;
  onClearCalls: () => void;
  onOpenSettings: () => void;
  onNotify: (msg: string) => void;
}

export const CallsPane: React.FC<CallsPaneProps> = ({
  calls,
  onStartCall,
  onClearCalls,
  onOpenSettings,
  onNotify,
}) => {
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [dialNumber, setDialNumber] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const filtered = calls.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="relative h-full flex flex-col bg-white dark:bg-[#0B1014] text-[#111b21] dark:text-white select-none overflow-hidden">
      <header className="h-[60px] pl-4 pr-1.5 flex items-center justify-between bg-[#f0f2f5] dark:bg-[#0B1014] shrink-0">
        {searchOpen ? (
          <div className="flex items-center gap-2 w-full pr-2">
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search calls…"
              className="flex-1 h-10 px-4 rounded-full bg-[#e9edef] dark:bg-[#20272B] text-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setQuery('');
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            <span className="font-display text-[25px] font-extrabold tracking-[-0.5px] wa-title-glow">Calls</span>
            <div className="flex items-center relative">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search calls"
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
                  <div className="absolute right-2 top-12 z-50 w-52 rounded-2xl bg-white dark:bg-[#1A2024] shadow-2xl border border-slate-200 dark:border-[#2A3237] py-2 text-[15px]">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onClearCalls();
                        onNotify('Call log cleared');
                      }}
                      className="w-full px-5 py-3 text-left hover:bg-slate-100 dark:hover:bg-[#2a3942]"
                    >
                      Clear call log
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
        {/* Horizontal Quick Call Items */}
        <div className="flex items-start gap-5 px-5 pt-4 pb-2 overflow-x-auto no-scrollbar touch-pan-x">
          {[
            {
              label: 'Call',
              Icon: Phone,
              fn: () =>
                onStartCall(
                  calls[0]?.name || 'Maya Lin',
                  'voice',
                  calls[0]?.avatarColor || '#008069',
                  calls[0]?.avatarUrl
                ),
            },
            {
              label: 'Schedule',
              Icon: Calendar,
              fn: () => onNotify('Call reminder queued for 4:00 PM'),
            },
            {
              label: 'Keypad',
              Icon: Grid,
              fn: () => setKeypadOpen(true),
            },
          ].map(({ label, Icon, fn }) => (
            <button
              key={label}
              type="button"
              onClick={fn}
              className="flex flex-col items-center gap-2 shrink-0 active:opacity-80"
            >
              <span className="w-[62px] h-[62px] rounded-full bg-[#e9edef] dark:bg-[#20272B] flex items-center justify-center text-[#111b21] dark:text-white">
                <Icon className="w-[22px] h-[22px]" />
              </span>
              <span className="text-[13px] text-slate-600 dark:text-[#9AA3A8]">{label}</span>
            </button>
          ))}

          {calls.slice(0, 3).map((fav) => (
            <button
              key={fav.id}
              type="button"
              onClick={() => onStartCall(fav.name, fav.kind, fav.avatarColor, fav.avatarUrl)}
              className="flex flex-col items-center gap-2 shrink-0 w-[64px] active:opacity-80"
            >
              <Avatar
                src={fav.avatarUrl}
                name={fav.name}
                size="lg"
                bgColor={fav.avatarColor}
                className="!w-[62px] !h-[62px]"
              />
              <span className="text-[13px] text-slate-600 dark:text-[#9E9E9E] truncate w-full text-center">
                {fav.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>

        <h3 className="px-4 pt-5 pb-2 text-[20px] font-medium">Recent</h3>

        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#9E9E9E]">No recent calls</div>
        ) : (
          <div>
            {filtered.map((c) => (
              <div
                key={c.id}
                onClick={() => onStartCall(c.name, c.kind, c.avatarColor, c.avatarUrl)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onStartCall(c.name, c.kind, c.avatarColor, c.avatarUrl);
                }}
                className="px-4 py-3 flex items-center gap-3.5 cursor-pointer hover:bg-[#f5f6f6] dark:hover:bg-[#141A1E] active:bg-[#1C2328] transition-colors"
              >
                <Avatar
                  src={c.avatarUrl}
                  name={c.name}
                  size="md"
                  bgColor={c.avatarColor}
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-[16.5px] font-medium truncate ${
                      c.direction === 'missed' ? 'text-[#FF5252]' : ''
                    }`}
                  >
                    {c.name}
                  </div>
                  {c.handle && (
                    <div className="text-[13.5px] text-slate-500 dark:text-[#9E9E9E] truncate">
                      {c.handle}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-[13.5px] text-slate-500 dark:text-[#9E9E9E] mt-0.5">
                    {c.direction === 'out' ? (
                      <ArrowUpRight className="w-4 h-4 text-[#25D366]" />
                    ) : (
                      <ArrowDownLeft
                        className={`w-4 h-4 ${
                          c.direction === 'missed' ? 'text-[#FF5252]' : 'text-[#9E9E9E]'
                        }`}
                      />
                    )}
                    <span>
                      {c.time}
                      {c.duration ? ` · ${c.duration}` : ''}
                    </span>
                  </div>
                </div>
                <Phone className="w-5 h-5 text-[#9E9E9E] shrink-0" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Call+ FAB */}
      <button
        type="button"
        onClick={() => setKeypadOpen(true)}
        aria-label="New call"
        className="absolute right-4 bottom-[18px] w-[56px] h-[56px] rounded-[16px] bg-[#25D366] dark:bg-white text-[#0B1014] wa-fab-shadow flex items-center justify-center active:scale-95 transition-all z-20"
      >
        <PhoneCall className="w-[24px] h-[24px]" />
      </button>

      {keypadOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl bg-[#182229] border border-[#2a3942] p-5 text-white space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">Dial number</span>
              <button type="button" onClick={() => setKeypadOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="tel"
              value={dialNumber}
              onChange={(e) => setDialNumber(e.target.value)}
              placeholder="+1 (415) 555-0199"
              className="w-full h-11 px-3 rounded-xl bg-[#202c33] text-base tabular-nums text-center focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!dialNumber.trim()) return;
                setKeypadOpen(false);
                onStartCall(dialNumber.trim(), 'voice', '#008069');
                setDialNumber('');
              }}
              className="w-full py-2.5 rounded-full bg-[#25d366] text-[#111b21] font-semibold text-sm"
            >
              Call
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
