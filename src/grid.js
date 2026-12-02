export const TARGET_CELL_WIDTH = 10;

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

export function computeGrid(width, height, dpr) {
  const cols = clamp(Math.floor(width / TARGET_CELL_WIDTH), 40, 96);
  const cellWidth = width / cols;
  let cellHeight = cellWidth / 0.55;
  const rows = clamp(Math.floor(height / cellHeight), 16, 200);
  if (rows * cellHeight > height) cellHeight = height / rows;
  return { cols, rows, cellWidth, cellHeight, dpr: Math.min(dpr, 2) };
}
