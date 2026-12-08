import * as THREE from '../../vendor/three/three.module.js';
import { generateTreePoints, generateBranches, treeRadiusAt } from './tree-points.js';
import { GOLD, MINT } from '../palette.js';

const FOLIAGE_VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uScanY;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vAlpha;
varying float vEdge;
void main() {
  float visible = step(position.y, uScanY);
  float twinkle = 0.86 + 0.14 * sin(uTime * 1.9 + aPhase);
  vColor = aColor;
  vAlpha = visible;
  vEdge = smoothstep(uScanY - 0.07, uScanY, position.y) * visible;
  gl_PointSize = max(1.0, aSize * 2.0 * uPixelRatio) * twinkle * visible;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = mix(clip, vec4(2.0, 2.0, 2.0, 1.0), 1.0 - visible);
}
`;

const FOLIAGE_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vEdge;
void main() {
  if (vAlpha < 0.5) discard;
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = 1.0 - d;
  vec3 col = vColor + vec3(0.4, 0.9, 0.6) * vEdge;
  gl_FragColor = vec4(col * (1.0 + vEdge * 0.6), a);
}
`;

const GHOST_VERTEX = /* glsl */ `
attribute float aSize;
uniform float uPixelRatio;
void main() {
  gl_PointSize = max(1.0, aSize * 1.8 * uPixelRatio);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GHOST_FRAGMENT = /* glsl */ `
uniform float uOpacity;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float a = (1.0 - d) * uOpacity;
  gl_FragColor = vec4(0.42, 0.98, 0.66, a);
}
`;

const SCAN_SEGMENTS = 72;

function makeScanRing() {
  const positions = new Float32Array((SCAN_SEGMENTS + 1) * 3);
  for (let i = 0; i <= SCAN_SEGMENTS; i++) {
    const angle = (i / SCAN_SEGMENTS) * Math.PI * 2;
    positions[i * 3] = Math.cos(angle);
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = Math.sin(angle);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(...MINT),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  return { geometry, material, mesh: new THREE.Line(geometry, material) };
}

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
  for (let i = 0; i < count; i++) phases[i] = ((i * 0.618033) % 1) * Math.PI * 2;
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const foliageMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScanY: { value: 0 },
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

  // A coarse subset of the foliage that previews the silhouette before the build.
  const ghostCount = Math.max(1, Math.floor(count * 0.15));
  const stride = Math.max(1, Math.floor(count / ghostCount));
  const ghostPositions = new Float32Array(ghostCount * 3);
  const ghostSizes = new Float32Array(ghostCount);
  for (let i = 0; i < ghostCount; i++) {
    const source = (i * stride) % count;
    ghostPositions[i * 3] = data.positions[source * 3];
    ghostPositions[i * 3 + 1] = data.positions[source * 3 + 1];
    ghostPositions[i * 3 + 2] = data.positions[source * 3 + 2];
    ghostSizes[i] = data.sizes[source];
  }
  const ghostGeometry = new THREE.BufferGeometry();
  ghostGeometry.setAttribute('position', new THREE.BufferAttribute(ghostPositions, 3));
  ghostGeometry.setAttribute('aSize', new THREE.BufferAttribute(ghostSizes, 1));
  const ghostMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: GHOST_VERTEX,
    fragmentShader: GHOST_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const ghost = new THREE.Points(ghostGeometry, ghostMaterial);
  ghost.frustumCulled = false;
  group.add(ghost);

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
  const trunkMaterial = new THREE.MeshBasicMaterial({
    color: 0x3b2b1d,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 0.13;
  trunk.visible = false;
  group.add(trunk);

  const scan = makeScanRing();
  scan.mesh.position.y = 0.02;
  scan.mesh.visible = false;
  group.add(scan.mesh);

  return {
    group,
    starY: data.starY,
    update(time, tracks) {
      const build = tracks.build ?? 0;
      const ghostAmount = tracks.ghost ?? 0;
      const scanY = build * 1.08;

      foliageMaterial.uniforms.uTime.value = time;
      foliageMaterial.uniforms.uScanY.value = scanY;

      const ghostOpacity = ghostAmount * (1 - build) * 0.62;
      ghostMaterial.uniforms.uOpacity.value = ghostOpacity;
      ghost.visible = ghostOpacity > 0.005;

      trunkMaterial.opacity = Math.min(1, ghostAmount * 1.6);
      trunk.visible = ghostAmount > 0.01;

      branchMaterial.opacity = Math.max(0, (build - 0.85) / 0.15) * 0.55;

      const scanning = build > 0.001 && build < 0.999;
      scan.mesh.visible = scanning;
      if (scanning) {
        const y = Math.min(1, scanY);
        scan.mesh.position.y = y + 0.02;
        scan.mesh.scale.setScalar(Math.max(0.02, treeRadiusAt(y)));
        scan.material.opacity = 0.65;
      } else {
        scan.material.opacity = 0;
      }

      group.visible = build > 0.001 || ghost.visible || trunk.visible;
    },
    dispose() {
      geometry.dispose();
      foliageMaterial.dispose();
      ghostGeometry.dispose();
      ghostMaterial.dispose();
      branchGeometry.dispose();
      branchMaterial.dispose();
      trunkGeometry.dispose();
      trunkMaterial.dispose();
      scan.geometry.dispose();
      scan.material.dispose();
    },
  };
}
