import { seededFrom } from '../rng.js';

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963;
const TIER_COUNT = 7;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function maxRadius(y) {
  return 0.03 + 0.28 * Math.pow(1 - clamp(y, 0, 1), 0.85);
}

export function treeRadiusAt(y) {
  return maxRadius(y);
}

const FOREST = [0.05, 0.28, 0.14];
const MINT = [0.3, 0.72, 0.44];
const NEEDLE = [0.82, 0.92, 0.78];

const BULB_COLORS = [
  [1, 0.78, 0.32],
  [1, 0.36, 0.3],
  [0.55, 0.86, 1],
  [1, 0.96, 0.72],
  [1, 0.99, 0.92],
];

const PRESENT_COLORS = [
  [0.72, 0.12, 0.16],
  [0.12, 0.38, 0.26],
  [0.84, 0.66, 0.28],
  [0.16, 0.28, 0.52],
  [0.78, 0.3, 0.32],
];

export function generateTreePoints({ seed = 'merry-christmas', count = 14000 } = {}) {
  const rand = seededFrom(`${seed}:tree`);
  const n = Math.max(1, Math.floor(count));
  const positions = new Float32Array(n * 3);
  const sizes = new Float32Array(n);
  const colors = new Float32Array(n * 3);

  const tiers = [];
  for (let tier = 0; tier < TIER_COUNT; tier++) {
    const y = 0.07 + (tier / (TIER_COUNT - 1)) * 0.86;
    tiers.push({
      y,
      radius: maxRadius(y),
      offset: rand() * TAU,
    });
  }

  for (let i = 0; i < n; i++) {
    const y = 0.02 + Math.pow(rand(), 1.45) * 0.95;
    const angle = i * GOLDEN_ANGLE + rand() * 0.5;
    // Scalloped edge keeps the silhouette reading as layered branches.
    const scallop = 0.88 + 0.12 * Math.cos(y * TIER_COUNT * Math.PI * 2);
    const radius = Math.min(
      0.31,
      maxRadius(y) * scallop * (0.74 + 0.26 * Math.sqrt(rand())),
    );
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    sizes[i] = 0.7 + rand() * 0.9;

    if (rand() < 0.07) {
      const glow = 0.85 + rand() * 0.35;
      colors[i * 3] = NEEDLE[0] * glow;
      colors[i * 3 + 1] = NEEDLE[1] * glow;
      colors[i * 3 + 2] = NEEDLE[2] * glow;
    } else {
      const mint = rand() * 0.5 + y * 0.15;
      colors[i * 3] = FOREST[0] + (MINT[0] - FOREST[0]) * mint;
      colors[i * 3 + 1] = FOREST[1] + (MINT[1] - FOREST[1]) * mint;
      colors[i * 3 + 2] = FOREST[2] + (MINT[2] - FOREST[2]) * mint;
    }
  }

  return { positions, sizes, colors, tiers, starY: 1.03 };
}

export function generateBranches({ seed = 'merry-christmas', tiers = [] } = {}) {
  const rand = seededFrom(`${seed}:branches`);
  const tipsPerTier = 4;
  const positions = new Float32Array(tiers.length * tipsPerTier * 6);
  const colors = new Float32Array(tiers.length * tipsPerTier * 6);
  let cursor = 0;

  for (let tierIndex = 0; tierIndex < tiers.length; tierIndex++) {
    const tier = tiers[tierIndex];
    const baseY = Math.max(0, tier.y - 0.09);
    for (let tip = 0; tip < tipsPerTier; tip++) {
      const angle = tier.offset + (tip / tipsPerTier) * TAU + (rand() - 0.5) * 0.2;
      const radius = tier.radius * (0.86 + rand() * 0.14);
      const tipY = tier.y + (rand() - 0.5) * 0.04;
      const shade = 0.25 + rand() * 0.35;

      positions[cursor] = 0;
      positions[cursor + 1] = baseY;
      positions[cursor + 2] = 0;
      positions[cursor + 3] = Math.cos(angle) * radius;
      positions[cursor + 4] = tipY;
      positions[cursor + 5] = Math.sin(angle) * radius;

      for (let k = 0; k < 2; k++) {
        const offset = cursor + k * 3;
        colors[offset] = FOREST[0] + (MINT[0] - FOREST[0]) * shade;
        colors[offset + 1] = FOREST[1] + (MINT[1] - FOREST[1]) * shade;
        colors[offset + 2] = FOREST[2] + (MINT[2] - FOREST[2]) * shade;
      }
      cursor += 6;
    }
  }

  return { positions, colors };
}

export function generateBulbs({ seed = 'merry-christmas', count = 120 } = {}) {
  const rand = seededFrom(`${seed}:bulbs`);
  const n = Math.max(1, Math.floor(count));
  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const phases = new Float32Array(n);
  const sizes = new Float32Array(n);
  const starts = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const p = n === 1 ? 0 : i / (n - 1);
    const y = 0.06 + p * 0.86;
    const angle = i * 0.55 + y * 7.5 + rand() * 0.25;
    const radius = Math.min(0.33, maxRadius(y) * (0.98 + rand() * 0.06));
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    const color = BULB_COLORS[i % BULB_COLORS.length];
    colors[i * 3] = color[0];
    colors[i * 3 + 1] = color[1];
    colors[i * 3 + 2] = color[2];
    phases[i] = rand() * TAU;
    sizes[i] = 0.9 + rand() * 0.9;
    starts[i] = p * 0.82;
  }

  return { positions, colors, phases, sizes, starts };
}

export function generatePresents({ seed = 'merry-christmas', count = 8 } = {}) {
  const rand = seededFrom(`${seed}:presents`);
  const n = clamp(Math.round(count), 7, 9);
  const presents = [];

  for (let i = 0; i < n; i++) {
    const angle = (i / n) * TAU + (rand() - 0.5) * 0.35;
    const radius = 0.3 + rand() * 0.2;
    const width = 0.12 + rand() * 0.07;
    const height = 0.1 + rand() * 0.08;
    const depth = 0.12 + rand() * 0.07;
    const color = PRESENT_COLORS[i % PRESENT_COLORS.length];

    presents.push({
      position: [Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius],
      size: [width, height, depth],
      ribbon: [width * 1.04, height * 1.04, depth * 1.04],
      rotation: rand() * TAU,
      color: [color[0], color[1], color[2]],
    });
  }

  return presents;
}
