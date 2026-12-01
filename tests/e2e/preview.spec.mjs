import { test, expect } from '@playwright/test';

test('poster mode renders without interactive UI', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto('/?poster=1');
  await expect(page.locator('#card')).toBeVisible();
  await expect(page.locator('#name-input')).toBeHidden();
  await expect(page.locator('#pass-it-on')).toBeHidden();
  const meta = await page.getAttribute('meta[property="og:image"]', 'content');
  expect(meta).toContain('og-image.png');
});
