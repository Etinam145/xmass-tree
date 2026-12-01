import { test, expect } from '@playwright/test';

test('typing a name plays through to a personalised greeting', async ({ page }) => {
  await page.goto('/?test=1');
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.evaluate(() => window.__card.advance(12));
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
});

test('long names fall back to greeting-only', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('a'.repeat(24)));
  expect(await page.evaluate(() => window.__card.bannerUsed())).toBe(false);
});
