import test from 'node:test';
import assert from 'node:assert/strict';
import { hashString, mulberry32, seededFrom } from '../../src/rng.js';

test('hash is stable and 32-bit', () => {
  assert.equal(hashString('Sam'), hashString('Sam'));
  assert.notEqual(hashString('Sam'), hashString('Ada'));
  assert.ok(hashString('Sam') <= 0xffffffff);
});

test('mulberry32 is deterministic and in range', () => {
  const a = mulberry32(123);
  const b = mulberry32(123);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test('seededFrom is name-stable', () => {
  assert.equal(seededFrom('Sam')(), seededFrom('Sam')());
});
