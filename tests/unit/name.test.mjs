import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeName, spacedName, MAX_NAME_LENGTH } from '../../src/name.js';

test('trims, collapses, strips control chars, preserves case', () => {
  assert.equal(normalizeName('  Sam  '), 'Sam');
  assert.equal(normalizeName('Mary   Jane'), 'Mary Jane');
  assert.equal(normalizeName('A\u0000B\u001fC'), 'ABC');
});

test('empty or whitespace falls back to friend', () => {
  assert.equal(normalizeName('   '), 'friend');
  assert.equal(normalizeName(''), 'friend');
});

test('caps by code point, keeps emoji whole', () => {
  assert.equal(normalizeName('a'.repeat(30)), 'a'.repeat(MAX_NAME_LENGTH));
  assert.equal(normalizeName('😀'.repeat(30)), '😀'.repeat(MAX_NAME_LENGTH));
});

test('spacedName letter-spaces glyphs', () => {
  assert.equal(spacedName('Sam'), 'S a m');
});
