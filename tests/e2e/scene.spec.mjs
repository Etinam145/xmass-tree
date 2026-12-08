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

test('the platform, ghost, and build tracks drive the world', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(0.5)); // t=0.5
  expect((await page.evaluate(() => window.__card.tracks())).platform).toBe(0);
  await page.evaluate(() => window.__card.advance(2.5)); // t=3.0
  expect((await page.evaluate(() => window.__card.tracks())).platform).toBeGreaterThan(0.5);
  await page.evaluate(() => window.__card.advance(1.5)); // t=4.5
  expect((await page.evaluate(() => window.__card.tracks())).ghost).toBeGreaterThan(0.5);
  await page.evaluate(() => window.__card.advance(2.5)); // t=7.0
  const build = (await page.evaluate(() => window.__card.tracks())).build;
  expect(build).toBeGreaterThan(0.35);
  expect(build).toBeLessThan(0.75);
  await page.evaluate(() => window.__card.advance(3.5)); // t=10.5
  expect((await page.evaluate(() => window.__card.tracks())).build).toBe(1);
});
