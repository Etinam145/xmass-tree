import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer, PALETTE } from '../../src/renderer.js';

function stubCanvas() {
  const calls = [];
  const ctx = {
    setTransform: (...a) => calls.push(['setTransform', ...a]),
    clearRect: (...a) => calls.push(['clearRect', ...a]),
    fillText: (...a) => calls.push(['fillText', ...a]),
    save() {},
    restore() {},
    fillRect() {},
    beginPath() {},
    arc() {},
    fill() {},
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
