import { test, expect } from '@playwright/test';
import { boot } from './helpers.mjs';

test('shell loads', async ({ page }) => {
  await boot(page);
  await expect(page).toHaveTitle(/Merry Christmas/);
  await expect(page.locator('#card')).toBeVisible();
  await expect(page.locator('#name-input')).toBeVisible();
});

test('the canvas is centred in the viewport', async ({ page }) => {
  for (const [width, height] of [[1200, 700], [1280, 701], [360, 640]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const box = await page.locator('#card').boundingBox();
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThanOrEqual(2);
    expect(Math.abs(box.y + box.height / 2 - height / 2)).toBeLessThanOrEqual(2);
    expect(box.width).toBeLessThanOrEqual(width);
    expect(box.height).toBeLessThanOrEqual(height);
  }
});
