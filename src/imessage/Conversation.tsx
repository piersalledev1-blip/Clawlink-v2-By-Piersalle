import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  ChevronLeft,
  CornerUpLeft,
  FileText,
  Image as ImageIcon,
  LoaderIcon,
  Loader2,
  Mic,
  MoreVertical,
  SendHorizontal,
  Sparkles,
  Phone,
  Ban,
  Bell,
  BellOff,
  Download,
  ListChecks,
  Smile,
  Paperclip,
  Camera,
  Volume2,
  X,
  Play,
  RefreshCw,
  Pause,
  ChevronDown,
  Bot,
  PencilLine,
  ChevronsDown,
  Forward,
  Trash2,
  Archive,
  Clock,
  Eye,
  EyeOff,
  Pin,
  PinOff,
  Star,
  Square,
  Search,
} from 'lucide-react';
import type { Chat, Message, ScheduledMessage } from '../types';
import { computeSha256 } from '../utils/vaultMarkdown';
import { exportChat } from '../utils/exportChat';
import { ClawMark, PresenceAvatar, IconButton, ThemeToggle, WallpaperPicker, AccentPicker, SoundToggle, BubbleColorPicker } from './ui';
import { useAppearance, useKeyboardSound, WALLPAPERS, readableTextOn } from './appearance';
import { useSfx, playSfx } from './sounds';
import { ImageLightbox } from './ImageLightbox';
import { EmojiPicker } from './EmojiPicker';

/* ------------------------------------------------------------------ */
/* Typing indicator                                                    */
/* ------------------------------------------------------------------ */

function TypingBubble({ label = 'Typing…' }: { label?: string }) {
  return (
    <div className="claw-bubble-in flex w-full justify-start">
      <div className="flex items-center gap-1.5 rounded-md rounded-bl-md bg-surface px-3.5 py-3">
        <span className="claw-typing flex items-end gap-1">
          <span className="size-1.5 rounded-full bg-muted" />
          <span className="size-1.5 rounded-full bg-muted" />
          <span className="size-1.5 rounded-full bg-muted" />
        </span>
        <span className="ml-1 text-[11px] text-muted">{label}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Message bubble                                                      */
/* ------------------------------------------------------------------ */

function MessageBubble({
  message,
  chat,
  onReact,
  onReply,
  onForward,
  onDelete,
  onViewMedia,
  onVotePoll,
  onPinMessage,
  onToggleStar,
  onStartEdit,
  onMarkViewed,
  highlight,
}: {
  message: Message;
  chat: Chat;
  onReact: (emoji: string) => void;
  onReply: (message: Message) => void;
  onForward: (message: Message) => void;
  onDelete: (message: Message, scope: 'me' | 'everyone') => void;
  onViewMedia: (message: Message) => void;
  onVotePoll: (messageId: string, label: string) => void;
  onPinMessage: (messageId: string | null) => void;
  onToggleStar: (messageId: string) => void;
  onStartEdit: (message: Message) => void;
  onMarkViewed: (messageId: string) => void;
  highlight?: boolean;
}) {
  const sfx = useSfx();
  const [menuOpen, setMenuOpen] = useState(false);
  const canDeleteForEveryone = message.from === 'out' && message.status !== 'read';
  const isOwn = message.from === 'out';
  const isGroupIncoming = chat.isGroup && !isOwn;

  if (message.deleted) {
    return (
      <div data-mid={message.id} className={`claw-bubble-in flex w-full ${isOwn ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`max-w-[78%] px-3 py-2 text-[14.5px] shadow-sm ${
            isOwn ? 'bubble-out rounded-[14px] rounded-br-[4px]' : 'rounded-[14px] rounded-tl-[4px] bg-surface'
          }`}
        >
          <p className="flex items-center gap-1.5 italic">
            <Ban className="size-4 shrink-0" />
            <span>{isOwn ? 'You deleted this message' : 'This message was deleted'}</span>
          </p>
          <p className="mt-[3px] flex items-center justify-end text-[11px] tabular-nums opacity-70">
            {message.time}
          </p>
        </div>
      </div>
    );
  }

  const repliedMessage = message.replyTo
    ? chat.messages.find((m) => m.id === message.replyTo?.id)
    : undefined;
  const replyThumb =
    repliedMessage?.media?.type === 'photo' ? repliedMessage.media.url : undefined;

  const swipeStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const swipedAtRef = React.useRef(0);
  const [swipeOffset, setSwipeOffset] = useState(0);

  return (
    <div
      data-mid={message.id}
      className={`claw-bubble-in group relative flex w-full ${isOwn ? 'justify-end' : 'justify-start'} ${
        highlight ? 'rounded-[14px] ring-2 ring-accent' : ''
      }`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        swipeStartRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const start = swipeStartRef.current;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (dx > 0 && Math.abs(dy) < 48) setSwipeOffset(Math.min(56, dx * 0.45));
      }}
      onPointerUp={(e) => {
        const start = swipeStartRef.current;
        swipeStartRef.current = null;
        setSwipeOffset(0);
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (dx > 56 && Math.abs(dy) < 48) {
          swipedAtRef.current = Date.now();
          sfx('tick');
          onReply(message);
        }
      }}
      onPointerCancel={() => {
        swipeStartRef.current = null;
        setSwipeOffset(0);
      }}
    >
      <div
        className={`flex max-w-[78%] flex-col ${isOwn ? 'items-end' : 'items-start'}`}
        style={swipeOffset ? { transform: `translateX(${swipeOffset}px)` } : undefined}
      >
        {(chat.isAi && !isOwn) || (isGroupIncoming && message.sender) ? (
          <p className="mb-0.5 pl-2 text-[11px] font-semibold text-accent">
            {chat.isAi ? 'Clawlink' : message.sender}
          </p>
        ) : null}

        <div className={`flex items-end gap-1.5 ${isOwn ? 'flex-row' : 'flex-row-reverse'}`}>
          <div
            aria-label="Tap for message options"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button, a')) return;
              if (Date.now() - swipedAtRef.current < 350) return;
              sfx('tick');
              setMenuOpen((v) => !v);
            }}
            className={`rounded-[14px] px-3 pb-[7px] pt-2 text-[15px] leading-[1.35] shadow-[0_2px_6px_rgba(0,0,0,0.25)] ${
              isOwn
                ? 'bubble-out rounded-br-[4px]'
                : 'bubble-in rounded-tl-[4px]'
            }`}
          >
            {message.replyTo ? (
              <div
                className={`mb-1.5 flex items-center justify-between gap-2 rounded-lg border-l-[3px] border-accent px-2.5 py-[7px] ${
                  isOwn ? 'bg-black/15' : 'bg-surface-3/70'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`truncate text-[12.5px] font-semibold ${
                      isOwn ? '' : 'text-accent'
                    }`}
                  >
                    {message.replyTo.sender}
                  </p>
                  <p className={`line-clamp-2 text-[13px] ${isOwn ? 'opacity-80' : 'text-muted'}`}>
                    {message.replyTo.text}
                  </p>
                </div>
                {replyThumb ? (
                  <img
                    src={replyThumb}
                    alt=""
                    className="size-11 shrink-0 rounded-md object-cover blur-[3px]"
                  />
                ) : null}
              </div>
            ) : null}

            {message.media ? (
              <MessageMedia message={message} isOwn={isOwn} onDeleteVoice={() => onDelete(message, 'me')} onViewMedia={onViewMedia} onVote={(label) => onVotePoll(message.id, label)} onMarkViewed={onMarkViewed} />
            ) : null}

            {message.forwarded ? (
              <p className={`mb-1 flex items-center gap-1 text-[10.5px] italic ${isOwn ? 'opacity-80' : 'text-muted'}`}>
                <Forward className="size-3" /> Forwarded
              </p>
            ) : null}

            {message.text ? (
              <p className="whitespace-pre-wrap break-words">{message.text}</p>
            ) : null}

            <div
              className={`mt-[3px] flex items-center justify-end gap-1 text-[11px] tabular-nums ${
                isOwn ? 'opacity-75' : 'text-muted'
              }`}
            >
              {message.aiGenerated ? (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider ${
                    isOwn ? 'bg-black/20' : 'bg-accent-soft text-accent'
                  }`}
                >
                  <Sparkles className="size-2.5" /> AI
                </span>
              ) : null}
              {message.editedAt ? <span>Edited</span> : null}
              {message.starred ? <Star className="size-3 fill-amber-400 text-amber-400" /> : null}
              <span>{message.time}</span>
              {isOwn && message.status ? (
                message.status === 'read' ? (
                  <CheckCheck className="size-3.5" />
                ) : message.status === 'delivered' ? (
                  <CheckCheck className="size-3.5 opacity-70" />
                ) : (
                  <Check className="size-3.5 opacity-70" />
                )
              ) : null}
            </div>
          </div>

          {message.reaction ? (
            <span className="mb-0.5 -ml-1 inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 text-[11px] shadow-sm">
              {message.reaction}
            </span>
          ) : null}

        </div>

        {menuOpen ? (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div
              className={`claw-fade-up absolute top-8 z-50 w-52 overflow-hidden rounded-md border border-border bg-background p-1 shadow-2xl ${
                isOwn ? 'right-1' : 'left-1'
              }`}
            >
              <div className="flex items-center gap-1 px-2 py-1.5">
                {['❤️', '👍'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`React ${emoji}`}
                    aria-pressed={message.reaction === emoji}
                    onClick={() => { sfx('pop'); onReact(emoji); }}
                    className={`flex size-9 items-center justify-center rounded-full text-lg transition-transform active:scale-90 ${
                      message.reaction === emoji ? 'claw-pop bg-accent-soft' : 'hover:bg-surface'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
                <span className="ml-1 text-[11px] text-muted">
                  {message.reaction ? `You reacted ${message.reaction}` : 'React'}
                </span>
              </div>
              <div className="my-1 h-px bg-border" />
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onReply(message); }}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface"
              >
                <CornerUpLeft className="size-4 text-muted" /> Reply
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onForward(message); }}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface"
              >
                <Forward className="size-4 text-muted" /> Forward
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onPinMessage(chat.pinnedMessageId === message.id ? null : message.id); }}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface"
              >
                {chat.pinnedMessageId === message.id ? (
                  <><PinOff className="size-4 text-muted" /> Unpin</>
                ) : (
                  <><Pin className="size-4 text-muted" /> Pin message</>
                )}
              </button>
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggleStar(message.id); }}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface"
              >
                <Star className={`size-4 ${message.starred ? 'fill-amber-400 text-amber-400' : 'text-muted'}`} />
                {message.starred ? 'Unstar' : 'Star message'}
              </button>
              {isOwn && message.text && !message.media ? (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onStartEdit(message); }}
                  className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface"
                >
                  <PencilLine className="size-4 text-muted" /> Edit message
                </button>
              ) : null}
              <div className="my-1 h-px bg-border" />
              {canDeleteForEveryone ? (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onDelete(message, 'everyone'); }}
                  className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] text-danger hover:bg-surface"
                >
                  <Trash2 className="size-4" /> Delete for everyone
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onDelete(message, 'me'); }}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13px] text-danger hover:bg-surface"
              >
                <Trash2 className="size-4" /> Delete for me
              </button>
              {message.from === 'out' && !canDeleteForEveryone ? (
                <p className="px-2.5 py-1.5 text-[10.5px] leading-snug text-muted">
                  Already seen — it can't be deleted for everyone.
                </p>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}


function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${m}:${`${sec}`.padStart(2, '0')}`;
}

function VoicePlayer({
  message,
  isOwn,
  onDeleteVoice,
}: {
  message: Message;
  isOwn: boolean;
  onDeleteVoice?: () => void;
}) {
  const { soundEnabled } = useAppearance();
  const media = message.media!;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(media.durationSec || 0);
  const [error, setError] = useState<string | null>(null);
  const src = media.url || '/sounds/voice-sample.mp3';

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onMeta = () => { if (audio.duration) setDuration(audio.duration); };
    const onTick = () => setCurrent(audio.currentTime);
    const onEnd = () => { setPlaying(false); setCurrent(0); setHasStarted(false); };
    const onErr = () => setError("Couldn't play this recording");
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('timeupdate', onTick);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('error', onErr);
    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('timeupdate', onTick);
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('error', onErr);
    };
  }, [src]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setError(null);
    try {
      if (playing) {
        audio.pause();
        setPlaying(false);
        playSfx('pause', soundEnabled);
      } else {
        audio.pause();
        if (current >= (duration || 0) - 0.2) audio.currentTime = 0;
        await audio.play();
        setPlaying(true);
        setHasStarted(true);
        playSfx('play', soundEnabled);
      }
    } catch {
      setError("Couldn't play this recording");
      setPlaying(false);
    }
  };

  const progress = duration > 0 ? Math.min(1, current / duration) : 0;
  const bars = Array.from({ length: 22 }, (_, i) => 4 + ((i * 7 + 3) % 15));

  return (
    <div className={`mb-1 w-60 max-w-full ${isOwn ? '' : ''}`}>
      <audio ref={audioRef} src={src} preload="metadata" />
      <div
        className={`flex items-center gap-2.5 rounded-md px-2 py-1.5 ${
          isOwn ? 'bg-black/15' : 'bg-surface-2'
        }`}
      >
        <button
          type="button"
          aria-label={playing ? 'Pause voice message' : 'Play voice message'}
          onClick={() => void toggle()}
          className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${
            isOwn ? 'bg-[var(--bubble-out-text,#fff)]/25 text-inherit' : 'bg-accent text-accent-foreground'
          }`}
          style={isOwn ? { backgroundColor: 'rgba(255,255,255,0.22)' } : undefined}
        >
          {playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
        </button>
        <span className="flex min-w-0 flex-1 items-center gap-[3px]" aria-hidden>
          {bars.map((h, i) => (
            <span
              key={i}
              className="w-[3px] shrink-0 rounded-full"
              style={{
                height: h,
                backgroundColor:
                  i / bars.length <= progress
                    ? isOwn
                      ? 'currentColor'
                      : 'var(--accent)'
                    : isOwn
                      ? 'rgba(255,255,255,0.45)'
                      : 'rgba(127,127,127,0.5)',
              }}
            />
          ))}
        </span>
        <span className="shrink-0 text-[11px] tabular-nums opacity-80">
          {playing || current > 0 ? formatClock(current) : formatClock(duration)}
        </span>
      </div>
      {error ? <p className="mt-1 px-1 text-[10.5px] text-danger">{error}</p> : null}

      {hasStarted ? (
        <div className="phone-overlay pointer-events-none z-40 flex items-end justify-center">
          <div className="pointer-events-auto mb-24 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-full border border-border bg-surface-2/95 py-2 pl-3 pr-2 shadow-2xl backdrop-blur-sm">
            <button
              type="button"
              aria-label="Delete voice message"
              onClick={() => {
                audioRef.current?.pause();
                setHasStarted(false);
                setPlaying(false);
                onDeleteVoice?.();
              }}
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-danger transition-colors hover:bg-surface active:scale-95"
            >
              <Trash2 className="size-[18px]" />
            </button>
            <span className="flex min-w-0 flex-1 items-center gap-[3px]" aria-hidden>
              {Array.from({ length: 30 }).map((_, i) => (
                <span
                  key={i}
                  className="w-[3px] shrink-0 rounded-full"
                  style={{
                    height: 5 + ((i * 11 + 4) % 17),
                    backgroundColor:
                      duration > 0 && i / 30 <= progress ? 'var(--accent)' : 'rgba(127,127,127,0.55)',
                  }}
                />
              ))}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-muted">
              {formatClock(current)} / {formatClock(duration)}
            </span>
            <button
              type="button"
              aria-label={playing ? 'Pause voice message' : 'Play voice message'}
              onClick={() => void toggle()}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow transition-transform active:scale-95"
            >
              {playing ? <Pause className="size-5" /> : <Play className="ml-0.5 size-5" />}
            </button>
            <button
              type="button"
              aria-label="Close player"
              onClick={() => {
                audioRef.current?.pause();
                setPlaying(false);
                setHasStarted(false);
                setCurrent(0);
              }}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface active:scale-95"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

    </div>
  );
}

function MessageMedia({
  message,
  isOwn,
  onDeleteVoice,
  onViewMedia,
  onVote,
  onMarkViewed,
}: {
  message: Message;
  isOwn: boolean;
  onDeleteVoice?: () => void;
  onViewMedia?: (message: Message) => void;
  onVote?: (label: string) => void;
  onMarkViewed?: (messageId: string) => void;
}) {
  const media = message.media!;

  if ((media.type === 'photo' || media.type === 'sticker') && media.viewOnce) {
    if (media.viewedOnce) {
      return (
        <div className="mb-1 flex w-56 items-center gap-2.5 rounded-md bg-black/15 px-3 py-2.5 text-[12px] italic opacity-80">
          <EyeOff className="size-4 shrink-0" />
          <span>Viewed once · {media.name || 'Photo'}</span>
        </div>
      );
    }
    return (
      <div className="mb-1.5 overflow-hidden rounded-md">
        <button
          type="button"
          aria-label="View once photo"
          onClick={() => {
            onMarkViewed?.(message.id);
            onViewMedia?.(message);
          }}
          className="relative block w-full cursor-pointer"
        >
          {media.url ? (
            <img
              src={media.url}
              alt="View once photo"
              className="max-h-52 w-full scale-110 object-cover blur-md sm:max-h-64"
              draggable={false}
            />
          ) : (
            <span className="flex h-32 w-full items-center justify-center bg-black/20">
              <Eye className="size-6 opacity-70" />
            </span>
          )}
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/25 text-white">
            <Eye className="size-6" />
            <span className="text-[12px] font-semibold">Tap to view once</span>
          </span>
        </button>
      </div>
    );
  }

  if (media.type === 'sticker' && media.packName) {
    return (
      <div className="mb-1 w-56 overflow-hidden rounded-md">
        <button
          type="button"
          aria-label={`View ${media.name || 'sticker'} full screen`}
          onClick={() => onViewMedia?.(message)}
          className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left transition-transform active:scale-[0.98]"
        >
          {media.url ? (
            <img src={media.url} alt="" className="size-11 shrink-0 rounded-md object-cover" />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-black/15 text-[22px]">
              ★
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold leading-tight">{media.packName}</span>
            <span className={`block text-[10.5px] ${isOwn ? 'opacity-75' : 'text-muted'}`}>
              {media.packCount || 1} sticker{(media.packCount || 1) === 1 ? '' : 's'}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onViewMedia?.(message)}
          className={`block w-full py-1.5 text-center text-[11px] font-semibold transition-colors ${
            isOwn ? 'bg-black/20 hover:bg-black/25' : 'bg-accent-soft text-accent hover:bg-accent-soft/70'
          }`}
        >
          View sticker pack
        </button>
      </div>
    );
  }

  if (media.type === 'photo' || media.type === 'sticker') {
    return (
      <div className="mb-1.5 overflow-hidden rounded-md">
        {media.url ? (
          <button
            type="button"
            aria-label={`View ${media.type} full screen`}
            onClick={() => onViewMedia?.(message)}
            className="block w-full cursor-zoom-in transition-transform active:scale-[0.99]"
          >
            <img
              src={media.url}
              alt={media.name || 'Photo'}
              className="max-h-52 w-full max-w-full object-cover sm:max-h-64"
            />
          </button>
        ) : (
          <div
            className={`flex h-32 w-56 items-center justify-center ${
              isOwn ? 'bg-black/15' : 'bg-surface-2'
            }`}
          >
            <ImageIcon className="size-6 opacity-50" />
          </div>
        )}
        {media.visionDescription ? (
          <p
            className={`px-1 pt-1.5 text-[11px] leading-snug ${
              isOwn ? 'text-accent-foreground/70' : 'text-muted'
            }`}
          >
            {media.visionDescription}
          </p>
        ) : null}
      </div>
    );
  }

  if (media.type === 'voice') {
    return <VoicePlayer message={message} isOwn={isOwn} onDeleteVoice={onDeleteVoice} />;
  }

  if (media.type === 'poll' && media.pollOptions) {
    const total = media.pollOptions.reduce((sum, option) => sum + option.votes, 0) || 1;
    const hasVoted = media.pollOptions.some((option) => option.voted);
    return (
      <div className="mb-1 w-60 space-y-1.5">
        <p className="text-[13px] font-semibold">{media.pollQuestion}</p>
        {media.pollOptions.map((option) => {
          const pct = Math.round((option.votes / total) * 100);
          return (
            <button
              key={option.label}
              type="button"
              aria-label={`Vote for ${option.label}`}
              aria-pressed={Boolean(option.voted)}
              disabled={!onVote}
              onClick={() => onVote?.(option.label)}
              className={`block w-full rounded-md px-2 py-1.5 text-left transition-all active:scale-[0.99] ${
                option.voted
                  ? isOwn
                    ? 'bg-black/20 ring-1 ring-current/40'
                    : 'bg-accent-soft ring-1 ring-accent/50'
                  : isOwn
                    ? 'hover:bg-black/15'
                    : 'hover:bg-surface-3/70'
              }`}
            >
              <span className="flex items-center justify-between gap-2 text-[12px]">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate font-medium">{option.label}</span>
                  {option.voted ? <Check className="size-3.5 shrink-0" strokeWidth={3} /> : null}
                </span>
                <span className="shrink-0 tabular-nums opacity-75">{pct}%</span>
              </span>
              <span className={`mt-1 block h-1.5 overflow-hidden rounded-full ${isOwn ? 'bg-black/20' : 'bg-surface-3'}`}>
                <span
                  className={`block h-full rounded-full transition-all duration-500 ease-out ${isOwn ? 'bg-current' : 'bg-accent'}`}
                  style={{ width: `${pct}%` }}
                />
              </span>
            </button>
          );
        })}
        <p className={`text-[10.5px] ${isOwn ? 'opacity-70' : 'text-muted'}`}>
          {total} vote{total === 1 ? '' : 's'}
          {hasVoted ? ' · tap again to change your vote' : ' · tap an option to vote'}
        </p>
      </div>
    );
  }

  const extension = (media.name || '').split('.').pop()?.toUpperCase().slice(0, 4) || 'FILE';

  return (
    <a
      href={media.url || undefined}
      download={media.name || undefined}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        if (!media.url) event.preventDefault();
      }}
      className={`mb-1 flex w-60 items-center gap-2.5 rounded-md p-2.5 transition-colors ${
        isOwn ? 'bg-black/15 hover:bg-black/20' : 'bg-surface-2 hover:bg-surface-3'
      }`}
    >
      <span
        className={`relative flex size-10 shrink-0 items-center justify-center rounded-lg ${
          isOwn ? 'bg-accent-foreground/20' : 'bg-background'
        }`}
      >
        <FileText className="size-4" />
        <span
          className={`absolute -bottom-1 -right-1 rounded px-1 py-px text-[7.5px] font-bold tracking-wide ${
            isOwn ? 'bg-accent text-accent-foreground' : 'bg-accent text-accent-foreground'
          }`}
        >
          {extension}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-medium leading-snug">
          {media.name || 'Document'}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[10px] opacity-70">
          <span>{media.fileSizeLabel || 'Attachment'}</span>
          {media.url ? (
            <>
              <span aria-hidden>·</span>
              <span>Tap to open</span>
            </>
          ) : null}
        </span>
        {media.visionDescription ? (
          <span className="mt-1 block line-clamp-2 text-[10.5px] leading-snug opacity-80">
            {media.visionDescription}
          </span>
        ) : null}
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Header                                                              */
/* ------------------------------------------------------------------ */

export type ChatAppearancePatch = Partial<
  Pick<Chat, 'themeWallpaperId' | 'themeBubbleColor' | 'themeIncomingBubbleColor' | 'themeBubbleCustom' | 'themeAccentId'>
>;

export function ChatHeader({
  chat,
  onBack,
  onOpenAssistant,
  onOpenBriefing,
  onOpenProfile,
  onSetAiMode,
  onSetChatAppearance,
  onCall,
  onToggleMute,
  onClearChat,
  onOpenChooseList,
  onNotify,
  onToggleArchiveChat,
}: {
  chat: Chat;
  onBack: () => void;
  onOpenAssistant: () => void;
  onOpenBriefing: () => void;
  onOpenProfile: () => void;
  onSetAiMode: (mode: Chat['aiMode']) => void;
  onSetChatAppearance: (patch: ChatAppearancePatch | 'clear') => void;
  onCall: () => void;
  onToggleMute: () => void;
  onClearChat: () => void;
  onOpenChooseList: () => void;
  onNotify: (message: string) => void;
  onToggleArchiveChat: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const sfx = useSfx();
  const [clearArmed, setClearArmed] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const doExport = async (withMedia: boolean) => {
    setExporting(true);
    try {
      const kind = await exportChat(chat, { withMedia });
      onNotify(kind === 'zip' ? 'Chat exported with media (.zip)' : 'Chat exported as Markdown (.md)');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Export failed');
    } finally {
      setExporting(false);
      setExportOpen(false);
      setMenuOpen(false);
    }
  };
  const [scope, setScope] = useState<'all' | 'chat'>('all');
  const appearance = useAppearance();

  useEffect(() => {
    setScope('all');
    setMenuOpen(false);
    setClearArmed(false);
    setExportOpen(false);
  }, [chat.id]);

  const hasOverrides = Boolean(
    chat.themeWallpaperId ||
      chat.themeBubbleColor ||
      chat.themeIncomingBubbleColor ||
      chat.themeBubbleCustom !== undefined ||
      chat.themeAccentId
  );
  const scopeBubbleCustom =
    scope === 'all'
      ? appearance.bubbleCustomEnabled
      : (chat.themeBubbleCustom ?? appearance.bubbleCustomEnabled);

  return (
    <header className="relative z-20 flex shrink-0 items-center gap-3 border-b border-border bg-background px-3 py-2.5">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to chats"
        className="flex size-[34px] shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface active:bg-surface-2"
      >
        <ArrowLeft className="size-[22px]" strokeWidth={2} />
      </button>

      <button
        type="button"
        onClick={onOpenProfile}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`Open ${chat.name} profile`}
      >
        {chat.isAi ? <ClawMark size={38} /> : <PresenceAvatar name={chat.name} src={chat.avatarUrl} size={38} />}
        <span className="min-w-0 truncate text-[17px] font-medium tracking-[0.1px]">
          {chat.name}
          {chat.isAi ? (
            <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 py-px align-middle text-[9px] font-semibold uppercase tracking-wider text-accent">
              AI
            </span>
          ) : null}
        </span>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <IconButton label="Call" onClick={onCall}>
          <Phone className="size-5" strokeWidth={1.9} />
        </IconButton>

        <span className="relative">
          <IconButton label="More" onClick={() => { sfx('tick'); setMenuOpen((v) => !v); }}>
            <MoreVertical className="size-5" strokeWidth={2} />
          </IconButton>

          {menuOpen ? (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="claw-fade-up absolute right-0 top-10 z-50 w-64 rounded-md border border-border bg-background p-1.5 shadow-2xl">
                {!chat.isAi ? (
                <>
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  AI mode
                </p>
                {(['My reply', 'Suggestions', 'AI agent'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onSetAiMode(mode);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] hover:bg-surface"
                  >
                    <span>{mode}</span>
                    {chat.aiMode === mode ? <Check className="size-4 text-accent" /> : null}
                  </button>
                ))}
                </>
                ) : null}
                <div className="my-1 h-px bg-border" />
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Appearance
                </p>
                <div className="px-3 pb-1.5 pt-0.5">
                  <div className="flex w-full gap-0.5 rounded-full bg-surface p-0.5" role="tablist" aria-label="Apply theme to">
                    {(
                      [
                        { id: 'all' as const, label: 'All chats' },
                        { id: 'chat' as const, label: 'This chat' },
                      ]
                    ).map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        role="tab"
                        aria-selected={scope === option.id}
                        onClick={() => setScope(option.id)}
                        className={`flex-1 rounded-full py-1.5 text-[12px] transition-all ${
                          scope === option.id
                            ? 'bg-background font-medium text-foreground shadow-sm'
                            : 'text-muted hover:text-foreground'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <p className="pt-1.5 text-[10.5px] leading-snug text-muted">
                    {scope === 'all'
                      ? 'These are the defaults for every chat.'
                      : hasOverrides
                        ? 'This chat has its own look. Picks here override the defaults.'
                        : 'Picks here only change this conversation.'}
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                  <span className="text-[13px]">Chat wallpaper</span>
                  {scope === 'all' ? (
                    <WallpaperPicker key={`wall-all-${chat.id}`} />
                  ) : (
                    <WallpaperPicker
                      key={`wall-chat-${chat.id}`}
                      value={chat.themeWallpaperId ?? appearance.wallpaperId}
                      onPick={(id) => onSetChatAppearance({ themeWallpaperId: id })}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                  <span className="text-[13px]">Accent colour</span>
                  {scope === 'all' ? (
                    <AccentPicker key={`acc-all-${chat.id}`} />
                  ) : (
                    <AccentPicker
                      key={`acc-chat-${chat.id}`}
                      value={chat.themeAccentId ?? appearance.accentId}
                      onPick={(id) => onSetChatAppearance({ themeAccentId: id })}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                  <span className="text-[13px]">Custom bubble colours</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={scopeBubbleCustom}
                    aria-label="Custom bubble colours"
                    onClick={() => {
                      sfx(scopeBubbleCustom ? 'toggleOff' : 'toggleOn');
                      const next = !scopeBubbleCustom;
                      if (scope === 'all') appearance.setBubbleCustomEnabled(next);
                      else onSetChatAppearance({ themeBubbleCustom: next });
                    }}
                    className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
                      scopeBubbleCustom ? 'bg-accent' : 'bg-surface-3'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${
                        scopeBubbleCustom ? 'translate-x-[18px]' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                {scopeBubbleCustom ? (
                  <>
                    <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                      <span className="text-[13px]">Sent bubbles</span>
                      {scope === 'all' ? (
                        <BubbleColorPicker key={`bub-sent-all-${chat.id}`} title="Sent bubble colour" />
                      ) : (
                        <BubbleColorPicker
                          key={`bub-sent-chat-${chat.id}`}
                          title="Sent bubble colour"
                          value={chat.themeBubbleColor ?? appearance.bubbleColor}
                          onPick={(hex) => onSetChatAppearance({ themeBubbleColor: hex })}
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                      <span className="text-[13px]">Received bubbles</span>
                      {scope === 'all' ? (
                        <BubbleColorPicker
                          key={`bub-in-all-${chat.id}`}
                          title="Received bubble colour"
                          value={appearance.incomingBubbleColor}
                          onPick={(hex) => appearance.setIncomingBubbleColor(hex)}
                        />
                      ) : (
                        <BubbleColorPicker
                          key={`bub-in-chat-${chat.id}`}
                          title="Received bubble colour"
                          value={chat.themeIncomingBubbleColor ?? appearance.incomingBubbleColor}
                          onPick={(hex) => onSetChatAppearance({ themeIncomingBubbleColor: hex })}
                        />
                      )}
                    </div>
                  </>
                ) : (
                  <p className="px-3 pb-1 text-[10.5px] text-muted">Off — bubbles follow your theme.</p>
                )}
                {scope === 'chat' && hasOverrides ? (
                  <button
                    type="button"
                    onClick={() => onSetChatAppearance('clear')}
                    className="mx-3 mb-1 mt-0.5 w-[calc(100%-1.5rem)] rounded-md border border-border py-1.5 text-[12px] text-muted hover:bg-surface hover:text-foreground"
                  >
                    Reset this chat to defaults
                  </button>
                ) : null}
                <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                  <span className="text-[13px]">Light / dark</span>
                  <ThemeToggle />
                </div>
                <div className="flex items-center justify-between rounded-lg px-3 py-1.5">
                  <span className="text-[13px]">Sound effects</span>
                  <SoundToggle />
                </div>
                <div className="my-1 h-px bg-border" />
                <button
                  type="button"
                  onClick={() => {
                    onOpenBriefing();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface"
                >
                  <Sparkles className="size-4 text-accent" /> Catch-up briefing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenProfile();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface"
                >
                  <Volume2 className="size-4" /> Contact &amp; AI permissions
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleMute();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface"
                >
                  {chat.muted ? <Bell className="size-4" /> : <BellOff className="size-4" />}
                  {chat.muted ? 'Unmute notifications' : 'Mute notifications'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleArchiveChat();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface"
                >
                  <Archive className="size-4 text-accent" /> {chat.archived ? 'Unarchive chat' : 'Archive chat'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChooseList();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface"
                >
                  <ListChecks className="size-4 text-accent" /> Add to list
                </button>
                <button
                  type="button"
                  aria-expanded={exportOpen}
                  disabled={exporting}
                  onClick={() => setExportOpen((v) => !v)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface disabled:opacity-60"
                >
                  {exporting ? <Loader2 className="size-4 animate-spin text-accent" /> : <Download className="size-4 text-accent" />}
                  Export chat
                  <span className="ml-auto text-[11px] text-muted">md / zip</span>
                </button>
                {exportOpen ? (
                  <div className="claw-fade-up ml-3 mr-1 overflow-hidden rounded-md border border-border">
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => void doExport(false)}
                      className="flex w-full items-start gap-2 border-b border-border/60 px-2.5 py-2 text-left hover:bg-surface disabled:opacity-60"
                    >
                      <FileText className="mt-0.5 size-4 shrink-0 text-muted" />
                      <span>
                        <span className="block text-[12px] font-medium">Without media</span>
                        <span className="block text-[10px] text-muted">Markdown · times, replies, descriptions</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => void doExport(true)}
                      className="flex w-full items-start gap-2 px-2.5 py-2 text-left hover:bg-surface disabled:opacity-60"
                    >
                      <ImageIcon className="mt-0.5 size-4 shrink-0 text-muted" />
                      <span>
                        <span className="block text-[12px] font-medium">With media</span>
                        <span className="block text-[10px] text-muted">.zip · chat.md + images, stickers, audio</span>
                      </span>
                    </button>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    if (!clearArmed) {
                      setClearArmed(true);
                      return;
                    }
                    onClearChat();
                    setMenuOpen(false);
                    setClearArmed(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] hover:bg-surface ${
                    clearArmed ? 'font-semibold text-danger' : 'text-danger'
                  }`}
                >
                  <Trash2 className="size-4" />
                  {clearArmed ? 'Tap again to clear chat' : 'Clear chat'}
                </button>
              </div>
            </>
          ) : null}
        </span>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Message list                                                        */
/* ------------------------------------------------------------------ */

export function MessageList({
  chat,
  allChats,
  aiTyping,
  onReact,
  onReply,
  onForward,
  onDelete,
  onVotePoll,
  readAnchorId,
  onPinMessage,
  onToggleStar,
  onStartEdit,
  onMarkViewed,
}: {
  chat: Chat;
  allChats: Chat[];
  aiTyping: boolean;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: Message) => void;
  onForward: (message: Message, targetChatId: string) => void;
  onDelete: (message: Message, scope: 'me' | 'everyone') => void;
  onVotePoll: (messageId: string, label: string) => void;
  readAnchorId?: string | null;
  onPinMessage: (messageId: string | null) => void;
  onToggleStar: (messageId: string) => void;
  onStartEdit: (message: Message) => void;
  onMarkViewed: (messageId: string) => void;
}) {
  const [forwarding, setForwarding] = useState<Message | null>(null);
  const [viewing, setViewing] = useState<Message | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [forwardQuery, setForwardQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const atBottomRef = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const [belowCount, setBelowCount] = useState(0);
  const lastId = chat.messages.at(-1)?.id;
  const appearance = useAppearance();
  const effectiveWallpaperId = chat.themeWallpaperId ?? appearance.wallpaperId;
  const wallpaperUrl =
    effectiveWallpaperId === 'custom'
      ? appearance.customWallpaperUrl
      : WALLPAPERS.find((w) => w.id === effectiveWallpaperId)?.url;
  const bubbleCustomEnabled = chat.themeBubbleCustom ?? appearance.bubbleCustomEnabled;
  const effectiveOutBubble = chat.themeBubbleColor ?? appearance.bubbleColor;
  const effectiveInBubble = chat.themeIncomingBubbleColor ?? appearance.incomingBubbleColor;
  const listStyle = {
    ...(wallpaperUrl
      ? {
          backgroundImage: `linear-gradient(rgba(0,0,0,0.10), rgba(0,0,0,0.10)), url("${wallpaperUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : {}),
    ...(bubbleCustomEnabled
      ? {
          ['--bubble-out' as string]: effectiveOutBubble,
          ['--bubble-out-text' as string]: readableTextOn(effectiveOutBubble),
          ['--bubble-in' as string]: effectiveInBubble,
          ['--bubble-in-text' as string]: readableTextOn(effectiveInBubble),
        }
      : {
          ['--bubble-out' as string]: 'var(--accent)',
          ['--bubble-out-text' as string]: 'var(--accent-foreground)',
          ['--bubble-in' as string]: 'var(--surface)',
          ['--bubble-in-text' as string]: 'var(--foreground)',
        }),
  } as React.CSSProperties;

  const computeBelowCount = () => {
    const el = scrollRef.current;
    if (!el) return 0;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>('[data-mid]'));
    if (!nodes.length) return 0;
    const viewBottom = el.scrollTop + el.clientHeight;
    let lastVisible = -1;
    nodes.forEach((node, i) => {
      if (node.offsetTop < viewBottom) lastVisible = i;
    });
    return Math.max(0, nodes.length - lastVisible - 1);
  };

  // Opening a chat lands instantly at the last-read message (or at the
  // bottom when everything was already read) — repeated once images settle.
  useEffect(() => {
    const jump = () => {
      const el = scrollRef.current;
      if (!el) return;
      const anchorEl = readAnchorId
        ? el.querySelector<HTMLElement>(`[data-mid="${CSS.escape(readAnchorId)}"]`)
        : null;
      const lastEl = el.querySelectorAll<HTMLElement>('[data-mid]')[el.querySelectorAll('[data-mid]').length - 1];
      if (anchorEl && lastEl && anchorEl !== lastEl) {
        el.scrollTop = Math.max(0, anchorEl.offsetTop - 10);
        atBottomRef.current = false;
        setShowJump(true);
      } else {
        el.scrollTop = el.scrollHeight;
        atBottomRef.current = true;
        setShowJump(false);
      }
      setBelowCount(computeBelowCount());
    };
    const raf = requestAnimationFrame(jump);
    const t = window.setTimeout(jump, 90);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.id]);

  // While pinned to the bottom, new messages / typing bubble keep it pinned.
  // Your own sent message always takes you to the bottom. If the reader has
  // scrolled up into history, we never yank them down — the arrow shows instead.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const last = chat.messages.at(-1);
    if (last?.from === 'out') {
      atBottomRef.current = true;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      setShowJump(false);
      setBelowCount(0);
      return;
    }
    if (atBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      setShowJump(el.scrollHeight - el.scrollTop - el.clientHeight > 140);
      setBelowCount(computeBelowCount());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastId, aiTyping]);

  const pinnedMessage = chat.pinnedMessageId
    ? chat.messages.find((m) => m.id === chat.pinnedMessageId && !m.deleted)
    : undefined;

  const jumpToMessage = (id: string) => {
    const el = scrollRef.current;
    const target = el?.querySelector<HTMLElement>(`[data-mid="${CSS.escape(id)}"]`);
    if (!el || !target) return;
    el.scrollTo({ top: Math.max(0, target.offsetTop - 70), behavior: 'smooth' });
    setHighlightId(id);
    window.setTimeout(() => setHighlightId(null), 1400);
  };

  const days = useMemo(() => {
    const groups: Array<{ day: string; messages: Message[] }> = [];
    for (const message of chat.messages) {
      const day = message.day || 'TODAY';
      const last = groups.at(-1);
      if (last && last.day === day) last.messages.push(message);
      else groups.push({ day, messages: [message] });
    }
    return groups;
  }, [chat.messages]);

  const handleListScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    atBottomRef.current = distance <= 140;
    setShowJump(distance > 140);
    setBelowCount(computeBelowCount());
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
    {pinnedMessage ? (
      <div className="z-10 flex shrink-0 items-center gap-2 border-b border-border bg-surface/90 px-3 py-1.5 backdrop-blur-sm">
        <Pin className="size-3.5 shrink-0 text-accent" />
        <button
          type="button"
          onClick={() => jumpToMessage(pinnedMessage.id)}
          className="min-w-0 flex-1 text-left"
          aria-label="Jump to pinned message"
        >
          <span className="block truncate text-[11.5px]">
            <strong>{pinnedMessage.from === 'out' ? 'You' : pinnedMessage.sender || chat.name}</strong>
            {' · '}
            <span className="text-muted">{pinnedMessage.text || pinnedMessage.media?.name || 'Media'}</span>
          </span>
        </button>
        <button
          type="button"
          aria-label="Unpin message"
          onClick={() => onPinMessage(null)}
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
    ) : null}
    <div
      ref={scrollRef}
      onScroll={handleListScroll}
      style={listStyle}
      className="claw-scroll chat-scrim relative flex flex-1 flex-col gap-[10px] overflow-y-auto overscroll-contain px-3 py-3.5"
    >
      {chat.messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
          <div className="flex size-16 items-center justify-center rounded-lg bg-accent-soft">
            <Sparkles className="size-7 text-accent" strokeWidth={1.5} />
          </div>
          <p className="text-[15px] font-semibold">
            {chat.isAi ? 'No messages yet' : `Say hello to ${chat.name.split(' ')[0]}`}
          </p>
          <p className="max-w-64 text-[13px] text-muted">
            {chat.isAi ? 'Send a message to start.' : 'This thread is empty. Send a message to get started.'}
          </p>
        </div>
      ) : (
        days.map((group) => (
          <React.Fragment key={group.day}>
            <div className="mb-1 mt-1 flex justify-center">
              <span className="rounded-full bg-surface/80 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-muted shadow-sm backdrop-blur-sm">
                {group.day === 'TODAY' ? 'Today' : group.day}
              </span>
            </div>
            {group.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                chat={chat}
                onReact={(emoji) => onReact(message.id, emoji)}
                onReply={onReply}
                onForward={(m) => { setForwardQuery(''); setForwarding(m); }}
                onDelete={onDelete}
                onViewMedia={(m) => setViewing(m)}
                onVotePoll={onVotePoll}
                onPinMessage={onPinMessage}
                onToggleStar={onToggleStar}
                onStartEdit={onStartEdit}
                onMarkViewed={onMarkViewed}
                highlight={highlightId === message.id}
              />
            ))}
          </React.Fragment>
        ))
      )}
      {aiTyping ? (
        <TypingBubble label={chat.isAi ? 'Clawlink is typing…' : `${chat.name} is typing…`} />
      ) : null}

    </div>

    {showJump ? (
      <button
        type="button"
        aria-label="Scroll to bottom"
        onClick={() => {
          const el = scrollRef.current;
          atBottomRef.current = true;
          el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
          setShowJump(false);
        }}
        className="claw-fade-up absolute bottom-3 right-3.5 z-20 flex h-[34px] items-center justify-center gap-1 rounded-full border border-border bg-surface-2/95 px-2.5 text-foreground shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
      >
        <ChevronsDown className="size-[18px]" />
        {belowCount > 0 ? (
          <span className="flex min-w-5 items-center justify-center rounded-full bg-success px-1 py-px text-[10px] font-bold leading-4 text-[#0b141a] tabular-nums">
            {belowCount}
          </span>
        ) : null}
      </button>
    ) : null}

      {forwarding ? (
        <div className="phone-overlay z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="claw-fade-up flex max-h-[82dvh] w-full max-w-md flex-col rounded-t-md border border-border bg-background p-4 shadow-2xl sm:rounded-md">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-[15px] font-semibold">
                <Forward className="size-4 text-accent" /> Forward message
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setForwarding(null)}
                className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mb-3 line-clamp-2 rounded-md bg-surface px-3 py-2 text-[12px] text-muted">
              {forwarding.text || forwarding.media?.name || forwarding.media?.type || 'Media'}
            </p>
            <div className="mb-2 flex h-9 items-center gap-2 rounded-md bg-surface px-3">
              <Search className="size-4 shrink-0 text-muted" />
              <input
                autoFocus
                value={forwardQuery}
                onChange={(e) => setForwardQuery(e.target.value)}
                placeholder="Search chats"
                className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted"
              />
            </div>
            <div className="claw-scroll min-h-0 flex-1 overflow-y-auto rounded-md border border-border">
              {allChats
                .filter((c) => !c.isAi)
                .filter((c) => c.name.toLowerCase().includes(forwardQuery.trim().toLowerCase()))
                .map((target) => (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => {
                      onForward(forwarding, target.id);
                      setForwarding(null);
                    }}
                    className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-2.5 text-left last:border-0 hover:bg-surface"
                  >
                    <PresenceAvatar name={target.name} src={target.avatarUrl} size={36} isGroup={target.isGroup} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{target.name}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {target.kind === 'channel' ? 'Channel' : target.isGroup ? 'Group' : 'Private chat'}
                      </span>
                    </span>
                    <Forward className="size-4 shrink-0 text-accent" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : null}

      {viewing ? (
        <ImageLightbox
          message={viewing}
          chat={chat}
          onClose={() => setViewing(null)}
          onReact={(emoji) => onReact(viewing.id, emoji)}
          onForward={(m) => {
            setViewing(null);
            setForwardQuery('');
            setForwarding(m);
          }}
          onDelete={(m, scope) => {
            setViewing(null);
            onDelete(m, scope);
          }}
        />
      ) : null}

    </div>
  );
}


/* ------------------------------------------------------------------ */
/* Camera — full-screen page like the video (shutter captures a still) */
/* ------------------------------------------------------------------ */

function CameraPage({
  onClose,
  onSendPhoto,
}: {
  onClose: () => void;
  onSendPhoto: (media: Message['media']) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [hasCamera, setHasCamera] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setHasCamera(true);
      } catch {
        if (!cancelled) setHasCamera(false);
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  const capture = async () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    const video = videoRef.current;
    let url = '';
    let width = 720;
    let height = 1280;
    if (hasCamera && video && video.videoWidth > 0) {
      width = video.videoWidth;
      height = video.videoHeight;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
        url = canvas.toDataURL('image/jpeg', 0.85);
      }
    }
    if (!url) {
      // No camera access: capture a placeholder frame so flow still works.
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 1280;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 720, 1280);
        grad.addColorStop(0, '#1b2a4a');
        grad.addColorStop(1, '#0b141a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 720, 1280);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = '600 34px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Camera unavailable', 360, 640);
      }
      url = canvas.toDataURL('image/jpeg', 0.85);
    }
    const sha256 = await computeSha256(url);
    onSendPhoto({
      type: 'photo',
      url,
      name: `Photo ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.jpg`,
      sha256,
      visionDescription: '',
      keywords: ['photo', 'camera'],
      fileSizeLabel: `${Math.max(1, Math.round(url.length / 1024))} KB`,
    });
  };

  return (
    <div className="phone-overlay claw-page-in z-[65] flex flex-col bg-black text-white">
      <div className="flex shrink-0 items-center justify-between px-2 py-2">
        <button
          type="button"
          aria-label="Close camera"
          onClick={onClose}
          className="flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 active:scale-90"
        >
          <X className="size-6" />
        </button>
        <span className="text-[12px] text-white/60">
          {hasCamera ? 'Camera ready' : 'Camera unavailable — still captures'}
        </span>
        <button
          type="button"
          aria-label="Switch camera"
          onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
          className="flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 active:scale-90"
        >
          <RefreshCw className="size-5" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#101418]">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${hasCamera ? '' : 'hidden'}`}
        />
        {!hasCamera ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-white/50">
            <Camera className="size-12" strokeWidth={1.2} />
            <p className="px-8 text-center text-[12.5px] leading-relaxed">
              No camera preview here. You can still take a placeholder photo.
            </p>
          </div>
        ) : null}
        {flash ? <div className="absolute inset-0 bg-white" aria-hidden /> : null}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-3 pb-6 pt-3">
        <div className="flex items-center gap-6 text-[12px] font-medium">
          <span className="text-white/55">Video</span>
          <span className="text-success">Photo</span>
          <span className="text-white/55">Video note</span>
        </div>
        <button
          type="button"
          aria-label="Take photo"
          onClick={() => void capture()}
          className="flex size-[72px] items-center justify-center rounded-full border-4 border-white/90 transition-transform active:scale-90"
        >
          <span className="size-[58px] rounded-full bg-white" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Composer                                                            */
/* ------------------------------------------------------------------ */

export function Composer({
  chat,
  onSend,
  replyTo,
  onCancelReply,
  onOpenAssistant,
  onNotify,
  onSetAiMode,
  focusSignal,
  editingMessage,
  onSubmitEdit,
  onCancelEdit,
  onSchedule,
  scheduledForChat,
  onCancelScheduled,
}: {
  chat: Chat;
  onSend: (text: string, attachments?: Message['media']) => void;
  replyTo: Message | null;
  onCancelReply: () => void;
  onOpenAssistant: () => void;
  onNotify: (message: string) => void;
  onSetAiMode: (mode: Chat['aiMode']) => void;
  focusSignal?: string;
  editingMessage?: { id: string; text: string } | null;
  onSubmitEdit?: (text: string) => void;
  onCancelEdit?: () => void;
  onSchedule?: (text: string, media: Message['media'], whenISO: string) => void;
  scheduledForChat?: ScheduledMessage[];
  onCancelScheduled?: (id: string) => void;
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleListOpen, setScheduleListOpen] = useState(false);
  const [scheduleWhen, setScheduleWhen] = useState('');
  const scheduleTimerRef = useRef<number | null>(null);
  const scheduleOpenedAtRef = useRef(0);
  const sfx = useSfx();
  const [modeSheetOpen, setModeSheetOpen] = useState(false);
  const { soundEnabled } = useAppearance();
  const playKey = useKeyboardSound(soundEnabled);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<Message['media'] | null>(null);
  const [attachMenu, setAttachMenu] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recState, setRecState] = useState<'recording' | 'paused'>('recording');
  const [recSeconds, setRecSeconds] = useState(0);
  const recSecondsRef = useRef(0);
  const pendingSendRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const acceptRef = useRef('image/*');
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setText('');
    setAttachment(null);
  }, [chat.id]);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.text);
      requestAnimationFrame(() => textRef.current?.focus({ preventScroll: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingMessage?.id]);

  // Text box is active immediately on entering the chat — no tap needed.
  // Fires on entering the thread too (re-opening the already-selected chat).
  useEffect(() => {
    try {
      textRef.current?.focus({ preventScroll: true });
    } catch {
      textRef.current?.focus();
    }
  }, [focusSignal]);

  const stopRecording = () => {
    if (recording) sfx('tick');
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    recTimerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setRecording(false);
    setRecState('recording');
  };

  const pauseRecording = () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== 'recording') return;
    recorder.pause();
    if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    recTimerRef.current = null;
    setRecState('paused');
    sfx('pause');
  };

  const resumeRecording = () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== 'paused') return;
    recorder.resume();
    setRecState('recording');
    sfx('play');
    if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    recTimerRef.current = window.setInterval(() => {
      recSecondsRef.current += 1;
      setRecSeconds(recSecondsRef.current);
    }, 1000);
  };

  const toggleRecording = async () => {
    if (recording) {
      if (recState === 'paused') resumeRecording();
      else stopRecording();
      return;
    }
    setAttachError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setAttachError('Voice recording is not supported in this browser');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const duration = recSecondsRef.current;
        void (async () => {
          const hash = await computeSha256(await blob.arrayBuffer());
          const reader = new FileReader();
          reader.onload = () => {
            const media: Message['media'] = {
              type: 'voice',
              url: String(reader.result || ''),
              name: `Voice note ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.webm`,
              sha256: hash,
              visionDescription: '',
              keywords: ['voice note'],
              durationSec: Math.max(1, duration),
              fileSizeLabel: `${Math.max(1, Math.round(blob.size / 1024))} KB`,
            };
            setAttachment(media);
            if (pendingSendRef.current) {
              pendingSendRef.current = false;
              onSend('', media);
              onCancelReply();
            }
          };
          reader.readAsDataURL(blob);
          setRecSeconds(0);
          recSecondsRef.current = 0;
        })();
      };
      recorder.start();
      setRecording(true);
      setRecState('recording');
      sfx('pop');
      setRecSeconds(0);
      recSecondsRef.current = 0;
      recTimerRef.current = window.setInterval(() => {
        recSecondsRef.current += 1;
        setRecSeconds(recSecondsRef.current);
      }, 1000);
    } catch {
      setAttachError('Microphone permission was denied');
      setRecording(false);
    }
  };

  useEffect(() => {
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const send = () => {
    if (editingMessage) {
      const value = text.trim();
      if (!value) return;
      onSubmitEdit?.(value);
      setText('');
      onCancelEdit?.();
      if (textRef.current) textRef.current.style.height = 'auto';
      return;
    }
    const value = text.trim();
    if (!value && !attachment) return;
    onSend(value, attachment ?? undefined);
    setText('');
    setAttachment(null);
    onCancelReply();
    if (textRef.current) textRef.current.style.height = 'auto';
  };

  return (
    <footer className="relative z-10 shrink-0 rounded-t-[20px] border-t border-border bg-surface px-3.5 pb-3.5 pt-3 shadow-[0_-6px_24px_rgba(0,0,0,0.35)]">
      {editingMessage ? (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border-l-[3px] border-accent bg-surface-2 px-2.5 py-1.5 text-[12.5px]">
          <span className="flex min-w-0 items-center gap-1.5">
            <PencilLine className="size-3.5 shrink-0 text-accent" />
            <span className="truncate">Editing message</span>
          </span>
          <button
            type="button"
            aria-label="Cancel editing"
            onClick={() => { setText(''); onCancelEdit?.(); }}
            className="shrink-0 font-semibold text-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      {scheduledForChat && scheduledForChat.length > 0 ? (
        <button
          type="button"
          onClick={() => setScheduleListOpen(true)}
          className="mb-2 flex w-full items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 py-1.5 text-left text-[12px] text-foreground/80 active:scale-[0.99]"
        >
          <Clock className="size-3.5 shrink-0 text-accent" />
          <span className="min-w-0 flex-1 truncate">
            {scheduledForChat.length} scheduled · next{' '}
            {Number.isNaN(new Date(scheduledForChat[0].scheduledFor).getTime())
              ? scheduledForChat[0].scheduledFor
              : new Date(scheduledForChat[0].scheduledFor).toLocaleString([], {
                  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                })}
          </span>
          <span className="shrink-0 text-[11px] font-medium text-accent">Manage</span>
        </button>
      ) : null}

      {replyTo ? (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border-l-[3px] border-accent bg-surface-2 px-2.5 py-1.5 text-[12.5px]">
          <span className="min-w-0 flex-1 truncate">
            Replying to <strong>{replyTo.sender || chat.name}</strong>: “{replyTo.text || 'media'}”
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="shrink-0 font-semibold text-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      {attachment ? (
        <div className="claw-fade-up mb-2 flex w-full items-center gap-2.5 rounded-md border border-border bg-background px-2.5 py-2">
          {attachment.type === 'photo' && attachment.url ? (
            <img src={attachment.url} alt="" className="size-11 rounded-lg object-cover" />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface text-accent">
              <FileText className="size-4" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-medium leading-snug">
              {attachment.name || 'Attachment'}
            </span>
            <span className="block truncate text-[10.5px] text-muted">
              {attachment.fileSizeLabel || attachment.type}
              {attachment.type === 'photo' ? ' · image' : attachment.type === 'voice' ? ' · voice note' : ' · document'}
            </span>
          </span>
          {attachment.type === 'photo' || attachment.type === 'sticker' ? (
            <button
              type="button"
              aria-label="Toggle view once"
              aria-pressed={Boolean(attachment.viewOnce)}
              title="View once — recipient sees it a single time"
              onClick={() => setAttachment({ ...attachment, viewOnce: !attachment.viewOnce })}
              className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all active:scale-90 ${
                attachment.viewOnce ? 'bg-accent text-accent-foreground' : 'border border-border text-muted hover:text-foreground'
              }`}
            >
              1
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setAttachment(null)}
            aria-label="Remove attachment"
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      {recording ? (
        <div
          className={`mb-2 flex w-full items-center gap-2.5 rounded-md border px-3 py-2 text-[12px] ${
            recState === 'paused' ? 'border-border bg-surface' : 'border-danger/40 bg-danger/10'
          }`}
        >
          {recState === 'paused' ? (
            <span className="size-2.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
          ) : (
            <span className="relative flex size-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-danger" />
            </span>
          )}
          <span className="font-medium">{recState === 'paused' ? 'Paused' : 'Recording'}</span>
          <span className="tabular-nums text-muted">{`${Math.floor(recSeconds / 60)}:${`${recSeconds % 60}`.padStart(2, '0')}`}</span>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label={recState === 'paused' ? 'Resume recording' : 'Pause recording'}
              onClick={() => (recState === 'paused' ? resumeRecording() : pauseRecording())}
              className="flex size-8 items-center justify-center rounded-full bg-surface-2 text-foreground transition-transform active:scale-90"
            >
              {recState === 'paused' ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => { if (recorderRef.current) recorderRef.current.onstop = null; pendingSendRef.current = false; stopRecording(); setRecSeconds(0); recSecondsRef.current = 0; }}
              className="rounded-md bg-danger px-2.5 py-1.5 text-[11px] font-semibold text-white"
            >
              Discard
            </button>
            {recState === 'paused' ? (
              <button
                type="button"
                aria-label="Send voice message"
                onClick={() => { pendingSendRef.current = true; stopRecording(); }}
                className="flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform active:scale-90"
              >
                <SendHorizontal className="size-4" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {attachError ? (
        <p className="mb-2 w-full rounded-lg bg-danger/10 px-2.5 py-1.5 text-[11px] text-danger">
          {attachError}
        </p>
      ) : null}

      {emojiOpen ? (
        <div className="mb-2">
          <EmojiPicker
            onClose={() => setEmojiOpen(false)}
            onInsertEmoji={(emoji) => {
              setText((prev) => prev + emoji);
              requestAnimationFrame(() => {
                const el = textRef.current;
                if (el) {
                  el.focus({ preventScroll: true });
                  el.style.height = 'auto';
                  el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
                }
              });
            }}
            onSendSticker={(media) => {
              onSend('', media);
              onCancelReply();
              setEmojiOpen(false);
            }}
          />
        </div>
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept={acceptRef.current}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          setAttachError(null);
          void (async () => {
            const maxBytes = 12 * 1024 * 1024;
            if (file.size > maxBytes) {
              setAttachError('That file is larger than 12 MB');
              return;
            }
            const buffer = await file.arrayBuffer();
            const hash = await computeSha256(buffer);
            const isImage = file.type.startsWith('image/');
            const isAudio = file.type.startsWith('audio/') || /\.(opus|ogg|mp3|m4a|aac|amr|wav)$/i.test(file.name);
            const reader = new FileReader();
            reader.onload = () => {
              setAttachment({
                type: isImage ? 'photo' : isAudio ? 'voice' : 'document',
                url: String(reader.result || ''),
                name: file.name,
                sha256: hash,
                visionDescription: '',
                keywords: [isImage ? 'photo' : isAudio ? 'voice note' : 'document'],
                fileSizeLabel:
                  file.size > 1024 * 1024
                    ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                    : `${Math.max(1, Math.round(file.size / 1024))} KB`,
              });
            };
            reader.readAsDataURL(file);
          })();
        }}
      />

      <div
        className={`mb-1.5 rounded-md ${
          !chat.isAi && chat.aiMode === 'AI agent'
            ? 'claw-ai-glow'
            : 'border border-transparent'
        }`}
      >
       <div className="relative rounded-md bg-surface">
        <textarea
          ref={textRef}
          rows={1}
          value={text}
          placeholder="Message"
          onChange={(event) => {
            setText(event.target.value);
            playKey();
            const el = event.target;
            el.style.height = 'auto';
            el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          className="max-h-[120px] w-full resize-none bg-transparent px-1 py-1 text-[16px] leading-snug text-foreground outline-none placeholder:text-muted"
          style={{ caretColor: 'var(--accent)' }}
          onFocus={() => setEmojiOpen(false)}
        />
       </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        {!chat.isAi ? (
        <button
          type="button"
          onClick={() => setModeSheetOpen(true)}
          aria-label={`AI mode: ${chat.aiMode}. Tap to change`}
          title="Tap to switch AI mode"
          className="shrink-0 rounded-full border border-border px-3.5 py-[7px] text-[13.5px] text-foreground/80 transition-colors hover:bg-background active:scale-95"
        >
          {chat.aiMode}
        </button>
        ) : (
          <span className="w-2" aria-hidden />
        )}

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Emoji and stickers"
            aria-pressed={emojiOpen}
            onClick={() => {
                sfx('pop');
                setEmojiOpen((v) => {
                  if (!v) {
                    (document.activeElement as HTMLElement | null)?.blur?.();
                  } else {
                    requestAnimationFrame(() => textRef.current?.focus({ preventScroll: true }));
                  }
                  return !v;
                });
              }}
            className={`flex size-10 items-center justify-center rounded-full transition-colors active:scale-95 ${
              emojiOpen ? 'bg-background text-accent' : 'text-muted hover:text-foreground'
            }`}
          >
            <Smile className="size-[22px]" strokeWidth={1.8} />
          </button>

          <span className="relative">
            <button
              type="button"
              aria-label="Attach photo or document"
              onClick={() => { sfx('tick'); setAttachMenu((v) => !v); }}
              className="flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground active:scale-95"
            >
              <Paperclip className="size-[22px]" strokeWidth={1.8} />
            </button>

            {attachMenu ? (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setAttachMenu(false)} />
                <div className="claw-fade-up absolute bottom-12 right-0 z-50 w-48 overflow-hidden rounded-md border border-border bg-background p-1 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      acceptRef.current = 'image/*';
                      setAttachMenu(false);
                      fileRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] hover:bg-surface"
                  >
                    <ImageIcon className="size-4 text-accent" /> Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      acceptRef.current = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,audio/*';
                      setAttachMenu(false);
                      fileRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] hover:bg-surface"
                  >
                    <FileText className="size-4 text-accent" /> Document
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      acceptRef.current = 'audio/*,.opus,.ogg,.mp3,.m4a,.aac,.amr';
                      setAttachMenu(false);
                      fileRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] hover:bg-surface"
                  >
                    <Mic className="size-4 text-accent" /> Voice / audio file
                  </button>
                </div>
              </>
            ) : null}
          </span>

          <button
            type="button"
            aria-label="Take a photo"
            onClick={() => setCameraOpen(true)}
            className="flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground active:scale-95"
          >
            <Camera className="size-[22px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            aria-label={
              text.trim() || attachment
                ? 'Send message'
                : recording
                  ? recState === 'paused'
                    ? 'Resume recording'
                    : 'Stop recording'
                  : 'Record voice message'
            }
            onPointerDown={() => {
              if (editingMessage || (!text.trim() && !attachment)) return;
              scheduleTimerRef.current = window.setTimeout(() => {
                scheduleOpenedAtRef.current = Date.now();
                const d = new Date(Date.now() + 60 * 60 * 1000);
                const pad = (n: number) => `${n}`.padStart(2, '0');
                setScheduleWhen(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
                setScheduleOpen(true);
              }, 450);
            }}
            onPointerUp={() => {
              if (scheduleTimerRef.current) window.clearTimeout(scheduleTimerRef.current);
              scheduleTimerRef.current = null;
            }}
            onPointerLeave={() => {
              if (scheduleTimerRef.current) window.clearTimeout(scheduleTimerRef.current);
              scheduleTimerRef.current = null;
            }}
            onClick={() => {
              if (Date.now() - scheduleOpenedAtRef.current < 600) {
                scheduleOpenedAtRef.current = 0;
                return;
              }
              if (text.trim() || attachment) send();
              else void toggleRecording();
            }}
            className={`ml-1 flex size-11 shrink-0 items-center justify-center rounded-full shadow-[0_3px_10px_rgba(0,0,0,0.35)] transition-all active:scale-95 ${
              recording ? 'bg-danger text-white' : 'bg-accent text-accent-foreground'
            }`}
          >
            {text.trim() || attachment ? (
              <SendHorizontal className="size-5" strokeWidth={2} />
            ) : recording ? (
              recState === 'paused' ? <Play className="size-5" /> : <Square className="size-4" />
            ) : (
              <Mic className="size-5" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>


      {cameraOpen ? (
        <CameraPage
          onClose={() => setCameraOpen(false)}
          onSendPhoto={(media) => {
            onSend('', media);
            onCancelReply();
            setCameraOpen(false);
          }}
        />
      ) : null}


      {scheduleOpen ? (
        <div className="phone-overlay z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]" onClick={() => setScheduleOpen(false)}>
          <div
            className="claw-fade-up w-full rounded-t-[20px] border-t border-border bg-background px-5 pb-6 pt-2.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Schedule message"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-surface-3" aria-hidden />
            <h3 className="flex items-center gap-2 text-[16px] font-semibold">
              <Clock className="size-5 text-accent" /> Schedule message
            </h3>
            <p className="mt-1 text-[12px] text-muted">Delivers between 10 minutes and 14 days from now.</p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {[
                { label: 'In 10 minutes', at: () => new Date(Date.now() + 10 * 60000) },
                { label: 'In 1 hour', at: () => new Date(Date.now() + 3600000) },
                { label: 'Tomorrow 9:00 AM', at: () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; } },
                { label: 'In 1 week', at: () => new Date(Date.now() + 7 * 86400000) },
              ].map((preset) => {
                const when = preset.at();
                const active = Boolean(scheduleWhen) && Math.abs(new Date(scheduleWhen).getTime() - when.getTime()) < 60000;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const pad = (n: number) => `${n}`.padStart(2, '0');
                      setScheduleWhen(`${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T${pad(when.getHours())}:${pad(when.getMinutes())}`);
                    }}
                    className={`rounded-md border px-3 py-2 text-[12.5px] transition-all active:scale-[0.98] ${
                      active ? 'border-accent bg-accent-soft font-medium text-accent' : 'border-border hover:bg-surface'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <input
              type="datetime-local"
              value={scheduleWhen}
              onChange={(e) => setScheduleWhen(e.target.value)}
              className="mt-3 h-11 w-full rounded-md border border-border bg-surface px-3 text-[14px] outline-none focus:border-accent"
              aria-label="Schedule date and time"
            />
            {(() => {
              const whenMs = new Date(scheduleWhen).getTime();
              const valid = Number.isFinite(whenMs) && whenMs >= Date.now() + 9 * 60000 && whenMs <= Date.now() + 14 * 86400000;
              return (
                <>
                  <p className={`mt-1.5 text-[11px] ${valid || !scheduleWhen ? 'text-muted' : 'text-danger'}`}>
                    {scheduleWhen && !valid ? 'Pick a time from 10 minutes to 14 days ahead.' : 'Long-press send anytime to reschedule.'}
                  </p>
                  <button
                    type="button"
                    disabled={!valid}
                    onClick={() => {
                      onSchedule?.(text.trim(), attachment ?? undefined, new Date(scheduleWhen).toISOString());
                      setText('');
                      setAttachment(null);
                      onCancelReply();
                      setScheduleOpen(false);
                    }}
                    className="mt-3 w-full rounded-full bg-accent py-2.5 text-[14px] font-semibold text-accent-foreground transition-transform active:scale-[0.99] disabled:opacity-40"
                  >
                    Schedule message
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      ) : null}

      {scheduleListOpen ? (
        <div className="phone-overlay z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]" onClick={() => setScheduleListOpen(false)}>
          <div
            className="claw-fade-up w-full rounded-t-[20px] border-t border-border bg-background px-5 pb-6 pt-2.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Scheduled messages"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-surface-3" aria-hidden />
            <h3 className="flex items-center gap-2 text-[16px] font-semibold">
              <Clock className="size-5 text-accent" /> Scheduled messages
            </h3>
            <div className="mt-3 space-y-1.5">
              {(scheduledForChat ?? []).length === 0 ? (
                <p className="py-4 text-center text-[13px] text-muted">Nothing scheduled.</p>
              ) : (
                (scheduledForChat ?? []).map((item) => (
                  <div key={item.id} className="flex items-center gap-2.5 rounded-md border border-border bg-surface/60 px-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{item.text || item.media?.name || 'Media'}</span>
                      <span className="block text-[11px] text-muted">
                        {Number.isNaN(new Date(item.scheduledFor).getTime())
                          ? item.scheduledFor
                          : new Date(item.scheduledFor).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label="Cancel scheduled message"
                      onClick={() => onCancelScheduled?.(item.id)}
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-danger hover:bg-surface active:scale-90"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => setScheduleListOpen(false)}
              className="mt-3 w-full rounded-full border border-border py-2.5 text-[13.5px] font-medium text-muted hover:bg-surface"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}

      {modeSheetOpen ? (
        <div className="phone-overlay z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]" onClick={() => setModeSheetOpen(false)}>
          <div
            className="claw-fade-up w-full rounded-t-[20px] border-t border-border bg-background px-5 pb-6 pt-2.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Choose AI mode"
          >
            <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-surface-3" aria-hidden />
            {(
              [
                { mode: 'My reply' as const, desc: 'No AI assistance', Icon: PencilLine },
                {
                  mode: 'Suggestions' as const,
                  desc: chat.isAi ? "AI suggestions aren't available" : 'AI suggests, you send',
                  Icon: Sparkles,
                },
                {
                  mode: 'AI agent' as const,
                  desc: chat.isAi ? "AI agent responses aren't available" : 'AI writes and sends messages for you',
                  Icon: Bot,
                },
              ]
            ).map(({ mode, desc, Icon }) => {
              const active = chat.aiMode === mode;
              const unavailable = chat.isAi && mode !== 'My reply';
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  disabled={unavailable}
                  onClick={() => {
                    onSetAiMode(mode);
                    setModeSheetOpen(false);
                  }}
                  className={`flex w-full items-start gap-4 rounded-md px-2 py-3 text-left transition-colors hover:bg-surface disabled:opacity-45 ${
                    active ? 'bg-accent-soft' : ''
                  }`}>
                  <span className={`mt-0.5 shrink-0 ${active ? 'text-accent' : 'text-muted'}`}>
                    <Icon className="size-6" strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[17px] leading-tight ${active ? 'font-semibold text-accent' : 'text-foreground'}`}>
                      {mode}
                    </span>
                    <span className="mt-0.5 block text-[13.5px] text-muted">{desc}</span>
                  </span>
                  {active ? <Check className="mt-1 size-5 shrink-0 text-accent" /> : null}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setModeSheetOpen(false)}
              className="mt-2 w-full rounded-full py-2 text-[13.5px] text-muted hover:bg-surface hover:text-foreground"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

export function NoConversation() {
  return (
    <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center sm:gap-5 sm:px-8 sm:py-16">
      <div className="flex size-20 items-center justify-center rounded-lg bg-accent-soft" aria-hidden>
        <svg viewBox="0 0 32 32" className="size-9 text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M9 22.5c0-6.2 3.6-11 9.4-12.6" />
          <path d="M13.2 23.4c1-4.6 4.2-8.2 8.9-9.6" />
          <path d="M18 23.8c1.3-2.9 3.4-4.9 6-5.7" />
        </svg>
      </div>
      <div className="max-w-72 space-y-2">
        <h2 className="text-[16px] font-semibold tracking-tight sm:text-[17px]">Select a chat to start</h2>
        <p className="text-[13px] leading-relaxed text-muted">
          Pick a conversation from the list on the left to read messages and reply.
        </p>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-muted">
        <kbd className="rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono">⌘K</kbd>
        search
        <span className="opacity-40">·</span>
        <kbd className="rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono">⌘J</kbd>
        ask AI
      </div>
    </div>
  );
}
