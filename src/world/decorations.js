import * as THREE from '../../vendor/three/three.module.js';
import { seededFrom } from '../rng.js';
import { generateBulbs } from './tree-points.js';
import { GOLD, BULB_RED, BULB_ICE } from '../palette.js';

const BULB_VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aPhase;
attribute float aSize;
attribute float aStart;
uniform float uTime;
uniform float uLights;
uniform float uEffect;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = mix(aColor, vec3(1.0), uEffect * 0.85) * (1.0 + uEffect * 0.5);
  float twinkle = 0.6 + 0.4 * sin(uTime * 2.2 + aPhase);
  float reveal = smoothstep(aStart, aStart + 0.15, uLights);
  vAlpha = reveal * (0.55 + 0.45 * twinkle);
  gl_PointSize = max(1.0, aSize * 3.2 * uPixelRatio) * (0.5 + 0.5 * reveal) * (0.82 + 0.28 * twinkle) * (1.0 + uEffect * 0.8);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const BULB_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  float core = pow(1.0 - d, 1.4);
  gl_FragColor = vec4(vColor * (0.8 + core * 0.6), core * vAlpha * 0.85);
}
`;

function makeStarGeometry(outer = 0.072, inner = 0.03) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function flareTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 246, 210, 1)');
  gradient.addColorStop(0.22, 'rgba(255, 214, 120, 0.8)');
  gradient.addColorStop(0.55, 'rgba(255, 186, 80, 0.22)');
  gradient.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createDecorations({
  seed = 'merry-christmas',
  count = 120,
  starY = 1.03,
  pixelRatio = 1,
} = {}) {
  const group = new THREE.Group();
  group.name = 'decorations';
  group.position.y = 0.02;

  const bulbData = generateBulbs({ seed, count });
  const bulbGeometry = new THREE.BufferGeometry();
  bulbGeometry.setAttribute('position', new THREE.BufferAttribute(bulbData.positions, 3));
  bulbGeometry.setAttribute('aColor', new THREE.BufferAttribute(bulbData.colors, 3));
  bulbGeometry.setAttribute('aPhase', new THREE.BufferAttribute(bulbData.phases, 1));
  bulbGeometry.setAttribute('aSize', new THREE.BufferAttribute(bulbData.sizes, 1));
  bulbGeometry.setAttribute('aStart', new THREE.BufferAttribute(bulbData.starts, 1));

  const bulbMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLights: { value: 0 },
      uEffect: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: BULB_VERTEX,
    fragmentShader: BULB_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const bulbs = new THREE.Points(bulbGeometry, bulbMaterial);
  bulbs.frustumCulled = false;
  group.add(bulbs);

  const rand = seededFrom(`${seed}:ornaments`);
  const ornamentGeometry = new THREE.OctahedronGeometry(1, 0);
  const ornamentMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.2,
    fog: false,
  });
  const ornamentCount = 18;
  const ornaments = new THREE.InstancedMesh(
    ornamentGeometry,
    ornamentMaterial,
    ornamentCount,
  );
  const dummy = new THREE.Object3D();
  const palette = [GOLD, BULB_RED, BULB_ICE];
  for (let i = 0; i < ornamentCount; i++) {
    const y = 0.12 + rand() * 0.76;
    const radius = (0.03 + 0.28 * Math.pow(1 - y, 0.85)) * 1.02;
    const angle = rand() * Math.PI * 2;
    const scale = 0.02 + rand() * 0.012;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.scale.setScalar(scale);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.updateMatrix();
    ornaments.setMatrixAt(i, dummy.matrix);
    const color = palette[i % palette.length];
    ornaments.setColorAt(i, new THREE.Color(...color));
  }
  ornaments.instanceMatrix.needsUpdate = true;
  if (ornaments.instanceColor) ornaments.instanceColor.needsUpdate = true;
  ornaments.frustumCulled = false;
  group.add(ornaments);

  const starGroup = new THREE.Group();
  starGroup.position.y = starY;
  const starGeometry = makeStarGeometry(0.075, 0.031);
  const starMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(...GOLD).multiplyScalar(1.5),
    fog: false,
    side: THREE.DoubleSide,
  });
  const star = new THREE.Mesh(starGeometry, starMaterial);
  starGroup.add(star);

  const texture = flareTexture();
  const flareMaterial = new THREE.SpriteMaterial({
    map: texture,
    color: 0xffd27a,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const flare = new THREE.Sprite(flareMaterial);
  flare.scale.setScalar(0.24);
  starGroup.add(flare);

  const starLight = new THREE.PointLight(0xffc45a, 0, 3.4, 2);
  starGroup.add(starLight);
  group.add(starGroup);

  return {
    group,
    update(time, tracks, effect = 0) {
      const lights = tracks.lights ?? 0;
      const starAmount = tracks.star ?? 0;
      const settle = tracks.settle ?? 0;
      const pulse = 1 + 0.06 * Math.sin(time * 2.2) * settle;
      bulbMaterial.uniforms.uTime.value = time;
      bulbMaterial.uniforms.uLights.value = lights;
      bulbMaterial.uniforms.uEffect.value = effect;
      ornamentMaterial.opacity = 0.15 + 0.85 * lights;
      ornaments.visible = lights > 0.02;
      starGroup.visible = starAmount > 0.02;
      starGroup.scale.setScalar((0.3 + 0.7 * starAmount) * pulse);
      star.rotation.z = Math.sin(time * 0.7) * 0.06;
      flare.scale.setScalar((0.12 + 0.2 * starAmount) * pulse);
      flareMaterial.opacity = 0.3 + 0.45 * starAmount;
      starLight.intensity = 1.4 * starAmount * (0.9 + 0.1 * Math.sin(time * 2.2));
    },
    dispose() {
      bulbGeometry.dispose();
      bulbMaterial.dispose();
      ornamentGeometry.dispose();
      ornamentMaterial.dispose();
      ornaments.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      texture.dispose();
      flareMaterial.dispose();
    },
  };
}
