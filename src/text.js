const WIDE_GLYPH =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}\u3000-\u303f\uff01-\uff60\uffe0-\uffe6]/u;

export function isWide(ch) {
  return WIDE_GLYPH.test(ch);
}

export function displayWidth(text) {
  let width = 0;
  for (const ch of Array.from(text)) width += isWide(ch) ? 2 : 1;
  return width;
}

export function wrapText(text, width) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let line = '';
  for (const word of words) {
    const lineLength = displayWidth(line);
    const wordLength = displayWidth(word);
    if (!line) {
      line = word;
    } else if (lineLength + 1 + wordLength <= width) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function centre(text, width) {
  const chars = Array.from(String(text));
  const used = displayWidth(text);
  if (used >= width) return chars.join('');
  const left = Math.floor((width - used) / 2);
  const right = width - used - left;
  return `${' '.repeat(left)}${chars.join('')}${' '.repeat(right)}`;
}
