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
  assert.ok(
    flakes.filter((f) => f.layer === 0)[0].speed > flakes.filter((f) => f.layer === 2)[0].speed,
  );
});

test('snow falls and wraps at the bottom', () => {
  const f = [{ x: 1, y: 39.9, speed: 5, layer: 0, phase: 0 }];
  stepSnow(f, 1, 80, 40);
  assert.ok(f[0].y < 40);
});
