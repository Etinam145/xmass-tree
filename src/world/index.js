import * as THREE from '../../vendor/three/three.module.js';
import { createEngine } from './engine.js';
import { createSky } from './sky.js';
import { createAurora } from './aurora.js';
import { createMountains } from './mountains.js';
import { createTerrain } from './terrain.js';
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

  const scene = engine.scene;
  scene.fog = new THREE.FogExp2(0x05070d, 0.022);

  const sky = createSky(scene, { seed: 'merry-christmas' });
  const aurora = createAurora({ seed: 'merry-christmas' });
  const mountains = createMountains({ seed: 'merry-christmas' });
  const terrain = createTerrain({ seed: 'merry-christmas' });
  scene.add(aurora.mesh, mountains.group, terrain.mesh, terrain.sparkle);

  const hemi = new THREE.HemisphereLight(0x35507a, 0x090d18, 1.0);
  const moonLight = new THREE.DirectionalLight(0xaec8ff, 1.2);
  moonLight.position.set(-6, 9, 5);
  const fill = new THREE.DirectionalLight(0x24416b, 0.35);
  fill.position.set(5, 3, -8);
  scene.add(hemi, moonLight, fill);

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
      aurora.update(clock, 0.5 + 0.35 * (tracks.settle ?? 0));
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
      aurora.dispose();
      mountains.dispose();
      terrain.dispose();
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
