export function wrapText(text, width) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let line = '';
  for (const word of words) {
    const lineLength = Array.from(line).length;
    const wordLength = Array.from(word).length;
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
  if (chars.length >= width) return chars.join('');
  const left = Math.floor((width - chars.length) / 2);
  const right = width - chars.length - left;
  return `${' '.repeat(left)}${chars.join('')}${' '.repeat(right)}`;
}
