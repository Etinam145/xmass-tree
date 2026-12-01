export function wrapText(text, width) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (line.length + 1 + word.length <= width) {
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
  const value = String(text);
  if (value.length >= width) return value;
  const left = Math.floor((width - value.length) / 2);
  const right = width - value.length - left;
  return `${' '.repeat(left)}${value}${' '.repeat(right)}`;
}
