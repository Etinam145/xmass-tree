import * as THREE from '../../vendor/three/three.module.js';
import { seededFrom } from '../rng.js';
import { SNOW, MOUNTAIN_LIT } from '../palette.js';

export function createTerrain({ seed = 'merry-christmas' } = {}) {
  const rand = seededFrom(`${seed}:terrain`);
  const width = 110;
  const depth = 120;
  const geometry = new THREE.PlaneGeometry(width, depth, 80, 80);
  geometry.rotateX(-Math.PI / 2);

  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const radius = Math.hypot(x, z);
    const ripple =
      Math.sin(x * 0.55 + z * 0.3) * 0.035 +
      Math.sin(x * 1.7 - z * 0.9) * 0.015 +
      (rand() - 0.5) * 0.02;
    const fade = THREE.MathUtils.smoothstep(radius, 1.8, 7.5);
    const height = ripple * fade + Math.max(0, radius - 6) * 0.006;
    positions.setY(i, height);

    const shade = 0.72 + rand() * 0.14 + height * 0.6;
    colors[i * 3] = SNOW[0] * shade;
    colors[i * 3 + 1] = SNOW[1] * shade;
    colors[i * 3 + 2] = SNOW[2] * shade;
  }
  positions.needsUpdate = true;
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    color: 0x58749c,
    fog: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, -0.015, -28);
  mesh.receiveShadow = false;
  mesh.name = 'terrain';

  const sparkleCount = 480;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  for (let i = 0; i < sparkleCount; i++) {
    sparklePositions[i * 3] = (rand() - 0.5) * 46;
    sparklePositions[i * 3 + 1] = 0.03 + rand() * 0.04;
    sparklePositions[i * 3 + 2] = -32 + rand() * 42;
  }
  const sparkleGeometry = new THREE.BufferGeometry();
  sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
  const sparkleMaterial = new THREE.PointsMaterial({
    color: new THREE.Color(...MOUNTAIN_LIT).multiplyScalar(2.2),
    size: 0.055,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
  });
  const sparkle = new THREE.Points(sparkleGeometry, sparkleMaterial);
  sparkle.frustumCulled = false;
  sparkle.position.copy(mesh.position);

  return {
    mesh,
    sparkle,
    dispose() {
      geometry.dispose();
      material.dispose();
      sparkleGeometry.dispose();
      sparkleMaterial.dispose();
    },
  };
}
