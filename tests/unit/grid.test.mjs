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
