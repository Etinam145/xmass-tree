import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSender, parseSender, buildShareUrl, senderLine } from '../../src/links.js';

test('normalizeSender trims, caps, and returns blank when empty', () => {
  assert.equal(normalizeSender('  Ada  '), 'Ada');
  assert.equal(normalizeSender('   '), '');
  assert.equal(normalizeSender('a'.repeat(50)), 'a'.repeat(24));
  assert.equal(normalizeSender('Jose\u0301'), 'José');
});

test('parses, decodes, and caps the sender', () => {
  assert.equal(parseSender('?from=Ada%20Lovelace'), 'Ada Lovelace');
  assert.equal(parseSender(''), '');
  assert.equal(parseSender('?from=%00%20'), '');
  assert.equal(parseSender('?from=' + 'a'.repeat(50)), 'a'.repeat(24));
});

test('share url sets, replaces, and drops from while keeping other params', () => {
  assert.equal(buildShareUrl('https://x.test/card/', 'Sam'), 'https://x.test/card/?from=Sam');
  assert.equal(buildShareUrl('https://x.test/card/?from=Ada&x=1', 'Sam'), 'https://x.test/card/?x=1&from=Sam');
  assert.equal(buildShareUrl('https://x.test/card/?from=Ada', ''), 'https://x.test/card/');
});

test('share url strips debug and poster modes', () => {
  assert.equal(
    buildShareUrl('https://x.test/card/?test=1&poster=1&from=Ada&x=1', 'Sam'),
    'https://x.test/card/?x=1&from=Sam',
  );
});

test('sender line only appears with a name', () => {
  assert.equal(senderLine('Sam'), '— from Sam');
  assert.equal(senderLine(''), '');
});
