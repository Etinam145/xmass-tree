import { test, expect } from '@playwright/test';
import { boot, submit } from './helpers.mjs';

test('R restarts name entry from idle', async ({ page }) => {
  await boot(page);
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(19));
  await page.keyboard.press('r');
  expect(await page.evaluate(() => window.__card.phase())).toBe('NAME_ENTRY');
});

test('typing an R in the share name keeps the panel open', async ({ page }) => {
  await boot(page);
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(27));
  await page.click('#pass-it-on');
  await page.fill('#share-name', '');
  await page.type('#share-name', 'Robert');
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  await expect(page.locator('#share-name')).toHaveValue('Robert');
});

test('tapping the star triggers the easter egg', async ({ page }) => {
  await boot(page);
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(19));
  const p = await page.evaluate(() => window.__card.starPoint());
  await page.mouse.click(p.x, p.y);
  expect(await page.evaluate(() => window.__card.effect())).toBeGreaterThan(0);
});

test('pass it on appears ten seconds after the greeting starts', async ({ page }) => {
  await boot(page);
  await submit(page, 'Sam');
  await page.evaluate(() => window.__card.advance(25.9));
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
  await expect(page.locator('#pass-it-on')).toBeHidden();

  await page.evaluate(() => window.__card.advance(0.2));
  await expect(page.locator('#pass-it-on')).toBeVisible();
});

test('reduced motion renders a static poster with the greeting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await boot(page);
  await submit(page, 'Sam');
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
  expect(await page.evaluate(() => window.__card.frames())).toBe(0);
});

test('reduced motion reveals pass it on ten seconds after the greeting', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await boot(page);
  await submit(page, 'Sam');
  await expect(page.locator('#pass-it-on')).toBeHidden();

  await page.clock.fastForward(5000);
  await expect(page.locator('#pass-it-on')).toBeHidden();

  await page.clock.fastForward(6000);
  await expect(page.locator('#pass-it-on')).toBeVisible();
});
