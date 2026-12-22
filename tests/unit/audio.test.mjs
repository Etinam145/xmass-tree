import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_ENABLED,
  AUDIO_SRC,
  AUDIO_CREDIT,
  AUDIO_MIX,
  createAudio,
} from '../../src/audio.js';

class FakeAudio {
  constructor() {
    this.preload = '';
    this.loop = false;
    this.src = '';
    this.currentTime = 0;
    this.paused = true;
    this.volume = 1;
    this.loads = 0;
    this.playCalls = 0;
    this.pauseCalls = 0;
    this.playResult = Promise.resolve();
    this.listeners = new Map();
  }

  getAttribute(name) {
    return name === 'src' && this.src ? this.src : null;
  }

  load() {
    this.loads += 1;
  }

  play() {
    this.playCalls += 1;
    if (this.playResult && this.playResult.rejected) {
      return this.playResult.promise;
    }
    this.paused = false;
    this.emit('play');
    return this.playResult;
  }

  pause() {
    this.pauseCalls += 1;
    this.paused = true;
    this.emit('pause');
  }

  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(handler);
  }

  emit(type) {
    for (const handler of this.listeners.get(type) ?? []) handler();
  }
}

const ZERO_MIX = {
  fadeInMs: 0,
  fadeOutMs: 0,
  resumeFadeMs: 0,
  tickMs: 5,
};

function makeAudio(element, mix = {}) {
  return createAudio({ element, mix: { ...ZERO_MIX, ...mix } });
}

async function waitFor(predicate, timeout = 800) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('condition not met in time');
}

test('audio is enabled, credits Vitorviolinist, and has a balanced mix', () => {
  assert.equal(AUDIO_ENABLED, true);
  assert.match(AUDIO_SRC, /^\.\/audio\/[^/]+\.mp3$/);
  assert.match(AUDIO_CREDIT, /Vitorviolinist/);
  assert.match(AUDIO_CREDIT, /Facebook/i);
  assert.ok(AUDIO_MIX.volume > 0.3 && AUDIO_MIX.volume < 0.9);
  assert.ok(AUDIO_MIX.fadeInMs >= 1500);
  assert.ok(AUDIO_MIX.resumeFadeMs > 0 && AUDIO_MIX.resumeFadeMs < AUDIO_MIX.fadeInMs);
});

test('preload prepares the track silently without starting playback', () => {
  const element = new FakeAudio();
  const audio = makeAudio(element);

  audio.preload();

  assert.equal(element.preload, 'auto');
  assert.equal(element.loop, true);
  assert.equal(element.src, AUDIO_SRC);
  assert.equal(element.loads, 1);
  assert.equal(element.playCalls, 0);
  assert.equal(element.volume, 0);
  assert.equal(audio.getState(), 'idle');
  assert.equal(audio.isActive(), false);
});

test('start plays from the beginning and reports playing', async () => {
  const element = new FakeAudio();
  const changes = [];
  const audio = createAudio({
    element,
    mix: ZERO_MIX,
    onChange: (state) => changes.push(state),
  });

  element.currentTime = 12;
  await audio.start();

  assert.equal(element.playCalls, 1);
  assert.equal(element.currentTime, 0);
  assert.equal(element.paused, false);
  assert.equal(element.volume, AUDIO_MIX.volume);
  assert.equal(audio.getState(), 'playing');
  assert.equal(audio.isActive(), true);
  assert.deepEqual(changes, ['playing']);
});

test('start fades in gently from silence to the listening level', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element, { fadeInMs: 70, tickMs: 5, volume: 0.62 });

  await audio.start();
  assert.ok(element.volume <= 0.05, `expected quiet start, got ${element.volume}`);
  assert.equal(audio.getState(), 'playing');

  await waitFor(() => Math.abs(element.volume - 0.62) < 0.02);
  assert.ok(element.volume <= 0.62);
  assert.ok(element.volume >= 0.6);
  audio.stop();
});

test('toggle pauses and resumes from the same spot', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element);
  await audio.start();
  element.currentTime = 7;

  await audio.toggle();
  assert.equal(element.pauseCalls, 1);
  assert.equal(element.paused, true);
  assert.equal(element.volume, 0);
  assert.equal(audio.getState(), 'paused');
  assert.equal(audio.isActive(), true);

  await audio.toggle();
  assert.equal(element.playCalls, 2);
  assert.equal(element.paused, false);
  assert.equal(element.volume, AUDIO_MIX.volume);
  assert.equal(audio.getState(), 'playing');
  assert.equal(element.currentTime, 7);
});

test('manual pause fades out before the element actually pauses', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element, { fadeOutMs: 60, tickMs: 5, volume: 0.62 });

  await audio.start();
  await audio.pause();

  assert.equal(audio.getState(), 'paused');
  assert.equal(element.paused, false);
  await waitFor(() => element.paused === true);
  assert.ok(element.volume <= 0.02, `expected faded out, got ${element.volume}`);
  assert.equal(audio.getState(), 'paused');
});

test('suspend pauses when the page is left and resumeIfSuspended restores it', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element);
  await audio.start();

  audio.suspend();
  assert.equal(audio.getState(), 'paused');
  assert.equal(audio.isActive(), true);
  assert.equal(audio.isSuspended(), true);
  assert.equal(element.paused, true);
  assert.equal(element.volume, 0);

  await audio.resumeIfSuspended();
  assert.equal(audio.getState(), 'playing');
  assert.equal(audio.isSuspended(), false);
  assert.equal(element.paused, false);
  assert.equal(element.volume, AUDIO_MIX.volume);
  assert.equal(element.playCalls, 2);
});

test('suspending finishes a pending fade-out pause immediately', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element, { fadeOutMs: 100, tickMs: 5, volume: 0.62 });
  await audio.start();
  await audio.pause();
  assert.equal(element.paused, false);

  audio.suspend();
  assert.equal(element.paused, true);
  assert.equal(element.volume, 0);
  assert.equal(audio.isSuspended(), false);
  assert.equal(audio.getState(), 'paused');
});

test('returning to the page never overrides a manual pause', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element);
  await audio.start();
  await audio.pause();

  audio.suspend();
  assert.equal(audio.isSuspended(), false);
  await audio.resumeIfSuspended();

  assert.equal(audio.getState(), 'paused');
  assert.equal(element.paused, true);
  assert.equal(element.playCalls, 1);
});

test('stop rewinds, hides the control, resets volume, and ignores late events', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element);
  await audio.start();
  element.currentTime = 9;

  audio.stop();

  assert.equal(element.paused, true);
  assert.equal(element.currentTime, 0);
  assert.equal(element.volume, 0);
  assert.equal(audio.getState(), 'idle');
  assert.equal(audio.isActive(), false);
  assert.equal(audio.isSuspended(), false);

  element.emit('play');
  assert.equal(audio.getState(), 'idle');
});

test('a blocked play leaves the control paused so a tap can retry', async () => {
  const element = new FakeAudio();
  const rejected = { rejected: true };
  rejected.promise = Promise.reject(new Error('NotAllowedError'));
  element.playResult = rejected;

  const audio = makeAudio(element);
  await audio.start();

  assert.equal(audio.getState(), 'paused');
  assert.equal(audio.isActive(), true);
  assert.equal(element.paused, true);

  element.playResult = Promise.resolve();
  await audio.toggle();
  assert.equal(audio.getState(), 'playing');
});

test('external pause and play events stay in sync after start', async () => {
  const element = new FakeAudio();
  const audio = makeAudio(element);
  await audio.start();

  element.paused = true;
  element.emit('pause');
  assert.equal(audio.getState(), 'paused');

  element.paused = false;
  element.emit('play');
  assert.equal(audio.getState(), 'playing');
});

test('audio without a browser element or Audio constructor is inert', async () => {
  const audio = createAudio();
  assert.doesNotThrow(() => audio.preload());
  await assert.doesNotReject(audio.start());
  await assert.doesNotReject(audio.toggle());
  assert.doesNotThrow(() => audio.suspend());
  await assert.doesNotReject(audio.resumeIfSuspended());
  assert.doesNotThrow(() => audio.stop());
  assert.equal(audio.getState(), 'idle');
});
