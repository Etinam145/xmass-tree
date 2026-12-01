import { test, expect } from '@playwright/test';

test('shell loads', async ({ page }) => {
  await page.goto('/?test=1');
  await expect(page).toHaveTitle(/Merry Christmas/);
  await expect(page.locator('#card')).toBeVisible();
  await expect(page.locator('#name-input')).toBeVisible();
});
