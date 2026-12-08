import { test, expect } from '@playwright/test';
import { boot, submit } from './helpers.mjs';

test('a sender in the link is attributed in the greeting', async ({ page }) => {
  await boot(page, '/?test=1&from=Ada');
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(19));
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('— from Ada');
});

test('malformed sender is treated as anonymous', async ({ page }) => {
  await boot(page, '/?test=1&from=%00%20');
  await submit(page, 'Sam');
  expect(await page.evaluate(() => window.__card.sender())).toBe('');
});

test('sharing signs the link and uses the share sheet', async ({ page }) => {
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(navigator, 'share', {
      value: async (data) => { window.__shared.push(data.url); },
      configurable: true,
    });
  });
  await boot(page);
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(19));
  await page.click('#pass-it-on');
  await page.fill('#share-name', 'Ada');
  await page.click('#share-button');
  const url = await page.evaluate(() => window.__shared[0]);
  expect(url).toContain('from=Ada');
  await expect(page.locator('#share-result')).toHaveText(/shared/i);
});

test('without a share sheet it copies the link', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t) => { window.__copied.push(t); } },
      configurable: true,
    });
  });
  await boot(page);
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(19));
  await page.click('#pass-it-on');
  await page.click('#share-button');
  expect(await page.evaluate(() => window.__copied.length)).toBe(1);
  await expect(page.locator('#share-result')).toHaveText(/link copied/i);
});
