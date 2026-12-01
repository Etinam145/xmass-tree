import test from 'node:test';
import assert from 'node:assert/strict';
import { shareOrCopy } from '../../src/share.js';

const navWithShare = { share: async () => {}, clipboard: { writeText: async () => undefined } };
const navClipboardOnly = { clipboard: { writeText: async () => undefined } };
const navBroken = {
  share: async () => { throw new Error('no'); },
  clipboard: { writeText: async () => { throw new Error('no'); } },
};

test('prefers the share sheet, then clipboard, then fails', async () => {
  assert.equal(await shareOrCopy('/c', { nav: navWithShare }), 'shared');
  assert.equal(await shareOrCopy('/c', { nav: navClipboardOnly }), 'copied');
  assert.equal(await shareOrCopy('/c', { nav: navBroken }), 'failed');
});
