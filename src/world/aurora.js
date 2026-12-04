import * as THREE from '../../vendor/three/three.module.js';
import { AURORA_GREEN, AURORA_TEAL } from '../palette.js';

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uGreen;
uniform vec3 uTeal;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 uv = vUv;
  float t = uTime * 0.11;
  float drift = noise(vec2(uv.x * 5.0 + t, uv.y * 2.0 - t * 0.6));
  float rays = 0.5 + 0.5 * sin(
    uv.x * 64.0 +
    noise(vec2(uv.x * 11.0, uv.y * 3.0 + t)) * 7.0 +
    t * 4.0
  );
  float bandA = smoothstep(0.16, 0.34, uv.y) * (1.0 - smoothstep(0.5, 0.76, uv.y));
  float bandB = smoothstep(0.44, 0.58, uv.y) * (1.0 - smoothstep(0.78, 0.98, uv.y));
  float amount = (bandA * (0.5 + 0.5 * rays) + bandB * 0.55 * drift) * uIntensity;
  amount *= 0.55 + 0.45 * drift;
  vec3 col = mix(uTeal, uGreen, clamp(uv.y * 1.3, 0.0, 1.0));
  gl_FragColor = vec4(col * amount, amount);
}
`;

export function createAurora({ seed = 'merry-christmas' } = {}) {
  const geometry = new THREE.PlaneGeometry(58, 17, 48, 16);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    positions.setZ(i, Math.sin(x * 0.16 + y * 0.4) * 1.4);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.55 },
      uGreen: { value: new THREE.Vector3(...AURORA_GREEN) },
      uTeal: { value: new THREE.Vector3(...AURORA_TEAL) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 6.8, -44);
  mesh.frustumCulled = false;
  mesh.name = 'aurora';

  return {
    mesh,
    update(time = 0, intensity = 0.55) {
      material.uniforms.uTime.value = time;
      material.uniforms.uIntensity.value = intensity;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
