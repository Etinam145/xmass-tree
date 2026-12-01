import { test, expect } from '@playwright/test';

test('R restarts name entry from idle', async ({ page }) => {
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  await page.keyboard.press('r');
  expect(await page.evaluate(() => window.__card.phase())).toBe('NAME_ENTRY');
});

test('typing an R in the share name keeps the panel open', async ({ page }) => {
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  await page.click('#pass-it-on');
  await page.fill('#share-name', '');
  await page.type('#share-name', 'Robert');
  expect(await page.evaluate(() => window.__card.phase())).toBe('IDLE');
  await expect(page.locator('#share-name')).toHaveValue('Robert');
});

test('tapping the star triggers the easter egg', async ({ page }) => {
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(12));
  const p = await page.evaluate(() => window.__card.starPoint());
  await page.mouse.click(p.x, p.y);
  expect(await page.evaluate(() => window.__card.effect())).toBeGreaterThan(0);
});

test('reduced motion renders a static poster with the greeting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?test=1');
  await page.evaluate(() => window.__card.submit('Sam'));
  expect(await page.evaluate(() => window.__card.isStatic())).toBe(true);
  expect(await page.evaluate(() => window.__card.ariaText())).toContain('Merry Christmas, Sam.');
  expect(await page.evaluate(() => window.__card.frames())).toBe(0);
});
