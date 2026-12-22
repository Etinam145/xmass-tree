import { test, expect } from '@playwright/test';
import { boot } from './helpers.mjs';

test('music is preloaded before the visitor starts the show', async ({ page }) => {
  const musicRequests = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/audio/vitorviolinist.mp3')) {
      musicRequests.push(request.url());
    }
  });

  await boot(page);

  await expect(page.locator('#music')).toHaveAttribute('preload', 'auto');
  await expect(page.locator('#music-control')).toBeHidden();
  await page.waitForFunction(() => document.getElementById('music').readyState >= 2);

  const before = await page.evaluate(() => window.__card.audio());
  expect(before.src).toContain('/audio/vitorviolinist.mp3');
  expect(before.state).toBe('idle');
  expect(before.active).toBe(false);
  expect(before.paused).toBe(true);
  expect(musicRequests.length).toBeGreaterThan(0);
});

test('music starts with the animation and the wave icon pauses and resumes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await page.waitForFunction(() => document.getElementById('music').readyState >= 2);

  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');

  await page.waitForFunction(() => window.__card.audio().state === 'playing');
  const started = await page.evaluate(() => window.__card.audio());
  expect(started.active).toBe(true);
  expect(started.paused).toBe(false);

  await expect(page.locator('#music-control')).toBeVisible();
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'playing');
  await expect(page.locator('#music-toggle')).toHaveAttribute('aria-label', 'Pause music');
  await expect(page.locator('#music-control')).toContainText('Vitorviolinist');

  const box = await page.locator('#music-toggle').boundingBox();
  expect(box.x + box.width).toBeGreaterThan(390 - 30);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeLessThan(30);
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);

  const playingWave = await page.locator('.music-bars span').first().evaluate((el) => {
    const style = getComputedStyle(el);
    return { name: style.animationName, state: style.animationPlayState };
  });
  expect(playingWave.name).not.toBe('none');
  expect(playingWave.state).toBe('running');

  await page.click('#music-toggle');
  await page.waitForFunction(() => {
    const audio = window.__card.audio();
    return audio.state === 'paused' && audio.paused;
  });
  expect(await page.evaluate(() => window.__card.audio().paused)).toBe(true);
  expect(await page.evaluate(() => window.__card.audio().volume)).toBeLessThan(0.02);
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'paused');
  await expect(page.locator('#music-toggle')).toHaveAttribute('aria-label', 'Play music');
  const pausedWave = await page.locator('.music-bars span').first().evaluate((el) => {
    const style = getComputedStyle(el);
    return { name: style.animationName, state: style.animationPlayState };
  });
  expect(pausedWave.name === 'none' || pausedWave.state === 'paused').toBe(true);

  await page.click('#music-toggle');
  await page.waitForFunction(() => window.__card.audio().state === 'playing');
  expect(await page.evaluate(() => window.__card.audio().paused)).toBe(false);
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'playing');
});

test('the music control stays in the top-right corner at every size', async ({ page }) => {
  for (const [width, height] of [
    [360, 640],
    [768, 1024],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await boot(page);
    await page.fill('#name-input', 'Sam');
    await page.press('#name-input', 'Enter');

    const control = page.locator('#music-control');
    await expect(control).toBeVisible();
    const box = await page.locator('#music-toggle').boundingBox();
    expect(box.x).toBeGreaterThan(width * 0.75);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeLessThan(30);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThan(height);

    await page.click('#music-toggle');
    await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'paused');
  }
});

test('restarting stops the music and hides the control', async ({ page }) => {
  await boot(page);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.waitForFunction(() => window.__card.audio().state === 'playing');
  await page.evaluate(() => window.__card.advance(19));

  await page.keyboard.press('r');

  const after = await page.evaluate(() => window.__card.audio());
  expect(after.state).toBe('idle');
  expect(after.active).toBe(false);
  expect(after.paused).toBe(true);
  expect(after.currentTime).toBe(0);
  await expect(page.locator('#music-control')).toBeHidden();
});

test('poster mode never shows the music control', async ({ page }) => {
  await boot(page, '/?poster=1&test=1');
  await expect(page.locator('#music-control')).toBeHidden();
  expect(await page.evaluate(() => window.__card.audio().state)).toBe('idle');
});

test('music eases in to the balanced listening level', async ({ page }) => {
  await boot(page);
  await page.waitForFunction(() => document.getElementById('music').readyState >= 2);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.waitForFunction(() => window.__card.audio().state === 'playing');

  const early = await page.evaluate(() => window.__card.audio().volume);
  expect(early).toBeLessThan(0.3);

  await page.waitForFunction(
    () => Math.abs(window.__card.audio().volume - 0.62) < 0.01,
    null,
    { timeout: 5000 },
  );
  const settled = await page.evaluate(() => window.__card.audio().volume);
  expect(settled).toBeGreaterThan(0.6);
  expect(settled).toBeLessThanOrEqual(0.62);
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'playing');
});

test('music pauses when the page is hidden and resumes when it is visible again', async ({ page }) => {
  await boot(page);
  await page.waitForFunction(() => document.getElementById('music').readyState >= 2);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.waitForFunction(() => window.__card.audio().state === 'playing');

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(() => {
    const audio = window.__card.audio();
    return audio.state === 'paused' && audio.paused && audio.suspended;
  });
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'paused');

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(() => {
    const audio = window.__card.audio();
    return audio.state === 'playing' && !audio.paused && !audio.suspended;
  });
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'playing');
});

test('a manual pause survives leaving and returning to the page', async ({ page }) => {
  await boot(page);
  await page.waitForFunction(() => document.getElementById('music').readyState >= 2);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.waitForFunction(() => window.__card.audio().state === 'playing');

  await page.click('#music-toggle');
  await page.waitForFunction(() => {
    const audio = window.__card.audio();
    return audio.state === 'paused' && audio.paused;
  });

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(220);
  let audio = await page.evaluate(() => window.__card.audio());
  expect(audio.state).toBe('paused');
  expect(audio.suspended).toBe(false);
  expect(audio.paused).toBe(true);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(220);
  audio = await page.evaluate(() => window.__card.audio());
  expect(audio.state).toBe('paused');
  expect(audio.paused).toBe(true);
  await expect(page.locator('#music-toggle')).toHaveAttribute('data-state', 'paused');
  await expect(page.locator('#music-toggle')).toHaveAttribute('aria-label', 'Play music');
});

test('pagehide pauses a playing track and pageshow resumes it', async ({ page }) => {
  await boot(page);
  await page.waitForFunction(() => document.getElementById('music').readyState >= 2);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.waitForFunction(() => window.__card.audio().state === 'playing');

  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
  });
  await page.waitForFunction(() => {
    const audio = window.__card.audio();
    return audio.state === 'paused' && audio.paused && audio.suspended;
  });

  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await page.waitForFunction(() => {
    const audio = window.__card.audio();
    return audio.state === 'playing' && !audio.paused && !audio.suspended;
  });
});
