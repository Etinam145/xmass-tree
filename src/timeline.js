export const SHOW = Object.freeze({
  dissolveEnd: 0.8,
  summonStart: 0.8,
  summonEnd: 4.6,
  buildStart: 4.6,
  buildEnd: 9.8,
  lightsStart: 9.8,
  lightsEnd: 11.6,
  bannerStart: 11.6,
  bannerEnd: 13.6,
  presentsStart: 12.8,
  presentsEnd: 14.6,
  settleStart: 14.6,
  greetingStart: 16,
  passOnDelay: 10,
  showEnd: 18,
});

export function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function smoothstep(t, start, end) {
  if (end <= start) return t >= end ? 1 : 0;
  const p = clamp01((t - start) / (end - start));
  return p * p * (3 - 2 * p);
}

export function windowProgress(t, start, end) {
  return smoothstep(t, start, end);
}

export function phaseAt(elapsedSeconds) {
  const t = elapsedSeconds < 0 ? 0 : elapsedSeconds;
  if (t < SHOW.dissolveEnd) return 'DISSOLVE';
  if (t < SHOW.buildStart) return 'SUMMON';
  if (t < SHOW.lightsStart) return 'BUILD';
  if (t < SHOW.bannerStart) return 'LIGHTS';
  if (t < SHOW.greetingStart) return 'BANNER';
  if (t < SHOW.showEnd) return 'GREETING';
  return 'IDLE';
}

export function tracksAt(t) {
  return {
    platform: smoothstep(t, 0.8, 3.6),
    ghost: smoothstep(t, 2.8, 5.6),
    build: smoothstep(t, 4.6, 9.8),
    lights: smoothstep(t, 9.8, 11.4),
    star: smoothstep(t, 10.6, 11.8),
    banner: Math.min(smoothstep(t, 11.6, 12.0), 1 - smoothstep(t, 13.0, 13.6)),
    presents: smoothstep(t, 12.8, 14.6),
    settle: smoothstep(t, 14.6, 16.0),
    greeting: smoothstep(t, 16.0, 17.2),
  };
}
