# Cinematic ASCII Christmas Card — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the flat 2D card renderer with a procedural 3D winter world drawn as a screen-space ASCII character grid, summon a personalised Christmas tree once over ~18 seconds, and keep the existing name → banner → greeting → share flow working on phones and desktop.

**Architecture:** A static, no-build ES-module folder. Three.js (vendored) renders a low-resolution 3D scene; a full-screen WebGL shader converts that image into a grid of tinted 1-bit glyphs with cheap bloom. A separate 2D canvas draws crisp HUD text on a coarser lattice. Pure logic (timeline, grid, camera framing, glyph choice, seeded geometry data, HUD layout, quality tiers) is dependency-free and tested with `node:test`; Playwright/Edge covers the browser flows through a `?test=1` API.

**Tech Stack:** Vanilla ES modules, Three.js r187 (vendored), WebGL2 + GLSL, Canvas 2D HUD, bundled IBM Plex Mono, Web Share/Clipboard APIs, Node `node:test`, Playwright (`@playwright/test`, `channel: 'msedge'`).

**Spec:** `docs/superpowers/specs/2026-12-02-cinematic-christmas-card-design.md`

**Reference materials:** `Ref/final_design.jpg` (composition/colour), `Ref/animation.mp4` (sequence), `Ref/Improvement.md` (acceptance criteria). `Ref/` is development-only and must not ship.

**Critical staging rule:** Tasks 11 and 16 are **hard stops**. Produce the stills/capture, show them to the partner, and wait for explicit approval before starting the next stage. Do not treat a passing test suite as visual approval.

---

## Global Constraints

- One static folder, no build step, no runtime network requests. Three.js and the font are vendored, with licences.
- WebGL2 baseline: iOS 15+/Safari 15+, Android Chrome 90+, current Edge and Firefox. Older or blocked browsers get the static poster and greeting; there is no WebGL1 path.
- The show runs **once** per page load: ~18 seconds to the greeting, then ambient forever. No loop restarts the build.
- Skip jumps to `t = 16.0` (the greeting state) without replaying or reseeding.
- Scene ASCII grid: 90–240 columns. HUD text lattice: 40–90 columns, 10–16px cells. These are separate grids.
- The tree builds **base to top** with a real scan; never a scale-up or fade-in of a finished tree.
- Visitor and sender names stay on-device, are normalised/capped at 24 code points, and are rendered with `textContent`/canvas `fillText`, never `innerHTML`.
- Copy is unchanged: `who's this for?`, `your name`, `Merry Christmas, <name>.`, `— from <sender>`, `pass it on →`, `not you? edit`, `press R to start over`, fallback `friend`.
- `prefers-reduced-motion: reduce` renders the finished scene as a still with the name and greeting; no materialisation and no loop.
- `?poster=1` renders a deterministic 1200×630 finished scene with no interactive UI.
- No audio. Keep `src/audio.js` as the disabled seam.
- No snowman or reindeer in v1.
- Respect `viewport-fit=cover` and `env(safe-area-inset-*)`; no clipped greeting, presents, or controls on short viewports.
- DPR is capped per quality tier. Quality degrades before the arc breaks.
- No per-frame allocations in the hot path. Pause on hidden tabs. Dispose geometries, materials and textures on teardown.
- Commit after every task. Do not leave the working tree dirty between tasks.

## Review Focus

1. A visitor can submit before the 3D engine is ready and still gets a complete show, never a blank canvas or a wasted build.
2. The build runs exactly once, from base to top, and the ambient state never resets it.
3. A 360px-wide phone with safe-area insets keeps the form, tree, banner, greeting and `pass it on →` reachable and unclipped.
4. Long, wide, combining or emoji names fall back to greeting-only and never overflow the banner or greeting.
5. Reduced motion and no-WebGL both produce a readable finished card with a working share flow.
6. Names never leave the device; there are no third-party requests after load.
7. The ASCII look is genuinely glyph-based and the tree is genuinely 3D, not a smooth tree with a filter.
8. The show holds the frame budget on a mid-range phone with 4× CPU throttling; quality tiers are visible but graceful.

---

## File Map

### New / replaced

| Path | Responsibility |
| --- | --- |
| `src/grid.js` | `computeSceneGrid`, `computeHudGrid`; cell metrics for both lattices. |
| `src/quality.js` | Tier selection, tier settings, `nextQuality` degradation logic. |
| `src/timeline.js` | Show constants, `phaseAt`, `tracksAt`, easing helpers. |
| `src/camera.js` | `solveFraming` pure camera framing solver. |
| `src/glyphs.js` | Glyph ramp, directional edge glyphs, `chooseGlyph`, atlas layout/UV helpers. |
| `src/palette.js` | Shared winter palette (hex strings and Three colours). |
| `src/hud.js` | Pure `layoutHud` plus `drawHud` on a 2D canvas. |
| `src/render/atlas.js` | Runtime glyph-atlas generation from the bundled font. |
| `src/render/ascii-pass.js` | Low-res scene target, bright pass, blur, ASCII composite. |
| `src/world/index.js` | World orchestrator: build, seed, update, render, resize, dispose. |
| `src/world/engine.js` | Three renderer, camera, resize, pixel sampling, screen projection. |
| `src/world/sky.js` | Gradient sky + stars + cross flares. |
| `src/world/aurora.js` | Curtain shader plane, drift and intensity. |
| `src/world/mountains.js` | Two/three low-poly ridge meshes with snow caps and fog. |
| `src/world/terrain.js` | Displaced snow ground and sparkle. |
| `src/world/platform.js` | Summoning medallion: rings, spokes, runes, glow, particle ring. |
| `src/world/tree-points.js` | Pure seeded tree/branch/bulb data generators. |
| `src/world/tree.js` | Three trunk, foliage points, ghost, scan ring, build shader. |
| `src/world/decorations.js` | Garland bulbs, ornaments, per-bulb twinkle, star. |
| `src/world/presents.js` | Low-poly presents, ribbons, materialisation. |
| `src/world/snow.js` | Three-layer GPU snow. |
| `src/world/motes.js` | Ambient motes and materialisation streams. |
| `src/app.js` | Rewritten controller: clock, boot, submit/queue, skip, restart, quality, UI, test hooks. |
| `index.html` | WebGL canvas, HUD canvas, CSS starfield/poster, skip, veil, fallback greeting. |
| `css/card.css` | Layer stacking, cold-open overlay, safe areas, HUD-adjacent controls. |
| `scripts/capture.mjs` | Stage 2/4/5 screenshots and 18s capture. |
| `scripts/perf.mjs` | Throttled Edge frame-budget measurement. |
| `vendor/three/` | Pinned `three.module.js` + MIT licence. |
| `vendor/fonts/` | IBM Plex Mono woff2 + OFL licence. |

### Deleted after the new engine is wired

`src/renderer.js`, `src/scene.js`, `src/tree.js`, `src/snow.js`, and their unit tests
`tests/unit/renderer.test.mjs`, `tests/unit/scene.test.mjs`,
`tests/unit/tree.test.mjs`, `tests/unit/snow.test.mjs`.

`src/name.js`, `src/text.js`, `src/links.js`, `src/share.js`, `src/rng.js`,
`src/audio.js` and their tests are retained.

### Tests

| Path | Covers |
| --- | --- |
| `tests/unit/grid.test.mjs` | Scene/HUD grids, overflow, banner fit at HUD width. |
| `tests/unit/quality.test.mjs` | Tier selection, settings, step down/up. |
| `tests/unit/timeline.test.mjs` | Phase boundaries, tracks, banner envelope, skip time. |
| `tests/unit/camera.test.mjs` | Framing invariants for portrait, landscape, short viewports. |
| `tests/unit/glyphs.test.mjs` | Ramp, edges, shimmer, atlas layout. |
| `tests/unit/tree-points.test.mjs` | Determinism, bounds, counts, tier shape. |
| `tests/unit/hud.test.mjs` | Banner/greeting/sender layout, long-name fallback. |
| `tests/e2e/helpers.mjs` | `boot(page)` waits for the world, `submit(page, name)`. |
| `tests/e2e/scene.spec.mjs` | Cold open, sequence phases, canvas changes, ambient, resize. |
| `tests/e2e/fallback.spec.mjs` | No WebGL, reduced motion, early submit. |
| `tests/e2e/privacy.spec.mjs` | No external requests after load. |
| Updated `flow`, `idle`, `preview`, `share`, `smoke` | Existing behaviour at the new 18s clock. |

---

## Interfaces

### Pure modules

```js
// src/grid.js
export function computeSceneGrid(width, height, { maxCols = 220, dpr = 1 } = {});
// -> { cols, rows, cellWidth, cellHeight, dpr }

export function computeHudGrid(width, height, { maxDpr = 2, dpr = 1 } = {});
// -> { cols, rows, cellWidth, cellHeight, dpr }

// src/quality.js
export const TIER_NAMES = ['low', 'medium', 'high'];
export function selectTier({ width, height, dpr, hardwareConcurrency, deviceMemory, webgl2 });
export function tierSettings(tier);
// -> { dprCap, sceneCols, bloom, snowCount, moteCount, treePoints, auroraLayers, realLights }
export function nextQuality({ tier, avgFrameMs, slowFor, fastFor, steppedUp });

// src/timeline.js
export const SHOW = Object.freeze({
  dissolveEnd: 0.8, summonStart: 0.8, summonEnd: 4.6,
  buildStart: 4.6, buildEnd: 9.8,
  lightsStart: 9.8, lightsEnd: 11.6,
  bannerStart: 11.6, bannerEnd: 13.6,
  presentsStart: 12.8, presentsEnd: 14.6,
  settleStart: 14.6, greetingStart: 16, showEnd: 18,
});
export function phaseAt(t);
export function tracksAt(t);
// -> { platform, ghost, build, lights, star, banner, presents, settle, greeting }

// src/camera.js
export function solveFraming({ width, height, fov = 42 });
// -> { fov, distance, lookY, visibleHeight, treeHeightFraction, baseScreenY, starScreenY }

// src/glyphs.js
export const RAMP = [' ', '.', ':', ';', '*', '+', 'o', '#', '%', '@'];
export const EDGE_GLYPHS = ['-', '|', '/', '\\'];
export const ATLAS_GLYPHS = [...RAMP, ...EDGE_GLYPHS];
export function chooseGlyph({ luma, edge = 0, gx = 0, gy = 0, shimmer = 0 });
// -> { glyph, index, edge }
export function atlasLayout(count);
// -> { cols, rows, count }
export function atlasUV(index, layout);
// -> { u0, v0, u1, v1 }

// src/world/tree-points.js
export function generateTreePoints({ seed, count = 14000 });
// -> { positions: Float32Array, colors: Float32Array, sizes: Float32Array, tiers, starY }
export function generateBranches({ seed, tiers });
// -> { positions: Float32Array, colors: Float32Array }
export function generateBulbs({ seed, count = 120 });
// -> { positions: Float32Array, colors: Float32Array, phases: Float32Array }
export function generatePresents({ seed, count = 8 });
// -> Array<{ position:[x,y,z], size:[w,h,d], rotation, color, ribbon }>

// src/hud.js
export function layoutHud({ name, sender, bannerUsed, bannerAlpha, greetingAlpha, hud });
// -> { banner: { text, row, alpha } | null,
//      greeting: Array<{ text, row }>,
//      sender: { text, row } | null }
export function drawHud(ctx, layout, hud, { fontFamily = '"IBM Plex Mono"', dpr = 1 });
```

### World modules

```js
// src/world/index.js
export async function createWorld({ canvas, hudCanvas, quality, reducedMotion, testMode });
// -> world:
// {
//   ready: Promise<boolean>,
//   setSeed(seed),              // synchronous regeneration of tree/decorations/presents
//   update(t, tracks, { effect }), // absolute show time; effect seconds remaining
//   render(),
//   resize(width, height, dpr, grid, hudGrid),
//   setQuality(tier),
//   setFocus(p),                // 0 cold-open, 1 focused
//   setEasterEgg(msLeft),
//   starScreenPoint(),          // { x, y } in CSS pixels
//   sample(),                   // { mean, variance } from a small readPixels sample
//   dispose()
// }
```

### App/test API (`?test=1`)

```js
window.__card = {
  ready: Promise<boolean>,
  phase(), name(), sender(), bannerUsed(),
  effect(), frames(), isStatic(), quality(),
  tracks(),
  submit(value),        // async; waits for ready
  submitEarly(value),   // queues before ready; used by the early-submit test
  advance(seconds),
  skip(),
  restart(),
  starPoint(),
  sample(),
  ariaText(),
};
```

`advance(seconds)` must drive the same clock and render path as the RAF loop, so
tests are deterministic without waiting in real time. `frames()` counts RAF
frames only (reduced motion and poster mode stay at 0).

---

## Stage 0 — Foundations (pure logic, no visuals)

### Task 1: Branch, vendored dependencies, server MIME, and vendor tests

**Files:**
- Create: `vendor/three/three.module.js`, `vendor/three/LICENSE`, `vendor/fonts/ibm-plex-mono-latin-500-normal.woff2`, `vendor/fonts/OFL.txt`
- Modify: `.gitignore`, `package.json`, `scripts/serve.mjs`
- Create: `tests/unit/vendor.test.mjs`

**Interfaces:**
- Produces: pinned Three.js ES module and bundled font available locally; `npm run serve` serves `.woff2` and `.js` with correct MIME types.
- Produces: `Ref/` ignored by git so the 3.4MB reference video never ships.

- [ ] **Step 1: Create the feature branch**

Run:
```bash
git checkout main
git pull --ff-only
git checkout -b feature/cinematic-scene
```

- [ ] **Step 2: Write the failing vendor test**

```js
// tests/unit/vendor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('three and the font are vendored with licences', () => {
  assert.ok(existsSync('vendor/three/three.module.js'));
  assert.ok(existsSync('vendor/three/LICENSE'));
  assert.ok(existsSync('vendor/fonts/ibm-plex-mono-latin-500-normal.woff2'));
  assert.ok(existsSync('vendor/fonts/OFL.txt'));
  const three = readFileSync('vendor/three/three.module.js', 'utf8');
  assert.ok(three.length > 100000);
  assert.ok(/MIT|The MIT License/i.test(readFileSync('vendor/three/LICENSE', 'utf8')));
  assert.ok(/OFL|SIL Open Font License/i.test(readFileSync('vendor/fonts/OFL.txt', 'utf8')));
});
```

- [ ] **Step 3: Run the test to watch it fail**

Run: `npm run test:unit`
Expected: FAIL with missing vendor files.

- [ ] **Step 4: Install and vendor the pinned dependencies**

Run:
```bash
npm install --save-dev three@0.187.0 @fontsource/ibm-plex-mono@5.3.0
mkdir -p vendor/three vendor/fonts
cp node_modules/three/build/three.module.js vendor/three/three.module.js
cp node_modules/three/LICENSE vendor/three/LICENSE
cp node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2 vendor/fonts/
cp node_modules/@fontsource/ibm-plex-mono/LICENSE vendor/fonts/OFL.txt
```

If the font package uses a different filename, list `node_modules/@fontsource/ibm-plex-mono/files` and copy the Latin 500 normal woff2; keep the same destination name. Do not switch to a CDN.

- [ ] **Step 5: Ignore development references and add the MIME type**

Add to `.gitignore`:
```
Ref/
```

In `scripts/serve.mjs`, add `'.woff2': 'font/woff2'` to the `types` map.

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm run test:unit`
Expected: PASS, including the vendor test.

- [ ] **Step 7: Commit**

```bash
git add .gitignore package.json package-lock.json vendor scripts/serve.mjs tests/unit/vendor.test.mjs
git commit -m "chore: vendor three and the card font"
```

---

### Task 2: Scene/HUD grids and quality tiers

**Files:**
- Modify: `src/grid.js` (replace v1 grid)
- Create: `src/quality.js`
- Modify: `tests/unit/grid.test.mjs`
- Create: `tests/unit/quality.test.mjs`

**Interfaces:**
- Produces: `computeSceneGrid(width, height, {maxCols})` — columns 90..maxCols, target cell width 4.2 CSS px, `cellHeight = cellWidth / 0.55`, rows fit inside the viewport, `dpr = min(devicePixelRatio, 2)`.
- Produces: `computeHudGrid(width, height)` — columns 40..90 from a 12px target cell, `cellWidth` 9–16px, `cellHeight = cellWidth / 0.55`, rows fit.
- Produces: `selectTier`, `tierSettings`, `nextQuality` as described in Interfaces.

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/grid.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSceneGrid, computeHudGrid } from '../../src/grid.js';
import { fitBanner } from '../../src/name.js';

test('the scene grid is dense on a phone and capped on desktop', () => {
  const phone = computeSceneGrid(390, 844, { maxCols: 220 });
  assert.ok(phone.cols >= 90 && phone.cols <= 220);
  assert.ok(phone.cellWidth >= 3 && phone.cellWidth <= 12);
  assert.ok(phone.rows * phone.cellHeight <= 844 + 1e-9);
  const desktop = computeSceneGrid(1280, 800, { maxCols: 220 });
  assert.equal(desktop.cols, 220);
  assert.ok(desktop.rows * desktop.cellHeight <= 800 + 1e-9);
});

test('the HUD lattice stays legible and drives the banner fallback', () => {
  const phone = computeHudGrid(390, 844);
  assert.ok(phone.cols >= 40 && phone.cols <= 90);
  assert.ok(phone.cellWidth >= 9 && phone.cellWidth <= 16);
  assert.equal(fitBanner('Sam', phone.cols), true);
  assert.equal(fitBanner('a'.repeat(24), phone.cols), false);
  const desktop = computeHudGrid(1280, 800);
  assert.ok(desktop.cols > phone.cols);
});
```

```js
// tests/unit/quality.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { selectTier, tierSettings, nextQuality } from '../../src/quality.js';

test('phones default to medium, weak phones to low, desktop to high', () => {
  assert.equal(selectTier({ width: 390, height: 844, dpr: 2, hardwareConcurrency: 8, deviceMemory: 8, webgl2: true }), 'medium');
  assert.equal(selectTier({ width: 360, height: 640, dpr: 2, hardwareConcurrency: 4, deviceMemory: 3, webgl2: true }), 'low');
  assert.equal(selectTier({ width: 1280, height: 800, dpr: 1, hardwareConcurrency: 8, deviceMemory: 8, webgl2: true }), 'high');
  assert.equal(selectTier({ width: 390, height: 844, dpr: 2, hardwareConcurrency: 8, deviceMemory: 8, webgl2: false }), 'low');
});

test('tier settings degrade in the documented order', () => {
  const high = tierSettings('high');
  const medium = tierSettings('medium');
  const low = tierSettings('low');
  assert.ok(high.treePoints > medium.treePoints && medium.treePoints > low.treePoints);
  assert.ok(high.snowCount > low.snowCount);
  assert.equal(low.bloom, false);
  assert.ok(high.sceneCols > medium.sceneCols && medium.sceneCols > low.sceneCols);
});

test('quality steps down under load and up at most once', () => {
  assert.equal(nextQuality({ tier: 'high', avgFrameMs: 40, slowFor: 2.1, fastFor: 0, steppedUp: false }).tier, 'medium');
  assert.equal(nextQuality({ tier: 'low', avgFrameMs: 15, fastFor: 8.1, slowFor: 0, steppedUp: false }).tier, 'medium');
  assert.equal(nextQuality({ tier: 'medium', avgFrameMs: 15, fastFor: 8.1, slowFor: 0, steppedUp: true }).tier, 'medium');
  assert.equal(nextQuality({ tier: 'medium', avgFrameMs: 22, slowFor: 0, fastFor: 0, steppedUp: false }).tier, 'medium');
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:unit`
Expected: FAIL (missing exports / old grid behaviour).

- [ ] **Step 3: Implement the grids and tiers**

`src/grid.js`:
```js
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function computeSceneGrid(width, height, { maxCols = 220, dpr = 1 } = {}) {
  const cols = clamp(Math.floor(width / 4.2), 90, maxCols);
  const cellWidth = width / cols;
  const cellHeight = cellWidth / 0.55;
  const rows = Math.max(1, Math.floor(height / cellHeight));
  return { cols, rows, cellWidth, cellHeight, dpr: Math.min(dpr, 2) };
}

export function computeHudGrid(width, height, { maxDpr = 2, dpr = 1 } = {}) {
  const cols = clamp(Math.floor(width / 12), 40, 90);
  const cellWidth = width / cols;
  const cellHeight = cellWidth / 0.55;
  const rows = Math.max(1, Math.floor(height / cellHeight));
  return { cols, rows, cellWidth, cellHeight, dpr: Math.min(dpr, maxDpr) };
}
```

`src/quality.js`: implement the selection rules and settings exactly as the tests
expect. Use `sceneCols` caps 120/170/220 for low/medium/high, `bloom` false only
on low, DPR caps 1.5/2/2, and descending `snowCount`, `moteCount`,
`treePoints`, `auroraLayers`, `realLights`. `nextQuality` returns
`{ tier, steppedUp }`; step down when `avgFrameMs > 33 && slowFor >= 2`; step up
only when `avgFrameMs < 18 && fastFor >= 8 && !steppedUp`; otherwise unchanged.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS. The old `tests/unit/grid.test.mjs` is fully replaced.

- [ ] **Step 5: Commit**

```bash
git add src/grid.js src/quality.js tests/unit/grid.test.mjs tests/unit/quality.test.mjs
git commit -m "feat: add dual grids and quality tiers"
```

---

### Task 3: The 18-second timeline and independent tracks

**Files:**
- Modify: `src/timeline.js` (replace v1 timeline)
- Modify: `tests/unit/timeline.test.mjs`

**Interfaces:**
- Produces: `SHOW` constants, `phaseAt(t)`, `tracksAt(t)`.
- Phase boundaries: `DISSOLVE` at 0, `SUMMON` at 0.8, `BUILD` at 4.6, `LIGHTS` at 9.8, `BANNER` at 11.6, `GREETING` at 16, `IDLE` at 18.
- Track ranges:
  - `platform` 0.8–3.6
  - `ghost` 2.8–5.6
  - `build` 4.6–9.8
  - `lights` 9.8–11.4
  - `star` 10.6–11.8
  - `banner` envelope: 0→1 over 11.6–12.0, 1 until 13.0, 1→0 over 13.0–13.6
  - `presents` 12.8–14.6
  - `settle` 14.6–16.0
  - `greeting` 16.0–17.2, then 1

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOW, phaseAt, tracksAt } from '../../src/timeline.js';

test('phase boundaries match the 18s show', () => {
  const cases = [
    [-1, 'DISSOLVE'], [0, 'DISSOLVE'], [0.79, 'DISSOLVE'], [0.8, 'SUMMON'],
    [4.59, 'SUMMON'], [4.6, 'BUILD'], [9.79, 'BUILD'], [9.8, 'LIGHTS'],
    [11.59, 'LIGHTS'], [11.6, 'BANNER'], [15.99, 'BANNER'], [16, 'GREETING'],
    [17.99, 'GREETING'], [18, 'IDLE'], [999, 'IDLE'],
  ];
  for (const [t, p] of cases) assert.equal(phaseAt(t), p, `t=${t}`);
  assert.equal(SHOW.greetingStart, 16);
  assert.equal(SHOW.showEnd, 18);
});

test('tracks ramp independently and clamp', () => {
  assert.equal(tracksAt(0).build, 0);
  assert.equal(tracksAt(4.6).build, 0);
  assert.ok(tracksAt(7).build > 0.4 && tracksAt(7).build < 0.7);
  assert.equal(tracksAt(9.8).build, 1);
  assert.equal(tracksAt(5).ghost > 0, true);
  assert.equal(tracksAt(3).platform > 0, true);
  assert.equal(tracksAt(16).greeting, 0);
  assert.equal(tracksAt(17.2).greeting, 1);
  assert.equal(tracksAt(30).build, 1);
});

test('the banner is an envelope, not a permanent overlay', () => {
  assert.equal(tracksAt(11.5).banner, 0);
  assert.ok(tracksAt(12.0).banner >= 0.99);
  assert.equal(tracksAt(12.5).banner, 1);
  assert.equal(tracksAt(13.6).banner, 0);
  assert.equal(tracksAt(14).banner, 0);
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:unit`
Expected: FAIL (old 10s timeline).

- [ ] **Step 3: Implement the timeline**

Implement `clamp01`, `smoothstep`, `windowProgress(t, start, end)` and
`tracksAt`. Use smoothstep for platform/ghost/build/lights/star/presents/settle
and a fast smoothstep for the banner in/out. Return plain numbers, never
allocated per frame in the hot path (allocate once per call is acceptable in the
app, but `tracksAt` must be cheap).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/timeline.js tests/unit/timeline.test.mjs
git commit -m "feat: add the 18-second show timeline"
```

---

### Task 4: Camera framing solver

**Files:**
- Create: `src/camera.js`
- Create: `tests/unit/camera.test.mjs`

**Interfaces:**
- `solveFraming({width, height, fov=42})` returns `{fov, distance, lookY, visibleHeight, treeHeightFraction, baseScreenY, starScreenY}`.
- World tree occupies y=0 (base) to y=1 (star tip), width ~0.6 units.
- `treeHeightFraction` is the tree height as a fraction of the viewport height.
- Portrait: `treeHeightFraction` 0.42–0.48, `baseScreenY` 0.64–0.74, `starScreenY` 0.18–0.30.
- Landscape/desktop: `treeHeightFraction` 0.50–0.60.
- Short viewport (height < 500): reduce `treeHeightFraction` to at most 0.50 and keep `baseScreenY` ≤ 0.82.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { solveFraming } from '../../src/camera.js';

test('portrait framing keeps the tree centred and the greeting clear', () => {
  const f = solveFraming({ width: 390, height: 844 });
  assert.ok(f.distance > 1);
  assert.ok(f.treeHeightFraction >= 0.42 && f.treeHeightFraction <= 0.48);
  assert.ok(f.baseScreenY >= 0.64 && f.baseScreenY <= 0.74);
  assert.ok(f.starScreenY >= 0.18 && f.starScreenY <= 0.30);
});

test('landscape widens the world instead of scaling the tree up', () => {
  const f = solveFraming({ width: 1280, height: 800 });
  assert.ok(f.treeHeightFraction >= 0.50 && f.treeHeightFraction <= 0.60);
  assert.ok(f.starScreenY > 0.1 && f.baseScreenY < 0.82);
});

test('short viewports shrink the composition and never clip', () => {
  const f = solveFraming({ width: 1280, height: 360 });
  assert.ok(f.treeHeightFraction <= 0.50);
  assert.ok(f.baseScreenY <= 0.82);
  for (const value of Object.values(f)) assert.ok(Number.isFinite(value));
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:unit`
Expected: FAIL (module missing).

- [ ] **Step 3: Implement the solver**

Use the tree-height fraction to derive the visible height at the tree plane:
`visibleHeight = 1 / treeHeightFraction`. Derive
`distance = visibleHeight / (2 * tan(fov/2))`. Aim the camera at
`lookY = 0.5 + (treeCenterScreenY - 0.5) * visibleHeight`, where
`treeCenterScreenY` is 0.46 portrait, 0.47 landscape. Project:
`baseScreenY = 0.5 + lookY / visibleHeight`,
`starScreenY = 0.5 - (1 - lookY) / visibleHeight`.
Clamp short viewports by multiplying the base fraction by 0.88 and re-deriving.
The engine places the camera at `(0, lookY, distance)` looking at
`(0, lookY, 0)`, so the tree is centred horizontally and the ground recedes
below it.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/camera.js tests/unit/camera.test.mjs
git commit -m "feat: add responsive camera framing"
```

---

### Task 5: Glyph choice and atlas layout

**Files:**
- Create: `src/glyphs.js`
- Create: `tests/unit/glyphs.test.mjs`

**Interfaces:**
- `chooseGlyph` returns `{glyph, index, edge}`. `edge` is 0 or 1.
- Luma 0 → space; luma 1 → `@`; mid luma maps monotonically up the ramp.
- Edges choose `-` for horizontal gradients, `|` for vertical, `/` for `gx*gy > 0`, `\` otherwise.
- Shimmer changes the ramp index by at most 1 and never turns a bright core into a dark cell.
- `atlasLayout(count)` returns a near-square grid; `atlasUV` returns the four UV corners for an index, with a half-texel inset.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { RAMP, EDGE_GLYPHS, ATLAS_GLYPHS, chooseGlyph, atlasLayout, atlasUV } from '../../src/glyphs.js';

test('luma maps monotonically up the ramp', () => {
  assert.equal(chooseGlyph({ luma: 0 }).glyph, ' ');
  assert.equal(chooseGlyph({ luma: 1 }).glyph, '@');
  let last = -1;
  for (let l = 0; l <= 1; l += 0.05) {
    const i = chooseGlyph({ luma: l }).index;
    assert.ok(i >= last);
    last = i;
  }
});

test('edges choose directional glyphs', () => {
  assert.equal(chooseGlyph({ luma: 0.5, edge: 1, gx: 0, gy: 1 }).glyph, '|');
  assert.equal(chooseGlyph({ luma: 0.5, edge: 1, gx: 1, gy: 0 }).glyph, '-');
  assert.equal(chooseGlyph({ luma: 0.5, edge: 1, gx: 1, gy: 1 }).glyph, '/');
  assert.equal(chooseGlyph({ luma: 0.5, edge: 1, gx: 1, gy: -1 }).glyph, '\\');
});

test('shimmer nudges at most one step and keeps bright cores bright', () => {
  const base = chooseGlyph({ luma: 0.45 });
  const a = chooseGlyph({ luma: 0.45, shimmer: 0.2 });
  const b = chooseGlyph({ luma: 0.45, shimmer: -0.2 });
  assert.ok(Math.abs(a.index - base.index) <= 1);
  assert.ok(Math.abs(b.index - base.index) <= 1);
  assert.equal(chooseGlyph({ luma: 0.98, shimmer: -0.2 }).index >= RAMP.length - 2, true);
});

test('atlas layout is near-square and UVs are inset', () => {
  const layout = atlasLayout(ATLAS_GLYPHS.length);
  assert.equal(layout.count, ATLAS_GLYPHS.length);
  assert.ok(layout.cols >= 3 && layout.rows >= 3);
  const uv = atlasUV(0, layout);
  assert.ok(uv.u0 > 0 && uv.v0 > 0 && uv.u1 < 1 && uv.v1 < 1);
  assert.ok(uv.u1 > uv.u0 && uv.v1 > uv.v0);
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:unit`
Expected: FAIL (module missing).

- [ ] **Step 3: Implement the glyph logic**

Quantise `luma` into `RAMP.length` levels. For edges, pick from `EDGE_GLYPHS`
by the dominant gradient direction. Apply shimmer as `Math.round(shimmer)` to
the ramp index, clamped, and never apply shimmer when `luma > 0.92`. Keep
`ATLAS_GLYPHS` in ramp order followed by edge glyphs so the shader can compute
the atlas index directly.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/glyphs.js tests/unit/glyphs.test.mjs
git commit -m "feat: add ASCII glyph selection"
```

---

### Task 6: Seeded tree, branch, bulb, and present data

**Files:**
- Create: `src/world/tree-points.js`
- Modify/Create: `tests/unit/tree-points.test.mjs` (replaces `tests/unit/tree.test.mjs`)

**Interfaces:**
- `generateTreePoints({seed, count})`: `positions` length `count*3`; x/z within a cone of max radius 0.31; y in 0..1; `starY = 1.03`.
- `generateBranches({seed, tiers})`: line-pair positions from the trunk to tier tips.
- `generateBulbs({seed, count})`: positions on the tree surface, colours, phases in 0..2π.
- `generatePresents({seed, count})`: 7–9 presents around the base, none inside radius 0.18, deterministic.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTreePoints, generateBranches, generateBulbs, generatePresents } from '../../src/world/tree-points.js';

const seed = 'Sam';
const tree = generateTreePoints({ seed, count: 2000 });

test('tree points are deterministic, in bounds, and denser at the base', () => {
  assert.equal(tree.positions.length, 6000);
  assert.equal(tree.sizes.length, 2000);
  assert.equal(tree.starY, 1.03);
  for (let i = 0; i < tree.positions.length; i += 3) {
    const x = tree.positions[i], y = tree.positions[i + 1], z = tree.positions[i + 2];
    assert.ok(y >= -0.01 && y <= 1.01);
    assert.ok(Math.hypot(x, z) <= 0.315);
  }
  const again = generateTreePoints({ seed, count: 2000 });
  assert.deepEqual(Array.from(tree.positions.slice(0, 15)), Array.from(again.positions.slice(0, 15)));
  const other = generateTreePoints({ seed: 'Ada', count: 2000 });
  assert.notDeepEqual(Array.from(tree.positions.slice(0, 15)), Array.from(other.positions.slice(0, 15)));
  const avg = (y0) => {
    let sum = 0, n = 0;
    for (let i = 0; i < tree.positions.length; i += 3) {
      const y = tree.positions[i + 1];
      if (y >= y0 && y < y0 + 0.1) { sum += Math.hypot(tree.positions[i], tree.positions[i + 2]); n++; }
    }
    return n ? sum / n : 0;
  };
  assert.ok(avg(0.1) > avg(0.9));
});

test('branches and bulbs sit on the tree silhouette', () => {
  const branches = generateBranches({ seed, tiers: tree.tiers });
  assert.ok(branches.positions.length >= tree.tiers.length * 6);
  const bulbs = generateBulbs({ seed, count: 120 });
  assert.equal(bulbs.positions.length, 360);
  assert.equal(bulbs.phases.length, 120);
  for (let i = 0; i < bulbs.positions.length; i += 3) {
    assert.ok(bulbs.positions[i + 1] >= 0 && bulbs.positions[i + 1] <= 1.01);
    assert.ok(Math.hypot(bulbs.positions[i], bulbs.positions[i + 2]) <= 0.33);
  }
  for (const phase of bulbs.phases) assert.ok(phase >= 0 && phase <= Math.PI * 2);
});

test('presents ring the base without covering the trunk', () => {
  const presents = generatePresents({ seed, count: 8 });
  assert.ok(presents.length >= 7 && presents.length <= 9);
  for (const p of presents) {
    const [x, , z] = p.position;
    const r = Math.hypot(x, z);
    assert.ok(r >= 0.18 && r <= 0.8);
    assert.ok(p.size.every((v) => v > 0));
    assert.equal(p.ribbon.length, 3);
  }
  assert.deepEqual(generatePresents({ seed, count: 8 }), presents);
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:unit`
Expected: FAIL (module missing). Delete the old `tests/unit/tree.test.mjs` once the new test exists.

- [ ] **Step 3: Implement the generators**

Use `seededFrom(seed)` from `src/rng.js`. Generate 7 ragged tiers with a
phyllotaxis spiral: `angle = i * 2.399963 + tierOffset`,
`radius = maxRadius(y) * (0.72 + 0.28 * rand())`, with `maxRadius(y)` falling
from 0.31 at the base to 0.03 at the crown. Bias points toward the tier surface
so the silhouette reads. Colours are forest green with mint variation; sizes
0.8–1.6. Branches connect three or four tips per tier to the trunk. Bulbs follow
a spiral garland and stay on the surface. Presents are placed on a ring with
seeded size, rotation, colour from the palette, and three ribbon dimensions.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/world/tree-points.js tests/unit/tree-points.test.mjs
git rm tests/unit/tree.test.mjs
git commit -m "feat: add seeded tree and present geometry data"
```

---

### Task 7: HUD text layout

**Files:**
- Create: `src/hud.js`
- Create: `tests/unit/hud.test.mjs`

**Interfaces:**
- `layoutHud` uses the HUD grid, `spacedName`, `wrapText`, `centre`, `senderLine`.
- Banner row is `Math.round(hud.rows * 0.55)`, omitted when `bannerUsed` is false or `bannerAlpha` is 0.
- Greeting block sits above the bottom safe area, with sender on the next line when present.
- `drawHud` renders the layout on a 2D canvas; it is browser-only.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutHud } from '../../src/hud.js';

const hud = { cols: 48, rows: 30, cellWidth: 10, cellHeight: 18.18 };

test('banner letters are spaced and centred at mid-tree height', () => {
  const l = layoutHud({ name: 'Sam', sender: '', bannerUsed: true, bannerAlpha: 1, greetingAlpha: 0, hud });
  assert.equal(l.banner.text, 'S a m');
  assert.equal(l.banner.row, 17);
  assert.ok(l.banner.alpha > 0);
  assert.equal(l.greeting.length, 0);
});

test('greeting wraps and the sender follows', () => {
  const l = layoutHud({ name: 'Sam', sender: 'Ada', bannerUsed: false, bannerAlpha: 0, greetingAlpha: 1, hud });
  const text = l.greeting.map((line) => line.text).join(' ');
  assert.ok(text.includes('Merry Christmas, Sam.'));
  assert.ok(l.sender.text.includes('from Ada'));
  assert.ok(l.greeting.every((line) => line.row < hud.rows));
});

test('long names never produce a banner', () => {
  const l = layoutHud({ name: 'a'.repeat(24), sender: '', bannerUsed: false, bannerAlpha: 0, greetingAlpha: 1, hud });
  assert.equal(l.banner, null);
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:unit`
Expected: FAIL (module missing).

- [ ] **Step 3: Implement the layout and canvas draw**

`layoutHud` is pure. Reserve the bottom 6 rows for the greeting block; wrap to
`hud.cols - 4`. `drawHud` sets the font to `${Math.round(hud.cellHeight * 0.78)}px`
of the bundled family, uses `textAlign = 'center'`, `textBaseline = 'middle'`,
draws the banner in gold with a dark shadow/halo, the greeting in warm white,
and the sender in snow blue. Draw each line at `(col + 0.5) * cellWidth`,
`(row + 0.5) * cellHeight`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/hud.js tests/unit/hud.test.mjs
git commit -m "feat: add HUD layout and rendering"
```

---

## Stage 1 — Static world and Stage 2 look checkpoint

### Task 8: WebGL engine, glyph atlas, and the ASCII post-process

**Files:**
- Create: `src/palette.js`, `src/render/atlas.js`, `src/render/ascii-pass.js`, `src/world/engine.js`, `src/world/sky.js`, `src/world/index.js` (minimal shell)
- Create: `tests/e2e/scene.spec.mjs` (initial cold-open test)

**Interfaces:**
- `src/world/index.js` exports `createWorld({canvas, hudCanvas, quality, reducedMotion, testMode})`.
- `engine.js` creates the Three renderer with `alpha:false`, `antialias:false`, `powerPreference:'high-performance'`, sets `outputColorSpace = SRGBColorSpace`, `toneMapping = ACESFilmicToneMapping`.
- The scene render target is `grid.cols * 2` × `grid.rows * 2`. The output canvas uses CSS size × DPR.
- `ascii-pass.js` exposes `createAsciiPass({renderer, atlas, grid, bloom})` with `render(scene, camera)`, `resize(grid, bloom)`, `dispose()`.
- `engine.sample()` reads a 64×64 strided grid across the default framebuffer after a render and returns `{mean, variance}`; the stride makes the sample cover the whole frame, not just a flat patch of sky.

- [ ] **Step 1: Write the failing cold-open e2e test**

```js
// tests/e2e/scene.spec.mjs
import { test, expect } from '@playwright/test';

test('the cold-open canvas is alive before the tree', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  const ok = await page.evaluate(() => window.__card.ready);
  expect(ok).toBe(true);
  const sample = await page.evaluate(() => window.__card.sample());
  expect(sample.variance).toBeGreaterThan(1);
});
```

- [ ] **Step 2: Run the test to watch it fail**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: FAIL (`window.__card` or sample missing).

- [ ] **Step 3: Implement the engine, sky, and ASCII pass**

Rules:
- Load Three from `../../vendor/three/three.module.js`; never a CDN.
- `sky.js` builds a deep-navy gradient backdrop, ~900 star points in a shallow
  shell, and a handful of brighter flares. The cold open uses this scene.
- `atlas.js` loads the bundled font via `new FontFace('IBM Plex Mono', 'url(../../vendor/fonts/...)')`,
  adds it to `document.fonts`, then draws `ATLAS_GLYPHS` into a canvas grid with
  white `fillText`, thresholds the alpha to 1-bit, and returns a
  `THREE.CanvasTexture` with `NearestFilter`, `NoMipmap`, and `generateMipmaps=false`.
  Rebuild on resize/tier change.
- `ascii-pass.js`:
  - Render the 3D scene into `sceneRT` (RGBA16F when supported, RGBA8 fallback; depth texture when supported).
  - Bright pass at quarter grid resolution (threshold 0.7), two-pass separable 9-tap blur, `bloomRT`.
  - Full-screen composite shader: sample the scene in a 3×3 pattern per glyph
    cell, average colour and luma, compute `maxLum - minLum` for edges, estimate
    `gx/gy` from neighbouring cells, call the same ramp rules as `glyphs.js`
    (shader uniforms for ramp count), sample the atlas, tint by cell colour,
    add bloom, tone-map, add a subtle vignette and dither.
  - Dark cells output the navy background, not transparent black.
- `engine.js` owns resize, camera, projection, render, and sample. `resize`
  never resets the show clock.
- `index.js` at this stage builds sky + ASCII and exposes the full world object
  with stubs for later modules.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: PASS, no console errors.

- [ ] **Step 5: Commit**

```bash
git add src/palette.js src/render src/world tests/e2e/scene.spec.mjs
git commit -m "feat: add the WebGL ASCII render pipeline"
```

---

### Task 9: Aurora, mountains, terrain, and the cold-open composition

**Files:**
- Create: `src/world/aurora.js`, `src/world/mountains.js`, `src/world/terrain.js`
- Modify: `src/world/index.js`
- Modify: `tests/e2e/scene.spec.mjs`

**Interfaces:**
- `aurora.js`: a curved plane behind the tree with 2–3 green bands, vertical curtain noise, additive blending, `intensity` ramping in at settle.
- `mountains.js`: two or three ridge meshes at the horizon, snow caps, blue-grey faces, fog.
- `terrain.js`: a displaced snow plane extending to the fog horizon with subtle sparkle.
- `index.js` adds fog (`FogExp2` or linear navy fog), environment lights, and the cold-open camera from `solveFraming`.

- [ ] **Step 1: Write the failing composition test**

Add to `scene.spec.mjs`:
```js
test('the environment is visible at both portrait and desktop sizes', async ({ page }) => {
  for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size);
    await page.goto('/?test=1');
    await page.waitForFunction(() => window.__card && window.__card.ready);
    const sample = await page.evaluate(() => window.__card.sample());
    expect(sample.variance).toBeGreaterThan(2);
    expect(await page.evaluate(() => window.__card.phase())).toBe('COLD_OPEN');
  }
});
```

- [ ] **Step 2: Run the test to watch it fail**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: FAIL (environment modules missing / sample too flat).

- [ ] **Step 3: Implement the environment**

Use seeded geometry from `seededFrom('merry-christmas')`. Keep draw calls low:
merge ridge segments where possible, use `MeshBasicMaterial`/`MeshStandardMaterial`
with vertex colours, and put distant objects behind fog. The aurora shader is a
`ShaderMaterial` with `uTime` and `uIntensity`; animate only the uniform.

- [ ] **Step 4: Capture an internal still and check it**

Run: `npm run serve`, open `http://127.0.0.1:4173/?test=1` in Edge, wait for
ready, and screenshot at 390×844 and 1280×800. Confirm: no blank sky, the
mountains sit at the horizon, the ground reads as snow, and the aurora is behind
the tree position. This is an internal check, not the Stage 2 gate.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/world tests/e2e/scene.spec.mjs
git commit -m "feat: add aurora, mountains, and snowy terrain"
```

---

### Task 10: Tree, decorations, star, presents, and the finished still

**Files:**
- Create: `src/world/tree.js`, `src/world/decorations.js`, `src/world/presents.js`, `src/world/platform.js`
- Modify: `src/world/index.js`, `src/hud.js`, `index.html`, `css/card.css`, `src/app.js` (minimal poster wiring)
- Modify: `tests/e2e/preview.spec.mjs`

**Interfaces:**
- `tree.js` builds trunk, foliage points from `generateTreePoints`, branches, a
  ghost silhouette, and a scan-ring mesh. Exposes `update(t, tracks)`.
- `decorations.js` builds garland bulbs from `generateBulbs`, ornaments, and the
  gold star. Bulbs use one Points draw call with per-point phase; the star has a
  billboard flare and one point light.
- `presents.js` builds 7–9 boxes with ribbons from `generatePresents`.
- `platform.js` builds the medallion rings, spokes, runes, and glow disc.
- `index.html` adds `<canvas id="hud" aria-hidden="true"></canvas>` and the
  poster fallback image; `css/card.css` stacks `#backdrop`, `#card`, `#hud`,
  `#poster`, and the form. `#card` and `#hud` are fixed, full-viewport canvases
  with no padding (safe-area padding belongs to the controls), so a 1200×630
  viewport gives a 1200×630 canvas.
- `?poster=1` builds with seed `merry-christmas`, sets `t=18`, renders the
  finished scene and greeting once at the current viewport, and sets
  `window.__card.ready`. The OG script uses a 1200×630 viewport; the checkpoint
  script uses phone and desktop viewports.

- [ ] **Step 1: Write the failing poster test**

```js
// tests/e2e/preview.spec.mjs
import { test, expect } from '@playwright/test';

test('poster mode renders a finished 1200x630 scene without interactive UI', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto('/?poster=1&test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  expect(await page.evaluate(() => window.__card.ready)).toBe(true);
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
  await expect(page.locator('#name-input')).toBeHidden();
  await expect(page.locator('#pass-it-on')).toBeHidden();
  const box = await page.locator('#card').boundingBox();
  expect(box.width).toBe(1200);
  expect(box.height).toBe(630);
  const meta = await page.getAttribute('meta[property="og:image"]', 'content');
  expect(meta).toContain('og-image.png');
  const sample = await page.evaluate(() => window.__card.sample());
  expect(sample.variance).toBeGreaterThan(2);
});
```

- [ ] **Step 2: Run the test to watch it fail**

Run: `npm run test:e2e -- tests/e2e/preview.spec.mjs`
Expected: FAIL (poster/tree not wired).

- [ ] **Step 3: Implement the static composition**

Place the tree base at y=0.02 on the platform, height 1.0. Use the camera
solver. Set the finished tracks to all 1 for the poster. The star sits at
`starY`. Foliage uses a custom `ShaderMaterial` with `uBuild = 1` in poster
mode so all points show; per-point green variation and a baked warm tint near
bulbs. The platform stays faintly lit. Presents ring the base outside the trunk.
Draw the HUD greeting on its own canvas at the bottom safe area.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run test:e2e -- tests/e2e/preview.spec.mjs`
Expected: PASS.

- [ ] **Step 5: Capture internal stills**

Run the dev server and capture `?poster=1` at 390×844 and 1280×800 (temporarily
use a test hook to resize; the poster UI itself is 1200×630). Inspect against
`Ref/final_design.jpg`: aurora band, starry sky, snowy ridges, ground, presents,
gold star. Fix obvious composition failures before the gate.

- [ ] **Step 6: Commit**

```bash
git add src/world src/hud.js index.html css/card.css src/app.js tests/e2e/preview.spec.mjs
git commit -m "feat: add the finished tree scene and poster"
```

---

### Task 11: Stage 2 look checkpoint — HARD STOP

**Files:**
- Create: `scripts/capture.mjs`
- Modify: `package.json` (add `"capture": "node scripts/capture.mjs"`)

**Interfaces:**
- `node scripts/capture.mjs --stage 2` writes:
  - `.superpowers/checkpoints/stage2/phone-390x844.png`
  - `.superpowers/checkpoints/stage2/desktop-1280x800.png`
- Both are the finished scene at `t=18` (poster state) at that viewport with the
  greeting visible.
- The script starts the local server on 4173, launches Edge, waits for
  `window.__card.ready`, screenshots, and closes.

- [ ] **Step 1: Write the capture script**

Use Playwright, `chromium.launch({ channel: 'msedge' })`, and the same
server-start pattern as `scripts/make-og.mjs`. For each viewport:
```js
await page.goto('http://127.0.0.1:4173/?poster=1&test=1');
await page.waitForFunction(() => window.__card && window.__card.ready);
await page.evaluate(() => window.__card.ready);
await page.screenshot({ path: out, fullPage: false });
```
Create the output directory recursively.

- [ ] **Step 2: Run the capture**

Run: `node scripts/capture.mjs --stage 2`
Expected: two PNGs, no console errors.

- [ ] **Step 3: Review with the partner**

Show both images beside `Ref/final_design.jpg`. Ask specifically:
- Does the tree silhouette and density read like the reference?
- Is the aurora/landscape composition right?
- Is the ASCII texture legible on a phone?
- Are the presents and star balanced?

**STOP. Do not start Task 12 until the partner approves the look.** If they ask
for changes, make them within Stage 1, re-capture, and ask again. Record the
approval in the task notes/commit message.

- [ ] **Step 4: Commit**

```bash
git add scripts/capture.mjs package.json
git commit -m "chore: add visual checkpoint capture"
```

---

## Stage 2 — The materialisation sequence and Stage 4 motion checkpoint

### Task 12: Summoning platform, ghost silhouette, and base-to-top build

**Files:**
- Modify: `src/world/platform.js`, `src/world/tree.js`, `src/world/index.js`
- Modify: `tests/e2e/scene.spec.mjs`

**Interfaces:**
- `platform.update(t, tracks)`: rings draw on via line `drawRange` from
  `tracks.platform`; spokes/runes follow; the particle ring orbits continuously.
- `tree.update(t, tracks)`: ghost points fade in/out with `tracks.ghost`;
  foliage shader receives `uScanY = tracks.build * 1.08`; points above `uScanY`
  are discarded (not faded) so the build is a hard scan edge; the scan-ring mesh
  moves to `uScanY` and scales to the tree radius at that height.
- The trunk appears during ghost, the foliage during build. The star and bulbs
  stay hidden until their tracks.

- [ ] **Step 1: Write the failing sequence tests**

Add to `scene.spec.mjs`:
```js
test('the platform, ghost, and build tracks drive the world', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(0.5)); // t=0.5
  expect((await page.evaluate(() => window.__card.tracks())).platform).toBe(0);
  await page.evaluate(() => window.__card.advance(2.5)); // t=3.0
  expect((await page.evaluate(() => window.__card.tracks())).platform).toBeGreaterThan(0.5);
  await page.evaluate(() => window.__card.advance(1.5)); // t=4.5
  expect((await page.evaluate(() => window.__card.tracks())).ghost).toBeGreaterThan(0.5);
  await page.evaluate(() => window.__card.advance(2)); // t=6.5
  const build = (await page.evaluate(() => window.__card.tracks())).build;
  expect(build).toBeGreaterThan(0.35);
  expect(build).toBeLessThan(0.75);
  await page.evaluate(() => window.__card.advance(3.5)); // t=10
  expect((await page.evaluate(() => window.__card.tracks())).build).toBe(1);
});
```

- [ ] **Step 2: Run the test to watch it fail**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: FAIL (tracks are not wired to geometry / phase not advancing).

- [ ] **Step 3: Implement the build**

The scan ring is a torus or line loop at the tree's current radius. Keep the
foliage shader branchless where possible. The ghost is a coarse subset
(~15%) of the foliage points with a green additive material and low alpha,
visible only while `ghost > 0`. Do not scale the finished tree; the silhouette
grows because points above the scan are discarded.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/world tests/e2e/scene.spec.mjs
git commit -m "feat: add summoning platform and base-to-top tree build"
```

---

### Task 13: Lights, star, banner, presents, and settle

**Files:**
- Modify: `src/world/decorations.js`, `src/world/presents.js`, `src/world/index.js`, `src/hud.js`, `src/app.js`
- Modify: `tests/e2e/scene.spec.mjs`

**Interfaces:**
- Bulbs reveal sequentially with `tracks.lights`; each bulb's brightness is
  `smoothstep(localStart, localStart + 0.15, tracks.lights) * twinkle(t, phase)`.
- The star scales and flares with `tracks.star`, then settles into a pulse.
- The banner is drawn on the HUD for `tracks.banner > 0` and `bannerUsed`, then
  dissolves upward (alpha and a small y offset).
- Presents scale in one by one with `tracks.presents`.
- Settle raises the aurora intensity, bloom, and ambient motes.

- [ ] **Step 1: Write the failing beat tests**

Add to `scene.spec.mjs`:
```js
test('lights, banner, presents, and greeting arrive in order', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(10.5));
  expect((await page.evaluate(() => window.__card.tracks())).lights).toBeGreaterThan(0.4);
  await page.evaluate(() => window.__card.advance(2.2)); // 12.7
  const banner = (await page.evaluate(() => window.__card.tracks())).banner;
  expect(banner).toBeGreaterThan(0.8);
  await page.evaluate(() => window.__card.advance(2.0)); // 14.7
  expect((await page.evaluate(() => window.__card.tracks())).presents).toBeGreaterThan(0.5);
  await page.evaluate(() => window.__card.advance(2.0)); // 16.7
  expect((await page.evaluate(() => window.__card.tracks())).greeting).toBeGreaterThan(0.5);
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
});
```

- [ ] **Step 2: Run the test to watch it fail**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: FAIL (later tracks not wired / a11y not updated).

- [ ] **Step 3: Implement the beats**

Keep all animation time-based and seeded. Do not allocate arrays in `update`.
The banner uses `layoutHud`; its dissolve is an alpha/y offset in `drawHud`,
not a layout change. The greeting appears only after `tracks.greeting > 0`.
The a11y text changes at coarse phase boundaries only.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/world src/hud.js src/app.js tests/e2e/scene.spec.mjs
git commit -m "feat: animate lights, banner, presents, and greeting"
```

---

### Task 14: App integration, cold open, early submit, skip, restart, fallbacks, test API

**Files:**
- Rewrite: `src/app.js`
- Modify: `index.html`, `css/card.css`
- Create: `tests/e2e/helpers.mjs`, `tests/e2e/fallback.spec.mjs`
- Modify: `tests/e2e/flow.spec.mjs`, `tests/e2e/idle.spec.mjs`, `tests/e2e/share.spec.mjs`, `tests/e2e/preview.spec.mjs`, `tests/e2e/smoke.spec.mjs`

**Interfaces:**
- DOM: `#backdrop` (CSS starfield), `#card` (WebGL), `#hud` (2D), `#poster` (fallback image), `#name-form`, `#skip`, `#veil`, `#fallback-greeting`, `#a11y`, `#typo-guard`, `#share-panel`, `#pass-it-on`, `#restart-hint`.
- State: `COLD_OPEN → DISSOLVE → SUMMON → BUILD → LIGHTS → BANNER → GREETING → IDLE`.
- `src/app.js` statically imports only the DOM and pure modules. It dynamically
  imports `./world/index.js` inside `boot()`, so `window.__card`, the form, and
  the cold-open starfield exist before Three.js and the font finish loading.
- `submit`/form submit: normalise, set `bannerUsed`, hide the form, and either
  start immediately (world ready) or queue until `ready`. Never show a blank
  canvas; keep the CSS starfield until the world fades in.
- `skip`: jump to `SHOW.greetingStart`, fade a veil over the canvas for 0.5s, keep
  the seed and ambient. Hide `#skip` at greeting.
- `restart`: `t=0`, `started=false`, reset the world seed to
  `'merry-christmas'`, show the form, clear the HUD, return to cold open.
- `R` restarts only from `IDLE` and only when focus is not in an input/textarea/select/contenteditable.
- No WebGL2 or context lost: show `#poster`, keep the form/share usable, show
  `#fallback-greeting` after submit, speak it through `#a11y`. Try a rebuild on
  `webglcontextrestored`.
- Reduced motion: build the finished scene at `t=18`, render once, no RAF,
  `frames() === 0`, greeting visible.
- `?poster=1`: finished scene, no form/skip/share, `ready` resolves true.
- Test hooks exactly as in the Interfaces section.

- [ ] **Step 1: Write the failing integration tests**

`tests/e2e/helpers.mjs`:
```js
export async function boot(page, path = '/?test=1') {
  await page.goto(path);
  await page.waitForFunction(() => window.__card && window.__card.ready);
  return page.evaluate(() => window.__card.ready);
}

export async function submit(page, name) {
  await page.evaluate((value) => window.__card.submit(value), name);
}
```

Update the old flow/idle/share tests to use `boot` and `advance(19)` where they
currently use `advance(12)`. Add:
```js
// tests/e2e/fallback.spec.mjs
import { test, expect } from '@playwright/test';

test('submitting before the world is ready still plays the show', async ({ page }) => {
  await page.route('**/vendor/three/three.module.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.submitEarly('Sam'));
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.advance(19));
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  expect(await page.evaluate(() => window.__card.name())).toBe('Sam');
});

test('without WebGL2 the poster and greeting still work', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  expect(await page.evaluate(() => window.__card.ready)).toBe(false);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await expect(page.locator('#fallback-greeting')).toContainText('Merry Christmas, Sam.');
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
});

test('skip jumps to the greeting without replaying the build', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(4));
  await page.evaluate(() => window.__card.skip());
  expect(await page.evaluate(() => window.__card.phase())).toBe('GREETING');
  expect((await page.evaluate(() => window.__card.tracks())).build).toBe(1);
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:e2e`
Expected: FAIL (old app/test hooks; missing DOM).

- [ ] **Step 3: Rewrite the app and shell**

Implement the app controller, boot sequence, queueing, skip, restart, fallbacks,
a11y text, and test API. Use `textContent` for all user strings. Add the CSS
starfield and veil. Keep the form centred in the cold open and `#skip` visible
from 3s; place `#pass-it-on` and `#restart-hint` in the bottom safe area.

`ready` must resolve `true` only after the world, font, and first frame are
ready; resolve `false` on a permanent fallback. `submit` awaits `ready`;
`submitEarly` queues immediately.

- [ ] **Step 4: Update every v1 test to the 18s clock**

Replace `advance(12)` with `advance(19)` in flow/idle/share. In preview, use
`?poster=1&test=1` and await `ready`. In smoke, keep the canvas centred; the
canvas now fills the viewport. Keep the reduced-motion test but await ready and
expect `frames() === 0`.

- [ ] **Step 5: Run the full suite**

Run:
```bash
npm run test:unit
npm run test:e2e
```
Expected: all green.

- [ ] **Step 6: Commit**

```bash
git add src/app.js index.html css/card.css tests/e2e
git commit -m "feat: wire the cinematic show into the card flow"
```

---

### Task 15: Ambient life, easter egg, resize, and adaptive quality

**Files:**
- Create: `src/world/snow.js`, `src/world/motes.js`
- Modify: `src/world/index.js`, `src/world/decorations.js`, `src/app.js`, `src/quality.js`
- Modify: `tests/e2e/scene.spec.mjs`, `tests/e2e/idle.spec.mjs`

**Interfaces:**
- Snow: three layers in one Points draw call, GPU wrap, sine wind, counts from
  `tierSettings`.
- Motes: ambient rising points plus materialisation streams active only during
  ghost/build.
- Ambient never resets: `tracksAt(t).build === 1` for all `t >= 18`; the world
  continues updating twinkle, snow, aurora, star pulse, and camera drift.
- Star tap: `setEasterEgg(1500)` flares bulbs white, speeds snow for 1.5s, and
  returns `effect()` > 0.
- `resize` rebuilds targets/camera and preserves `state.t` and the seed.
- `nextQuality` is sampled from the RAF loop; step down after 2s of slow frames,
  step up at most once after 8s stable.

- [ ] **Step 1: Write the failing ambient/resize tests**

Add to `scene.spec.mjs`:
```js
test('ambient continues without restarting the build', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(19));
  const before = await page.evaluate(() => window.__card.tracks());
  await page.evaluate(() => window.__card.advance(3));
  const after = await page.evaluate(() => window.__card.tracks());
  expect(before.build).toBe(1);
  expect(after.build).toBe(1);
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
});

test('a resize keeps the show clock and seed', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(8));
  const t = await page.evaluate(() => window.__card.tracks().build);
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.evaluate(() => window.__card.tracks())).build).toBe(t);
  expect((await page.evaluate(() => window.__card.sample())).variance).toBeGreaterThan(1);
});
```

- [ ] **Step 2: Run the tests to watch them fail**

Run: `npm run test:e2e -- tests/e2e/scene.spec.mjs`
Expected: FAIL (no ambient/snow; resize resets).

- [ ] **Step 3: Implement ambient, snow, motes, and quality monitoring**

Use absolute show time for the ambient; do not accumulate a separate ambient
clock that can drift. Snow can be shader-driven; if CPU-updating, use a fixed
typed array and no per-frame allocation. Keep the easter egg time-based.
Quality changes affect render scale, bloom, snow/mote draw range, aurora layers,
and real lights; they do not regenerate tree geometry mid-show.

- [ ] **Step 4: Run the tests to verify they pass**

Run:
```bash
npm run test:unit
npm run test:e2e
```
Expected: PASS. Existing idle/star tests now run at `advance(19)`.

- [ ] **Step 5: Commit**

```bash
git add src/world src/app.js src/quality.js tests/e2e
git commit -m "feat: add ambient snow, motes, easter egg, and adaptive quality"
```

---

### Task 16: Stage 4 motion checkpoint — HARD STOP

**Files:**
- Modify: `scripts/capture.mjs`
- Modify: `package.json` (script already present)

**Interfaces:**
- `node scripts/capture.mjs --stage 4` records an 18-second run at 390×844 to
  `.superpowers/checkpoints/stage4/phone-18s.webm`.
- Also captures stills at 3s, 7s, 11s, 14s, and 17s in the same folder.
- Use `?test=1`, await ready, submit, then advance to each time and screenshot;
  for the video, record the real-time run with Playwright `recordVideo`.

- [ ] **Step 1: Implement the stage 4 capture**

Use a browser context with `recordVideo: { dir, size: { width: 390, height: 844 } }`.
Start the page at `?test=1`, await ready, submit, wait 19s, close the context,
and locate the generated `.webm`. Capture stills by advancing deterministically
in a separate page.

- [ ] **Step 2: Run the capture**

Run: `node scripts/capture.mjs --stage 4`
Expected: one `.webm` plus five PNGs.

- [ ] **Step 3: Review with the partner**

Show the video beside `Ref/animation.mp4`. Ask:
- Does the summoning circle read?
- Does the energy/g ghost gather?
- Is the scan visibly base-to-top with density behind it?
- Do lights, star, banner, presents, and greeting arrive at the right pace?
- Does it feel alive after the build, without repeating?

**STOP. Do not start Task 17 until the partner approves the motion.** Fix motion
issues in Stage 2 and re-capture before asking again.

- [ ] **Step 4: Commit**

```bash
git add scripts/capture.mjs
git commit -m "chore: add stage 4 motion capture"
```

---

## Stage 3 — Polish, regression, and shipment

### Task 17: Visual polish pass

**Files:**
- Modify: whichever of `src/render/*`, `src/world/*`, `src/hud.js`, `css/card.css`, `src/palette.js` the feedback requires.
- Modify: no product copy, flow, privacy, timing, or scope without partner approval.

- [ ] **Step 1: Turn the Stage 4 feedback into a short checklist**

Write the checklist at the top of the task notes (or in the commit body). Keep
it visual: density, palette, bloom, banner legibility, camera, transition,
presents, star flare, ambient calm.

- [ ] **Step 2: Make each change behind the existing interfaces**

Do not change the timeline constants, the once-only rule, the two lattices, or
the skip/greeting times unless the partner explicitly asks. Re-run the relevant
unit/e2e tests after each change.

- [ ] **Step 3: Capture before/after stills**

Run: `node scripts/capture.mjs --stage 2`
Compare with the approved Stage 2 stills. Keep the approved look; polish should
not regress composition or legibility.

- [ ] **Step 4: Run the full suite**

Run:
```bash
npm run test:unit
npm run test:e2e
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src css
git commit -m "polish: refine the cinematic card look and motion"
```

---

### Task 18: Regression, performance, poster, and documentation

**Files:**
- Delete: `src/renderer.js`, `src/scene.js`, `src/tree.js`, `src/snow.js`, old unit tests.
- Modify: `scripts/make-og.mjs`, `README.md`, `package.json`, `tests/e2e/*`
- Create: `scripts/perf.mjs`, `tests/e2e/privacy.spec.mjs`
- Regenerate: `og-image.png`

**Interfaces:**
- `npm run og` waits for `?poster=1&test=1` ready, screenshots 1200×630, and
  writes `og-image.png`.
- `npm run perf` launches Edge at 390×844/DPR2, applies 4× CPU throttling via
  CDP, runs the finished scene for 3s, and prints measured FPS + quality tier.
- `privacy.spec.mjs` records every request after the initial page load and
  fails on any host other than the local test server.

- [ ] **Step 1: Write the failing privacy test**

```js
import { test, expect } from '@playwright/test';

test('no third-party requests after load', async ({ page }) => {
  const external = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.hostname !== '127.0.0.1') external.push(req.url());
  });
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(19));
  expect(external).toEqual([]);
});
```

- [ ] **Step 2: Run the privacy test to watch it fail or pass**

Run: `npm run test:e2e -- tests/e2e/privacy.spec.mjs`
Expected: PASS once all assets are local. If it fails, remove the remote URL.

- [ ] **Step 3: Delete the old engine and add performance tooling**

Remove the v1 modules and their tests now that nothing imports them. Add
`scripts/perf.mjs`:
```js
// Pseudocode for the essential flow; implement with Playwright + CDP.
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.evaluate(() => window.__card.submit('Sam'));
await page.evaluate(() => window.__card.advance(19));
const before = await page.evaluate(() => window.__card.frames());
await page.waitForTimeout(3000);
const after = await page.evaluate(() => window.__card.frames());
console.log({ fps: (after - before) / 3, quality: await page.evaluate(() => window.__card.quality()) });
```
It is a measurement tool, not a CI gate; report the number and tune thresholds
against it.

- [ ] **Step 4: Regenerate the poster and verify it**

Run: `npm run og`
Expected: `og-image.png` updated. Open it and confirm 1200×630, readable
greeting, visible tree/aurora/presents/star, no interactive UI.

- [ ] **Step 5: Update the README**

Document: the static deploy, browser baseline, `npm run serve`, the test
commands, the `?test`/`?poster` hooks, the vendored Three/font and licences, the
quality tiers, the 18s once-only sequence, and the privacy stance. Remove the
v1 renderer description.

- [ ] **Step 6: Run the full suite and the performance tool**

Run:
```bash
npm run test:unit
npm run test:e2e
npm run perf
```
Expected: all tests green; record the FPS result in the commit body. If the
throttled phone result is below ~24fps on the low tier, step quality down or
reduce render scale before calling it done.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: finalize regression suite, poster, and docs"
```

---

### Task 19: Stage 5 final checkpoint and branch finish

**Files:**
- Modify: `scripts/capture.mjs` (stage 5 output)
- No product changes unless the partner requests them.

**Interfaces:**
- `node scripts/capture.mjs --stage 5` writes final stills at 390×844 and
  1280×800 plus a final 18s phone capture to
  `.superpowers/checkpoints/stage5/`.

- [ ] **Step 1: Capture the final artifacts**

Run: `node scripts/capture.mjs --stage 5`
Expected: final stills and video, no console errors.

- [ ] **Step 2: Review with the partner**

Show the final stills beside `Ref/final_design.jpg` and the final video beside
`Ref/animation.mp4`. Confirm the Definition of Done (below).

**STOP.** If approved, finish the branch. If not, make the requested changes,
re-run the suite, and re-capture.

- [ ] **Step 3: Finish the branch**

Use the `finishing-a-development-branch` skill. Merge to `main` only after the
partner signs off. Do not merge `Ref/` or `.superpowers/`.

---

## Verification Checklist

### Unit tests

- [ ] Grids: phone density, desktop cap, no overflow, HUD banner fit.
- [ ] Quality: tier selection, descending settings, step down/up.
- [ ] Timeline: phase boundaries, track ranges, banner envelope, ambient clamp.
- [ ] Camera: portrait/landscape/short invariants.
- [ ] Glyphs: ramp monotonicity, edges, shimmer, atlas UVs.
- [ ] Tree data: determinism, bounds, base-heavy radius, bulbs, presents.
- [ ] HUD: banner spacing, greeting wrap, sender line, long-name fallback.
- [ ] Existing name/link/share/text/rng/audio tests remain green.

### End-to-end tests

- [ ] Cold open has a non-blank canvas and a usable form.
- [ ] Submit before ready queues and plays the full show.
- [ ] Every beat has the expected phase and track value.
- [ ] Canvas changes between 3s/7s/11s/14s/17s.
- [ ] Banner appears for `Sam`, is skipped for 24 chars and emoji.
- [ ] Greeting + sender, `?from=`, share chain, typo guard, `R`, star egg.
- [ ] Skip reaches the greeting without replay.
- [ ] Ambient at 22s+ keeps `build = 1` and `IDLE`.
- [ ] Resize preserves the clock and seed; canvas stays non-blank.
- [ ] Reduced motion renders a still with greeting and `frames() === 0`.
- [ ] No WebGL2 shows the poster and fallback greeting; share still works.
- [ ] Poster renders 1200×630 with no interactive UI.
- [ ] No external requests after load; no console errors.

### Manual / visual

- [ ] Stage 2 stills approved against `Ref/final_design.jpg`.
- [ ] Stage 4 18s capture approved against `Ref/animation.mp4`.
- [ ] Stage 5 final stills/video approved.
- [ ] `og-image.png` regenerated and legible.
- [ ] Throttled phone performance reported; low tier stays ≥ ~24fps.
- [ ] `Ref/`, `.superpowers/`, and checkpoint artifacts are not committed.

### Definition of Done

1. The environment is alive before the tree; submit starts the summoning.
2. The circular platform draws itself.
3. Energy gathers and a green silhouette forms.
4. The tree builds base to top with a real scan, not a fade or scale.
5. Its ASCII/voxel surface develops in density and colour.
6. Lights, ornaments, and the star materialise in order.
7. The name appears in lights and dissolves; long/wide/emoji names fall back.
8. Presents materialise around the base.
9. The finished composition matches the reference environment and colour.
10. The scene stays alive and never restarts the build.
11. The build runs once per page load; skip reaches the finished state.
12. Phone and desktop hold the performance targets with graceful tiers.
13. Rendering is genuine procedural 3D + ASCII, not pre-rendered.
14. All v1 behaviour still works: name entry, typo guard, `R`, star egg,
    `?from`, share chain, reduced motion, poster, a11y, privacy.
15. Unit/e2e suites are green; the poster is regenerated; the look and motion
    are signed off at the hard gates.
