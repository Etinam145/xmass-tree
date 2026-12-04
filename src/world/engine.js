import * as THREE from '../../vendor/three/three.module.js';
import { computeSceneGrid } from '../grid.js';
import { tierSettings } from '../quality.js';
import { solveFraming } from '../camera.js';

export function createEngine({ canvas, quality = 'medium', dpr = 1 } = {}) {
  const settings = tierSettings(quality);
  const width = Math.max(1, canvas.clientWidth || 1);
  const height = Math.max(1, canvas.clientHeight || 1);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
  if (!renderer.capabilities.isWebGL2) {
    renderer.dispose();
    return null;
  }

  renderer.setPixelRatio(Math.min(dpr, settings.dprCap));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x05070d, 1);

  const grid = computeSceneGrid(width, height, {
    maxCols: settings.sceneCols,
    dpr,
  });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070d, 0.06);

  let framing = solveFraming({ width, height });
  const camera = new THREE.PerspectiveCamera(
    framing.fov,
    width / height,
    0.05,
    80,
  );
  camera.position.set(0, framing.lookY, framing.distance);
  camera.lookAt(0, framing.lookY, 0);

  let composer = null;
  let tier = quality;

  function render() {
    if (composer) composer.render(scene, camera);
    else renderer.render(scene, camera);
  }

  return {
    renderer,
    scene,
    camera,
    grid,
    width,
    height,
    get tier() {
      return tier;
    },
    get framing() {
      return framing;
    },
    attachComposer(next) {
      composer = next;
    },
    render,
    resize(nextWidth, nextHeight, nextDpr = dpr, nextGrid) {
      const w = Math.max(1, nextWidth);
      const h = Math.max(1, nextHeight);
      const settingsNow = tierSettings(tier);
      renderer.setPixelRatio(Math.min(nextDpr, settingsNow.dprCap));
      renderer.setSize(w, h, false);
      const next = nextGrid ?? computeSceneGrid(w, h, {
        maxCols: settingsNow.sceneCols,
        dpr: nextDpr,
      });
      Object.assign(grid, next);
      camera.aspect = w / h;
      framing = solveFraming({ width: w, height: h });
      camera.fov = framing.fov;
      camera.position.set(0, framing.lookY, framing.distance);
      camera.lookAt(0, framing.lookY, 0);
      camera.updateProjectionMatrix();
      return grid;
    },
    setTier(nextTier) {
      tier = nextTier;
      const settingsNow = tierSettings(tier);
      renderer.setPixelRatio(Math.min(dpr, settingsNow.dprCap));
    },
    sample() {
      render();
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      if (!w || !h) return { mean: 0, variance: 0 };
      const pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const stepX = Math.max(1, Math.floor(w / 64));
      const stepY = Math.max(1, Math.floor(h / 64));
      let n = 0;
      let sum = 0;
      let sumSq = 0;
      for (let y = 0; y < h; y += stepY) {
        for (let x = 0; x < w; x += stepX) {
          const i = (y * w + x) * 4;
          const l =
            pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722;
          sum += l;
          sumSq += l * l;
          n++;
        }
      }
      const mean = n ? sum / n : 0;
      return { mean, variance: n ? sumSq / n - mean * mean : 0 };
    },
    projectPoint(x, y, z) {
      const point = new THREE.Vector3(x, y, z).project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: rect.left + (point.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-point.y * 0.5 + 0.5) * rect.height,
      };
    },
    dispose() {
      if (composer) composer.dispose();
      renderer.dispose();
    },
  };
}
