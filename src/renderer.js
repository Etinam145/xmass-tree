export const PALETTE = {
  bg: '#05070d',
  dark: '#0b1220',
  snow: '#dfeaff',
  snowMid: '#9fb3d9',
  snowFar: '#5b6b8c',
  tree: '#1f6b3a',
  treeHi: '#2f9a52',
  trunk: '#6b4a2f',
  gold: '#f2c14e',
  red: '#e4572e',
  blue: '#5fb3f2',
  green: '#7bd389',
  white: '#fff6d5',
};

export function createRenderer(canvas, grid) {
  const { cols, rows, cellWidth, cellHeight, dpr } = grid;
  canvas.width = Math.round(cols * cellWidth * dpr);
  canvas.height = Math.round(rows * cellHeight * dpr);
  canvas.style.width = `${cols * cellWidth}px`;
  canvas.style.height = `${rows * cellHeight}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  return {
    cols,
    rows,
    ctx,
    clear() {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, cols * cellWidth, rows * cellHeight);
    },
    cell(col, row, glyph, color, alpha = 1) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.font = `${cellHeight}px ui-monospace, SFMono-Regular, Consolas, monospace`;
      ctx.fillText(glyph, (col + 0.5) * cellWidth, (row + 0.5) * cellHeight);
      ctx.globalAlpha = 1;
    },
    present() {},
  };
}
