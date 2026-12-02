import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('three and the font are vendored with licences', () => {
  assert.ok(existsSync('vendor/three/three.module.js'));
  assert.ok(existsSync('vendor/three/three.core.js'));
  assert.ok(existsSync('vendor/three/LICENSE'));
  assert.ok(existsSync('vendor/fonts/ibm-plex-mono-latin-500-normal.woff2'));
  assert.ok(existsSync('vendor/fonts/OFL.txt'));
  const three = readFileSync('vendor/three/three.module.js', 'utf8');
  assert.ok(three.length > 100000);
  assert.ok(/MIT|The MIT License/i.test(readFileSync('vendor/three/LICENSE', 'utf8')));
  assert.ok(/OFL|SIL Open Font License/i.test(readFileSync('vendor/fonts/OFL.txt', 'utf8')));
});
