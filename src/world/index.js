import * as THREE from '../../vendor/three/three.module.js';
import { createEngine } from './engine.js';
import { createSky } from './sky.js';
import { createAurora } from './aurora.js';
import { createMountains } from './mountains.js';
import { createTerrain } from './terrain.js';
import { createTree } from './tree.js';
import { createDecorations } from './decorations.js';
import { createPresents } from './presents.js';
import { createPlatform } from './platform.js';
import { createSnow } from './snow.js';
import { createMotes } from './motes.js';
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
  scene.add(aurora.mesh, mountains.group, terrain.mesh, terrain.sparkle, terrain.shadow);

  const snow = createSnow({ seed: 'merry-christmas', count: settings.snowCount });
  const motes = createMotes({ seed: 'merry-christmas', count: settings.moteCount });
  const pixelRatio = Math.min(dpr, settings.dprCap);
  snow.setPixelRatio(pixelRatio);
  motes.setPixelRatio(pixelRatio);
  scene.add(snow.points, motes.points);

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
  let actors = null;

  function buildActors(nextSeed) {
    if (actors) {
      scene.remove(actors.group);
      actors.tree.dispose();
      actors.decorations.dispose();
      actors.presents.dispose();
      actors.platform.dispose();
    }
    const tree = createTree({
      seed: nextSeed,
      count: settings.treePoints,
      pixelRatio,
    });
    const decorations = createDecorations({
      seed: nextSeed,
      count: 190,
      starY: tree.starY,
      pixelRatio,
    });
    const presents = createPresents({ seed: nextSeed, count: 7 });
    const platform = createPlatform();
    const group = new THREE.Group();
    group.add(platform.group, tree.group, decorations.group, presents.group);
    scene.add(group);
    actors = { group, tree, decorations, presents, platform };
    seed = nextSeed;
  }

  buildActors(seed);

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
      if (!nextSeed || nextSeed === seed) return;
      buildActors(nextSeed);
      actors.tree.update(showTime, tracks);
      actors.decorations.update(showTime, tracks);
      actors.presents.update(showTime, tracks);
      actors.platform.update(showTime, tracks);
    },
    update(nextTime, nextTracks, options = {}) {
      showTime = nextTime;
      tracks = nextTracks ?? tracksAt(nextTime);
      clock = options.clock ?? clock;
      effect = options.effect ?? 0;
      sky.update(clock);
      aurora.update(clock, 0.5 + 0.35 * (tracks.settle ?? 0));
      composer.setBloomStrength(0.4 + 0.35 * (tracks.settle ?? 0) + 0.2 * effect);
      snow.update(showTime, effect);
      motes.update(showTime, tracks, effect);
      if (actors) {
        actors.platform.update(showTime, tracks);
        actors.tree.update(showTime, tracks);
        actors.decorations.update(showTime, tracks, effect);
        actors.presents.update(showTime, tracks);
      }
    },
    render() {
      engine.render();
    },
    resize(nextWidth, nextHeight, nextDpr, grid, hudGrid) {
      engine.resize(nextWidth, nextHeight, nextDpr, grid);
      composer.resize(engine.grid, tierSettings(engine.tier).bloom);
    },
    setQuality(nextTier) {
      const nextSettings = tierSettings(nextTier);
      engine.setTier(nextTier);
      composer.resize(engine.grid, nextSettings.bloom);
      snow.setCount(nextSettings.snowCount);
      motes.setCount(nextSettings.moteCount);
      const nextPixelRatio = Math.min(dpr, nextSettings.dprCap);
      snow.setPixelRatio(nextPixelRatio);
      motes.setPixelRatio(nextPixelRatio);
    },
    setFocus() {},
    setEasterEgg(msLeft) {
      effect = Math.max(0, msLeft / 1000);
    },
    starScreenPoint() {
      return engine.projectPoint(0, 1.05, 0);
    },
    sample() {
      return engine.sample();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (actors) {
        actors.tree.dispose();
        actors.decorations.dispose();
        actors.presents.dispose();
        actors.platform.dispose();
      }
      sky.dispose();
      aurora.dispose();
      mountains.dispose();
      terrain.dispose();
      snow.dispose();
      motes.dispose();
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
