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
