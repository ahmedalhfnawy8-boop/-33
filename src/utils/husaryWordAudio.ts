import { LATHAWIYA_HUSARY_AUDIO_MAP, type HusaryWordSegmentRef } from '../data/lathawiyaHusaryAudioMap';
import { NOON_MEEM_HUSARY_AUDIO_MAP } from '../data/noonMeemHusaryAudioMap';
import { getSharedTajweedAudioContext } from './tajweedAudio';

export interface HusaryAudioPlaybackState {
  activeKey: string | null;
  status: 'idle' | 'loading' | 'playing';
}

type StateListener = (state: HusaryAudioPlaybackState) => void;

const listeners = new Set<StateListener>();
let currentState: HusaryAudioPlaybackState = { activeKey: null, status: 'idle' };

let playSessionGen = 0;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeBusGain: GainNode | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeEndTimer: number | null = null;
let activeAbortController: AbortController | null = null;
let activeCleanupListeners: (() => void) | null = null;

// Cache decoded standalone word AudioBuffers so repeat taps play with zero latency
const wordBufferCache = new Map<string, AudioBuffer>();
const inflightWordLoads = new Map<string, Promise<AudioBuffer>>();
const MAX_CACHED_WORDS = 66;

function pad3(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(3, '0');
}

function getStandaloneWordUrl(seg: HusaryWordSegmentRef): string {
  return `https://audio.qurancdn.com/wbw/${pad3(seg.s)}_${pad3(seg.a)}_${pad3(seg.p)}.mp3`;
}

function emitState(next: HusaryAudioPlaybackState): void {
  currentState = next;
  listeners.forEach((cb) => cb(currentState));
}

export function getHusaryAudioState(): HusaryAudioPlaybackState {
  return currentState;
}

export function subscribeHusaryAudioState(listener: StateListener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

function clearTimers(): void {
  if (activeEndTimer !== null) {
    window.clearTimeout(activeEndTimer);
    activeEndTimer = null;
  }
}

async function loadDecodedWordBuffer(
  url: string,
  ctx: AudioContext,
  signal: AbortSignal
): Promise<AudioBuffer> {
  const cached = wordBufferCache.get(url);
  if (cached) {
    wordBufferCache.delete(url);
    wordBufferCache.set(url, cached);
    return cached;
  }

  let promise = inflightWordLoads.get(url);
  if (!promise) {
    promise = (async () => {
      const res = await fetch(url, { mode: 'cors', signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const arrayBuf = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));

      if (wordBufferCache.size >= MAX_CACHED_WORDS) {
        const oldestKey = wordBufferCache.keys().next().value;
        if (oldestKey !== undefined) {
          wordBufferCache.delete(oldestKey);
        }
      }
      wordBufferCache.set(url, decoded);
      return decoded;
    })();

    inflightWordLoads.set(url, promise);
    promise.finally(() => {
      if (inflightWordLoads.get(url) === promise) {
        inflightWordLoads.delete(url);
      }
    });
  }

  return promise;
}

export function stopHusaryWordAudio(): void {
  playSessionGen += 1;
  clearTimers();

  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  if (activeCleanupListeners) {
    activeCleanupListeners();
    activeCleanupListeners = null;
  }

  const ctx = getSharedTajweedAudioContext();
  if (activeBusGain && ctx) {
    try {
      const now = ctx.currentTime;
      activeBusGain.gain.cancelScheduledValues(0);
      activeBusGain.gain.setValueAtTime(0, now);
      activeBusGain.disconnect();
    } catch {
      // Ignore gain cleanup errors
    }
    activeBusGain = null;
  }

  if (activeSourceNode) {
    try {
      activeSourceNode.onended = null;
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch {
      // Ignore already stopped source node
    }
    activeSourceNode = null;
  }

  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.removeAttribute('src');
      activeAudioEl.load();
    } catch {
      // Ignore HTMLAudio cleanup errors
    }
    activeAudioEl = null;
  }

  if (currentState.status !== 'idle' || currentState.activeKey !== null) {
    emitState({ activeKey: null, status: 'idle' });
  }
}

function playHtmlAudioFallback(url: string, gen: number): void {
  if (gen !== playSessionGen || typeof Audio === 'undefined') {
    stopHusaryWordAudio();
    return;
  }

  const audio = new Audio(url);
  activeAudioEl = audio;

  const finish = () => {
    if (gen === playSessionGen) {
      stopHusaryWordAudio();
    }
  };

  audio.addEventListener(
    'playing',
    () => {
      if (gen === playSessionGen) {
        emitState({ activeKey: currentState.activeKey, status: 'playing' });
      }
    },
    { once: true }
  );
  audio.addEventListener('ended', finish, { once: true });
  audio.addEventListener('error', finish, { once: true });

  activeCleanupListeners = () => {
    audio.removeEventListener('ended', finish);
    audio.removeEventListener('error', finish);
  };

  audio.play().catch(finish);
}

/**
 * Plays a standalone Quranic word-by-word (WBW) studio recording (`audio.qurancdn.com/wbw`).
 * Each clip is recorded individually from silence to natural vocal release, avoiding any
 * mid-ayah cutting artifacts. Decodes into a cached AudioBuffer for instant repeat playback.
 */
export function playHusaryWordAudio(wordText: string, itemKey = wordText): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;

  if (currentState.activeKey === itemKey && currentState.status !== 'idle') {
    stopHusaryWordAudio();
    return;
  }

  const seg = LATHAWIYA_HUSARY_AUDIO_MAP[wordText] ?? NOON_MEEM_HUSARY_AUDIO_MAP[wordText];
  if (!seg) return;

  stopHusaryWordAudio();
  const gen = playSessionGen;
  emitState({ activeKey: itemKey, status: 'loading' });

  const url = getStandaloneWordUrl(seg);
  const ctx = getSharedTajweedAudioContext();
  if (!ctx) {
    playHtmlAudioFallback(url, gen);
    return;
  }

  const abortController = new AbortController();
  activeAbortController = abortController;

  const startPlayback = async () => {
    try {
      const [buffer] = await Promise.all([
        loadDecodedWordBuffer(url, ctx, abortController.signal),
        ctx.state === 'suspended' ? ctx.resume().catch(() => {}) : Promise.resolve(),
      ]);

      if (gen !== playSessionGen || abortController.signal.aborted) return;

      const dur = Math.max(0.05, buffer.duration);
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const busGain = ctx.createGain();
      const now = ctx.currentTime + 0.008;
      const edgeFade = Math.min(0.008, dur * 0.1);

      busGain.gain.setValueAtTime(0.0001, now);
      busGain.gain.linearRampToValueAtTime(1, now + edgeFade);
      busGain.gain.setValueAtTime(1, Math.max(now + edgeFade, now + dur - edgeFade));
      busGain.gain.linearRampToValueAtTime(0, now + dur);

      source.connect(busGain);
      busGain.connect(ctx.destination);

      activeSourceNode = source;
      activeBusGain = busGain;
      activeAbortController = null;

      source.onended = () => {
        if (gen === playSessionGen) {
          stopHusaryWordAudio();
        }
      };

      source.start(now, 0, dur);
      emitState({ activeKey: itemKey, status: 'playing' });

      activeEndTimer = window.setTimeout(() => {
        if (gen === playSessionGen) {
          stopHusaryWordAudio();
        }
      }, Math.ceil((dur + 0.15) * 1000));
    } catch {
      if (gen === playSessionGen && !abortController.signal.aborted) {
        activeAbortController = null;
        playHtmlAudioFallback(url, gen);
      }
    }
  };

  void startPlayback();
}
