import React, { useState } from 'react';
import { Download, FileText, Image as ImageIcon, Sparkles, X, Zap, Shield, Bot, Loader2 } from 'lucide-react';
import type { Chat } from '../types';
import { PresenceAvatar } from './ui';
import { exportChat } from '../utils/exportChat';
import { MediaGallery } from './MediaGallery';

export function ProfileSheet({
  chat,
  onClose,
  onOpenAssistant,
  onSimulate,
  onNotify,
  onDeleteMessages,
}: {
  chat: Chat;
  onClose: () => void;
  onOpenAssistant: () => void;
  onSimulate: () => void;
  onNotify: (message: string) => void;
  onDeleteMessages?: (ids: string[]) => void;
}) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const media = chat.messages.filter((message) => message.media);
  const photos = media.filter((message) => message.media?.type === 'photo' && message.media.url);
  const sent = chat.messages.filter((message) => message.from === 'out').length;
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const doExport = async (withMedia: boolean) => {
    setExporting(true);
    try {
      const kind = await exportChat(chat, { withMedia });
      onNotify(
        kind === 'zip' ? 'Chat exported with media (.zip)' : 'Chat exported as Markdown (.md)'
      );
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Export failed');
    } finally {
      setExporting(false);
      setExportOpen(false);
    }
  };

  return (
    <div className="phone-overlay z-50 flex justify-end bg-black/35 backdrop-blur-[2px]" onClick={onClose}>
      <aside
        className="claw-fade-up flex h-full w-full max-w-sm flex-col overflow-hidden border-l border-border bg-background shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Contact</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="claw-scroll flex-1 overflow-y-auto px-5 py-6">
          <div className="flex flex-col items-center text-center">
            <PresenceAvatar name={chat.name} src={chat.avatarUrl} size={88} isGroup={chat.isGroup} />
            <h2 className="mt-3 text-[19px] font-semibold tracking-tight">{chat.name}</h2>
            <p className="text-[12.5px] text-muted">{chat.isGroup ? chat.membersLabel : chat.phone}</p>
            <p className="mt-2 max-w-64 text-[13px] leading-snug text-muted">{chat.about}</p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              { label: 'Messages', value: chat.messages.length },
              { label: 'Sent', value: sent },
              { label: 'Media', value: media.length },
            ].map((stat) => (
              <div key={stat.label} className="rounded-md border border-border bg-surface/60 py-2 text-center">
                <p className="text-[16px] font-semibold tabular-nums">{stat.value}</p>
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
              <span className="flex items-center gap-2 text-[13px]">
                <Bot className="size-4 text-accent" /> AI mode
              </span>
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                {chat.aiMode}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
              <span className="flex items-center gap-2 text-[13px]">
                <Shield className="size-4 text-accent" /> Permission
              </span>
              <span className="text-[12px] text-muted">{chat.permission}</span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
              <span className="flex items-center gap-2 text-[13px]">
                <Zap className="size-4 text-accent" /> Auto-reply
              </span>
              <span className={`text-[12px] ${chat.aiEnabled ? 'text-success' : 'text-muted'}`}>
                {chat.aiEnabled ? 'Enabled' : 'Off'}
              </span>
            </div>
          </div>

          {media.length > 0 ? (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  <ImageIcon className="size-3.5" /> Shared media
                </p>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(true)}
                  className="text-[11.5px] font-semibold text-accent"
                >
                  View all · {media.length}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {photos.slice(0, 6).map((message) => (
                  <div key={message.id} className="aspect-square overflow-hidden rounded-lg bg-surface">
                    <img src={message.media!.url} alt="" className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="flex w-full items-center gap-2.5 rounded-md bg-accent px-3 py-2.5 text-[13px] font-semibold text-accent-foreground"
            >
              <Sparkles className="size-4" /> Ask AI about this chat
            </button>
            <button
              type="button"
              onClick={onSimulate}
              className="flex w-full items-center gap-2.5 rounded-md border border-border px-3 py-2.5 text-[13px] font-medium hover:bg-surface"
            >
              <Zap className="size-4 text-accent" /> Simulate incoming message
            </button>
            <div className="overflow-hidden rounded-md border border-border">
              <button
                type="button"
                onClick={() => setExportOpen((value) => !value)}
                disabled={exporting}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-[13px] font-medium hover:bg-surface disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 className="size-4 animate-spin text-accent" />
                ) : (
                  <Download className="size-4 text-accent" />
                )}
                Export chat
                <span className="ml-auto text-[11px] text-muted">md / zip</span>
              </button>
              {exportOpen ? (
                <div className="claw-fade-up border-t border-border">
                  <button
                    type="button"
                    onClick={() => void doExport(false)}
                    className="flex w-full items-start gap-2.5 border-b border-border/60 px-3 py-2.5 text-left hover:bg-surface"
                  >
                    <FileText className="mt-0.5 size-4 shrink-0 text-muted" />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-medium">Without media</span>
                      <span className="block text-[10.5px] text-muted">
                        Markdown file · times, replies, reactions, media descriptions
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void doExport(true)}
                    className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-surface"
                  >
                    <ImageIcon className="mt-0.5 size-4 shrink-0 text-muted" />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-medium">With media</span>
                      <span className="block text-[10.5px] text-muted">
                        .zip · chat.md plus images, stickers and audio saved in place
                      </span>
                    </span>
                  </button>
                </div>
              ) : null}
            </div>
            <p className="flex items-center justify-center gap-1 pt-1 text-[10px] text-muted">
              <FileText className="size-3" /> ThreadVault compatible
            </p>
          </div>
        </div>
      </aside>

      {galleryOpen ? (
        <MediaGallery
          chat={chat}
          onClose={() => setGalleryOpen(false)}
          onDeleteMessages={(ids) => {
            onDeleteMessages?.(ids);
            setGalleryOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
