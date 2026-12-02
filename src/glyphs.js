export const RAMP = [' ', '.', ':', ';', '*', '+', 'o', '#', '%', '@'];
export const EDGE_GLYPHS = ['-', '|', '/', '\\'];
export const ATLAS_GLYPHS = [...RAMP, ...EDGE_GLYPHS];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function chooseGlyph({ luma, edge = 0, gx = 0, gy = 0, shimmer = 0 }) {
  if (edge) {
    let edgeIndex = 1;
    if (Math.abs(gy) > Math.abs(gx)) edgeIndex = 1;
    else if (Math.abs(gx) > Math.abs(gy)) edgeIndex = 0;
    else edgeIndex = gx * gy >= 0 ? 2 : 3;
    return {
      glyph: EDGE_GLYPHS[edgeIndex],
      index: RAMP.length + edgeIndex,
      edge: 1,
    };
  }

  let index = Math.round(clamp(luma, 0, 1) * (RAMP.length - 1));
  if (clamp(luma, 0, 1) <= 0.92 && Math.abs(shimmer) >= 0.05) {
    index = clamp(index + Math.sign(shimmer), 0, RAMP.length - 1);
  }
  return { glyph: RAMP[index], index, edge: 0 };
}

export function atlasLayout(count) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
  const rows = Math.max(1, Math.ceil(count / cols));
  return { cols, rows, count };
}

export function atlasUV(index, layout) {
  const col = index % layout.cols;
  const row = Math.floor(index / layout.cols);
  const pad = 0.02;
  return {
    u0: (col + pad) / layout.cols,
    v0: (row + pad) / layout.rows,
    u1: (col + 1 - pad) / layout.cols,
    v1: (row + 1 - pad) / layout.rows,
  };
}
