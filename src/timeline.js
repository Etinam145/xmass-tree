export const SHOW_TIMELINE = Object.freeze([
  { phase: 'DISSOLVE', at: 0 },
  { phase: 'BUILD', at: 0.4 },
  { phase: 'LIGHTS', at: 1.4 },
  { phase: 'STAR', at: 4.0 },
  { phase: 'BANNER', at: 5.0 },
  { phase: 'GREETING', at: 8.0 },
  { phase: 'IDLE', at: 10.0 },
]);

export function phaseAt(elapsedSeconds) {
  const t = elapsedSeconds < 0 ? 0 : elapsedSeconds;
  let current = SHOW_TIMELINE[0].phase;
  for (const step of SHOW_TIMELINE) {
    if (step.at <= t) current = step.phase;
    else break;
  }
  return current;
}
