import * as THREE from '../../vendor/three/three.module.js';
import { seededFrom } from '../rng.js';
import { SNOW_BLUE } from '../palette.js';

const CAPACITY = 1400;
const FALL_HEIGHT = 4.6;
const TAU = Math.PI * 2;

const VERTEX = /* glsl */ `
attribute float aPhase;
attribute float aLayer;
attribute float aSize;
uniform float uTime;
uniform float uEffect;
uniform float uPixelRatio;
varying float vAlpha;
void main() {
  float speed = (0.16 + aLayer * 0.12) * (1.0 + uEffect * 1.8);
  float y = mod(position.y - uTime * speed, 4.6);
  float wind = sin(uTime * 0.55 + aPhase + position.y * 0.9) * (0.12 + aLayer * 0.1);
  vec3 p = vec3(position.x + wind, y - 0.5, position.z);
  vAlpha = 0.28 + 0.32 * (1.0 - aLayer * 0.5) + 0.35 * uEffect;
  gl_PointSize = max(1.0, aSize * uPixelRatio * (1.4 + uEffect * 0.6));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 1.6) * vAlpha;
  gl_FragColor = vec4(uColor, a);
}
`;

export function createSnow({ seed = 'merry-christmas', count = 600 } = {}) {
  const rand = seededFrom(`${seed}:snow`);
  const positions = new Float32Array(CAPACITY * 3);
  const phases = new Float32Array(CAPACITY);
  const layers = new Float32Array(CAPACITY);
  const sizes = new Float32Array(CAPACITY);

  for (let i = 0; i < CAPACITY; i++) {
    const layer = i % 3;
    positions[i * 3] = (rand() - 0.5) * 7.4;
    positions[i * 3 + 1] = rand() * FALL_HEIGHT;
    positions[i * 3 + 2] = -3.0 + rand() * 4.6;
    phases[i] = rand() * TAU;
    layers[i] = layer / 2;
    sizes[i] = 0.7 + layer * 0.32 + rand() * 0.45;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setDrawRange(0, Math.max(1, Math.min(CAPACITY, Math.floor(count))));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEffect: { value: 0 },
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Vector3(...SNOW_BLUE) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.name = 'snow';

  return {
    points,
    update(time = 0, effect = 0) {
      material.uniforms.uTime.value = time;
      material.uniforms.uEffect.value = effect;
    },
    setPixelRatio(value) {
      material.uniforms.uPixelRatio.value = value;
    },
    setCount(next) {
      const n = Math.max(1, Math.min(CAPACITY, Math.floor(next)));
      geometry.setDrawRange(0, n);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
