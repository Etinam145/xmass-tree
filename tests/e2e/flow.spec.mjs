import { test, expect } from '@playwright/test';
import { boot, submit } from './helpers.mjs';

test('typing a name plays through to a personalised greeting', async ({ page }) => {
  await boot(page);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await page.evaluate(() => window.__card.advance(19));
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
});

test('long names fall back to greeting-only', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await boot(page);
  await submit(page, 'a'.repeat(24));
  expect(await page.evaluate(() => window.__card.bannerUsed())).toBe(false);
});

test('emoji names fall back to greeting-only', async ({ page }) => {
  await boot(page);
  await submit(page, 'Sam 😀');
  expect(await page.evaluate(() => window.__card.bannerUsed())).toBe(false);
});

test('the typo guard offers an edit and then fades', async ({ page }) => {
  await boot(page);
  await submit(page, 'Sam');
  await expect(page.locator('#typo-guard')).toBeVisible();
  await page.click('#typo-guard');
  expect(await page.evaluate(() => window.__card.phase())).toBe('NAME_ENTRY');

  await submit(page, 'Sam');
  await expect(page.locator('#typo-guard')).toBeVisible();
  await page.waitForTimeout(1700);
  await expect(page.locator('#typo-guard')).toBeHidden();
});

test('the live region only changes on phase changes, not every frame', async ({ page }) => {
  await boot(page);
  const mutations = await page.evaluate(async () => {
    const el = document.getElementById('a11y');
    let count = 0;
    const observer = new MutationObserver((records) => {
      count += records.length;
    });
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    window.__card.submit('Sam');
    for (let i = 0; i < 30; i++) window.__card.advance(0.1);
    await new Promise((resolve) => setTimeout(resolve, 0));
    observer.disconnect();
    return count;
  });
  expect(mutations).toBeLessThanOrEqual(3);
});
