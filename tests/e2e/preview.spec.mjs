import { test, expect } from '@playwright/test';
import { boot } from './helpers.mjs';

test('poster mode renders a finished 1200x630 scene without interactive UI', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  const ready = await boot(page, '/?poster=1&test=1');
  expect(ready).toBe(true);
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
  await expect(page.locator('#name-input')).toBeHidden();
  await expect(page.locator('#pass-it-on')).toBeHidden();
  const box = await page.locator('#card').boundingBox();
  expect(box.width).toBe(1200);
  expect(box.height).toBe(630);
  const meta = await page.getAttribute('meta[property="og:image"]', 'content');
  expect(meta).toContain('og-image.png');
  const sample = await page.evaluate(() => window.__card.sample());
  expect(sample.variance).toBeGreaterThan(2);
});
