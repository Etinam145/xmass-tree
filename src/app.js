import { computeGrid } from './grid.js';
import { seededFrom } from './rng.js';
import { normalizeName, fitBanner } from './name.js';
import { parseSender, senderLine } from './links.js';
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

const params = new URLSearchParams(window.location.search);
const TEST = params.has('test');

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
  a11y.textContent = text;
}

function updateUI() {
  const entering = state.phase === 'COLD_OPEN' || state.phase === 'NAME_ENTRY';
  form.classList.toggle('hidden', !entering);
}

function draw() {
  drawScene(renderer, state);
}

function advance(seconds) {
  if (seconds > 0) {
    state.t += seconds;
    if (state.phase !== 'COLD_OPEN' && state.phase !== 'NAME_ENTRY') {
      state.phase = phaseAt(state.t);
    }
    stepSnow(state.snow, seconds, grid.cols, grid.rows);
    if (state.effect > 0) state.effect = Math.max(0, state.effect - seconds);
  }
  updateA11y();
  updateUI();
  draw();
}

function startShow(raw) {
  state.name = normalizeName(raw);
  state.t = 0;
  state.phase = 'DISSOLVE';
  state.tree = seedTree(state.name);
  state.snow = seedSnow(`${state.name}:snow`);
  state.bannerUsed = fitBanner(state.name, grid.cols);
  updateA11y();
  updateUI();
  draw();
  audio.start();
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
  advance(dt);
  window.requestAnimationFrame(loop);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  startShow(input.value);
  input.blur();
});

window.addEventListener('resize', resize);

updateA11y();
updateUI();
draw();
window.requestAnimationFrame(loop);

if (TEST) {
  window.__card = {
    phase: () => state.phase,
    name: () => state.name,
    sender: () => state.sender,
    bannerUsed: () => state.bannerUsed,
    submit: (value) => startShow(value),
    advance: (seconds) => advance(seconds),
    ariaText: () => a11y.textContent,
  };
}
