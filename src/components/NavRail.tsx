import React from 'react';
import { MessageSquare, Phone, CircleDot, Store } from 'lucide-react';
import type { MainNavTab } from '../types';

interface NavRailProps {
  activeTab: MainNavTab;
  unreadTotal: number;
  onSelectTab: (tab: MainNavTab) => void;
}

const TABS: Array<{ id: MainNavTab; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'Chats', label: 'Chats', Icon: MessageSquare },
  { id: 'Calls', label: 'Calls', Icon: Phone },
  { id: 'Updates', label: 'Updates', Icon: CircleDot },
  { id: 'Tools', label: 'Tools', Icon: Store },
];

export const NavRail: React.FC<NavRailProps> = ({
  activeTab,
  unreadTotal,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="shrink-0 z-30 min-h-[70px] pb-[max(8px,env(safe-area-inset-bottom))] bg-[#f7f8fa] dark:bg-[#0B1014] border-t border-slate-200 dark:border-[#1B2226] grid grid-cols-4 px-1 pt-1.5 select-none"
    >
      {TABS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`flex flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-95 ${
              active
                ? 'text-[#111b21] dark:text-white'
                : 'text-slate-500 dark:text-[#9AA3A8]'
            }`}
          >
            <span
              className={`relative w-[64px] h-[32px] rounded-full flex items-center justify-center transition-all duration-150 ${
                active
                  ? 'bg-[#d9fdd3] dark:bg-[#1F2B26] wa-nav-active-ic'
                  : ''
              }`}
            >
              <Icon className="w-[21px] h-[21px]" />
              {id === 'Chats' && unreadTotal > 0 && (
                <span className="absolute -top-1 right-1 min-w-[19px] h-[19px] px-1.5 rounded-full bg-[#25D366] text-[#0b141a] text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {unreadTotal}
                </span>
              )}
              {(id === 'Updates' || id === 'Tools') && !active && (
                <span className="absolute top-0.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#25D366]" />
              )}
            </span>
            <span
              className={`text-[12.5px] leading-none transition-all ${
                active
                  ? 'font-bold wa-nav-active-label'
                  : 'font-normal wa-nav-label'
              }`}
            >
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
