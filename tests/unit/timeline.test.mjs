import test from 'node:test';
import assert from 'node:assert/strict';
import { phaseAt } from '../../src/timeline.js';

test('phase boundaries match the spec timeline', () => {
  const cases = [
    [0, 'DISSOLVE'],
    [0.39, 'DISSOLVE'],
    [0.4, 'BUILD'],
    [1.39, 'BUILD'],
    [1.4, 'LIGHTS'],
    [3.99, 'LIGHTS'],
    [4, 'STAR'],
    [5, 'BANNER'],
    [8, 'GREETING'],
    [10, 'IDLE'],
    [999, 'IDLE'],
  ];
  for (const [t, p] of cases) assert.equal(phaseAt(t), p, `t=${t}`);
});
