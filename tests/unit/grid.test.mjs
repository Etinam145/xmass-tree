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

test('the canvas never exceeds the viewport', () => {
  for (const [width, height] of [
    [1920, 600],
    [2560, 1080],
    [844, 390],
    [360, 640],
    [1600, 450],
    [1920, 320],
  ]) {
    const g = computeGrid(width, height, 1);
    assert.ok(g.cols * g.cellWidth <= width + 1e-9, `${width}x${height} width overflow`);
    assert.ok(g.rows * g.cellHeight <= height + 1e-9, `${width}x${height} height overflow`);
  }
});
