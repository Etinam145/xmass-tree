import { test, expect } from '@playwright/test';

test('no third-party requests after load', async ({ page }) => {
  const external = [];
  page.on('request', (request) => {
    let url;
    try {
      url = new URL(request.url());
    } catch {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (url.hostname !== '127.0.0.1') external.push(request.url());
  });

  await page.goto('/?test=1');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(19));

  expect(external).toEqual([]);
});

test('the share flow does not contact a third party', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: async () => {},
      configurable: true,
    });
  });
  const external = [];
  page.on('request', (request) => {
    let url;
    try {
      url = new URL(request.url());
    } catch {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (url.hostname !== '127.0.0.1') external.push(request.url());
  });

  await page.goto('/?test=1&from=Ada');
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(27));
  await page.click('#pass-it-on');
  await page.fill('#share-name', 'Ada');
  await page.click('#share-button');
  await page.waitForTimeout(300);

  expect(external).toEqual([]);
});
