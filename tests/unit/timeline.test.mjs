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
  assert.equal(SHOW.passOnDelay, 10);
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
