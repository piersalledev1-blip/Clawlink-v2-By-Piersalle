import React, { useState } from 'react';
import { Check, ChevronLeft, Heart, Plus, X } from 'lucide-react';
import type { Chat, ChatTag, CustomFilterList } from '../types';

const SUGGESTIONS: Array<{ label: string; color: string }> = [
  { label: 'New customer', color: '#3883f8' },
  { label: 'New order', color: '#f59e0b' },
  { label: 'Pending payment', color: '#e5484d' },
  { label: 'Paid', color: '#a855f7' },
  { label: 'Order complete', color: '#84cc16' },
];

const LIST_COLORS = ['#3883f8', '#a855f7', '#8696a0', '#e5484d', '#f59e0b', '#32d74b'];

export function ChooseListSheet({
  chat,
  customLists,
  onClose,
  onToggleTag,
  onTogglePinned,
  onToggleSuggestion,
  onCreateList,
  onNotify,
}: {
  chat: Chat;
  customLists: CustomFilterList[];
  onClose: () => void;
  onToggleTag: (tag: ChatTag, included: boolean) => void;
  onTogglePinned: (pinned: boolean) => void;
  onToggleSuggestion: (label: string, color: string, included: boolean) => void;
  onCreateList: (label: string, color: string) => string;
  onNotify: (message: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(LIST_COLORS[2]);

  const builtIns: Array<{
    label: string;
    color?: string;
    checked: boolean;
    onToggle: (next: boolean) => void;
    heart?: boolean;
  }> = [
    {
      label: 'Favorites',
      heart: true,
      checked: Boolean(chat.pinned),
      onToggle: (next) => onTogglePinned(next),
    },
    {
      label: 'Friends',
      color: '#3883f8',
      checked: chat.tags.includes('friends'),
      onToggle: (next) => onToggleTag('friends', next),
    },
    {
      label: 'VIP',
      color: '#a855f7',
      checked: chat.tags.includes('vip'),
      onToggle: (next) => onToggleTag('vip', next),
    },
    {
      label: 'Pending testing',
      color: '#8696a0',
      checked: chat.tags.includes('pending'),
      onToggle: (next) => onToggleTag('pending', next),
    },
  ];

  const submitNewList = () => {
    if (!newName.trim()) {
      onNotify('Give the list a name');
      return;
    }
    onCreateList(newName.trim(), newColor);
    setNewName('');
    setCreating(false);
  };

  return (
    <div className="phone-overlay z-50 flex flex-col bg-background">
      <header className="relative flex shrink-0 items-center border-b border-border px-2 py-2.5">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
        >
          <ChevronLeft className="size-6" />
        </button>
        <h3 className="absolute left-1/2 -translate-x-1/2 text-[16px] font-semibold">Choose list</h3>
      </header>

      <div className="claw-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-3">
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="flex items-center gap-1.5 text-[14px] font-medium text-success"
        >
          <Plus className="size-4" /> New list
        </button>

        {creating ? (
          <div className="claw-fade-up mt-3 rounded-md border border-border bg-surface/50 p-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                List name
              </span>
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitNewList()}
                  placeholder="e.g. Family"
                  className="h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-[14px] outline-none focus:border-accent"
                />
                <span className="size-5 shrink-0 rounded-full" style={{ backgroundColor: newColor }} />
              </div>
            </label>
            <div className="mt-2.5 flex items-center gap-2">
              <span className="text-[12px] text-muted">Theme</span>
              {LIST_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Colour ${color}`}
                  aria-pressed={newColor === color}
                  onClick={() => setNewColor(color)}
                  className={`size-6 rounded-sm transition-transform ${
                    newColor === color ? 'scale-110 ring-2 ring-foreground/60 ring-offset-2 ring-offset-background' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={submitNewList}
              disabled={!newName.trim()}
              className="mt-3 w-full rounded-full bg-success py-2.5 text-[14px] font-semibold text-[#0b141a] transition-transform active:scale-[0.99] disabled:opacity-40"
            >
              Create list
            </button>
          </div>
        ) : null}

        <p className="mb-1 mt-5 text-[12px] text-muted">Your lists</p>
        <div className="overflow-hidden rounded-md border border-border">
          {builtIns.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={item.checked}
              onClick={() => item.onToggle(!item.checked)}
              className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-3 text-left last:border-0 hover:bg-surface/60"
            >
              {item.heart ? (
                <Heart className={`size-4 shrink-0 ${item.checked ? 'fill-danger text-danger' : 'text-muted'}`} />
              ) : (
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              )}
              <span className="flex-1 text-[14px]">{item.label}</span>
              <span
                className={`flex size-5 items-center justify-center rounded-[5px] border ${
                  item.checked ? 'border-success bg-success text-[#0b141a]' : 'border-border'
                }`}
              >
                {item.checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
              </span>
            </button>
          ))}
        </div>

        <p className="mb-1 mt-5 text-[12px] text-muted">Suggestions</p>
        <div className="overflow-hidden rounded-md border border-border">
          {SUGGESTIONS.map((suggestion) => {
            const existing = customLists.find((entry) => entry.label === suggestion.label);
            const checked = Boolean(existing?.chatIds.includes(chat.id));
            return (
              <button
                key={suggestion.label}
                type="button"
                aria-pressed={checked}
                onClick={() => onToggleSuggestion(suggestion.label, suggestion.color, !checked)}
                className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-3 text-left last:border-0 hover:bg-surface/60"
              >
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: suggestion.color }} />
                <span className="flex-1 text-[14px]">{suggestion.label}</span>
                <span
                  className={`flex size-5 items-center justify-center rounded-[5px] border ${
                    checked ? 'border-success bg-success text-[#0b141a]' : 'border-border'
                  }`}
                >
                  {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-snug text-muted">
          <X className="mt-0.5 size-3 shrink-0" />
          This chat can belong to several lists at once. Lists you tick become filters at the top of Chats.
        </p>
      </div>

      <div className="shrink-0 border-t border-border p-3">
        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-success py-3 text-[15px] font-semibold text-[#0b141a] transition-transform active:scale-[0.99]"
        >
          Done
        </button>
      </div>
    </div>
  );
}
