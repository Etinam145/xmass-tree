import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 4173);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const THROTTLE = Number(process.env.PERF_THROTTLE ?? 4);
const SAMPLE_SECONDS = Number(process.env.PERF_SECONDS ?? 3);

let server = null;

async function serverIsUp() {
  try {
    const res = await fetch(`${ORIGIN}/?test=1`);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await serverIsUp()) return;
  server = spawn(process.execPath, ['scripts/serve.mjs'], {
    stdio: 'ignore',
    env: { ...process.env, PORT: String(PORT) },
  });
  for (let i = 0; i < 60; i++) {
    if (await serverIsUp()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`perf server did not start on ${ORIGIN}`);
}

let browser = null;
try {
  await ensureServer();
  browser = await chromium.launch({ channel: 'msedge' });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(`${ORIGIN}/?test=1&play=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  await page.evaluate(() => window.__card.advance(19));

  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  await page.waitForTimeout(500);

  const before = await page.evaluate(() => window.__card.frames());
  const tierBefore = await page.evaluate(() => window.__card.quality());
  const started = Date.now();
  await page.waitForTimeout(SAMPLE_SECONDS * 1000);
  const elapsed = (Date.now() - started) / 1000;
  const after = await page.evaluate(() => window.__card.frames());
  const tierAfter = await page.evaluate(() => window.__card.quality());

  const fps = (after - before) / elapsed;
  console.log(
    JSON.stringify(
      {
        viewport: '390x844@2x',
        cpuThrottle: THROTTLE,
        seconds: Number(elapsed.toFixed(2)),
        frames: after - before,
        fps: Number(fps.toFixed(1)),
        tierBefore,
        tierAfter,
      },
      null,
      2,
    ),
  );
  if (errors.length) console.error(`page errors:\n${errors.join('\n')}`);
} finally {
  if (browser) await browser.close();
  if (server) server.kill();
}
