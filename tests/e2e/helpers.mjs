export async function boot(page, path = '/?test=1') {
  await page.goto(path);
  await page.waitForFunction(() => window.__card && window.__card.ready);
  return page.evaluate(() => window.__card.ready);
}

export async function submit(page, name) {
  await page.evaluate((value) => window.__card.submit(value), name);
}
