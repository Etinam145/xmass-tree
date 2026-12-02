const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function computeSceneGrid(width, height, { maxCols = 220, dpr = 1 } = {}) {
  const cols = clamp(Math.floor(width / 4.2), 90, maxCols);
  const cellWidth = width / cols;
  const cellHeight = cellWidth / 0.55;
  const rows = Math.max(1, Math.floor(height / cellHeight));
  return { cols, rows, cellWidth, cellHeight, dpr: Math.min(dpr, 2) };
}

export function computeHudGrid(width, height, { maxDpr = 2, dpr = 1 } = {}) {
  const cols = clamp(Math.floor(width / 12), 40, 90);
  const cellWidth = width / cols;
  const cellHeight = cellWidth / 0.55;
  const rows = Math.max(1, Math.floor(height / cellHeight));
  return { cols, rows, cellWidth, cellHeight, dpr: Math.min(dpr, maxDpr) };
}
