import { test, expect } from '@playwright/test';

test('submitting before the world is ready still plays the show', async ({ page }) => {
  await page.route('**/vendor/three/three.module.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.submitEarly('Sam'));
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.advance(19));
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  expect(await page.evaluate(() => window.__card.name())).toBe('Sam');
});

test('without WebGL2 the poster and greeting still work', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  expect(await page.evaluate(() => window.__card.ready)).toBe(false);
  await page.fill('#name-input', 'Sam');
  await page.press('#name-input', 'Enter');
  await expect(page.locator('#fallback-greeting')).toContainText('Merry Christmas, Sam.');
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
});

test('skip jumps to the greeting without replaying the build', async ({ page }) => {
  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(4));
  await page.evaluate(() => window.__card.skip());
  expect(await page.evaluate(() => window.__card.phase())).toBe('GREETING');
  expect((await page.evaluate(() => window.__card.tracks())).build).toBe(1);
});
