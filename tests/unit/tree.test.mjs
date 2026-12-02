import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTree, MIN_ORNAMENT_DISTANCE } from '../../src/tree.js';
import { seededFrom } from '../../src/rng.js';

test('tree stays in bounds and is deterministic per seed', () => {
  const a = generateTree({ cols: 80, rows: 40, rand: seededFrom('Sam') });
  const b = generateTree({ cols: 80, rows: 40, rand: seededFrom('Sam') });
  assert.deepEqual([...a.cells], [...b.cells]);
  for (const i of a.cells) assert.ok(i >= 0 && i < 80 * 40);
  assert.ok(a.ornaments.length > 0);
  for (const o of a.ornaments) assert.ok(o.col >= 0 && o.col < 80 && o.row >= 0 && o.row < 40);
});

test('ornaments never overlap within the minimum distance', () => {
  const t = generateTree({ cols: 80, rows: 40, rand: seededFrom('Ada') });
  for (let i = 0; i < t.ornaments.length; i++) {
    for (let j = i + 1; j < t.ornaments.length; j++) {
      const a = t.ornaments[i];
      const b = t.ornaments[j];
      const d = Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
      assert.ok(d >= MIN_ORNAMENT_DISTANCE);
    }
  }
});

test('different names grow different trees', () => {
  const a = generateTree({ cols: 80, rows: 40, rand: seededFrom('Sam') });
  const b = generateTree({ cols: 80, rows: 40, rand: seededFrom('Ada') });
  assert.notDeepEqual(a.ornaments, b.ornaments);
});

test('tree leaves room for the greeting and footer below it', () => {
  for (const rows of [20, 21, 33, 40, 47]) {
    const t = generateTree({ cols: 80, rows, rand: seededFrom('Sam') });
    const maxRow = Math.max(...[...t.cells].map((i) => Math.floor(i / 80)));
    assert.ok(maxRow <= rows - 9, `rows=${rows} tree reached row ${maxRow}`);
  }
});
