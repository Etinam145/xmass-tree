export async function shareOrCopy(url, { nav = globalThis.navigator, title = 'Merry Christmas' } = {}) {
  try {
    if (nav && typeof nav.share === 'function') {
      await nav.share({ url, title });
      return 'shared';
    }
  } catch {
    // fall through to the clipboard
  }

  try {
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      await nav.clipboard.writeText(url);
      return 'copied';
    }
  } catch {
    // fall through to the caller's selectable-link fallback
  }

  return 'failed';
}
