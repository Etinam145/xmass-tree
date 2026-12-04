import * as THREE from '../../vendor/three/three.module.js';
import { seededFrom } from '../rng.js';

function ridgeHeights(rand, segments, octave) {
  const raw = new Float32Array(segments + 1);
  for (let i = 0; i <= segments; i++) raw[i] = rand();
  for (let pass = 0; pass < 2; pass++) {
    const copy = raw.slice();
    for (let i = 1; i < segments; i++) {
      raw[i] = (copy[i - 1] + copy[i] * 2 + copy[i + 1]) / 4;
    }
  }
  const shaped = new Float32Array(segments + 1);
  for (let i = 0; i <= segments; i++) {
    const macro = 0.55 + 0.45 * Math.sin((i / segments) * Math.PI * octave + 0.7);
    shaped[i] = raw[i] * macro;
  }
  return shaped;
}

export function createMountains({ seed = 'merry-christmas' } = {}) {
  const rand = seededFrom(`${seed}:mountains`);
  const group = new THREE.Group();
  group.name = 'mountains';
  const disposables = [];

  const layers = [
    { z: -46, height: 7.2, width: 120, segments: 96, dark: [0.03, 0.05, 0.11], top: [0.12, 0.17, 0.3], octave: 1.5 },
    { z: -36, height: 4.8, width: 104, segments: 84, dark: [0.06, 0.1, 0.19], top: [0.24, 0.32, 0.46], octave: 2.1 },
    { z: -26, height: 1.5, width: 92, segments: 72, dark: [0.18, 0.24, 0.36], top: [0.62, 0.7, 0.84], octave: 2.9 },
  ];

  for (const layer of layers) {
    const heights = ridgeHeights(rand, layer.segments, layer.octave);
    const vertexCount = layer.segments * 6;
    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);

    const dark = layer.dark;
    const top = layer.top;

    let cursor = 0;
    const half = layer.width / 2;
    const step = layer.width / layer.segments;

    for (let i = 0; i < layer.segments; i++) {
      const x0 = -half + i * step;
      const x1 = x0 + step;
      const h0 = layer.height * (0.18 + 0.82 * heights[i]);
      const h1 = layer.height * (0.18 + 0.82 * heights[i + 1]);
      const z0 = layer.z + (rand() - 0.5) * 1.2;
      const z1 = layer.z + (rand() - 0.5) * 1.2;

      const verts = [
        [x0, -3, z0],
        [x1, -3, z1],
        [x1, h1, z1],
        [x0, -3, z0],
        [x1, h1, z1],
        [x0, h0, z0],
      ];
      const cols = [dark, dark, top, dark, top, top];

      for (let v = 0; v < 6; v++) {
        positions[cursor * 3] = verts[v][0];
        positions[cursor * 3 + 1] = verts[v][1];
        positions[cursor * 3 + 2] = verts[v][2];
        colors[cursor * 3] = cols[v][0];
        colors[cursor * 3 + 1] = cols[v][1];
        colors[cursor * 3 + 2] = cols[v][2];
        cursor++;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      fog: true,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    group.add(mesh);
    disposables.push(geometry, material);
  }

  return {
    group,
    dispose() {
      for (const item of disposables) item.dispose();
    },
  };
}
