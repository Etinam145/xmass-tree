import { spawn } from 'node:child_process';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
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

const PHONE = { width: 390, height: 844 };
const STILL_TIMES = [3, 7, 11, 14, 17];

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

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function waitForFrames(page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}

async function captureStage2(browser) {
  for (const viewport of VIEWPORTS) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
    });
    const errors = watchErrors(page);

    await page.goto(`${ORIGIN}/?poster=1&test=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__card && window.__card.ready);
    await page.evaluate(() => window.__card.ready);
    await waitForFrames(page);

    const out = path.join(outDir, `${viewport.name}.png`);
    await page.screenshot({ path: out, fullPage: false });
    await page.close();

    if (errors.length) {
      throw new Error(`console errors at ${viewport.name}:\n${errors.join('\n')}`);
    }
    console.log(`wrote ${out}`);
  }
}

async function captureStage4Stills(browser) {
  const page = await browser.newPage({
    viewport: PHONE,
    deviceScaleFactor: 1,
  });
  const errors = watchErrors(page);

  await page.goto(`${ORIGIN}/?test=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));
  // Stills are deterministic and skip the real-time typo-guard fade.
  await page.evaluate(() => document.getElementById('typo-guard')?.classList.add('hidden'));

  let now = 0;
  for (const t of STILL_TIMES) {
    await page.evaluate((delta) => window.__card.advance(delta), t - now);
    now = t;
    await waitForFrames(page);
    await page.waitForTimeout(80);
    const out = path.join(outDir, `phone-${t}s.png`);
    await page.screenshot({ path: out, fullPage: false });
    console.log(`wrote ${out}`);
  }

  await page.close();
  if (errors.length) {
    throw new Error(`console errors during stills:\n${errors.join('\n')}`);
  }
}

async function captureStage4Video(browser) {
  const rawDir = path.join(outDir, 'raw');
  await rm(rawDir, { recursive: true, force: true });
  await mkdir(rawDir, { recursive: true });

  const context = await browser.newContext({
    viewport: PHONE,
    deviceScaleFactor: 1,
    recordVideo: { dir: rawDir, size: PHONE },
  });
  const page = await context.newPage();
  const errors = watchErrors(page);

  await page.goto(`${ORIGIN}/?test=1&play=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__card && window.__card.ready);
  await page.evaluate(() => window.__card.ready);
  await page.evaluate(() => window.__card.submit('Sam'));

  await page.waitForTimeout(19_000);

  const video = page.video();
  await page.close();
  await context.close();

  const source = video ? await video.path() : null;
  if (!source) throw new Error('Playwright did not produce a video');

  const out = path.join(outDir, 'phone-18s.webm');
  await rename(source, out);
  await rm(rawDir, { recursive: true, force: true });

  if (errors.length) {
    throw new Error(`console errors during video:\n${errors.join('\n')}`);
  }
  const files = await readdir(outDir);
  console.log(`wrote ${out}`);
  console.log(`stage4 files: ${files.join(', ')}`);
}

let browser = null;
try {
  await mkdir(outDir, { recursive: true });
  await waitForServer();
  browser = await chromium.launch({ channel: 'msedge' });

  if (stage === '4') {
    await captureStage4Stills(browser);
    await captureStage4Video(browser);
  } else if (stage === '5') {
    await captureStage2(browser);
    await captureStage4Video(browser);
  } else {
    await captureStage2(browser);
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
