import * as THREE from '../../vendor/three/three.module.js';
import { generateTreePoints, generateBranches } from './tree-points.js';
import { GOLD, MINT } from '../palette.js';

const FOLIAGE_VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uBuild;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = aColor;
  float edge = uBuild * 1.16 - 0.02;
  vAlpha = 1.0 - smoothstep(edge - 0.14, edge, position.y);
  float twinkle = 0.86 + 0.14 * sin(uTime * 1.9 + aPhase);
  gl_PointSize = max(1.0, aSize * 2.0 * uPixelRatio) * twinkle;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FOLIAGE_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = (1.0 - d) * vAlpha;
  if (a < 0.02) discard;
  gl_FragColor = vec4(vColor, a);
}
`;

export function createTree({ seed = 'merry-christmas', count = 9000, pixelRatio = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'tree';
  group.position.y = 0.02;

  const data = generateTreePoints({ seed, count });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) phases[i] = (i * 0.618033) % 1 * Math.PI * 2;
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const foliageMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBuild: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: FOLIAGE_VERTEX,
    fragmentShader: FOLIAGE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const foliage = new THREE.Points(geometry, foliageMaterial);
  foliage.frustumCulled = false;
  group.add(foliage);

  const branchData = generateBranches({ seed, tiers: data.tiers });
  const branchGeometry = new THREE.BufferGeometry();
  branchGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(branchData.positions, 3),
  );
  branchGeometry.setAttribute('color', new THREE.BufferAttribute(branchData.colors, 3));
  const branchMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const branches = new THREE.LineSegments(branchGeometry, branchMaterial);
  branches.frustumCulled = false;
  group.add(branches);

  const trunkGeometry = new THREE.CylinderGeometry(0.022, 0.038, 0.26, 8);
  const trunkMaterial = new THREE.MeshBasicMaterial({ color: 0x3b2b1d, fog: false });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 0.13;
  group.add(trunk);

  const ghostGeometry = new THREE.ConeGeometry(0.33, 1.0, 20, 7, true);
  const ghostMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(...MINT),
    wireframe: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const ghost = new THREE.Mesh(ghostGeometry, ghostMaterial);
  ghost.position.y = 0.5;
  group.add(ghost);

  const ringGeometry = new THREE.RingGeometry(0.25, 0.3, 48);
  ringGeometry.rotateX(-Math.PI / 2);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(...GOLD),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const scanRing = new THREE.Mesh(ringGeometry, ringMaterial);
  scanRing.position.y = 0.03;
  group.add(scanRing);

  return {
    group,
    starY: data.starY,
    update(time, tracks) {
      const build = tracks.build ?? 0;
      const ghostAmount = tracks.ghost ?? 0;
      foliageMaterial.uniforms.uTime.value = time;
      foliageMaterial.uniforms.uBuild.value = build;
      branchMaterial.opacity = build * 0.55;
      ghostMaterial.opacity = ghostAmount * (1 - build) * 0.32;
      ghost.visible = ghostMaterial.opacity > 0.005;
      trunk.visible = build > 0.001;
      const scanning = build > 0.001 && build < 0.999;
      scanRing.visible = scanning;
      scanRing.position.y = 0.03 + build * 1.0;
      ringMaterial.opacity = scanning ? 0.55 * (1 - build) : 0;
      group.visible = build > 0.001 || ghost.visible;
    },
    dispose() {
      geometry.dispose();
      foliageMaterial.dispose();
      branchGeometry.dispose();
      branchMaterial.dispose();
      trunkGeometry.dispose();
      trunkMaterial.dispose();
      ghostGeometry.dispose();
      ghostMaterial.dispose();
      ringGeometry.dispose();
      ringMaterial.dispose();
    },
  };
}
