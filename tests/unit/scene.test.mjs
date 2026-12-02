import test from 'node:test';
import assert from 'node:assert/strict';
import { drawScene } from '../../src/scene.js';
import { generateTree } from '../../src/tree.js';
import { createSnow } from '../../src/snow.js';
import { seededFrom } from '../../src/rng.js';

function fakeRenderer() {
  const cells = [];
  return {
    cols: 60,
    rows: 30,
    cells,
    clear() {},
    present() {},
    cell(col, row, glyph) { cells.push({ col, row, glyph }); },
  };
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
  drawScene(banner, {
    phase: 'BANNER', t: 5, tree, snow: [], name: 'Sam', sender: '', bannerUsed: true, effect: 0,
  });
  const letters = banner.cells
    .filter((c) => ['S', 'a', 'm'].includes(c.glyph))
    .sort((a, b) => a.col - b.col);
  assert.deepEqual(letters.map((c) => c.glyph), ['S', 'a', 'm']);
  assert.equal(letters[1].col - letters[0].col, 2);
  assert.ok(rowTexts(banner.cells).some((line) => line.includes('S a m')));

  const greeting = fakeRenderer();
  drawScene(greeting, {
    phase: 'GREETING', t: 8, tree, snow: [], name: 'Sam', sender: 'Ada', bannerUsed: true, effect: 0,
  });
  const text = rowTexts(greeting.cells).join('\n');
  assert.ok(text.includes('Merry Christmas, Sam.'));
  assert.ok(text.includes('— from Ada'));
});

test('very long names never enter the banner', () => {
  const r = fakeRenderer();
  drawScene(r, {
    phase: 'BANNER', t: 5, tree, snow: [], name: 'a'.repeat(24), sender: '', bannerUsed: false, effect: 0,
  });
  assert.ok(!rowTexts(r.cells).join('\n').includes('a a a'));
});

test('poster greeting omits the name when none is given', () => {
  const r = fakeRenderer();
  drawScene(r, {
    phase: 'GREETING', t: 8, tree, snow: [], name: '', sender: '', bannerUsed: false, effect: 0,
  });
  const text = rowTexts(r.cells).join('\n');
  assert.ok(text.includes('Merry Christmas.'));
  assert.ok(!text.includes('Merry Christmas,'));
});

test('emoji in a greeting are drawn whole, never split into surrogates', () => {
  const r = fakeRenderer();
  drawScene(r, {
    phase: 'GREETING', t: 8, tree, snow: [], name: 'Sam 😀', sender: 'Ada 🎄', bannerUsed: false, effect: 0,
  });
  for (const cell of r.cells) {
    assert.ok(!/^[\uD800-\uDFFF]$/.test(cell.glyph), `split surrogate ${cell.glyph}`);
    assert.notEqual(cell.glyph, '\uFFFD');
  }
  const text = r.cells.map((c) => c.glyph).join('');
  assert.ok(text.includes('😀'));
  assert.ok(text.includes('🎄'));
});

test('wide glyphs occupy two cells and never share the second cell', () => {
  const r = fakeRenderer();
  drawScene(r, {
    phase: 'GREETING', t: 8, tree, snow: [], name: '名字', sender: '', bannerUsed: false, effect: 0,
  });
  const first = r.cells.find((c) => c.glyph === '名');
  assert.ok(first, 'CJK glyph was not drawn');
  const clash = r.cells.some((c) => c.row === first.row && c.col === first.col + 1);
  assert.equal(clash, false);
  const second = r.cells.find((c) => c.glyph === '字');
  assert.ok(second);
  assert.equal(second.col, first.col + 2);
});
