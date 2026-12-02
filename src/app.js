import { computeGrid } from './grid.js';
import { seededFrom } from './rng.js';
import { normalizeName, fitBanner } from './name.js';
import { parseSender, senderLine, normalizeSender, buildShareUrl } from './links.js';
import { shareOrCopy } from './share.js';
import { generateTree } from './tree.js';
import { createSnow, stepSnow } from './snow.js';
import { phaseAt } from './timeline.js';
import { drawScene } from './scene.js';
import { createRenderer } from './renderer.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('card');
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
const canAnimate = typeof window.requestAnimationFrame === 'function' && !reduceMotion;

const audio = createAudio();

const state = {
  phase: 'COLD_OPEN',
  t: 0,
  name: 'friend',
  sender: parseSender(window.location.search),
  tree: null,
  snow: [],
  bannerUsed: false,
  effect: 0,
  frames: 0,
};

let grid = computeGrid(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
let renderer = createRenderer(canvas, grid);
let lastTime = 0;

function emptyTree() {
  return { cells: new Set(), ornaments: [], star: { col: Math.floor(grid.cols / 2), row: 0 } };
}

function seedSnow(seed) {
  const count = Math.max(24, Math.floor((grid.cols * grid.rows) / 30));
  return createSnow(seededFrom(seed), count, grid.cols, grid.rows);
}

function seedTree(seed) {
  return generateTree({ cols: grid.cols, rows: grid.rows, rand: seededFrom(seed) });
}

state.tree = emptyTree();
state.snow = seedSnow('merry-christmas');

function greeting() {
  return `Merry Christmas, ${state.name}.`;
}

let lastA11yText = '';

function updateA11y() {
  let text;
  if (state.phase === 'COLD_OPEN' || state.phase === 'NAME_ENTRY') {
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
  const entering = state.phase === 'COLD_OPEN' || state.phase === 'NAME_ENTRY';
  const idle = state.phase === 'IDLE';
  form.classList.toggle('hidden', !(entering && !POSTER));
  if (passItOn) passItOn.classList.toggle('hidden', !(idle && !POSTER));
  if (restartHint) restartHint.classList.toggle('hidden', !(idle && !POSTER));
  if (sharePanel && (!idle || POSTER)) sharePanel.classList.add('hidden');
}

function draw() {
  drawScene(renderer, state);
}

let lastSyncedKey = '';
function syncChrome(force = false) {
  const key = `${state.phase}|${state.name}|${state.sender}`;
  if (!force && key === lastSyncedKey) return;
  lastSyncedKey = key;
  updateA11y();
  updateUI();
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

function advance(seconds) {
  if (seconds > 0) {
    state.t += seconds;
    if (state.phase !== 'COLD_OPEN' && state.phase !== 'NAME_ENTRY') {
      state.phase = phaseAt(state.t);
    }
    stepSnow(state.snow, seconds * (state.effect > 0 ? 2.2 : 1), grid.cols, grid.rows);
    if (state.effect > 0) state.effect = Math.max(0, state.effect - seconds);
  }
  syncChrome();
  draw();
}

function startShow(raw) {
  state.name = normalizeName(raw);
  state.tree = seedTree(state.name);
  state.snow = seedSnow(`${state.name}:snow`);
  state.bannerUsed = fitBanner(state.name, grid.cols);
  state.t = canAnimate ? 0 : 10;
  state.phase = canAnimate ? 'DISSOLVE' : 'IDLE';
  syncChrome(true);
  showTypoGuard();
  draw();
  audio.start();
}

function restart() {
  state.phase = 'NAME_ENTRY';
  state.t = 0;
  state.tree = emptyTree();
  state.snow = seedSnow('merry-christmas');
  state.bannerUsed = false;
  state.effect = 0;
  input.value = '';
  hideTypoGuard();
  syncChrome(true);
  draw();
  input.focus();
}

function starPoint() {
  const rect = canvas.getBoundingClientRect();
  const width = grid.cols * grid.cellWidth;
  const height = grid.rows * grid.cellHeight;
  const scaleX = width ? rect.width / width : 1;
  const scaleY = height ? rect.height / height : 1;
  return {
    x: rect.left + (state.tree.star.col + 0.5) * grid.cellWidth * scaleX,
    y: rect.top + (state.tree.star.row + 0.5) * grid.cellHeight * scaleY,
  };
}

function resize() {
  grid = computeGrid(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  renderer = createRenderer(canvas, grid);
  const entering = state.phase === 'COLD_OPEN' || state.phase === 'NAME_ENTRY';
  if (entering) {
    state.tree = emptyTree();
    state.snow = seedSnow('merry-christmas');
  } else {
    state.tree = seedTree(state.name);
    state.snow = seedSnow(`${state.name}:snow`);
    state.bannerUsed = fitBanner(state.name, grid.cols);
  }
  draw();
}

function loop(now) {
  const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
  lastTime = now;
  state.frames += 1;
  advance(dt);
  window.requestAnimationFrame(loop);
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
  const reach = Math.max(grid.cellWidth, grid.cellHeight);
  if (Math.hypot(event.clientX - star.x, event.clientY - star.y) <= reach) {
    state.effect = 1.5;
  }
  for (const flake of state.snow) {
    flake.x += (Math.random() - 0.5) * 2;
  }
  draw();
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) {
    return;
  }
  if ((event.key === 'r' || event.key === 'R') && state.phase === 'IDLE') {
    restart();
  }
});

typoGuard?.addEventListener('click', restart);

window.addEventListener('resize', resize);

syncChrome(true);
draw();

if (POSTER) {
  state.phase = 'IDLE';
  state.name = '';
  state.t = 10;
  state.tree = seedTree('merry-christmas');
  state.snow = seedSnow('merry-christmas');
  syncChrome(true);
  draw();
} else if (canAnimate) {
  window.requestAnimationFrame(loop);
}

if (TEST) {
  window.__card = {
    phase: () => state.phase,
    name: () => state.name,
    sender: () => state.sender,
    bannerUsed: () => state.bannerUsed,
    effect: () => state.effect,
    frames: () => state.frames,
    isStatic: () => !canAnimate,
    submit: (value) => startShow(value),
    advance: (seconds) => advance(seconds),
    restart: () => restart(),
    starPoint: () => starPoint(),
    ariaText: () => a11y.textContent,
  };
}
