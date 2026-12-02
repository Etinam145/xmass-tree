import { createEngine } from './engine.js';
import { createSky } from './sky.js';
import { loadAtlas } from '../render/atlas.js';
import { createAsciiPass } from '../render/ascii-pass.js';
import { tracksAt } from '../timeline.js';
import { tierSettings, selectTier } from '../quality.js';

export async function createWorld({
  canvas,
  hudCanvas = null,
  quality = null,
  reducedMotion = false,
  testMode = false,
} = {}) {
  const width = Math.max(1, canvas?.clientWidth || window.innerWidth);
  const height = Math.max(1, canvas?.clientHeight || window.innerHeight);
  const dpr = window.devicePixelRatio || 1;
  const tier =
    quality ??
    selectTier({
      width,
      height,
      dpr,
      hardwareConcurrency: navigator.hardwareConcurrency || 8,
      deviceMemory: navigator.deviceMemory || 8,
      webgl2: true,
    });
  const settings = tierSettings(tier);

  const engine = createEngine({ canvas, quality: tier, dpr });
  if (!engine) throw new Error('WebGL2 unavailable');

  const atlas = await loadAtlas();
  const composer = createAsciiPass({
    renderer: engine.renderer,
    atlas,
    grid: engine.grid,
    bloom: settings.bloom,
  });
  engine.attachComposer(composer);

  const sky = createSky(engine.scene, { seed: 'merry-christmas' });

  let showTime = 0;
  let tracks = tracksAt(0);
  let clock = 0;
  let effect = 0;
  let seed = 'merry-christmas';
  let disposed = false;

  const world = {
    ready: null,
    engine,
    composer,
    sky,
    get tier() {
      return engine.tier;
    },
    get grid() {
      return engine.grid;
    },
    setSeed(nextSeed) {
      // The sky is intentionally seed-stable; later modules use this for the tree.
      if (nextSeed) seed = nextSeed;
    },
    update(nextTime, nextTracks, options = {}) {
      showTime = nextTime;
      tracks = nextTracks ?? tracksAt(nextTime);
      clock = options.clock ?? clock;
      effect = options.effect ?? 0;
      sky.update(clock);
    },
    render() {
      engine.render();
    },
    resize(nextWidth, nextHeight, nextDpr, grid, hudGrid) {
      engine.resize(nextWidth, nextHeight, nextDpr, grid);
      composer.resize(engine.grid, settings.bloom);
    },
    setQuality(nextTier) {
      const nextSettings = tierSettings(nextTier);
      engine.setTier(nextTier);
      composer.resize(engine.grid, nextSettings.bloom);
    },
    setFocus() {},
    setEasterEgg(msLeft) {
      effect = Math.max(0, msLeft / 1000);
    },
    starScreenPoint() {
      return engine.starScreenPoint();
    },
    sample() {
      return engine.sample();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      sky.dispose();
      composer.dispose();
      engine.dispose();
    },
  };

  world.update(0, tracksAt(0), { clock: 0 });
  if (reducedMotion) {
    world.update(18, tracksAt(18), { clock: 0 });
  }
  world.render();

  world.ready = Promise.resolve(true);
  return world;
}

export { tracksAt };
