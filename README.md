# Merry Christmas — an animated ASCII card

A small, shareable Christmas card. The visitor types their name, and the tree
grows, lights up, and spells their name in lights before settling into a
greeting. No build step, no framework, no accounts — just static files.

## What it is

- A canvas-rendered character grid: procedural tree, snow, and a personalised show.
- Name entry on first visit; the card can be passed on with `?from=<name>` so the
  recipient sees who sent it (`— from Ada`).
- Long names skip the mid-show banner and go straight to the greeting.
- Reduced-motion visitors get a static poster version.
- Light Easter egg: tap the star.
- Visitors' names stay on their device; only a name they choose to share is
  written into the link they send.

## Run locally

```bash
npm install
npm run serve
```

Open http://127.0.0.1:4173.

## Test

```bash
npm run test:unit    # Node test runner, pure logic
npm run test:e2e     # Playwright against Edge (channel: msedge)
```

The end-to-end suite starts its own server on port 4173 and uses the locally
installed Microsoft Edge, so no browser download is needed.

## Deploy

It is a static folder. Push it to any static host — GitHub Pages, Netlify, or
Vercel — with the repository root as the publish directory. There is nothing to
compile. Keep `index.html`, `css/`, `src/`, `favicon.svg`, and `og-image.png`
together.

At publish time, change the `og:image` meta tag in `index.html` to the absolute
URL of the deployed `og-image.png`, for example
`https://your-site.example/og-image.png`. Most link-preview crawlers require an
absolute URL.

## How the `?from=` link works

- `?from=Ada` is read and shown only in the closing line, after the greeting.
- Sharing from the card rebuilds the URL with the sharer's optional name,
  replacing any previous sender rather than chaining them.
- Malformed or empty sender values are ignored (treated as anonymous).
- The share fallback chain is: native share sheet → clipboard → a selectable
  link shown in the panel.

## Regenerate the preview image

```bash
npm run og
```

This starts the local server, opens `/?poster=1` in Edge at 1200×630, and writes
`og-image.png`. Re-run it whenever the poster composition changes.

## Project shape

```
index.html          shell and metadata
css/card.css        layout, safe areas, focus styles
src/app.js          boot, clock, input, idle interactions, sharing
src/scene.js        draws tree, snow, banner, greeting
src/renderer.js     canvas character grid
src/tree.js         seeded procedural tree and ornaments
src/snow.js         layered snow simulation
src/name.js         name normalisation and banner fitting
src/links.js        sender parsing and share URLs
src/share.js        share-sheet / clipboard fallbacks
src/audio.js        disabled audio seam for a future version
scripts/serve.mjs   zero-dependency static server
scripts/make-og.mjs Playwright screenshot for the preview poster
```
