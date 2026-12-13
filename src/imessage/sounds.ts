import { useCallback } from 'react';
import { useAppearance } from './appearance';

/* ------------------------------------------------------------------ */
/* Sound effects                                                       */
/*                                                                     */
/* Typing uses the original imessab keystroke samples. Everything    */
/* else is synthesized live with WebAudio (no extra files, tiny,     */
/* and always in tune with itself). All of it follows the existing   */
/* sound on/off toggle in the chat's ⋮ menu.                         */
/* ------------------------------------------------------------------ */

export type SfxName =
  | 'send'
  | 'receive'
  | 'pop'
  | 'click'
  | 'tick'
  | 'success'
  | 'error'
  | 'open'
  | 'close'
  | 'delete'
  | 'toggleOn'
  | 'toggleOff'
  | 'play'
  | 'pause';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastPlayedAt: Record<string, number> = {};

function audioCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.42;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}

function getNoise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    const length = Math.floor(c.sampleRate * 0.5);
    noiseBuffer = c.createBuffer(1, length, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function tone(
  c: AudioContext,
  {
    type = 'sine',
    from,
    to,
    at = 0,
    duration = 0.1,
    volume = 0.5,
  }: {
    type?: OscillatorType;
    from: number;
    to?: number;
    at?: number;
    duration?: number;
    volume?: number;
  }
) {
  if (!master) return;
  const start = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function whoosh(c: AudioContext, { up = true, duration = 0.18, volume = 0.32 }: { up?: boolean; duration?: number; volume?: number }) {
  if (!master) return;
  const start = c.currentTime;
  const source = c.createBufferSource();
  source.buffer = getNoise(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(up ? 420 : 1800, start);
  filter.frequency.exponentialRampToValueAtTime(up ? 2400 : 420, start + duration);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + duration * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  source.connect(filter).connect(gain).connect(master);
  source.start(start);
  source.stop(start + duration + 0.05);
}

// The two sounds you downloaded: incoming-message rings only.
// Sending stays silent; reactions/UI use the soft synth pops below.
export type ReceiveSoundMode = 'pop' | 'messenger' | 'synth' | 'off';
export type TypingSoundMode = 'messenger' | 'imessab' | 'custom';

let receiveModePref: ReceiveSoundMode = 'pop';
export function setReceiveSoundModePref(mode: ReceiveSoundMode) {
  receiveModePref = mode;
}

const IMESSAB_KEYS = ['/sounds/keystroke1.mp3', '/sounds/keystroke2.mp3', '/sounds/keystroke3.mp3', '/sounds/keystroke4.mp3'];

const samplePool: Partial<Record<SfxName, HTMLAudioElement[]>> = {};

function playReceiveSample(): boolean {
  if (receiveModePref === 'synth' || receiveModePref === 'off') return false;
  try {
    const src = receiveModePref === 'messenger' ? '/sounds/messenger-pop.mp3' : '/sounds/message-pop.mp3';
    const pool = (samplePool.receive ??= [0, 1, 2].map(() => {
      const audio = new Audio(src);
      audio.volume = 0.85;
      audio.preload = 'auto';
      return audio;
    }));
    const audio = pool.find((a) => a.paused || a.ended) ?? pool[0];
    if (audio.src && !audio.src.endsWith(src)) audio.src = src;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

const typingPools: Record<string, HTMLAudioElement[]> = {};
let typingVoice = 0;
let lastTapAt = 0;

function typingPoolFor(mode: TypingSoundMode, customUrl?: string | null): HTMLAudioElement[] {
  if (mode === 'custom' && customUrl) {
    return (typingPools.custom ??= [0, 1, 2, 3].map(() => {
      const audio = new Audio(customUrl);
      audio.volume = 0.6;
      audio.preload = 'auto';
      return audio;
    }));
  }
  if (mode === 'imessab') {
    return (typingPools.imessab ??= IMESSAB_KEYS.map((src) => {
      const audio = new Audio(src);
      audio.volume = 0.4;
      audio.preload = 'auto';
      return audio;
    }));
  }
  return (typingPools.messenger ??= [0, 1, 2, 3, 4, 5].map(() => {
    const audio = new Audio('/sounds/typing-key.mp3');
    audio.volume = 0.38;
    audio.preload = 'auto';
    return audio;
  }));
}

/** One complete tap. Called repeatedly only while the other person is
 *  typing; voices overlap so fast taps never cut each other off, and the
 *  final tap always plays out in full after typing stops. */
export function playTypingTap(enabled: boolean, mode: TypingSoundMode = 'messenger', customUrl?: string | null) {
  if (!enabled) return;
  try {
    const now = performance.now();
    if (now - lastTapAt < 45) return;
    lastTapAt = now;
    const pool = typingPoolFor(mode === 'custom' && !customUrl ? 'messenger' : mode, customUrl);
    if (!pool.length) return;
    let voice: HTMLAudioElement | undefined;
    if (mode === 'imessab') {
      voice = pool[Math.floor(Math.random() * pool.length)];
    } else {
      voice = pool.find((a) => a.paused || a.ended);
      if (!voice) voice = pool[typingVoice++ % pool.length];
    }
    voice.currentTime = 0;
    if (mode === 'messenger' || mode === 'custom') {
      voice.playbackRate = 0.94 + Math.random() * 0.16;
      voice.volume = 0.3 + Math.random() * 0.16;
    }
    void voice.play().catch(() => undefined);
  } catch {
    /* decorative only */
  }
}

let loopAudio: HTMLAudioElement | null = null;
let loopFadeRaf = 0;
let loopGeneration = 0;

/** Loops ONE complete typing burst for exactly as long as the other person
 *  is typing. Every start rewinds to the very beginning of the burst — the
 *  first tap is always heard complete, never from the middle. Stopping
 *  fades out quickly instead of chopping mid-tap. */
export function startTypingLoop(enabled: boolean, mode: TypingSoundMode = 'messenger', customUrl?: string | null) {
  if (!enabled) return;
  try {
    loopGeneration += 1;
    if (loopFadeRaf) cancelAnimationFrame(loopFadeRaf);
    const src = mode === 'custom' && customUrl ? customUrl : '/sounds/typing-loop.mp3';
    const resolved = new URL(src, window.location.href).href;
    if (!loopAudio || loopAudio.src !== resolved) {
      loopAudio?.pause();
      loopAudio = new Audio(src);
      loopAudio.preload = 'auto';
    }
    loopAudio.loop = true;
    loopAudio.volume = 0.5;
    loopAudio.currentTime = 0;
    void loopAudio.play().catch(() => undefined);
  } catch {
    /* decorative only */
  }
}

export function stopTypingLoop() {
  const audio = loopAudio;
  if (!audio || audio.paused) return;
  const generation = loopGeneration;
  const startVolume = audio.volume;
  const startedAt = performance.now();
  const fade = () => {
    if (generation !== loopGeneration) return; // superseded by a new start
    const p = (performance.now() - startedAt) / 110;
    if (p >= 1) {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = startVolume;
    } else {
      audio.volume = Math.max(0, startVolume * (1 - p));
      loopFadeRaf = requestAnimationFrame(fade);
    }
  };
  loopFadeRaf = requestAnimationFrame(fade);
}

export function playSfx(name: SfxName, enabled: boolean) {
  if (!enabled) return;
  try {
    const now = performance.now();
    const throttle = name === 'click' || name === 'tick' ? 40 : 60;
    if (lastPlayedAt[name] && now - lastPlayedAt[name] < throttle) return;
    lastPlayedAt[name] = now;

    if (name === 'receive') { if (receiveModePref === 'off') return; if (playReceiveSample()) return; }

    const c = audioCtx();
    if (!c || !master) return;

    switch (name) {
      case 'send':
        whoosh(c, { up: true, duration: 0.16 });
        tone(c, { from: 660, to: 1180, duration: 0.09, volume: 0.22 });
        break;
      case 'receive':
        tone(c, { from: 520, to: 880, duration: 0.09, volume: 0.4 });
        tone(c, { from: 880, to: 1175, at: 0.07, duration: 0.1, volume: 0.28 });
        break;
      case 'pop':
        tone(c, { from: 430, to: 760, duration: 0.07, volume: 0.45 });
        break;
      case 'click':
      case 'tick':
        tone(c, { type: 'triangle', from: 1250, duration: 0.045, volume: 0.28 });
        break;
      case 'success':
        tone(c, { from: 1047, duration: 0.09, volume: 0.32 });
        tone(c, { from: 1568, at: 0.08, duration: 0.14, volume: 0.3 });
        break;
      case 'error':
        tone(c, { type: 'sawtooth', from: 165, to: 130, duration: 0.16, volume: 0.18 });
        break;
      case 'open':
        whoosh(c, { up: true, duration: 0.12, volume: 0.16 });
        break;
      case 'close':
        whoosh(c, { up: false, duration: 0.11, volume: 0.14 });
        tone(c, { type: 'triangle', from: 620, to: 420, duration: 0.06, volume: 0.16 });
        break;
      case 'delete':
        tone(c, { from: 620, to: 170, duration: 0.13, volume: 0.34 });
        whoosh(c, { up: false, duration: 0.09, volume: 0.18 });
        break;
      case 'toggleOn':
        tone(c, { from: 700, to: 1050, duration: 0.07, volume: 0.3 });
        break;
      case 'toggleOff':
        tone(c, { from: 900, to: 520, duration: 0.07, volume: 0.26 });
        break;
      case 'play':
        tone(c, { from: 560, to: 840, duration: 0.07, volume: 0.3 });
        break;
      case 'pause':
        tone(c, { from: 840, to: 560, duration: 0.07, volume: 0.26 });
        break;
    }
  } catch {
    /* audio is decorative; never break the UI for it */
  }
}

/** Hook: returns a stable `play(name)` honouring the sound toggle. */
export function useSfx() {
  const { soundEnabled } = useAppearance();
  return useCallback((name: SfxName) => playSfx(name, soundEnabled), [soundEnabled]);
}
