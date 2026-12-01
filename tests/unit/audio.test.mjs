import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_ENABLED, createAudio } from '../../src/audio.js';

test('audio seam is disabled and inert in v1', () => {
  assert.equal(AUDIO_ENABLED, false);
  const audio = createAudio();
  assert.doesNotThrow(() => {
    audio.start();
    audio.stop();
  });
});
