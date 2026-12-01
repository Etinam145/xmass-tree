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
  const chars = Array.from(name).length;
  return chars <= MAX_NAME_LENGTH && 2 * chars - 1 <= cols - 4;
}
