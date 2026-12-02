export const TIER_NAMES = ['low', 'medium', 'high'];

const SETTINGS = {
  low: {
    dprCap: 1.5,
    sceneCols: 120,
    bloom: false,
    snowCount: 250,
    moteCount: 60,
    treePoints: 5000,
    auroraLayers: 1,
    realLights: 0,
  },
  medium: {
    dprCap: 2,
    sceneCols: 170,
    bloom: true,
    snowCount: 600,
    moteCount: 150,
    treePoints: 9000,
    auroraLayers: 2,
    realLights: 4,
  },
  high: {
    dprCap: 2,
    sceneCols: 220,
    bloom: true,
    snowCount: 1200,
    moteCount: 300,
    treePoints: 14000,
    auroraLayers: 3,
    realLights: 8,
  },
};

export function tierSettings(tier) {
  return SETTINGS[tier] ?? SETTINGS.medium;
}

export function selectTier({
  width = 390,
  height = 844,
  dpr = 1,
  hardwareConcurrency = 8,
  deviceMemory = 8,
  webgl2 = true,
} = {}) {
  if (!webgl2) return 'low';
  const mobile = Math.min(width, height) < 600;
  const weak = hardwareConcurrency <= 4 || deviceMemory <= 4;
  if (weak) return 'low';
  if (mobile) return 'medium';
  if (dpr > 2 || width * height > 2_500_000) return 'medium';
  return 'high';
}

function stepDown(tier) {
  const index = TIER_NAMES.indexOf(tier);
  return TIER_NAMES[Math.max(0, index - 1)];
}

function stepUp(tier) {
  const index = TIER_NAMES.indexOf(tier);
  return TIER_NAMES[Math.min(TIER_NAMES.length - 1, index + 1)];
}

export function nextQuality({
  tier = 'medium',
  avgFrameMs = 16,
  slowFor = 0,
  fastFor = 0,
  steppedUp = false,
} = {}) {
  if (avgFrameMs > 33 && slowFor >= 2) {
    return { tier: stepDown(tier), steppedUp: false };
  }
  if (avgFrameMs < 18 && fastFor >= 8 && !steppedUp) {
    return { tier: stepUp(tier), steppedUp: true };
  }
  return { tier, steppedUp };
}
