import { computeHudGrid } from './grid.js';
import { normalizeName, fitBanner } from './name.js';
import { parseSender, senderLine, normalizeSender, buildShareUrl } from './links.js';
import { shareOrCopy } from './share.js';
import { phaseAt, tracksAt, SHOW } from './timeline.js';
import { layoutHud, drawHud } from './hud.js';
import { nextQuality } from './quality.js';
import { createAudio, AUDIO_CREDIT } from './audio.js';

const canvas = document.getElementById('card');
const hudCanvas = document.getElementById('hud');
const stage = document.getElementById('stage');
const form = document.getElementById('name-form');
const input = document.getElementById('name-input');
const skipButton = document.getElementById('skip');
const veil = document.getElementById('veil');
const fallbackGreeting = document.getElementById('fallback-greeting');
const a11y = document.getElementById('a11y');
const passItOn = document.getElementById('pass-it-on');
const restartHint = document.getElementById('restart-hint');
const sharePanel = document.getElementById('share-panel');
const shareName = document.getElementById('share-name');
const shareButton = document.getElementById('share-button');
const shareResult = document.getElementById('share-result');
const typoGuard = document.getElementById('typo-guard');
const musicEl = document.getElementById('music');
const musicControl = document.getElementById('music-control');
const musicToggle = document.getElementById('music-toggle');

const params = new URLSearchParams(window.location.search);
const TEST = params.has('test');
const PLAY = params.has('play');
const POSTER = params.has('poster');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate =
  typeof window.requestAnimationFrame === 'function' && !reduceMotion && !POSTER;

const audio = createAudio({
  element: musicEl,
  onChange: () => updateMusicUI(),
});
audio.preload();
const hudCtx = hudCanvas ? hudCanvas.getContext('2d') : null;

const state = {
  phase: 'COLD_OPEN',
  t: 0,
  clock: 0,
  name: 'friend',
  sender: parseSender(window.location.search),
  bannerUsed: false,
  effect: 0,
  frames: 0,
  started: false,
  queued: false,
  passOnReady: false,
  static: !canAnimate,
  fallback: false,
};

const PASS_ON_AT = SHOW.greetingStart + SHOW.passOnDelay;
let passOnTimer = 0;

let world = null;
let rebuilding = false;
let hudGrid = computeHudGrid(
  window.innerWidth,
  window.innerHeight,
  { dpr: window.devicePixelRatio || 1 },
);

function sizeHudCanvas() {
  if (!hudCanvas) return;
  const dpr = hudGrid.dpr;
  hudCanvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
  hudCanvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
}

function greeting() {
  return state.name ? `Merry Christmas, ${state.name}.` : 'Merry Christmas.';
}

function greetingWithSender() {
  let text = greeting();
  const from = senderLine(state.sender);
  if (from) text += ` ${from}`;
  return text;
}

let lastA11yText = '';
function updateA11y() {
  let text;
  if (state.fallback && state.started) {
    text = greetingWithSender();
  } else if (!state.started) {
    text = 'A small animated Christmas card. Type your name to begin.';
  } else if (state.phase === 'GREETING' || state.phase === 'IDLE') {
    text = greetingWithSender();
  } else if (state.phase === 'BANNER') {
    text = `Lights on the tree spell ${state.name}.`;
  } else {
    text = `A Christmas tree is growing for ${state.name}.`;
  }
  if (text !== lastA11yText) {
    lastA11yText = text;
    a11y.textContent = text;
  }
}

function updateSkip() {
  if (!skipButton) return;
  const active =
    state.started &&
    !state.queued &&
    !state.fallback &&
    !POSTER &&
    state.t >= 3 &&
    state.phase !== 'GREETING' &&
    state.phase !== 'IDLE';
  skipButton.classList.toggle('hidden', !active);
}

function updateMusicUI() {
  const musicState = audio.getState();
  if (musicControl) {
    musicControl.classList.toggle('hidden', musicState === 'idle');
  }
  if (musicToggle) {
    const playing = musicState === 'playing';
    musicToggle.dataset.state = musicState;
    musicToggle.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    musicToggle.title = `${playing ? 'Pause' : 'Play'} music — ${AUDIO_CREDIT}`;
  }
}

function passOnVisible() {
  const ready = state.passOnReady || state.t >= PASS_ON_AT;
  return state.started && state.phase === 'IDLE' && ready && !POSTER && !state.fallback;
}

function updateUI() {
  const idle = state.started && state.phase === 'IDLE';
  const fallbackActive = state.fallback && state.started;
  form.classList.toggle('hidden', state.started || state.queued || POSTER);
  if (passItOn) {
    passItOn.classList.toggle('hidden', !passOnVisible());
  }
  if (restartHint) {
    restartHint.classList.toggle(
      'hidden',
      !(idle && !POSTER && canAnimate && !state.fallback),
    );
  }
  if (sharePanel && (!idle || POSTER)) sharePanel.classList.add('hidden');
  if (fallbackGreeting) {
    fallbackGreeting.classList.toggle('hidden', !fallbackActive);
  }
  updateSkip();
}

let lastSyncedKey = '';
function syncChrome(force = false) {
  const key = `${state.phase}|${state.name}|${state.sender}|${state.started}|${state.queued}|${state.fallback}|${passOnVisible()}`;
  if (!force && key === lastSyncedKey) return;
  lastSyncedKey = key;
  updateA11y();
  updateUI();
}

function drawFrame() {
  if (!world) return;
  const t = state.started ? state.t : 0;
  const tracks = tracksAt(t);
  world.update(t, tracks, { clock: state.clock, effect: state.effect });
  world.render();

  if (hudCtx) {
    const showGreeting =
      state.started && (state.phase === 'GREETING' || state.phase === 'IDLE');
    const bannerAlpha = state.started && state.phase === 'BANNER' ? tracks.banner : 0;
    const bannerLift =
      state.started && state.t > 13.0
        ? Math.min(1, Math.max(0, (state.t - 13.0) / 0.6)) * 1.2
        : 0;
    const layout = layoutHud({
      name: state.started ? state.name : '',
      sender: state.sender,
      bannerUsed: state.bannerUsed,
      bannerAlpha,
      bannerLift,
      greetingAlpha: showGreeting
        ? Math.max(tracks.greeting, state.phase === 'IDLE' ? 1 : 0)
        : 0,
      hud: hudGrid,
    });
    drawHud(hudCtx, layout, hudGrid);
  }
}

function advance(seconds) {
  if (seconds > 0) {
    state.clock += seconds;
    if (state.started) {
      state.t += seconds;
      state.phase = phaseAt(state.t);
    }
    if (state.effect > 0) state.effect = Math.max(0, state.effect - seconds);
  }
  syncChrome();
  updateSkip();
  drawFrame();
}

let typoGuardTimer = 0;
function showTypoGuard() {
  if (!typoGuard) return;
  typoGuard.classList.remove('hidden');
  window.clearTimeout(typoGuardTimer);
  typoGuardTimer = window.setTimeout(() => typoGuard.classList.add('hidden'), 1500);
}

function hideTypoGuard() {
  if (!typoGuard) return;
  window.clearTimeout(typoGuardTimer);
  typoGuard.classList.add('hidden');
}

function beginShow() {
  state.queued = false;
  state.started = true;
  state.t = canAnimate ? 0 : 18;
  state.phase = canAnimate ? phaseAt(0) : 'IDLE';
  state.clock = 0;
  state.effect = 0;
  state.passOnReady = false;
  window.clearTimeout(passOnTimer);
  state.bannerUsed = fitBanner(state.name, hudGrid.cols);
  if (world) world.setSeed(state.name);
  if (fallbackGreeting) {
    fallbackGreeting.textContent = '';
    fallbackGreeting.classList.add('hidden');
  }
  if (!canAnimate) {
    passOnTimer = window.setTimeout(() => {
      state.passOnReady = true;
      syncChrome(true);
    }, SHOW.passOnDelay * 1000);
  }
  syncChrome(true);
  updateSkip();
  drawFrame();
  showTypoGuard();
  audio.start();
}

function beginFallback() {
  state.queued = false;
  state.started = true;
  state.static = true;
  state.t = 18;
  state.phase = 'IDLE';
  state.bannerUsed = false;
  state.passOnReady = false;
  window.clearTimeout(passOnTimer);
  stage?.classList.add('fallback');
  if (fallbackGreeting) {
    fallbackGreeting.textContent = greetingWithSender();
    fallbackGreeting.classList.remove('hidden');
  }
  syncChrome(true);
  updateSkip();
}

function requestStart(raw) {
  state.name = normalizeName(raw);
  state.bannerUsed = fitBanner(state.name, hudGrid.cols);
  if (state.fallback) {
    beginFallback();
    return;
  }
  if (world) {
    beginShow();
    return;
  }
  state.queued = true;
  syncChrome(true);
}

function restart() {
  state.started = false;
  state.queued = false;
  state.phase = 'NAME_ENTRY';
  state.t = 0;
  state.clock = 0;
  state.name = 'friend';
  state.bannerUsed = false;
  state.effect = 0;
  state.passOnReady = false;
  window.clearTimeout(passOnTimer);
  if (input) input.value = '';
  world?.setSeed('merry-christmas');
  if (fallbackGreeting) {
    fallbackGreeting.textContent = '';
    fallbackGreeting.classList.add('hidden');
  }
  hideTypoGuard();
  audio.stop();
  syncChrome(true);
  updateSkip();
  drawFrame();
  input?.focus();
}

function skip() {
  if (!state.started) return;
  if (state.phase === 'GREETING' || state.phase === 'IDLE') return;
  state.t = SHOW.greetingStart;
  state.phase = phaseAt(state.t);
  if (veil) {
    veil.classList.add('on');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => veil.classList.remove('on'));
    });
  }
  syncChrome(true);
  updateSkip();
  drawFrame();
}

function starPoint() {
  if (world) {
    const point = world.starScreenPoint();
    return { x: point.x, y: point.y };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight * 0.22 };
}

function resize() {
  hudGrid = computeHudGrid(
    window.innerWidth,
    window.innerHeight,
    { dpr: window.devicePixelRatio || 1 },
  );
  sizeHudCanvas();
  if (world) {
    world.resize(
      window.innerWidth,
      window.innerHeight,
      window.devicePixelRatio || 1,
    );
  }
  if (state.started) {
    state.bannerUsed = fitBanner(state.name, hudGrid.cols);
  }
  updateSkip();
  drawFrame();
}

async function createWorld() {
  const { createWorld: makeWorld } = await import('./world/index.js');
  return makeWorld({
    canvas,
    hudCanvas,
    reducedMotion: reduceMotion,
    testMode: TEST,
  });
}

async function boot() {
  try {
    world = await createWorld();
    if (!world) throw new Error('world unavailable');

    if (POSTER) {
      state.started = true;
      state.name = '';
      state.bannerUsed = false;
      state.t = 18;
      state.phase = 'IDLE';
      state.static = true;
      drawFrame();
    } else if (state.queued) {
      beginShow();
    } else if (state.started) {
      world.setSeed(state.name);
      drawFrame();
    } else {
      drawFrame();
    }
    return true;
  } catch (error) {
    console.error('card boot failed', error);
    state.fallback = true;
    state.static = true;
    stage?.classList.add('fallback');
    if (state.queued) beginFallback();
    return false;
  }
}

async function rebuild() {
  if (rebuilding || !state.fallback) return;
  rebuilding = true;
  try {
    world?.dispose();
    world = null;
    world = await createWorld();
    if (!world) throw new Error('world unavailable');
    state.fallback = false;
    state.static = !canAnimate;
    stage?.classList.remove('fallback');
    if (fallbackGreeting) {
      fallbackGreeting.textContent = '';
      fallbackGreeting.classList.add('hidden');
    }
    if (state.started) {
      world.setSeed(state.name);
      drawFrame();
    } else {
      drawFrame();
    }
    syncChrome(true);
  } catch (error) {
    console.error('card rebuild failed', error);
  } finally {
    rebuilding = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  requestStart(input.value);
  input.blur();
});

skipButton?.addEventListener('click', skip);

musicToggle?.addEventListener('click', () => {
  audio.toggle();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.suspend();
  else audio.resumeIfSuspended();
});

window.addEventListener('pagehide', () => {
  audio.suspend();
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted || !document.hidden) audio.resumeIfSuspended();
});

passItOn?.addEventListener('click', () => {
  const nowHidden = sharePanel.classList.toggle('hidden');
  if (!nowHidden) shareName.focus();
});

shareButton?.addEventListener('click', async () => {
  const url = buildShareUrl(window.location.href, normalizeSender(shareName.value));
  const result = await shareOrCopy(url);
  shareResult.textContent = '';
  if (result === 'shared') {
    shareResult.textContent = 'shared';
  } else if (result === 'copied') {
    shareResult.textContent = 'link copied';
  } else {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    shareResult.append(link);
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const star = starPoint();
  const reach = Math.max(24, hudGrid.cellWidth * 1.5);
  if (Math.hypot(event.clientX - star.x, event.clientY - star.y) <= reach) {
    state.effect = 1.5;
    world?.setEasterEgg(1500);
  }
  drawFrame();
});

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  state.fallback = true;
  state.static = true;
  stage?.classList.add('fallback');
  if (state.started) beginFallback();
  else syncChrome(true);
});

canvas.addEventListener('webglcontextrestored', () => {
  rebuild();
});

window.addEventListener('keydown', (event) => {
  if (
    event.target instanceof Element &&
    event.target.closest('input, textarea, select, [contenteditable]')
  ) {
    return;
  }
  if ((event.key === 'r' || event.key === 'R') && state.started && state.phase === 'IDLE') {
    restart();
  }
});

typoGuard?.addEventListener('click', restart);
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

let lastTime = 0;
const perf = { avgFrameMs: 16.7, slowFor: 0, fastFor: 0, steppedUp: false };

function sampleQuality(frameMs) {
  if (!world || !canAnimate || frameMs <= 0) return;
  perf.avgFrameMs = perf.avgFrameMs * 0.9 + frameMs * 0.1;
  perf.slowFor = perf.avgFrameMs > 33 ? perf.slowFor + frameMs / 1000 : 0;
  perf.fastFor = perf.avgFrameMs < 18 ? perf.fastFor + frameMs / 1000 : 0;
  const next = nextQuality({
    tier: world.tier,
    avgFrameMs: perf.avgFrameMs,
    slowFor: perf.slowFor,
    fastFor: perf.fastFor,
    steppedUp: perf.steppedUp,
  });
  perf.steppedUp = next.steppedUp;
  if (next.tier !== world.tier) {
    world.setQuality(next.tier);
    perf.slowFor = 0;
    perf.fastFor = 0;
  }
}

function loop(now) {
  const frameMs = lastTime ? now - lastTime : 0;
  const dt = lastTime ? Math.min(0.05, frameMs / 1000) : 0;
  lastTime = now;
  state.frames += 1;
  // Test mode keeps the show clock deterministic: only advance() moves time.
  advance(TEST && !PLAY ? 0 : dt);
  sampleQuality(frameMs);
  window.requestAnimationFrame(loop);
}

sizeHudCanvas();
updateMusicUI();
syncChrome(true);
updateSkip();

const ready = boot();

if (TEST) {
  window.__card = {
    ready,
    phase: () => state.phase,
    time: () => state.t,
    name: () => state.name,
    sender: () => state.sender,
    bannerUsed: () => state.bannerUsed,
    effect: () => state.effect,
    frames: () => state.frames,
    isStatic: () => state.static || !canAnimate,
    quality: () => world?.tier ?? null,
    tracks: () => tracksAt(state.started ? state.t : 0),
    submit: async (value) => {
      await ready;
      requestStart(value);
    },
    submitEarly: (value) => requestStart(value),
    advance: (seconds) => advance(seconds),
    skip: () => skip(),
    restart: () => restart(),
    starPoint: () => starPoint(),
    sample: () => (world ? world.sample() : { mean: 0, variance: 0 }),
    ariaText: () => a11y.textContent,
    passOnVisible: () => passOnVisible(),
    audio: () => ({
      state: audio.getState(),
      active: audio.isActive(),
      paused: musicEl?.paused ?? true,
      suspended: audio.isSuspended(),
      readyState: musicEl?.readyState ?? 0,
      preload: musicEl?.preload ?? '',
      currentTime: musicEl?.currentTime ?? 0,
      volume: musicEl?.volume ?? 0,
      src: musicEl?.currentSrc || musicEl?.src || '',
    }),
    toggleMusic: () => audio.toggle(),
  };
}

if (canAnimate) {
  window.requestAnimationFrame(loop);
}
