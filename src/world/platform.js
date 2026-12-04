import * as THREE from '../../vendor/three/three.module.js';
import { GOLD } from '../palette.js';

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

export function createPlatform() {
  const group = new THREE.Group();
  group.name = 'platform';
  group.position.y = 0.01;

  const gold = new THREE.Color(...GOLD);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: gold,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  const ringGeometry = new THREE.TorusGeometry(0.36, 0.008, 6, 72);
  ringGeometry.rotateX(Math.PI / 2);
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.position.y = 0.008;
  group.add(ring);

  const outerGeometry = new THREE.TorusGeometry(0.47, 0.0028, 6, 84);
  outerGeometry.rotateX(Math.PI / 2);
  const outer = new THREE.Mesh(outerGeometry, ringMaterial);
  outer.position.y = 0.006;
  group.add(outer);

  const spokePositions = new Float32Array(12 * 6);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const inner = 0.2;
    const outerRadius = 0.47;
    spokePositions[i * 6] = Math.cos(angle) * inner;
    spokePositions[i * 6 + 1] = 0.005;
    spokePositions[i * 6 + 2] = Math.sin(angle) * inner;
    spokePositions[i * 6 + 3] = Math.cos(angle) * outerRadius;
    spokePositions[i * 6 + 4] = 0.005;
    spokePositions[i * 6 + 5] = Math.sin(angle) * outerRadius;
  }
  const spokeGeometry = new THREE.BufferGeometry();
  spokeGeometry.setAttribute('position', new THREE.BufferAttribute(spokePositions, 3));
  const spokeMaterial = new THREE.LineBasicMaterial({
    color: gold,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const spokes = new THREE.LineSegments(spokeGeometry, spokeMaterial);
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
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const rune = new THREE.Mesh(runeGeometry, runeMaterial);
    rune.position.set(Math.cos(angle) * 0.5, 0.004, Math.sin(angle) * 0.5);
    rune.rotation.y = -angle;
    group.add(rune);
    runes.push(rune);
  }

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
      ringMaterial.opacity = amount * 0.45;
      spokeMaterial.opacity = amount * 0.22;
      runeMaterial.opacity = amount * 0.35;
      glowMaterial.uniforms.uOpacity.value = amount * 0.28;
      group.visible = amount > 0.005;
      group.rotation.y = time * 0.05;
    },
    dispose() {
      ringGeometry.dispose();
      outerGeometry.dispose();
      spokeGeometry.dispose();
      runeGeometry.dispose();
      glowGeometry.dispose();
      ringMaterial.dispose();
      spokeMaterial.dispose();
      runeMaterial.dispose();
      glowMaterial.dispose();
    },
  };
}
