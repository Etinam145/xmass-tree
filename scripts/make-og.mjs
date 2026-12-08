import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 4173);
const URL = `http://127.0.0.1:${PORT}/?poster=1&test=1`;

const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  stdio: 'ignore',
  env: { ...process.env, PORT: String(PORT) },
});

async function waitForServer(attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(URL);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`poster server did not start on ${URL}`);
}

try {
  await waitForServer();
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'og-image.png' });
  await browser.close();
  console.log(`wrote og-image.png (1200x630) from ${URL}`);
} finally {
  server.kill();
}
