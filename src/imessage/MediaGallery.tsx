import React, { useMemo, useState } from 'react';
import { BarChart3, Check, ChevronLeft, FileText, Mic, Trash2 } from 'lucide-react';
import type { Chat, Message } from '../types';
import { PresenceAvatar } from './ui';

function sizeBytes(message: Message): number {
  const label = message.media?.fileSizeLabel || '';
  const match = label.match(/([\d.]+)\s*(KB|MB|GB)/i);
  if (!match) return 0;
  const value = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === 'GB') return value * 1024 * 1024 * 1024;
  if (unit === 'MB') return value * 1024 * 1024;
  return value * 1024;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round(bytes)} B`;
}

export function MediaGallery({
  chat,
  onClose,
  onDeleteMessages,
}: {
  chat: Chat;
  onClose: () => void;
  onDeleteMessages?: (ids: string[]) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const items = useMemo(() => {
    return chat.messages
      .filter((m) => m.media && !m.deleted)
      .sort((a, b) => sizeBytes(b) - sizeBytes(a));
  }, [chat.messages]);

  const total = items.reduce((sum, m) => sum + sizeBytes(m), 0);
  const allSelected = items.length > 0 && selected.size === items.length;

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(items.map((m) => m.id)));
  };

  return (
    <div className="phone-overlay z-[65] flex flex-col bg-background">
      <header className="flex shrink-0 items-center gap-2 border-b border-border px-2 py-2">
        <button
          type="button"
          aria-label="Back"
          onClick={onClose}
          className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
        >
          <ChevronLeft className="size-6" />
        </button>
        <PresenceAvatar name={chat.name} src={chat.avatarUrl} size={34} isGroup={chat.isGroup} />
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{chat.name}</span>
        <span className="shrink-0 text-[12px] text-muted">
          {items.length} item{items.length === 1 ? '' : 's'}
        </span>
      </header>

      <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">
        <span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Size</span>
          <span className="block text-[15px] font-semibold tabular-nums">{formatBytes(total)}</span>
        </span>
        <button
          type="button"
          onClick={toggleAll}
          aria-pressed={allSelected}
          className="flex items-center gap-2 text-[13px] text-muted hover:text-foreground"
        >
          Select all
          <span
            className={`flex size-5 items-center justify-center rounded-[5px] border ${
              allSelected ? 'border-accent bg-accent text-accent-foreground' : 'border-border'
            }`}
          >
            {allSelected ? <Check className="size-3.5" strokeWidth={3} /> : null}
          </span>
        </button>
      </div>

      <div className="claw-scroll min-h-0 flex-1 overflow-y-auto p-1.5">
        {items.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted">No media in this chat yet.</p>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {items.map((message) => {
              const media = message.media!;
              const isSelected = selected.has(message.id);
              return (
                <button
                  key={message.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Select ${media.name || media.type}`}
                  onClick={() => toggle(message.id)}
                  className={`relative aspect-square overflow-hidden rounded-md transition-transform active:scale-[0.97] ${
                    isSelected ? 'ring-2 ring-accent ring-inset' : ''
                  }`}
                >
                  {media.type === 'photo' || media.type === 'sticker' ? (
                    media.url ? (
                      <img src={media.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-surface text-xs text-muted">
                        {media.type}
                      </span>
                    )
                  ) : media.type === 'voice' ? (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#e8a33d] text-[#241a05]">
                      <Mic className="size-6" />
                      <span className="text-[10px] font-medium">{media.durationSec ? `${media.durationSec}s` : 'Voice'}</span>
                    </span>
                  ) : media.type === 'poll' ? (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-surface-2 text-muted">
                      <BarChart3 className="size-6" />
                      <span className="px-1 text-center text-[9px] leading-tight">{media.pollQuestion}</span>
                    </span>
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-surface-2 text-muted">
                      <FileText className="size-6 text-danger" />
                      <span className="w-full truncate px-1 text-center text-[9px]">{media.name || 'Document'}</span>
                    </span>
                  )}
                  <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1 py-px text-[9px] font-medium tabular-nums text-white">
                    {media.fileSizeLabel || formatBytes(sizeBytes(message))}
                  </span>
                  {isSelected ? (
                    <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-accent text-accent-foreground shadow">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected.size > 0 ? (
        <div className="flex shrink-0 items-center gap-3 border-t border-border px-4 py-3">
          <span className="text-[13px] text-muted">
            {selected.size} selected
          </span>
          <button
            type="button"
            onClick={() => {
              onDeleteMessages?.(Array.from(selected));
              onClose();
            }}
            className="ml-auto flex items-center gap-1.5 rounded-full bg-danger px-3.5 py-2 text-[13px] font-semibold text-white transition-transform active:scale-95"
          >
            <Trash2 className="size-4" /> Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}
