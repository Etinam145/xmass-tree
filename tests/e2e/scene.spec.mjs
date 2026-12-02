import { test, expect } from '@playwright/test';

test('the cold-open canvas is alive before the tree', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  const ok = await page.evaluate(() => window.__card.ready);
  expect(ok).toBe(true);
  const sample = await page.evaluate(() => window.__card.sample());
  expect(sample.variance).toBeGreaterThan(1);
});
