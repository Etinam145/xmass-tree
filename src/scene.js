import { PALETTE } from './renderer.js';
import { spacedName } from './name.js';
import { senderLine } from './links.js';
import { wrapText, centre } from './text.js';

const SNOW_COLOURS = [PALETTE.snow, PALETTE.snowMid, PALETTE.snowFar];const ORNAMENT_COLOURS = [PALETTE.gold, PALETTE.red, PALETTE.blue, PALETTE.green];
const LIT_PHASES = ['LIGHTS', 'STAR', 'BANNER', 'GREETING', 'IDLE'];

function drawRow(renderer, cols, row, text, colour, rows) {
  if (row < 0 || row >= rows) return;
  const chars = Array.from(text);
  const padded = chars.length >= cols ? chars.slice(0, cols) : [...chars, ...Array(cols - chars.length).fill(' ')];
  for (let col = 0; col < cols; col++) {
    renderer.cell(col, row, padded[col], colour);
  }
}

function drawSnow(renderer, snow, cols, rows) {
  for (const flake of snow) {
    const layer = Math.min(2, Math.max(0, flake.layer));
    const glyph = layer === 0 ? '*' : '.';
    renderer.cell(
      Math.floor(flake.x) % cols,
      Math.floor(flake.y) % rows,
      glyph,
      SNOW_COLOURS[layer],
      layer === 2 ? 0.55 : 0.9,
    );
  }
}

function visibleTreeRows(tree, cols, phase, t) {
  const rows = [...new Set([...tree.cells].map((index) => Math.floor(index / cols)))].sort(
    (a, b) => a - b,
  );
  if (phase === 'COLD_OPEN' || phase === 'NAME_ENTRY' || phase === 'DISSOLVE') return new Set();
  if (phase === 'BUILD') {
    const progress = Math.min(1, Math.max(0, (t - 0.4) / 1.0));
    return new Set(rows.slice(0, Math.ceil(rows.length * progress)));
  }
  return new Set(rows);
}

export function drawScene(renderer, state) {
  const { cols, rows } = renderer;
  const { phase, t, tree, snow, name, sender, bannerUsed, effect } = state;

  renderer.clear();
  drawSnow(renderer, snow, cols, rows);

  const shownRows = visibleTreeRows(tree, cols, phase, t);
  for (const index of tree.cells) {
    const row = Math.floor(index / cols);
    if (!shownRows.has(row)) continue;
    const col = index % cols;
    const highlight = index % 7 === 0;
    renderer.cell(
      col,
      row,
      index % 5 === 0 ? '^' : '*',
      highlight ? PALETTE.treeHi : PALETTE.tree,
      highlight ? 1 : 0.92,
    );
  }

  if (LIT_PHASES.includes(phase)) {
    tree.ornaments.forEach((ornament, index) => {
      if (t < 1.4 + index * 0.12) return;
      renderer.cell(
        ornament.col,
        ornament.row,
        'o',
        effect > 0 ? PALETTE.white : ORNAMENT_COLOURS[index % ORNAMENT_COLOURS.length],
        effect > 0 ? 1 : 0.9,
      );
    });
  }

  if (phase === 'STAR' || phase === 'BANNER' || phase === 'GREETING' || phase === 'IDLE') {
    const flare = effect > 0 ? 1 : 0.7 + 0.25 * Math.sin(t * 3);
    renderer.cell(tree.star.col, tree.star.row, '✦', PALETTE.white, flare);
    if (effect > 0) {
      for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        renderer.cell(tree.star.col + dc, tree.star.row + dr, '+', PALETTE.gold, 0.75);
      }
    }
  }

  const treeRows = [...new Set([...tree.cells].map((index) => Math.floor(index / cols)))];
  const maxRow = treeRows.length ? Math.max(...treeRows) : Math.floor(rows / 2);
  let textRow = Math.max(0, Math.min(rows - 7, maxRow + 2));

  if (phase === 'BANNER' && bannerUsed) {
    drawRow(renderer, cols, textRow, centre(spacedName(name), cols), PALETTE.gold, rows);
  }

  if (phase === 'GREETING' || phase === 'IDLE') {
    const greeting = name ? `Merry Christmas, ${name}.` : 'Merry Christmas.';
    for (const line of wrapText(greeting, cols)) {
      if (textRow >= rows) break;
      drawRow(renderer, cols, textRow++, centre(line, cols), PALETTE.white, rows);
    }
    const from = senderLine(sender);
    if (from && textRow < rows) {
      drawRow(renderer, cols, textRow, centre(from, cols), PALETTE.snowMid, rows);
    }
  }
}
