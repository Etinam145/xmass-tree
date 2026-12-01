# Christmas Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-link, browser-based ASCII Christmas card that asks the visitor's name, plays a ~10-second personalized show with a name-in-lights reveal, and lets recipients pass it on with an optional sender name.

**Architecture:** Static ES-module site with no build step. Pure logic (RNG, names, links, grid, tree, snow, timeline, text layout) lives in dependency-free modules tested with `node:test`; rendering is a canvas character grid behind a stub-testable `Renderer` interface; `src/app.js` wires the DOM, the phase clock, and the share flow. Playwright (Edge channel) covers browser flows through a `?test=1` debug API.

**Tech Stack:** Vanilla ES modules, Canvas 2D, Web Share/Clipboard APIs, Node `node:test`, Playwright (`@playwright/test`, `channel: 'msedge'`).

**Spec:** `docs/superpowers/specs/2026-12-01-christmas-card-design.md`

## Global Constraints

- No runtime dependencies and no build step; deploy the folder as static files.
- No network requests after load, no cookies, no `localStorage`; the visitor's name stays in memory.
- Visitor and sender names are both capped at 24 characters (by code point).
- Sender arrives as `?from=`; the closing line shows `— from <name>` only when present.
- Canvas character grid; `devicePixelRatio` capped at 2; target under 8ms per frame on a mid-range phone.
- `prefers-reduced-motion: reduce` renders a static poster (tree, name, greeting) with no loop.
- Fixed copy: `Merry Christmas, <name>.`, `who's this for?`, `your name`, fallback `friend`, `pass it on →`, `not you? edit`, `press R to start over`.
- Audio is disabled in v1 behind a single seam; do not ship sound.
- Layout respects `viewport-fit=cover` and `env(safe-area-inset-*)`.

## Review Focus

1. A malformed, emoji-heavy, or absurdly long `?from=` value must never break or overflow the closing line.
2. Visitor names with emoji, combining marks, or more than 24 characters must fall back to greeting-only and never overflow the banner.
3. On a 360px-wide phone with safe-area insets, the name field and `pass it on →` stay reachable and unclipped.
4. With `prefers-reduced-motion` (or no `requestAnimationFrame`), the static poster still shows the name and greeting.
5. Where `navigator.share` is missing or denied, sharing falls back to clipboard, then to a selectable URL.

---

### Task 1: Scaffold, static server, and browser test harness

**Files:**
- Create: `package.json`, `.gitignore`, `index.html`, `css/card.css`, `src/app.js` (empty stub), `scripts/serve.mjs`, `playwright.config.mjs`, `tests/e2e/smoke.spec.mjs`

**Interfaces:**
- Produces: `npm run serve` → `http://127.0.0.1:4173`; `npm run test:unit` (Node test runner); `npm run test:e2e` (Playwright on Edge).
- Produces shell hooks used by every later task: `#card` (canvas), `#name-form`, `#name-input`, `#a11y` (visually hidden text), `#share-panel`, `#share-name`, `#share-button`, `#share-result`, `#restart-hint`, `#pass-it-on`.

- [ ] **Step 1: Initialise the repo**

Run: `git init`. Create `.gitignore` with `node_modules/`, `test-results/`, `playwright-report/`.

- [ ] **Step 2: Write the failing smoke test**

```js
// tests/e2e/smoke.spec.mjs
import { test, expect } from '@playwright/test';

test('shell loads', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page).toHaveTitle(/Merry Christmas/);
  await expect(page.locator('#card')).toBeVisible();
  await expect(page.locator('#name-input')).toBeVisible();
});
```

- [ ] **Step 3: Add tooling and run the test to watch it fail**

`package.json`:

```json
{
  "name": "merry-christmas-card",
  "private": true,
  "type": "module",
  "scripts": {
    "serve": "node scripts/serve.mjs",
    "test:unit": "node --test tests/unit",
    "test:e2e": "playwright test"
  },
  "devDependencies": { "@playwright/test": "^1.65.0" }
}
```

`playwright.config.mjs`:

```js
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4173', channel: 'msedge' },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
  },
});
```

Run: `npm install` then `npm run test:e2e`. Expected: FAIL (404, missing elements).

- [ ] **Step 4: Implement the server, shell, and styles**

`scripts/serve.mjs`: zero-dependency `node:http` static server on port `4173`; MIME for `.html`, `.js`, `.css`, `.svg`, `.png`; reject paths containing `..`; serve `index.html` for `/`.

`index.html`: `lang="en"`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<title>Merry Christmas</title>`, `og:`/`twitter:` tags pointing at `og-image.png`, a `<main id="stage">` containing `<canvas id="card" aria-hidden="true">`, a `<form id="name-form">` with `<label for="name-input">who's this for?</label>` and `<input id="name-input" autocomplete="off" enterkeyhint="done" placeholder="your name">` (no `maxlength`: the 24-code-point cap lives in `normalizeName`, since HTML `maxlength` counts UTF-16 units and would cut emoji names short), `<p id="a11y" class="sr-only">`, a hidden `<section id="share-panel">` with `#share-name`, `#share-button`, `#share-result`, a button `#pass-it-on` labelled `pass it on →`, a `<p id="restart-hint">press R to start over</p>`, and `<script type="module" src="./src/app.js">`.

`css/card.css`: black-navy full-bleed body, centred canvas, `.sr-only` clip style, `.hidden { display: none }`, safe-area padding on `#stage`, monospace UI controls styled subtly (no browser chrome look).

`src/app.js`: an empty ES module for now, so the shell loads without a 404; Task 10 fills it in.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm run test:e2e`. Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add . && git commit -m "chore: scaffold static card shell, server, and e2e harness"
```

---

### Task 2: Seeded randomness and name normalization

**Files:**
- Create: `src/rng.js`, `src/name.js`, `tests/unit/rng.test.mjs`, `tests/unit/name.test.mjs`

**Interfaces:**
- Produces: `hashString(input: string): number` (FNV-1a, uint32), `mulberry32(seed: number): () => number` (`[0,1)`), `seededFrom(input: string): () => number`.
- Produces: `MAX_NAME_LENGTH = 24`, `normalizeName(raw: string): string`, `spacedName(name: string): string`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/rng.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { hashString, mulberry32, seededFrom } from '../../src/rng.js';

test('hash is stable and 32-bit', () => {
  assert.equal(hashString('Sam'), hashString('Sam'));
  assert.notEqual(hashString('Sam'), hashString('Ada'));
  assert.ok(hashString('Sam') <= 0xffffffff);
});
test('mulberry32 is deterministic and in range', () => {
  const a = mulberry32(123), b = mulberry32(123);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});
test('seededFrom is name-stable', () => {
  assert.equal(seededFrom('Sam')(), seededFrom('Sam')());
});
```

```js
// tests/unit/name.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeName, spacedName, MAX_NAME_LENGTH } from '../../src/name.js';

test('trims, collapses, strips control chars, preserves case', () => {
  assert.equal(normalizeName('  Sam  '), 'Sam');
  assert.equal(normalizeName('Mary   Jane'), 'Mary Jane');
  assert.equal(normalizeName('A\u0000B\u001fC'), 'ABC');
});
test('empty or whitespace falls back to friend', () => {
  assert.equal(normalizeName('   '), 'friend');
  assert.equal(normalizeName(''), 'friend');
});
test('caps by code point, keeps emoji whole', () => {
  assert.equal(normalizeName('a'.repeat(30)), 'a'.repeat(MAX_NAME_LENGTH));
  assert.equal(normalizeName('😀'.repeat(30)), '😀'.repeat(MAX_NAME_LENGTH));
});
test('spacedName letter-spaces glyphs', () => {
  assert.equal(spacedName('Sam'), 'S a m');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/rng.js` and `src/name.js`**

`hashString` uses FNV-1a over UTF-16 code units. `normalizeName` strips `[\u0000-\u001F\u007F]`, trims, collapses `\s+` to one space, takes `Array.from(...)` up to `MAX_NAME_LENGTH`, and returns `friend` when the result is empty.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: seeded rng and name normalization"
```

---

### Task 3: Grid metrics and banner fitting

**Files:**
- Create: `src/grid.js`, `tests/unit/grid.test.mjs`
- Modify: `src/name.js`, `tests/unit/name.test.mjs`

**Interfaces:**
- Produces: `TARGET_CELL_WIDTH = 10`, `computeGrid(width: number, height: number, dpr: number): { cols: number; rows: number; cellWidth: number; cellHeight: number; dpr: number }`.
- Produces: `fitBanner(name: string, cols: number): boolean` (true when `2 * chars - 1 <= cols - 4` and `chars <= MAX_NAME_LENGTH`).

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/grid.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeGrid } from '../../src/grid.js';

test('columns clamp to 40..96 and cells are 0.55 as tall as wide', () => {
  assert.equal(computeGrid(200, 600, 1).cols, 40);
  assert.equal(computeGrid(1200, 800, 1).cols, 96);
  const g = computeGrid(800, 600, 3);
  assert.equal(g.dpr, 2);
  assert.ok(Math.abs(g.cellHeight - g.cellWidth / 0.55) < 1e-9);
  assert.equal(g.rows, Math.floor(600 / g.cellHeight));
});
```

Add to `tests/unit/name.test.mjs`:

```js
test('banner fits short names and rejects wide ones', () => {
  assert.equal(fitBanner('Sam', 40), true);
  assert.equal(fitBanner('a'.repeat(24), 40), false);
  assert.equal(fitBanner('😀😀😀', 40), true);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `computeGrid` and `fitBanner`**

`cols = clamp(Math.floor(width / TARGET_CELL_WIDTH), 40, 96)`; `cellWidth = width / cols`; `cellHeight = cellWidth / 0.55`; `rows = clamp(Math.floor(height / cellHeight), 20, 200)`; `dpr = Math.min(dpr, 2)`. `fitBanner` counts `Array.from(name).length`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: responsive grid metrics and banner fit check"
```

---

### Task 4: Sender links and share fallbacks

**Files:**
- Create: `src/links.js`, `src/share.js`, `tests/unit/links.test.mjs`, `tests/unit/share.test.mjs`

**Interfaces:**
- Produces: `normalizeSender(raw: string): string` (24-char cleaned sender, `''` when empty), `parseSender(search: string): string` (reads `from=` then defers to `normalizeSender`), `buildShareUrl(href: string, sender: string): string`, `senderLine(sender: string): string` (`'— from Sam'` or `''`).
- Produces: `shareOrCopy(url: string, deps?: { nav?: Navigator; title?: string }): Promise<'shared' | 'copied' | 'failed'>`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/links.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSender, parseSender, buildShareUrl, senderLine } from '../../src/links.js';

test('normalizeSender trims, caps, and returns blank when empty', () => {
  assert.equal(normalizeSender('  Ada  '), 'Ada');
  assert.equal(normalizeSender('   '), '');
  assert.equal(normalizeSender('a'.repeat(50)), 'a'.repeat(24));
});

test('parses, decodes, and caps the sender', () => {
  assert.equal(parseSender('?from=Ada%20Lovelace'), 'Ada Lovelace');
  assert.equal(parseSender(''), '');
  assert.equal(parseSender('?from=%00%20'), '');
  assert.equal(parseSender('?from=' + 'a'.repeat(50)), 'a'.repeat(24));
});
test('share url sets, replaces, and drops from while keeping other params', () => {
  assert.equal(buildShareUrl('https://x.test/card/', 'Sam'), 'https://x.test/card/?from=Sam');
  assert.equal(buildShareUrl('https://x.test/card/?from=Ada&x=1', 'Sam'), 'https://x.test/card/?x=1&from=Sam');
  assert.equal(buildShareUrl('https://x.test/card/?from=Ada', ''), 'https://x.test/card/');
});
test('sender line only appears with a name', () => {
  assert.equal(senderLine('Sam'), '— from Sam');
  assert.equal(senderLine(''), '');
});
```

```js
// tests/unit/share.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareOrCopy } from '../../src/share.js';

const navWithShare = { share: async () => {}, clipboard: { writeText: async () => undefined } };
const navClipboardOnly = { clipboard: { writeText: async () => undefined } };
const navBroken = { share: async () => { throw new Error('no'); }, clipboard: { writeText: async () => { throw new Error('no'); } } };

test('prefers the share sheet, then clipboard, then fails', async () => {
  assert.equal(await shareOrCopy('/c', { nav: navWithShare }), 'shared');
  assert.equal(await shareOrCopy('/c', { nav: navClipboardOnly }), 'copied');
  assert.equal(await shareOrCopy('/c', { nav: navBroken }), 'failed');
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `src/links.js` and `src/share.js`**

`normalizeSender` runs the same cleaning as `normalizeName` but returns `''` instead of `friend`; `parseSender` reads `new URLSearchParams(search).get('from')` and defers to it. `buildShareUrl` uses `new URL(href)`; it deletes `from` first and then sets it when non-empty, so the sender always lands last while other params keep their order; returns `url.toString()`. `shareOrCopy` tries `nav.share({ url, title })`, then `nav.clipboard.writeText(url)`, returning the corresponding result.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: sender link parsing and share fallback chain"
```

---

### Task 5: Procedural tree and ornaments

**Files:**
- Create: `src/tree.js`, `tests/unit/tree.test.mjs`

**Interfaces:**
- Produces: `MIN_ORNAMENT_DISTANCE = 3`, `generateTree({ cols, rows, rand }: { cols: number; rows: number; rand: () => number }): { cells: Set<number>; ornaments: Array<{ col: number; row: number }>; star: { col: number; row: number } }` where cell index is `row * cols + col`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/tree.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTree, MIN_ORNAMENT_DISTANCE } from '../../src/tree.js';
import { seededFrom } from '../../src/rng.js';

test('tree stays in bounds and is deterministic per seed', () => {
  const a = generateTree({ cols: 80, rows: 40, rand: seededFrom('Sam') });
  const b = generateTree({ cols: 80, rows: 40, rand: seededFrom('Sam') });
  assert.deepEqual([...a.cells], [...b.cells]);
  for (const i of a.cells) assert.ok(i >= 0 && i < 80 * 40);
  assert.ok(a.ornaments.length > 0);
  for (const o of a.ornaments) assert.ok(o.col >= 0 && o.col < 80 && o.row >= 0 && o.row < 40);
});
test('ornaments never overlap within the minimum distance', () => {
  const t = generateTree({ cols: 80, rows: 40, rand: seededFrom('Ada') });
  for (let i = 0; i < t.ornaments.length; i++) {
    for (let j = i + 1; j < t.ornaments.length; j++) {
      const a = t.ornaments[i], b = t.ornaments[j];
      const d = Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
      assert.ok(d >= MIN_ORNAMENT_DISTANCE);
    }
  }
});
test('different names grow different trees', () => {
  const a = generateTree({ cols: 80, rows: 40, rand: seededFrom('Sam') });
  const b = generateTree({ cols: 80, rows: 40, rand: seededFrom('Ada') });
  assert.notDeepEqual(a.ornaments, b.ornaments);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `generateTree`**

Build a triangle: height `Math.floor(rows * 0.55)`, apex at `Math.floor(rows * 0.28)`, base half-width `Math.floor(height * 0.42)`; fill each row between `center ± round(progress * half)` into `cells`. Jitter each tier's width and centre by up to one cell using `rand`, so the silhouette is name-dependent. Add a 2-row trunk. Sample ornaments from interior cells with rejection on Chebyshev distance `< MIN_ORNAMENT_DISTANCE`. Star at the apex.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: seeded procedural tree and non-overlapping ornaments"
```

---

### Task 6: Snow simulation

**Files:**
- Create: `src/snow.js`, `tests/unit/snow.test.mjs`

**Interfaces:**
- Produces: `createSnow(rand: () => number, count: number, cols: number, rows: number): Flake[]` where `Flake = { x: number; y: number; speed: number; layer: 0 | 1 | 2; phase: number }`.
- Produces: `stepSnow(flakes: Flake[], dt: number, cols: number, rows: number): void` (mutates, wraps edges).

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/snow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSnow, stepSnow } from '../../src/snow.js';
import { mulberry32 } from '../../src/rng.js';

test('flakes start in bounds and near flakes are faster', () => {
  const flakes = createSnow(mulberry32(1), 60, 80, 40);
  for (const f of flakes) {
    assert.ok(f.x >= 0 && f.x < 80 && f.y >= 0 && f.y < 40);
    assert.ok(f.layer >= 0 && f.layer <= 2);
  }
  assert.ok(flakes.filter((f) => f.layer === 0)[0].speed >
            flakes.filter((f) => f.layer === 2)[0].speed);
});
test('snow falls and wraps at the bottom', () => {
  const f = [{ x: 1, y: 39.9, speed: 5, layer: 0, phase: 0 }];
  stepSnow(f, 1, 80, 40);
  assert.ok(f[0].y < 40);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `createSnow` and `stepSnow`**

Three layers with speeds roughly `9`, `5`, `2` cells/second and brightness handled later by the scene; `stepSnow` advances `y` and applies `sin(phase + t)` wind, wrapping `x` and `y` modulo the grid.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: layered snow simulation with wrapping"
```

---

### Task 7: Show timeline

**Files:**
- Create: `src/timeline.js`, `tests/unit/timeline.test.mjs`

**Interfaces:**
- Produces: `SHOW_TIMELINE: ReadonlyArray<{ phase: string; at: number }>` and `phaseAt(elapsedSeconds: number): string`.
- Phases in order: `DISSOLVE` 0, `BUILD` 0.4, `LIGHTS` 1.4, `STAR` 4.0, `BANNER` 5.0, `GREETING` 8.0, `IDLE` 10.0.

- [ ] **Step 1: Write the failing test**

```js
// tests/unit/timeline.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { phaseAt } from '../../src/timeline.js';

test('phase boundaries match the spec timeline', () => {
  const cases = [[0, 'DISSOLVE'], [0.39, 'DISSOLVE'], [0.4, 'BUILD'], [1.39, 'BUILD'],
    [1.4, 'LIGHTS'], [3.99, 'LIGHTS'], [4, 'STAR'], [5, 'BANNER'], [8, 'GREETING'],
    [10, 'IDLE'], [999, 'IDLE']];
  for (const [t, p] of cases) assert.equal(phaseAt(t), p, `t=${t}`);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `src/timeline.js`**

Return the last phase whose `at <= t`; treat `t < 0` as `DISSOLVE`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: show phase timeline"
```

---

### Task 8: Canvas renderer

**Files:**
- Create: `src/renderer.js`, `tests/unit/renderer.test.mjs`

**Interfaces:**
- Produces: `PALETTE: Record<string, string>`.
- Produces: `createRenderer(canvas: HTMLCanvasElement, grid: Grid): Renderer` where `Renderer = { clear(): void; cell(col: number, row: number, glyph: string, color: string, alpha?: number): void; present(): void }` and `Grid` is the `computeGrid` return type.

- [ ] **Step 1: Write the failing test with a stub canvas**

```js
// tests/unit/renderer.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer, PALETTE } from '../../src/renderer.js';

function stubCanvas() {
  const calls = [];
  const ctx = {
    setTransform: (...a) => calls.push(['setTransform', ...a]),
    clearRect: (...a) => calls.push(['clearRect', ...a]),
    fillText: (...a) => calls.push(['fillText', ...a]),
    save() {}, restore() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {},
  };
  return { calls, canvas: { width: 0, height: 0, style: {}, getContext: () => ctx } };
}

test('sizes the backing store by dpr and draws centred glyphs', () => {
  const { calls, canvas } = stubCanvas();
  const grid = { cols: 40, rows: 20, cellWidth: 10, cellHeight: 18.18, dpr: 2 };
  const r = createRenderer(canvas, grid);
  assert.equal(canvas.width, 800);
  assert.ok(Math.abs(canvas.height - 20 * 18.18 * 2) <= 1);
  r.clear();
  r.cell(2, 3, 'X', PALETTE.gold);
  const draw = calls.find((c) => c[0] === 'fillText');
  assert.equal(draw[1], 'X');
  assert.ok(draw[2] > 20 && draw[2] < 40);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `src/renderer.js`**

Set backing-store size from `cols * cellWidth * dpr` and `rows * cellHeight * dpr`; scale the context by `dpr`; set `font = \`${cellHeight}px ui-monospace, SFMono-Regular, Consolas, monospace\``, `textAlign = 'center'`, `textBaseline = 'middle'`; `cell` applies `globalAlpha` then `fillText` at the cell centre; `clear` fills `PALETTE.bg`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: canvas glyph renderer with dpr-aware sizing"
```

---

### Task 9: Text layout and scene composition

**Files:**
- Create: `src/text.js`, `src/scene.js`, `tests/unit/text.test.mjs`, `tests/unit/scene.test.mjs`

**Interfaces:**
- Produces: `wrapText(text: string, width: number): string[]`, `centre(text: string, width: number): string`.
- Produces: `drawScene(renderer: Renderer, state: SceneState): void` where `SceneState = { phase: string; t: number; tree: Tree; snow: Flake[]; name: string; sender: string; bannerUsed: boolean; effect: number }` (`Tree` is the `generateTree` return type).

- [ ] **Step 1: Write the failing unit tests**

```js
// tests/unit/scene.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawScene } from '../../src/scene.js';
import { generateTree } from '../../src/tree.js';
import { createSnow } from '../../src/snow.js';
import { seededFrom } from '../../src/rng.js';

function fakeRenderer() {
  const cells = [];
  return { cells, clear() {}, present() {}, cell(col, row, glyph) { cells.push({ col, row, glyph }); } };
}
function rowTexts(cells) {
  const rows = new Map();
  for (const c of cells) {
    if (!rows.has(c.row)) rows.set(c.row, []);
    rows.get(c.row).push(c);
  }
  return [...rows.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, cs]) => cs.sort((a, b) => a.col - b.col).map((c) => c.glyph).join(''));
}
const tree = generateTree({ cols: 60, rows: 30, rand: seededFrom('Sam') });
const snow = createSnow(seededFrom('Sam'), 10, 60, 30);

test('banner phase spells the spaced name; greeting spells the sentence', () => {
  const banner = fakeRenderer();
  drawScene(banner, { phase: 'BANNER', t: 5, tree, snow, name: 'Sam', sender: '', bannerUsed: true, effect: 0 });
  const letters = banner.cells.filter((c) => ['S', 'a', 'm'].includes(c.glyph)).sort((a, b) => a.col - b.col);
  assert.deepEqual(letters.map((c) => c.glyph), ['S', 'a', 'm']);
  assert.equal(letters[1].col - letters[0].col, 2);
  assert.ok(rowTexts(banner.cells).some((line) => line.includes('S a m')));

  const greeting = fakeRenderer();
  drawScene(greeting, { phase: 'GREETING', t: 8, tree, snow, name: 'Sam', sender: 'Ada', bannerUsed: true, effect: 0 });
  const text = rowTexts(greeting.cells).join('\n');
  assert.ok(text.includes('Merry Christmas, Sam.'));
  assert.ok(text.includes('— from Ada'));
});

test('very long names never enter the banner', () => {
  const r = fakeRenderer();
  drawScene(r, { phase: 'BANNER', t: 5, tree, snow, name: 'a'.repeat(24), sender: '', bannerUsed: false, effect: 0 });
  assert.ok(!rowTexts(r.cells).join('\n').includes('a a a'));
});
```

Add text tests for wrapping and centring (long greeting wraps; `centre('hi', 6)` pads both sides).

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit`. Expected: FAIL.

- [ ] **Step 3: Implement `src/text.js` and `src/scene.js`**

`drawScene` clears, paints snow by layer brightness, draws tree cells (`PALETTE.tree`, highlighted every seeded third), ornaments only once the phase is `LIGHTS` or later (staggered by `t`), the star from `STAR` onward with an `effect` flare, then the banner (`BANNER` + `bannerUsed`) and greeting (`GREETING`/`IDLE`) using `wrapText`/`centre`. Text layout emits every cell **including spaces**, so a row can be reconstructed from the drawn cells. The greeting is `Merry Christmas, ${name}.` plus `senderLine(sender)` on the following line when non-empty.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: scene composition with banner and greeting"
```

---

### Task 10: App boot, name entry, show loop, audio seam

**Files:**
- Modify: `src/app.js`
- Create: `src/audio.js`, `tests/unit/audio.test.mjs`, `tests/e2e/flow.spec.mjs`

**Interfaces:**
- Produces: `AUDIO_ENABLED = false`, `createAudio(): { start(): void; stop(): void }` (no-ops in v1).
- Produces the debug API when the URL has `test`: `window.__card = { phase(): string; name(): string; sender(): string; bannerUsed(): boolean; submit(n: string): void; advance(seconds: number): void; ariaText(): string }`. Task 11 adds `effect()`, `frames()`, `isStatic()`, `restart()`, and `starPoint()`.
- Consumes: `computeGrid`, `seededFrom`, `normalizeName`, `fitBanner`, `parseSender`, `generateTree`, `createSnow`, `phaseAt`, `drawScene`, `createRenderer`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/audio.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_ENABLED, createAudio } from '../../src/audio.js';

test('audio seam is disabled and inert in v1', () => {
  assert.equal(AUDIO_ENABLED, false);
  const audio = createAudio();
  assert.doesNotThrow(() => { audio.start(); audio.stop(); });
});
```

```js
// tests/e2e/flow.spec.mjs
import { test, expect } from '@playwright/test';

test('typing a name plays through to a personalised greeting', async ({ page }) => {
  await page.goto('/?test=1');
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.evaluate(() => window.__card.advance(12));
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
});

test('long names fall back to greeting-only', async ({ page }) => {
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('a'.repeat(24)));
  expect(await page.evaluate(() => window.__card.bannerUsed())).toBe(false);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:unit` and `npm run test:e2e`. Expected: FAIL.

- [ ] **Step 3: Implement `src/audio.js` and `src/app.js`**

`app.js`: size the canvas from `computeGrid(innerWidth, innerHeight, devicePixelRatio)`; derive `sender` via `parseSender(location.search)`; on submit, `normalizeName`, seed `generateTree`/`createSnow`, set phase `DISSOLVE`, `showT = 0`; run a fixed-step loop (dt ≤ 1/30) via `requestAnimationFrame`, incrementing `showT`, calling `phaseAt` and `drawScene`; update `#a11y` with the greeting text; expose the `?test=1` API and `advance()` for deterministic stepping. Show `#name-form` only in `COLD_OPEN`/`NAME_ENTRY`; fade it out on submit.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:unit` and `npm run test:e2e`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: app boot, name entry, and animated show loop"
```

---

### Task 11: Idle interactions and reduced-motion poster

**Files:**
- Modify: `src/app.js`, `src/scene.js`
- Create: `tests/e2e/idle.spec.mjs`

**Interfaces:**
- Consumes the Task 10 debug API; adds `isStatic()`, `frames()`, `effect()`, `restart()`.
- Produces a static poster path: when `matchMedia('(prefers-reduced-motion: reduce)').matches` or `requestAnimationFrame` is unavailable, render one `GREETING` frame and skip the loop; `frames()` stays `0`.

- [ ] **Step 1: Write the failing tests**

```js
// tests/e2e/idle.spec.mjs
import { test, expect } from '@playwright/test';

test('R restarts name entry from idle', async ({ page }) => {
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  await page.keyboard.press('r');
  expect(await page.evaluate(() => window.__card.phase())).toBe('NAME_ENTRY');
});

test('tapping the star triggers the easter egg', async ({ page }) => {
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  const p = await page.evaluate(() => window.__card.starPoint());
  await page.mouse.click(p.x, p.y);
  expect(await page.evaluate(() => window.__card.effect())).toBeGreaterThan(0);
});

test('reduced motion renders a static poster with the greeting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
  expect(await page.evaluate(() => window.__card.frames())).toBe(0);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:e2e`. Expected: FAIL.

- [ ] **Step 3: Implement interactions**

Pointer down on the canvas sets a snow gust; a hit within one cell of `starPoint()` sets `effect = 1.5` seconds; `r`/`R` resets to `NAME_ENTRY` and refocuses the input. The reduced-motion branch draws a `GREETING` frame exactly once and never schedules `requestAnimationFrame`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:e2e`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests && git commit -m "feat: idle interactions, restart, and reduced-motion poster"
```

---

### Task 12: Share panel and sender attribution

**Files:**
- Modify: `src/app.js`, `index.html`, `css/card.css`
- Create: `tests/e2e/share.spec.mjs`

**Interfaces:**
- Consumes `senderLine`, `buildShareUrl`, `shareOrCopy`.
- Produces UI behaviour: `#pass-it-on` toggles `#share-panel`; `#share-button` builds the URL from `location.href` and `#share-name`, calls `shareOrCopy`, and writes `shared`/`link copied`/the URL into `#share-result`.
- Produces the closing attribution from `?from=` and the ARIA text.

- [ ] **Step 1: Write the failing tests**

```js
// tests/e2e/share.spec.mjs
import { test, expect } from '@playwright/test';

test('a sender in the link is attributed in the greeting', async ({ page }) => {
  await page.goto('/?test=1&from=Ada');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('— from Ada');
});

test('malformed sender is treated as anonymous', async ({ page }) => {
  await page.goto('/?test=1&from=%00%20');
  await page.evaluate(() => window.__card.submit('Sam'));
  expect(await page.evaluate(() => window.__card.sender())).toBe('');
});

test('sharing signs the link and uses the share sheet', async ({ page }) => {
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(navigator, 'share', {
      value: async (data) => { window.__shared.push(data.url); },
      configurable: true,
    });
  });
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  await page.click('#pass-it-on');
  await page.fill('#share-name', 'Ada');
  await page.click('#share-button');
  const url = await page.evaluate(() => window.__shared[0]);
  expect(url).toContain('from=Ada');
  await expect(page.locator('#share-result')).toHaveText(/shared/i);
});

test('without a share sheet it copies the link', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t) => { window.__copied.push(t); } },
      configurable: true,
    });
  });
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  await page.click('#pass-it-on');
  await page.click('#share-button');
  expect(await page.evaluate(() => window.__copied.length)).toBe(1);
  await expect(page.locator('#share-result')).toHaveText(/link copied/i);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test:e2e`. Expected: FAIL.

- [ ] **Step 3: Implement the share flow**

Wire `#pass-it-on` (shown only in `IDLE`), the panel, and `#share-button`. `buildShareUrl(location.href, normalizeSender(#share-name.value))`; blank shares anonymously. Show `#share-result` with `link copied` or `shared`, or render the URL as selectable text on `failed`. Attribution uses `senderLine(state.sender)` in both the scene and `#a11y`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:e2e`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add . && git commit -m "feat: pass-it-on share panel and sender attribution"
```

---

### Task 13: Link preview poster, favicon, and deploy notes

**Files:**
- Create: `scripts/make-og.mjs`, `og-image.png`, `favicon.svg`, `README.md`
- Modify: `src/app.js`, `index.html`

**Interfaces:**
- Produces a `?poster=1` render mode: a static 1200×630 composition with the tree and `Merry Christmas`, no input or share UI.
- Produces `npm run og` → writes `og-image.png` via Playwright screenshot at 1200×630.

- [ ] **Step 1: Write the failing test**

Add to `tests/e2e/share.spec.mjs` (or a new `preview.spec.mjs`):

```js
test('poster mode renders without interactive UI', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto('/?poster=1');
  await expect(page.locator('#card')).toBeVisible();
  await expect(page.locator('#name-input')).toBeHidden();
  await expect(page.locator('#pass-it-on')).toBeHidden();
  const meta = await page.getAttribute('meta[property="og:image"]', 'content');
  expect(meta).toContain('og-image.png');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test:e2e`. Expected: FAIL.

- [ ] **Step 3: Implement poster mode and the image script**

`app.js`: when `?poster=1`, skip input/share and draw a fixed `IDLE`-style frame with `name = 'friend'` suppressed — show only the tree, star, snow, and `Merry Christmas`. `scripts/make-og.mjs`: start `serve.mjs`, launch Chromium via Playwright with `channel: 'msedge'`, open `/?poster=1` at 1200×630, screenshot to `og-image.png`, exit. Add `"og": "node scripts/make-og.mjs"` to `package.json`. Create a simple tree `favicon.svg` and link it in `<head>`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test:e2e`, then `npm run og`; confirm `og-image.png` is 1200×630 (PNG header) and non-empty.

- [ ] **Step 5: Write `README.md` and commit**

Document: what it is, how to run locally (`npm install`, `npm run serve`), how to deploy (push the folder to GitHub Pages/Netlify/Vercel), how to test (`npm run test:unit`, `npm run test:e2e`), how the `?from=` link works, and how to regenerate `og-image.png`. Set `og:image` to the deployed absolute URL at publish time.

```bash
git add . && git commit -m "feat: link preview poster, favicon, and deploy docs"
```

---

## Self-Review Notes

- **Spec coverage:** every storyboard beat maps to Task 9's phase rendering and Task 10's clock; name entry (Task 10), typo guard (Task 11 restart), banner fallback (Tasks 3/9/10), sender attribution (Tasks 4/12), share fallbacks (Tasks 4/12), preview (Task 13), audio seam (Task 10), accessibility (Tasks 1/10/11/12), reduced motion (Task 11), safe-area (Tasks 1/12).
- **Type consistency:** `generateTree` returns `{ cells, ornaments, star }` used unchanged by `drawScene`; `Renderer` is the only render interface; `sender` is always the raw cleaned string, with `senderLine` owning display.
- **Known deviation from the spec's earlier wording:** the deliverable is a static folder of ES modules rather than one inlined HTML file; the spec was updated to match, and there is still no build step and nothing to install for visitors.
