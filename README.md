# Merry Christmas — a cinematic ASCII card

A small, shareable Christmas card. The visitor types their name, and a low-res
3D world materialises once: a summoning circle, a ghost tree, a base-to-top scan,
then lights, a star, their name in lights, presents, and a greeting. After the
18-second build the scene keeps breathing — snow, motes, aurora, and twinkling
bulbs — without replaying the build. No framework, no build step, no accounts.

## What it is

- Real 3D (Three.js) rendered to a small grid, then drawn as ASCII glyphs by a
  full-screen shader. Not a video, not a GIF, and not a smooth tree with an
  ASCII filter.
- A single 18-second materialisation, then continuous ambient animation.
- Name entry on first visit; the card can be passed on with `?from=<name>` so the
  recipient sees who sent it (`— from Ada`). The "pass it on" button appears
  10 seconds after the Merry Christmas greeting starts.
- Long, wide, or emoji names skip the mid-show banner and go straight to the
  greeting.
- Reduced-motion visitors get a static poster version; if WebGL2 is missing the
  poster and greeting still work.
- Light Easter egg: tap the star for a 1.5-second white flare and faster snow.
- `R` restarts name entry from the settled scene.
- Background music, preloaded before the show and started with it. It eases in
  over ~2.4s to a balanced listening level, fades on pause/resume, and
  auto-pauses when the page is hidden or left, resuming on return only if it
  was playing. A small top-right wave icon animates while it plays; tap it to
  pause or resume. Music by **Vitorviolinist** (Facebook), served locally from
  `audio/vitorviolinist.mp3`.

## Browser baseline

WebGL2 is required: iOS 15+/Safari 15+, Android Chrome 90+, current Edge and
Firefox. There is no WebGL1 fallback; unsupported browsers get the poster and
the accessible greeting.

## Run locally

```bash
npm install
npm run serve
```

Open http://127.0.0.1:4173. The site is plain static files, so any static server
works.

## Test and measure

```bash
npm run test:unit    # Node test runner, pure logic
npm run test:e2e     # Playwright against Edge (channel: msedge)
npm run perf         # 390x844 @2x, 4x CPU throttle, 3s sample
npm run og           # regenerate og-image.png (1200x630)
```

The end-to-end suite starts its own server on port 4173 and uses the locally
installed Microsoft Edge, so no browser download is needed. `npm run perf` is a
measurement tool, not a CI gate: it prints measured FPS and the active quality
tier so thresholds can be tuned against real numbers.

## Deploy

It is a static folder. Push it to any static host — GitHub Pages, Netlify, or
Vercel — with the repository root as the publish directory. There is nothing to
compile. Keep `index.html`, `css/`, `src/`, `vendor/`, `audio/`, `favicon.svg`,
and `og-image.png` together.

At publish time, change the `og:image` meta tag in `index.html` to the absolute
URL of the deployed `og-image.png`, for example
`https://your-site.example/og-image.png`. Most link-preview crawlers require an
absolute URL.

## Test hooks

- `?test=1` exposes `window.__card` with `ready`, `submit`, `advance`, `tracks`,
  `phase`, `sample`, `frames`, `quality`, `ariaText`, `audio`, `toggleMusic`,
  and friends. The RAF loop renders but does not advance the show clock, so
  assertions are deterministic.
- `?test=1&play=1` keeps the same API but lets the RAF clock run in real time;
  the motion capture uses this.
- `?poster=1` renders the finished, settled scene with no interactive UI. Add
  `&test=1` when a script needs to wait for `ready`.

## Quality tiers

`src/quality.js` selects a tier from viewport, DPR, CPU cores, and device memory:

- **low** — 120 scene columns, no bloom, 250 snow, 60 motes, 5k tree points.
- **medium** — 170 columns, bloom, 600 snow, 150 motes, 9k tree points.
- **high** — 220 columns, bloom, 1200 snow, 300 motes, 14k tree points.

The RAF loop samples frame time and steps quality down after 2 seconds of slow
frames, or up at most once after 8 seconds of stable fast frames. Changing tier
adjusts render scale, bloom, and particle draw ranges; it never regenerates the
tree mid-show.

## Privacy

Everything is local. Names stay on the device; only a name the visitor explicitly
shares is written into the link they send. After the initial load the page makes
no third-party requests — all fonts and the Three.js build are vendored, and a
Playwright test fails on any non-local host.

## Vendored assets

- Three.js `0.187.0` — `vendor/three/three.module.js`, `three.core.js`, `LICENSE`.
- IBM Plex Mono `5.3.0` (Latin 500) — `vendor/fonts/`, `OFL.txt`.
- Music — `audio/vitorviolinist.mp3`, credited to **Vitorviolinist** (Facebook).

## Regenerate the preview image

```bash
npm run og
```

This starts the local server, opens `/?poster=1&test=1` in Edge at 1200×630,
waits for the scene, and writes `og-image.png`. Re-run it whenever the poster
composition changes.

## Project shape

```
index.html             shell, metadata, form, share panel
css/card.css           layout, safe areas, veil, starfield, focus styles
src/app.js             boot, clock, input, skip/restart, fallbacks, test API
src/timeline.js        the 18s build and ambient tracks
src/camera.js          portrait/landscape framing
src/grid.js            scene and HUD ASCII lattices
src/glyphs.js          glyph ramp, edge masks, atlas UVs
src/hud.js             banner and greeting layout on a 2D canvas
src/quality.js         tier selection and adaptive stepping
src/name.js            name normalisation and banner fitting
src/links.js           sender parsing and share URLs
src/share.js           share-sheet / clipboard fallbacks
src/audio.js           preloaded looping music controller (start/pause/resume/stop)
audio/vitorviolinist.mp3  background music by Vitorviolinist (Facebook)
src/world/index.js     scene composition, actors, update/dispose
src/world/engine.js    WebGL2 renderer, camera, resize, pixel sampling
src/world/sky.js       sky gradient and stars
src/world/aurora.js    aurora ribbons
src/world/mountains.js distant ridges
src/world/terrain.js   snowy ground, sparkle, shadow
src/world/tree.js      seeded tree points, ghost, scan build
src/world/decorations.js tree lights and the gold star
src/world/presents.js  seeded gift boxes
src/world/platform.js  summoning circle
src/world/snow.js      three-layer GPU-wrapped snow
src/world/motes.js     ambient motes and materialisation streams
src/render/atlas.js    runtime glyph atlas
src/render/ascii-pass.js full-screen ASCII + bloom composer
scripts/serve.mjs      zero-dependency static server
scripts/make-og.mjs    Playwright screenshot for the preview poster
scripts/capture.mjs    stage 2 stills and the stage 4 motion capture
scripts/perf.mjs       throttled FPS + quality measurement
vendor/three, vendor/fonts  pinned local dependencies and licences
```
