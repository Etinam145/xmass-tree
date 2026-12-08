import { computeHudGrid } from './grid.js';
import { normalizeName, fitBanner } from './name.js';
import { parseSender, senderLine, normalizeSender, buildShareUrl } from './links.js';
import { shareOrCopy } from './share.js';
import { phaseAt, tracksAt, SHOW } from './timeline.js';
import { layoutHud, drawHud } from './hud.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('card');
const hudCanvas = document.getElementById('hud');
const stage = document.getElementById('stage');
const form = document.getElementById('name-form');
const input = document.getElementById('name-input');
const a11y = document.getElementById('a11y');
const passItOn = document.getElementById('pass-it-on');
const restartHint = document.getElementById('restart-hint');
const sharePanel = document.getElementById('share-panel');
const shareName = document.getElementById('share-name');
const shareButton = document.getElementById('share-button');
const shareResult = document.getElementById('share-result');
const typoGuard = document.getElementById('typo-guard');

const params = new URLSearchParams(window.location.search);
const TEST = params.has('test');
const POSTER = params.has('poster');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate =
  typeof window.requestAnimationFrame === 'function' && !reduceMotion && !POSTER;

const audio = createAudio();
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
  static: !canAnimate,
  fallback: false,
};

let world = null;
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

let lastA11yText = '';
function updateA11y() {
  let text;
  if (!state.started) {
    text = 'A small animated Christmas card. Type your name to begin.';
  } else if (state.phase === 'GREETING' || state.phase === 'IDLE') {
    text = greeting();
    const from = senderLine(state.sender);
    if (from) text += ` ${from}`;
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

function updateUI() {
  const idle = state.started && state.phase === 'IDLE';
  form.classList.toggle('hidden', state.started || POSTER);
  if (passItOn) passItOn.classList.toggle('hidden', !(idle && !POSTER));
  if (restartHint) restartHint.classList.toggle('hidden', !(idle && !POSTER && canAnimate));
  if (sharePanel && (!idle || POSTER)) sharePanel.classList.add('hidden');
}

let lastSyncedKey = '';
function syncChrome(force = false) {
  const key = `${state.phase}|${state.name}|${state.sender}|${state.started}`;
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
      greetingAlpha: showGreeting ? Math.max(tracks.greeting, state.phase === 'IDLE' ? 1 : 0) : 0,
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

function startShow(raw) {
  state.name = normalizeName(raw);
  state.bannerUsed = fitBanner(state.name, hudGrid.cols);
  state.started = true;
  state.t = canAnimate ? 0 : 18;
  state.phase = canAnimate ? 'DISSOLVE' : 'IDLE';
  state.clock = 0;
  world?.setSeed(state.name);
  syncChrome(true);
  drawFrame();
  showTypoGuard();
  audio.start();
}

function restart() {
  state.started = false;
  state.phase = 'COLD_OPEN';
  state.t = 0;
  state.name = 'friend';
  state.bannerUsed = false;
  state.effect = 0;
  if (input) input.value = '';
  world?.setSeed('merry-christmas');
  hideTypoGuard();
  syncChrome(true);
  drawFrame();
  input?.focus();
}

function skip() {
  if (!state.started) return;
  state.t = SHOW.greetingStart;
  state.phase = phaseAt(state.t);
  syncChrome(true);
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
  drawFrame();
}

async function boot() {
  try {
    const { createWorld } = await import('./world/index.js');
    world = await createWorld({
      canvas,
      hudCanvas,
      reducedMotion: reduceMotion,
      testMode: TEST,
    });
    if (!world) throw new Error('world unavailable');
    if (POSTER) {
      state.started = true;
      state.name = '';
      state.t = 18;
      state.phase = 'IDLE';
      state.static = true;
    } else if (reduceMotion) {
      state.started = true;
      state.name = '';
      state.t = 18;
      state.phase = 'IDLE';
      state.static = true;
    }
    syncChrome(true);
    drawFrame();
    return true;
  } catch (error) {
    console.error('card boot failed', error);
    state.fallback = true;
    state.static = true;
    stage?.classList.add('fallback');
    return false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  startShow(input.value);
  input.blur();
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

function loop(now) {
  const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
  lastTime = now;
  state.frames += 1;
  advance(dt);
  window.requestAnimationFrame(loop);
}

let lastTime = 0;

sizeHudCanvas();
syncChrome(true);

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
      startShow(value);
    },
    submitEarly: (value) => startShow(value),
    advance: (seconds) => advance(seconds),
    skip: () => skip(),
    restart: () => restart(),
    starPoint: () => starPoint(),
    sample: () => (world ? world.sample() : { mean: 0, variance: 0 }),
    ariaText: () => a11y.textContent,
  };
}

if (canAnimate) {
  window.requestAnimationFrame(loop);
}
