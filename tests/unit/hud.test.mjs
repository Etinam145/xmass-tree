import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutHud } from '../../src/hud.js';

const hud = { cols: 48, rows: 30, cellWidth: 10, cellHeight: 18.18 };

test('banner letters are spaced and centred at mid-tree height', () => {
  const l = layoutHud({ name: 'Sam', sender: '', bannerUsed: true, bannerAlpha: 1, greetingAlpha: 0, hud });
  assert.equal(l.banner.text, 'S a m');
  assert.equal(l.banner.row, 17);
  assert.ok(l.banner.alpha > 0);
  assert.equal(l.greeting.length, 0);
});

test('greeting wraps and the sender follows', () => {
  const l = layoutHud({ name: 'Sam', sender: 'Ada', bannerUsed: false, bannerAlpha: 0, greetingAlpha: 1, hud });
  const text = l.greeting.map((line) => line.text).join(' ');
  assert.ok(text.includes('Merry Christmas, Sam.'));
  assert.ok(l.sender.text.includes('from Ada'));
  assert.ok(l.greeting.every((line) => line.row < hud.rows));
});

test('long names never produce a banner', () => {
  const l = layoutHud({ name: 'a'.repeat(24), sender: '', bannerUsed: false, bannerAlpha: 0, greetingAlpha: 1, hud });
  assert.equal(l.banner, null);
});
