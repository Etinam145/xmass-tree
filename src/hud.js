import { spacedName, fitBanner } from './name.js';
import { wrapText, displayWidth } from './text.js';
import { senderLine } from './links.js';

function centredRow(text, hud, row, alpha) {
  return {
    text,
    row,
    col: Math.max(0, Math.round((hud.cols - displayWidth(text)) / 2)),
    alpha,
  };
}

export function layoutHud({
  name = '',
  sender = '',
  bannerUsed = false,
  bannerAlpha = 0,
  bannerLift = 0,
  greetingAlpha = 0,
  hud,
}) {
  const bannerText = spacedName(name);
  let banner = null;
  if (bannerUsed && bannerAlpha > 0 && fitBanner(name, hud.cols)) {
    banner = centredRow(bannerText, hud, Math.round(hud.rows * 0.55), bannerAlpha);
    banner.lift = bannerLift;
  }

  let greeting = [];
  let senderRow = null;

  if (greetingAlpha > 0) {
    const sentence = name ? `Merry Christmas, ${name}.` : 'Merry Christmas.';
    const lines = wrapText(sentence, Math.max(8, hud.cols - 4));
    const from = senderLine(sender);
    const bottom = hud.rows - 3;
    const startRow = Math.max(0, bottom - (from ? 1 : 0) - lines.length + 1);

    greeting = lines.map((text, i) =>
      centredRow(text, hud, startRow + i, greetingAlpha),
    );

    if (from) senderRow = centredRow(from, hud, bottom, greetingAlpha);
  }

  return { banner, greeting, sender: senderRow };
}

export function drawHud(ctx, layout, hud) {
  if (!ctx) return;
  if (typeof ctx.setTransform === 'function' && hud.dpr) {
    ctx.setTransform(hud.dpr, 0, 0, hud.dpr, 0, 0);
  }
  ctx.clearRect(0, 0, hud.cols * hud.cellWidth, hud.rows * hud.cellHeight);

  const fontSize = Math.round(hud.cellHeight * 0.78);
  ctx.font = `500 ${fontSize}px "IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = Math.max(4, hud.cellWidth * 0.5);

  const paint = (line, color, outline = false) => {
    ctx.globalAlpha = line.alpha;
    ctx.fillStyle = color;
    const x = (line.col + displayWidth(line.text) / 2) * hud.cellWidth;
    const y = (line.row + 0.5 - (line.lift || 0)) * hud.cellHeight;
    if (outline) {
      ctx.lineWidth = Math.max(2, hud.cellWidth * 0.42);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(5, 7, 13, 0.92)';
      ctx.strokeText(line.text, x, y);
    }
    ctx.fillText(line.text, x, y);
  };

  if (layout.banner) {
    ctx.font = `600 ${Math.round(hud.cellHeight * 1.55)}px "IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, monospace`;
    ctx.shadowBlur = Math.max(8, hud.cellWidth * 1.1);
    paint(layout.banner, '#ffe6a3', true);
    ctx.font = `500 ${fontSize}px "IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, monospace`;
    ctx.shadowBlur = Math.max(4, hud.cellWidth * 0.5);
  }
  for (const line of layout.greeting) paint(line, '#fff4e2');
  if (layout.sender) paint(layout.sender, '#a9d8ff');

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}
