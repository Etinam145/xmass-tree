import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapText, centre, displayWidth } from '../../src/text.js';

test('wrapText keeps short text on one line and wraps long text', () => {
  assert.deepEqual(wrapText('Merry Christmas, Sam.', 40), ['Merry Christmas, Sam.']);
  const lines = wrapText('one two three four five six', 10);
  assert.ok(lines.length > 1);
  for (const line of lines) assert.ok(displayWidth(line) <= 10);
});

test('centre pads both sides to the width', () => {
  assert.equal(centre('hi', 6), '  hi  ');
  assert.equal(centre('toolong', 3), 'toolong');
});

test('centre counts display cells, not UTF-16 units', () => {
  assert.equal(centre('😀', 3), '😀 ');
  assert.equal(centre('😀😀', 4), '😀😀');
  assert.equal(centre('名', 3), '名 ');
  assert.equal(centre('名', 4), ' 名 ');
});

test('displayWidth counts wide glyphs as two cells', () => {
  assert.equal(displayWidth('ab'), 2);
  assert.equal(displayWidth('名'), 2);
  assert.equal(displayWidth('😀'), 2);
});
