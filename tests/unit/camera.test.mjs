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
