export const AUDIO_ENABLED = true;
export const AUDIO_SRC = './audio/vitorviolinist.mp3';
export const AUDIO_CREDIT = 'Vitorviolinist (Facebook)';

// The track peaks near -1 dBFS and averages about -16 dBFS, so it is played
// at a balanced background level and eased in rather than dropped in at full
// volume.
export const AUDIO_MIX = Object.freeze({
  volume: 0.62,
  fadeInMs: 2400,
  fadeOutMs: 200,
  resumeFadeMs: 650,
  tickMs: 16,
});

const nowMs = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

const clamp01 = (value) => Math.min(1, Math.max(0, value));

export function createAudio({
  element = null,
  src = AUDIO_SRC,
  onChange = () => {},
  mix = {},
} = {}) {
  const settings = { ...AUDIO_MIX, ...mix };
  let el = element;
  if (!el && typeof Audio === 'function') {
    el = new Audio();
  }
  if (el) {
    try {
      el.preload = 'auto';
    } catch {
      // element may be a minimal stub
    }
    try {
      el.loop = true;
    } catch {
      // element may be a minimal stub
    }
    if (!el.getAttribute?.('src') && src) {
      try {
        el.src = src;
      } catch {
        // element may be a minimal stub
      }
    }
    try {
      el.volume = 0;
    } catch {
      // element may be a minimal stub
    }
  }

  let state = 'idle';
  let active = false;
  let userPaused = false;
  let suspended = false;
  let fadeTimer = null;

  const emit = () => {
    if (typeof onChange === 'function') onChange(state);
  };

  const setState = (next) => {
    if (state === next) return;
    state = next;
    emit();
  };

  const readVolume = () => {
    const value = Number(el?.volume);
    return Number.isFinite(value) ? clamp01(value) : 0;
  };

  const setVolume = (value) => {
    if (!el) return;
    try {
      el.volume = clamp01(value);
    } catch {
      // volume may be read-only on a stub
    }
  };

  const stopFade = () => {
    if (fadeTimer !== null) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  };

  const pauseElement = () => {
    try {
      el?.pause?.();
    } catch {
      // pause is best-effort
    }
  };

  const fadeTo = (target, duration, onDone = null) => {
    stopFade();
    if (!el) return;
    const destination = clamp01(target);
    const startVolume = readVolume();
    if (!(duration > 0) || typeof setInterval !== 'function') {
      setVolume(destination);
      if (typeof onDone === 'function') onDone();
      return;
    }
    const startedAt = nowMs();
    const ms = Math.max(1, duration);
    const tick = Math.max(1, Math.min(50, settings.tickMs || 16));
    fadeTimer = setInterval(() => {
      const progress = clamp01((nowMs() - startedAt) / ms);
      const eased = progress * progress * (3 - 2 * progress);
      setVolume(startVolume + (destination - startVolume) * eased);
      if (progress >= 1) {
        stopFade();
        if (typeof onDone === 'function') onDone();
      }
    }, tick);
    fadeTimer?.unref?.();
  };

  const onPlay = () => {
    if (active) setState('playing');
  };
  const onPause = () => {
    if (active && state === 'playing') setState('paused');
  };
  const onError = () => {
    if (active) setState('paused');
  };

  if (el?.addEventListener) {
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('error', onError);
  }

  const beginPlayback = (fadeMs) => {
    if (!AUDIO_ENABLED || !el) return Promise.resolve();
    let result;
    try {
      result = el.play?.();
    } catch {
      setState('paused');
      return Promise.resolve();
    }
    setState('playing');
    fadeTo(settings.volume, fadeMs);
    if (result && typeof result.then === 'function') {
      return result.catch(() => {
        if (active) {
          stopFade();
          setState('paused');
        }
      });
    }
    return Promise.resolve();
  };

  function preload() {
    if (!el) return;
    try {
      el.preload = 'auto';
      el.load?.();
    } catch {
      // preload is best-effort
    }
  }

  function start() {
    if (!AUDIO_ENABLED || !el) return Promise.resolve();
    active = true;
    userPaused = false;
    suspended = false;
    stopFade();
    setVolume(0);
    try {
      el.currentTime = 0;
    } catch {
      // currentTime may be read-only on a stub
    }
    return beginPlayback(settings.fadeInMs);
  }

  function pause() {
    if (!active || state !== 'playing') return Promise.resolve();
    userPaused = true;
    suspended = false;
    setState('paused');
    fadeTo(0, settings.fadeOutMs, pauseElement);
    return Promise.resolve();
  }

  function resume() {
    if (!active || !el) return Promise.resolve();
    userPaused = false;
    suspended = false;
    stopFade();
    return beginPlayback(settings.resumeFadeMs);
  }

  function toggle() {
    if (state === 'playing') return pause();
    if (state === 'paused') return resume();
    return Promise.resolve();
  }

  // Auto-pause when the page is hidden or navigated away from. Background tabs
  // throttle timers, so this mutes and pauses immediately instead of fading.
  // Only a track that was actually playing is marked suspended, so a manual
  // pause is respected when the visitor comes back.
  function suspend() {
    if (!active) return;
    if (state === 'playing') {
      suspended = true;
      setState('paused');
    }
    // Finish a pending user pause immediately too; hidden-tab timers are throttled.
    if (state === 'paused' && (suspended || userPaused)) {
      stopFade();
      setVolume(0);
      pauseElement();
    }
  }

  function resumeIfSuspended() {
    if (!active || !suspended || userPaused) return Promise.resolve();
    suspended = false;
    return beginPlayback(settings.resumeFadeMs);
  }

  function stop() {
    active = false;
    userPaused = false;
    suspended = false;
    stopFade();
    pauseElement();
    try {
      if (el) el.currentTime = 0;
    } catch {
      // currentTime may be read-only on a stub
    }
    setVolume(0);
    setState('idle');
  }

  return {
    preload,
    start,
    pause,
    resume,
    toggle,
    suspend,
    resumeIfSuspended,
    stop,
    getState: () => state,
    isPlaying: () => state === 'playing',
    isActive: () => active,
    isSuspended: () => suspended,
  };
}
