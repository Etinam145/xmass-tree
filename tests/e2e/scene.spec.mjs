import { test, expect } from '@playwright/test';

test('the cold-open canvas is alive before the tree', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  const ok = await page.evaluate(() => window.__card.ready);
  expect(ok).toBe(true);
  const sample = await page.evaluate(() => window.__card.sample());
  expect(sample.variance).toBeGreaterThan(1);
});

test('the environment is visible at both portrait and desktop sizes', async ({ page }) => {
  for (const size of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size);
    await page.goto('/?test=1');
    await page.waitForFunction(() => window.__card && window.__card.ready);
    const sample = await page.evaluate(() => window.__card.sample());
    expect(sample.variance).toBeGreaterThan(2);
    expect(await page.evaluate(() => window.__card.phase())).toBe('COLD_OPEN');
  }
});
