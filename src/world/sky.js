import * as THREE from '../../vendor/three/three.module.js';
import { seededFrom } from '../rng.js';
import { SKY_TOP, SKY_HORIZON, STAR, GOLD } from '../palette.js';

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
varying vec3 vDir;
void main() {
  float h = smoothstep(-0.4, 0.62, vDir.y);
  vec3 col = mix(uHorizon, uTop, h);
  float band = exp(-pow((vDir.y - 0.015) * 6.5, 2.0));
  col += vec3(0.035, 0.07, 0.14) * band;
  float dust = fract(sin(dot(vDir.xy * 140.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += smoothstep(0.996, 1.0, dust) * 0.06 * vec3(0.7, 0.82, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

const STAR_VERTEX = /* glsl */ `
attribute float aPhase;
attribute float aSize;
attribute vec3 aColor;
uniform float uTime;
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vColor = aColor;
  vTwinkle = 0.62 + 0.38 * sin(uTime * 1.35 + aPhase);
  gl_PointSize = aSize * (0.9 + 0.2 * vTwinkle);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const STAR_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 1.7);
  gl_FragColor = vec4(vColor * vTwinkle, a);
}
`;

export function createSky(scene, { seed = 'merry-christmas', count = 900 } = {}) {
  const rand = seededFrom(`${seed}:sky`);
  const group = new THREE.Group();
  group.name = 'sky';

  const domeGeometry = new THREE.SphereGeometry(40, 32, 20);
  const domeMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Vector3(...SKY_TOP) },
      uHorizon: { value: new THREE.Vector3(...SKY_HORIZON) },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(domeGeometry, domeMaterial);
  dome.frustumCulled = false;
  group.add(dome);

  const n = Math.max(64, Math.floor(count));
  const positions = new Float32Array((n + 6) * 3);
  const colors = new Float32Array((n + 6) * 3);
  const sizes = new Float32Array(n + 6);
  const phases = new Float32Array(n + 6);

  for (let i = 0; i < n; i++) {
    positions[i * 3] = (rand() - 0.5) * 26;
    positions[i * 3 + 1] = -2 + rand() * 14;
    positions[i * 3 + 2] = -22 + rand() * 17;
    const tint = 0.72 + rand() * 0.28;
    colors[i * 3] = STAR[0] * tint;
    colors[i * 3 + 1] = STAR[1] * tint;
    colors[i * 3 + 2] = STAR[2] * tint;
    sizes[i] = 1.1 + rand() * 2.4;
    phases[i] = rand() * Math.PI * 2;
  }

  // One soft moon and a few brighter flares.
  const moon = n;
  positions[moon * 3] = -3.1;
  positions[moon * 3 + 1] = 3.4;
  positions[moon * 3 + 2] = -13;
  colors.set([0.62, 0.7, 0.88], moon * 3);
  sizes[moon] = 30;
  phases[moon] = 0;

  for (let i = 1; i <= 5; i++) {
    const index = moon + i;
    positions[index * 3] = (rand() - 0.5) * 12;
    positions[index * 3 + 1] = 1.5 + rand() * 5;
    positions[index * 3 + 2] = -18 + rand() * 8;
    const tint = i % 2 === 0 ? GOLD : STAR;
    colors[index * 3] = tint[0];
    colors[index * 3 + 1] = tint[1];
    colors[index * 3 + 2] = tint[2];
    sizes[index] = 5 + rand() * 4;
    phases[index] = rand() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const stars = new THREE.Points(geometry, material);
  stars.frustumCulled = false;
  group.add(stars);
  scene.add(group);

  return {
    group,
    update(time = 0) {
      material.uniforms.uTime.value = time;
    },
    dispose() {
      scene.remove(group);
      domeGeometry.dispose();
      domeMaterial.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
