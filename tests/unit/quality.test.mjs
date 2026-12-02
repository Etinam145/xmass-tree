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
