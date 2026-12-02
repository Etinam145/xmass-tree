import { MAX_NAME_LENGTH } from './name.js';

export function normalizeSender(raw) {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ');
  return Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('');
}

export function parseSender(search) {
  return normalizeSender(new URLSearchParams(search).get('from') ?? '');
}

export function buildShareUrl(href, sender) {
  const url = new URL(href);
  const name = normalizeSender(sender);
  url.searchParams.delete('from');
  url.searchParams.delete('test');
  url.searchParams.delete('poster');
  if (name) url.searchParams.set('from', name);
  return url.toString();
}

export function senderLine(sender) {
  const name = normalizeSender(sender);
  return name ? `— from ${name}` : '';
}
