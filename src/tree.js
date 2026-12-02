export const MIN_ORNAMENT_DISTANCE = 3;

export function generateTree({ cols, rows, rand }) {
  const cells = new Set();
  const apexRow = Math.max(1, Math.floor(rows * 0.22));
  const maxHeight = Math.max(3, rows - 11 - apexRow);
  const height = Math.max(3, Math.min(Math.floor(rows * 0.55), maxHeight));
  const baseHalf = Math.max(1, Math.floor(height * 0.42));
  const centre = Math.floor(cols / 2);

  const tiers = [];
  for (let r = 0; r < height; r++) {
    const progress = r / Math.max(1, height - 1);
    const jitter = r === 0 ? 0 : Math.round((rand() - 0.5) * 2);
    const half = Math.max(0, Math.round(progress * baseHalf) + jitter);
    const cx = centre + Math.round((rand() - 0.5) * 2);
    const row = Math.min(rows - 1, apexRow + r);
    for (let c = cx - half; c <= cx + half; c++) {
      if (c >= 0 && c < cols) cells.add(row * cols + c);
    }
    tiers.push({ row, cx, half });
  }

  const trunkTop = Math.min(rows - 1, apexRow + height);
  const trunkBottom = Math.min(rows - 1, trunkTop + 1);
  for (let r = trunkTop; r <= trunkBottom; r++) {
    for (let c = centre - 1; c <= centre + 1; c++) {
      if (c >= 0 && c < cols) cells.add(r * cols + c);
    }
  }

  const star = { col: centre, row: Math.max(0, apexRow - 1) };
  cells.add(star.row * cols + star.col);

  const ornaments = [];
  const target = Math.max(1, Math.floor(height / 2));
  let attempts = 0;
  while (ornaments.length < target && attempts < 500) {
    attempts++;
    const tier = tiers[Math.floor(rand() * tiers.length)];
    const progress = (tier.row - apexRow) / height;
    if (progress < 0.12 || progress > 0.95 || tier.half < 1) continue;
    const col = tier.cx + Math.round((rand() * 2 - 1) * (tier.half - 1));
    if (col < 0 || col >= cols) continue;
    if (!cells.has(tier.row * cols + col)) continue;
    const clashes = ornaments.some(
      (o) => Math.max(Math.abs(o.col - col), Math.abs(o.row - tier.row)) < MIN_ORNAMENT_DISTANCE,
    );
    if (clashes) continue;
    ornaments.push({ col, row: tier.row });
  }

  return { cells, ornaments, star };
}
