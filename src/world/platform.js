import * as THREE from '../../vendor/three/three.module.js';
import { GOLD } from '../palette.js';

const TAU = Math.PI * 2;
const RING_SEGMENTS = 96;
const OUTER_SEGMENTS = 84;
const SPOKE_COUNT = 12;
const RUNE_COUNT = 16;
const PARTICLE_COUNT = 64;

const GLOW_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GLOW_FRAGMENT = /* glsl */ `
uniform float uOpacity;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 2.4);
  gl_FragColor = vec4(uColor * glow * 1.4, glow * uOpacity);
}
`;

function ringGeometry(radius, segments) {
  const positions = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * TAU;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);
  return geometry;
}

function spokeGeometry(inner, outer) {
  const positions = new Float32Array(SPOKE_COUNT * 6);
  for (let i = 0; i < SPOKE_COUNT; i++) {
    const angle = (i / SPOKE_COUNT) * TAU;
    positions[i * 6] = Math.cos(angle) * inner;
    positions[i * 6 + 1] = 0.005;
    positions[i * 6 + 2] = Math.sin(angle) * inner;
    positions[i * 6 + 3] = Math.cos(angle) * outer;
    positions[i * 6 + 4] = 0.005;
    positions[i * 6 + 5] = Math.sin(angle) * outer;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);
  return geometry;
}

export function createPlatform() {
  const group = new THREE.Group();
  group.name = 'platform';
  group.position.y = 0.01;

  const gold = new THREE.Color(...GOLD);

  const lineMaterial = new THREE.LineBasicMaterial({
    color: gold,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const spokeMaterial = new THREE.LineBasicMaterial({
    color: gold,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  const innerGeometry = ringGeometry(0.36, RING_SEGMENTS);
  const inner = new THREE.Line(innerGeometry, lineMaterial);
  inner.position.y = 0.008;
  group.add(inner);

  const outerGeometry = ringGeometry(0.47, OUTER_SEGMENTS);
  const outer = new THREE.Line(outerGeometry, lineMaterial);
  outer.position.y = 0.006;
  group.add(outer);

  const spokesGeometry = spokeGeometry(0.2, 0.47);
  const spokes = new THREE.LineSegments(spokesGeometry, spokeMaterial);
  group.add(spokes);

  const runeGeometry = new THREE.BoxGeometry(0.01, 0.004, 0.03);
  const runeMaterial = new THREE.MeshBasicMaterial({
    color: gold,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const runes = [];
  for (let i = 0; i < RUNE_COUNT; i++) {
    const angle = (i / RUNE_COUNT) * TAU;
    const rune = new THREE.Mesh(runeGeometry, runeMaterial);
    rune.position.set(Math.cos(angle) * 0.5, 0.004, Math.sin(angle) * 0.5);
    rune.rotation.y = -angle;
    rune.visible = false;
    group.add(rune);
    runes.push(rune);
  }

  const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const angle = (i / PARTICLE_COUNT) * TAU;
    const radius = 0.53 + (i % 3) * 0.018;
    particlePositions[i * 3] = Math.cos(angle) * radius;
    particlePositions[i * 3 + 1] = 0.012 + (i % 5) * 0.006;
    particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMaterial = new THREE.PointsMaterial({
    color: gold,
    size: 0.016,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  particles.frustumCulled = false;
  group.add(particles);

  const glowGeometry = new THREE.CircleGeometry(0.62, 48);
  glowGeometry.rotateX(-Math.PI / 2);
  const glowMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Vector3(...GOLD) },
    },
    vertexShader: GLOW_VERTEX,
    fragmentShader: GLOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  glow.position.y = 0.002;
  group.add(glow);

  return {
    group,
    update(time, tracks) {
      const amount = tracks.platform ?? 0;
      const innerCount = Math.floor(amount * (RING_SEGMENTS + 1));
      const outerCount = Math.floor(amount * (OUTER_SEGMENTS + 1));
      innerGeometry.setDrawRange(0, innerCount);
      outerGeometry.setDrawRange(0, outerCount);
      spokesGeometry.setDrawRange(0, Math.floor(amount * SPOKE_COUNT * 2));

      lineMaterial.opacity = amount * 0.55;
      spokeMaterial.opacity = amount * 0.22;
      runeMaterial.opacity = amount * 0.35;
      glowMaterial.uniforms.uOpacity.value = amount * 0.28;
      particleMaterial.opacity = amount * 0.65;

      particles.rotation.y = time * 0.22;

      const runeCount = Math.ceil(amount * RUNE_COUNT);
      for (let i = 0; i < runes.length; i++) {
        runes[i].visible = amount > 0.01 && i < runeCount;
      }

      group.visible = amount > 0.005;
    },
    dispose() {
      innerGeometry.dispose();
      outerGeometry.dispose();
      spokesGeometry.dispose();
      runeGeometry.dispose();
      particleGeometry.dispose();
      glowGeometry.dispose();
      lineMaterial.dispose();
      spokeMaterial.dispose();
      runeMaterial.dispose();
      particleMaterial.dispose();
      glowMaterial.dispose();
    },
  };
}
