import * as THREE from '../../vendor/three/three.module.js';
import { ATLAS_GLYPHS, atlasLayout } from '../glyphs.js';

const CELL_WIDTH = 64;
const CELL_HEIGHT = Math.round(CELL_WIDTH / 0.55);
const FONT_FAMILY = 'IBM Plex Mono';

export function atlasFontUrl() {
  return new URL('../../vendor/fonts/ibm-plex-mono-latin-500-normal.woff2', import.meta.url).href;
}

async function ensureFont(url) {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return false;
  try {
    const face = new FontFace(FONT_FAMILY, `url(${url})`);
    await face.load();
    document.fonts.add(face);
    return true;
  } catch {
    return false;
  }
}

export function buildAtlas(layout = atlasLayout(ATLAS_GLYPHS.length)) {
  const canvas = document.createElement('canvas');
  canvas.width = layout.cols * CELL_WIDTH;
  canvas.height = layout.rows * CELL_HEIGHT;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = `500 ${Math.round(CELL_HEIGHT * 0.8)}px "${FONT_FAMILY}", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';

  for (let i = 0; i < ATLAS_GLYPHS.length; i++) {
    const col = i % layout.cols;
    const row = Math.floor(i / layout.cols);
    ctx.fillText(
      ATLAS_GLYPHS[i],
      (col + 0.5) * CELL_WIDTH,
      (row + 0.5) * CELL_HEIGHT,
    );
  }

  // Threshold to a crisp 1-bit mask so nearest sampling stays clean.
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const on = data[i + 3] > 96;
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
    data[i + 3] = on ? 255 : 0;
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = true;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;

  return { texture, layout, canvas };
}

export async function loadAtlas(url = atlasFontUrl()) {
  await ensureFont(url);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  return buildAtlas();
}
