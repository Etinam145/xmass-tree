import * as THREE from '../../vendor/three/three.module.js';
import { seededFrom } from '../rng.js';

const CAPACITY = 340;
const RISE_HEIGHT = 1.7;
const TAU = Math.PI * 2;

const VERTEX = /* glsl */ `
attribute float aPhase;
attribute float aKind;
attribute float aSize;
uniform float uTime;
uniform float uEffect;
uniform float uPixelRatio;
uniform float uAmbient;
uniform float uStream;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float speed = mix(0.05, 0.34, aKind) * (1.0 + uEffect);
  float y = mod(position.y + uTime * speed, 1.7);
  float swirl = (0.04 + aKind * 0.2) * sin(uTime * 0.8 + aPhase);
  vec3 p = vec3(
    position.x + swirl,
    y,
    position.z + cos(uTime * 0.6 + aPhase) * 0.05
  );
  float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aPhase);
  float alpha = mix(uAmbient, uStream, aKind) * twinkle;
  vColor = mix(vec3(1.0, 0.76, 0.32), vec3(0.42, 0.94, 0.62), aKind);
  vAlpha = alpha;
  gl_PointSize = max(1.0, aSize * uPixelRatio * 1.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 1.5) * vAlpha;
  gl_FragColor = vec4(vColor, a);
}
`;

export function createMotes({ seed = 'merry-christmas', count = 150 } = {}) {
  const rand = seededFrom(`${seed}:motes`);
  const positions = new Float32Array(CAPACITY * 3);
  const phases = new Float32Array(CAPACITY);
  const kinds = new Float32Array(CAPACITY);
  const sizes = new Float32Array(CAPACITY);

  for (let i = 0; i < CAPACITY; i++) {
    const stream = i % 3 === 0;
    const radius = stream ? 0.18 + rand() * 0.42 : 0.28 + rand() * 0.46;
    const angle = rand() * TAU;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = rand() * RISE_HEIGHT;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    phases[i] = rand() * TAU;
    kinds[i] = stream ? 1 : 0;
    sizes[i] = stream ? 1.2 + rand() * 0.8 : 0.8 + rand() * 0.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setDrawRange(0, Math.max(1, Math.min(CAPACITY, Math.floor(count))));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uEffect: { value: 0 },
      uPixelRatio: { value: 1 },
      uAmbient: { value: 0.12 },
      uStream: { value: 0 },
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
  points.name = 'motes';

  return {
    points,
    update(time, tracks, effect = 0) {
      const settle = tracks.settle ?? 0;
      const ghost = tracks.ghost ?? 0;
      const build = tracks.build ?? 0;
      material.uniforms.uTime.value = time;
      material.uniforms.uEffect.value = effect;
      material.uniforms.uAmbient.value = 0.12 + 0.42 * settle;
      material.uniforms.uStream.value =
        Math.max(ghost, build) * (1 - settle) * (0.7 + 0.3 * effect);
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
