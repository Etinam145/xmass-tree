import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeName, spacedName, fitBanner, MAX_NAME_LENGTH } from '../../src/name.js';

test('trims, collapses, strips control chars, preserves case', () => {
  assert.equal(normalizeName('  Sam  '), 'Sam');
  assert.equal(normalizeName('Mary   Jane'), 'Mary Jane');
  assert.equal(normalizeName('A\u0000B\u001fC'), 'ABC');
  assert.equal(normalizeName('Jose\u0301'), 'José');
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

test('banner fits short names and rejects wide ones', () => {
  assert.equal(fitBanner('Sam', 40), true);
  assert.equal(fitBanner('a'.repeat(24), 40), false);
  assert.equal(fitBanner('😀😀😀', 40), false);
  assert.equal(fitBanner('Jose\u0301', 40), false);
  assert.equal(fitBanner('名字名字', 40), false);
});
