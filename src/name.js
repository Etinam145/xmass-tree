export const MAX_NAME_LENGTH = 24;

export function normalizeName(raw) {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  const chars = Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('');
  return chars.length ? chars : 'friend';
}

export function spacedName(name) {
  return Array.from(name).join(' ');
}

export function fitBanner(name, cols) {
  const chars = Array.from(name);
  const singleCell = chars.every(
    (ch) => ch.codePointAt(0) <= 0xffff && !/[\p{M}\p{Extended_Pictographic}]/u.test(ch),
  );
  return singleCell && chars.length <= MAX_NAME_LENGTH && 2 * chars.length - 1 <= cols - 4;
}
