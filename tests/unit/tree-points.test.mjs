import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTreePoints, generateBranches, generateBulbs, generatePresents } from '../../src/world/tree-points.js';

const seed = 'Sam';
const tree = generateTreePoints({ seed, count: 2000 });

test('tree points are deterministic, in bounds, and denser at the base', () => {
  assert.equal(tree.positions.length, 6000);
  assert.equal(tree.sizes.length, 2000);
  assert.equal(tree.starY, 1.03);
  for (let i = 0; i < tree.positions.length; i += 3) {
    const x = tree.positions[i], y = tree.positions[i + 1], z = tree.positions[i + 2];
    assert.ok(y >= -0.01 && y <= 1.01);
    assert.ok(Math.hypot(x, z) <= 0.315);
  }
  const again = generateTreePoints({ seed, count: 2000 });
  assert.deepEqual(Array.from(tree.positions.slice(0, 15)), Array.from(again.positions.slice(0, 15)));
  const other = generateTreePoints({ seed: 'Ada', count: 2000 });
  assert.notDeepEqual(Array.from(tree.positions.slice(0, 15)), Array.from(other.positions.slice(0, 15)));
  const avg = (y0) => {
    let sum = 0, n = 0;
    for (let i = 0; i < tree.positions.length; i += 3) {
      const y = tree.positions[i + 1];
      if (y >= y0 && y < y0 + 0.1) { sum += Math.hypot(tree.positions[i], tree.positions[i + 2]); n++; }
    }
    return n ? sum / n : 0;
  };
  assert.ok(avg(0.1) > avg(0.9));
});

test('branches and bulbs sit on the tree silhouette', () => {
  const branches = generateBranches({ seed, tiers: tree.tiers });
  assert.ok(branches.positions.length >= tree.tiers.length * 6);
  const bulbs = generateBulbs({ seed, count: 120 });
  assert.equal(bulbs.positions.length, 360);
  assert.equal(bulbs.phases.length, 120);
  for (let i = 0; i < bulbs.positions.length; i += 3) {
    assert.ok(bulbs.positions[i + 1] >= 0 && bulbs.positions[i + 1] <= 1.01);
    assert.ok(Math.hypot(bulbs.positions[i], bulbs.positions[i + 2]) <= 0.33);
  }
  for (const phase of bulbs.phases) assert.ok(phase >= 0 && phase <= Math.PI * 2);
});

test('presents ring the base without covering the trunk', () => {
  const presents = generatePresents({ seed, count: 8 });
  assert.ok(presents.length >= 7 && presents.length <= 9);
  for (const p of presents) {
    const [x, , z] = p.position;
    const r = Math.hypot(x, z);
    assert.ok(r >= 0.18 && r <= 0.8);
    assert.ok(p.size.every((v) => v > 0));
    assert.equal(p.ribbon.length, 3);
  }
  assert.deepEqual(generatePresents({ seed, count: 8 }), presents);
});
