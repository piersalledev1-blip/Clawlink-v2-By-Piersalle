import React, { useEffect, useState } from 'react';
import { Ban, Check, Download, Forward, Trash2, X } from 'lucide-react';
import type { Chat, Message } from '../types';

export function ImageLightbox({
  message,
  chat,
  onClose,
  onReact,
  onForward,
  onDelete,
}: {
  message: Message;
  chat: Chat;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onForward: (message: Message) => void;
  onDelete: (message: Message, scope: 'me' | 'everyone') => void;
}) {
  const [chromeVisible, setChromeVisible] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fresh = chat.messages.find((m) => m.id === message.id) ?? message;
  const media = fresh.media;
  const isOwn = fresh.from === 'out';
  const canDeleteForEveryone = isOwn && fresh.status !== 'read';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!media?.url) return null;

  const actionBtn =
    'flex flex-col items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-medium text-white/90 transition-colors hover:bg-white/15 active:scale-95';

  return (
    <div
      className="phone-overlay z-[70] flex flex-col bg-black"
      role="dialog"
      aria-label="Image viewer"
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        className={`flex shrink-0 items-center gap-2 px-2 py-2 transition-opacity duration-200 ${
          chromeVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <button
          type="button"
          aria-label="Close image viewer"
          onClick={onClose}
          className="flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 active:scale-95"
        >
          <X className="size-6" />
        </button>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-white">
            {isOwn ? 'You' : fresh.sender || chat.name}
          </span>
          <span className="block text-[11px] text-white/60">
            {fresh.time}
            {media.name ? ` · ${media.name}` : ''}
          </span>
        </span>
        <span className="shrink-0 text-[11px] tabular-nums text-white/50">
          {media.fileSizeLabel || media.type}
        </span>
      </div>

      {/* Image area — tap anywhere blank closes the viewer */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center p-3"
        onClick={onClose}
      >
        <img
          src={media.url}
          alt={media.visionDescription || media.name || 'Photo'}
          className="claw-pop max-h-full w-auto max-w-full rounded-md object-contain"
        />
      </div>

      {media.visionDescription ? (
        <p
          className={`shrink-0 px-5 pb-1 text-center text-[12px] leading-snug text-white/70 transition-opacity duration-200 ${
            chromeVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {media.visionDescription}
        </p>
      ) : null}

      {/* Action bar — always visible when the viewer opens */}
      <div
        className={`shrink-0 px-3 pb-4 pt-1 transition-opacity duration-200 ${
          chromeVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {confirmDelete ? (
          <div className="claw-fade-up mx-auto mb-2 flex max-w-sm flex-col gap-1.5 rounded-md border border-white/15 bg-white/10 p-2 backdrop-blur-sm">
            <p className="px-1 pb-0.5 text-[12px] font-medium text-white">Delete this message?</p>
            {canDeleteForEveryone ? (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete(fresh, 'everyone'); }}
                className="flex items-center gap-2 rounded px-2 py-2 text-left text-[13px] text-red-300 hover:bg-white/10"
              >
                <Trash2 className="size-4 shrink-0" /> Delete for everyone
              </button>
            ) : null}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(fresh, 'me'); }}
              className="flex items-center gap-2 rounded px-2 py-2 text-left text-[13px] text-white hover:bg-white/10"
            >
              <Trash2 className="size-4 shrink-0" /> Delete for me
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setConfirmDelete(false); }}
              className="rounded px-2 py-1.5 text-[12px] text-white/70 hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-1">
          {/* Reactions */}
          <div className="flex items-center gap-0.5 rounded-full bg-white/10 p-1 backdrop-blur-sm">
            {['❤️', '👍', '😂', '🔥'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`React ${emoji}`}
                aria-pressed={fresh.reaction === emoji}
                onClick={(e) => { e.stopPropagation(); onReact(emoji); }}
                className={`flex size-9 items-center justify-center rounded-full text-[17px] transition-transform active:scale-90 ${
                  fresh.reaction === emoji ? 'claw-pop bg-white/25' : 'hover:bg-white/15'
                }`}
              >
                {emoji}
              </button>
            ))}
            {fresh.reaction ? (
              <span className="claw-pop px-1.5 text-[12px] text-white/80">{fresh.reaction}</span>
            ) : null}
          </div>

          {/* Save / Forward / Delete */}
          <div className="flex items-center gap-0.5">
            <a
              href={media.url}
              download={media.name || 'image'}
              target="_blank"
              rel="noreferrer"
              className={actionBtn}
              aria-label="Save image"
              onClick={(e) => e.stopPropagation()}
            >
              <Download className="size-5" />
              Save
            </a>
            <button
              type="button"
              className={actionBtn}
              aria-label="Forward image"
              onClick={(e) => { e.stopPropagation(); onForward(fresh); }}
            >
              <Forward className="size-5" />
              Forward
            </button>
            <button
              type="button"
              className={`${actionBtn} ${confirmDelete ? 'bg-red-500/25 text-red-200' : 'text-red-300'}`}
              aria-label="Delete message"
              aria-expanded={confirmDelete}
              onClick={(e) => { e.stopPropagation(); setConfirmDelete((v) => !v); }}
            >
              <Trash2 className="size-5" />
              Delete
            </button>
          </div>
        </div>

        <p className="mt-2 flex items-center justify-center gap-1 text-center text-[10px] text-white/40">
          <Check className="size-3" /> Tap anywhere outside the controls to close
          {isOwn && !canDeleteForEveryone ? (
            <span className="flex items-center gap-1">
              <Ban className="size-3" /> Seen — delete-for-everyone unavailable
            </span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
