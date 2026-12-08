import * as THREE from '../../vendor/three/three.module.js';
import { NAVY } from '../palette.js';

const FULLSCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const BRIGHT_FRAGMENT = /* glsl */ `
uniform sampler2D uScene;
uniform float uThreshold;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uScene, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  c *= smoothstep(uThreshold, 1.0, l);
  gl_FragColor = vec4(c, 1.0);
}
`;

const BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uDirection;
varying vec2 vUv;
void main() {
  vec4 sum = vec4(0.0);
  sum += texture2D(uTex, vUv - uDirection * 4.0) * 0.0162;
  sum += texture2D(uTex, vUv - uDirection * 3.0) * 0.0540;
  sum += texture2D(uTex, vUv - uDirection * 2.0) * 0.1216;
  sum += texture2D(uTex, vUv - uDirection) * 0.1946;
  sum += texture2D(uTex, vUv) * 0.2270;
  sum += texture2D(uTex, vUv + uDirection) * 0.1946;
  sum += texture2D(uTex, vUv + uDirection * 2.0) * 0.1216;
  sum += texture2D(uTex, vUv + uDirection * 3.0) * 0.0540;
  sum += texture2D(uTex, vUv + uDirection * 4.0) * 0.0162;
  gl_FragColor = vec4(sum.rgb, 1.0);
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uAtlas;
uniform vec2 uGrid;
uniform vec2 uResolution;
uniform vec2 uAtlasSize;
uniform float uRampCount;
uniform float uTime;
uniform float uBloomEnabled;
uniform float uBloomStrength;
uniform vec3 uBg;
varying vec2 vUv;

float lumaAt(vec2 uv) {
  vec3 c = texture2D(uScene, clamp(uv, vec2(0.0), vec2(1.0))).rgb;
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  vec2 cellSize = 1.0 / uGrid;
  vec2 cell = floor(vUv * uGrid);
  vec2 centre = (cell + 0.5) * cellSize;
  vec2 quarter = cellSize * 0.25;

  vec3 avg = vec3(0.0);
  float minLum = 1.0;
  float maxLum = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec3 s = texture2D(uScene, clamp(centre + vec2(float(x), float(y)) * quarter, vec2(0.0), vec2(1.0))).rgb;
      avg += s;
      float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
      minLum = min(minLum, l);
      maxLum = max(maxLum, l);
    }
  }
  avg /= 9.0;
  float luma = dot(avg, vec3(0.2126, 0.7152, 0.0722));

  float gx = lumaAt(centre + vec2(cellSize.x, 0.0)) - luma;
  float gy = lumaAt(centre + vec2(0.0, cellSize.y)) - luma;
  float edgeAmount = maxLum - minLum;
  bool isEdge = edgeAmount > 0.11 && luma > 0.035;

  float edgeIndex = 0.0;
  float ax = abs(gx);
  float ay = abs(gy);
  if (ay > ax) {
    edgeIndex = 1.0;
  } else if (ax > ay) {
    edgeIndex = 0.0;
  } else {
    edgeIndex = gx * gy >= 0.0 ? 2.0 : 3.0;
  }

  float index = clamp(floor(clamp(luma, 0.0, 1.0) * (uRampCount - 1.0) + 0.5), 0.0, uRampCount - 1.0);
  if (luma < 0.92) {
    float h = fract(sin(dot(cell + floor(uTime * 1.7), vec2(12.9898, 78.233))) * 43758.5453);
    if (h < 0.06) index = clamp(index + 1.0, 0.0, uRampCount - 1.0);
    else if (h > 0.94) index = clamp(index - 1.0, 0.0, uRampCount - 1.0);
  }
  if (isEdge) index = uRampCount + edgeIndex;

  float atlasCols = uAtlasSize.x;
  float atlasRows = uAtlasSize.y;
  float ac = mod(index, atlasCols);
  float ar = floor(index / atlasCols);
  vec2 local = fract(vUv * uGrid);
  vec2 atlasUv = vec2(
    (ac + local.x) / atlasCols,
    (atlasRows - 1.0 - ar + local.y) / atlasRows
  );
  float glyph = step(0.35, texture2D(uAtlas, atlasUv).a);

  vec3 bloom = uBloomEnabled > 0.5 ? texture2D(uBloom, vUv).rgb : vec3(0.0);
  vec3 col = uBg + avg * 0.12 + avg * glyph * 1.0 + bloom * uBloomStrength;

  float peak = max(col.r, max(col.g, col.b));
  col = col / (1.0 + peak * 0.45);

  float d = distance(vUv, vec2(0.5));
  col *= mix(1.0, 0.55, smoothstep(0.36, 0.86, d));

  float dither = (fract(sin(dot(vUv * uResolution, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(col + dither, 1.0);
}
`;

function makeTarget(width, height, type) {
  const target = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
    type,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  });
  target.texture.colorSpace = THREE.NoColorSpace;
  return target;
}

export function createAsciiPass({ renderer, atlas, grid, bloom = true }) {
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const type = isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const quadScene = new THREE.Scene();
  const quadCamera = new THREE.Camera();
  const geometry = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(geometry, null);
  quad.frustumCulled = false;
  quadScene.add(quad);

  const uniforms = {
    uScene: { value: null },
    uBloom: { value: null },
    uAtlas: { value: atlas.texture },
    uGrid: { value: new THREE.Vector2(grid.cols, grid.rows) },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uAtlasSize: { value: new THREE.Vector2(atlas.layout.cols, atlas.layout.rows) },
    uRampCount: { value: 10 },
    uTime: { value: 0 },
    uBloomEnabled: { value: bloom ? 1 : 0 },
    uBloomStrength: { value: 0.4 },
    uBg: { value: new THREE.Vector3(...NAVY) },
  };

  const bright = new THREE.ShaderMaterial({
    uniforms: {
      uScene: { value: null },
      uThreshold: { value: 0.8 },
    },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: BRIGHT_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });

  const blur = new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: null },
      uDirection: { value: new THREE.Vector2() },
    },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: BLUR_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });

  const composite = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: COMPOSITE_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });

  let sceneRT = null;
  let bloomA = null;
  let bloomB = null;
  let enabled = bloom;
  let width = 1;
  let height = 1;

  function allocate(cols, rows) {
    if (sceneRT) sceneRT.dispose();
    if (bloomA) bloomA.dispose();
    if (bloomB) bloomB.dispose();
    const w = Math.max(1, cols * 2);
    const h = Math.max(1, rows * 2);
    width = w;
    height = h;
    sceneRT = makeTarget(w, h, type);
    const bw = Math.max(1, Math.floor(w / 2));
    const bh = Math.max(1, Math.floor(h / 2));
    bloomA = makeTarget(bw, bh, type);
    bloomB = makeTarget(bw, bh, type);
    bright.uniforms.uScene.value = sceneRT.texture;
    blur.uniforms.uTex.value = bloomA.texture;
    uniforms.uScene.value = sceneRT.texture;
    uniforms.uBloom.value = bloomA.texture;
    uniforms.uGrid.value.set(cols, rows);
    resizeBloom();
  }

  function resizeBloom() {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    uniforms.uResolution.value.set(size.x, size.y);
    if (!bloomA) return;
    blur.uniforms.uDirection.value.set(1 / bloomA.width, 0);
  }

  function blit(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(quadScene, quadCamera);
  }

  allocate(grid.cols, grid.rows);

  return {
    get targets() {
      return { sceneRT, bloomA, bloomB };
    },
    render(scene, camera) {
      renderer.setRenderTarget(sceneRT);
      renderer.clear();
      renderer.render(scene, camera);

      if (enabled) {
        blit(bright, bloomA);
        blur.uniforms.uTex.value = bloomA.texture;
        blur.uniforms.uDirection.value.set(1 / bloomA.width, 0);
        blit(blur, bloomB);
        blur.uniforms.uTex.value = bloomB.texture;
        blur.uniforms.uDirection.value.set(0, 1 / bloomA.height);
        blit(blur, bloomA);
      }

      uniforms.uBloomEnabled.value = enabled ? 1 : 0;
      uniforms.uTime.value = performance.now() / 1000;
      renderer.setRenderTarget(null);
      renderer.clear();
      quad.material = composite;
      renderer.render(quadScene, quadCamera);
      resizeBloom();
    },
    resize(nextGrid, nextBloom = enabled) {
      allocate(nextGrid.cols, nextGrid.rows);
      enabled = nextBloom;
    },
    setBloomStrength(value) {
      uniforms.uBloomStrength.value = Math.max(0, value);
    },
    dispose() {
      if (sceneRT) sceneRT.dispose();
      if (bloomA) bloomA.dispose();
      if (bloomB) bloomB.dispose();
      geometry.dispose();
      bright.dispose();
      blur.dispose();
      composite.dispose();
      atlas.texture.dispose();
    },
  };
}
