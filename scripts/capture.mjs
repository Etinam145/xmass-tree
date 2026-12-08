import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 4173);
const ORIGIN = `http://127.0.0.1:${PORT}`;

const args = process.argv.slice(2);
function argValue(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

const stage = String(argValue('--stage', '2'));
const outDir = path.join('.superpowers', 'checkpoints', `stage${stage}`);

const VIEWPORTS = [
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'desktop-1280x800', width: 1280, height: 800 },
];

const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  stdio: 'ignore',
  env: { ...process.env, PORT: String(PORT) },
});

async function waitForServer(attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${ORIGIN}/?poster=1&test=1`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`capture server did not start on ${ORIGIN}`);
}

let browser = null;
try {
  await mkdir(outDir, { recursive: true });
  await waitForServer();
  browser = await chromium.launch({ channel: 'msedge' });

  for (const viewport of VIEWPORTS) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    });

    await page.goto(`${ORIGIN}/?poster=1&test=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__card && window.__card.ready);
    await page.evaluate(() => window.__card.ready);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    const out = path.join(outDir, `${viewport.name}.png`);
    await page.screenshot({ path: out, fullPage: false });
    await page.close();

    if (errors.length) {
      throw new Error(`console errors at ${viewport.name}:\n${errors.join('\n')}`);
    }
    console.log(`wrote ${out}`);
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
