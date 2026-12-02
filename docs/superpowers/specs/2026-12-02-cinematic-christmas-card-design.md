# Cinematic ASCII Christmas Card — Design

**Date:** 2026-12-02
**Status:** Draft for partner approval
**Owner:** partner (gift-giver); builder: implementation agent
**Supersedes:** the rendering and show sections of `2026-12-01-christmas-card-design.md`; every product decision in that document still stands unless this one changes it explicitly.

## Intent

Upgrade the existing personalised card from a flat 2D character grid into a
cinematic, procedurally rendered winter scene: a real 3D world drawn as coloured
ASCII characters, in which a Christmas tree is summoned into existence by a
magical scan, decorated, and then left alive with snow, aurora, twinkling lights
and drifting particles.

The recipient experience does not change: open one link, type your name, watch
the tree build, see your name in lights, read the greeting, and optionally pass
the card on. What changes is the world it happens in.

The visual target is the supplied reference pair:

- **Reference A (`Ref/animation.mp4`)** — the sequence. The reference is a
  screen recording: a performer in the top third makes "summoning" gestures over
  a scene in the lower two thirds. The performer is a metaphor for the magic, not
  something to reproduce. The scene sequence is the authority.
- **Reference B (`Ref/final_design.jpg`)** — the finished composition and colour:
  a green aurora band, star-filled sky, snowy mountains, blue-white ground, a
  golden star, presents, and a snowman at the left.

The result should feel like the reference video's tree was dropped into the
reference image's landscape.

## Goals

- A **real 3D scene** — tree, platform, presents, terrain, star, mountains — with
  genuine depth, perspective, fog and light interaction.
- The visible surface is a **screen-space ASCII character grid**: recognisable
  monospace glyphs of varying density, tinted by the scene's colour, with glow.
  Glyphs are the texture of the world, not decoration floating around it.
- A **one-shot materialisation sequence** (~18s) with seven readable beats:
  environment → summoning circle → energy silhouette → scan build → lights and
  star → name banner and presents → greeting and ambient.
- A **continuously alive aftermath**: twinkling bulbs, shimmering glyphs, snow,
  drifting aurora, star pulse, occasional motes. It never restarts the build.
- **Personalisation preserved**: the name seeds the tree, spells in lights, and
  appears in the closing greeting; `?from=` still attributes the sender.
- **Mobile first**: smooth on a mid-range phone, correct on desktop, responsive
  to portrait, landscape, and short viewports.
- Still a **static, no-build folder** that deploys to any host, with no runtime
  network calls.
- Preserve every existing product behaviour: name entry, typo guard, `R`
  restart, star easter egg, share chain, reduced motion, poster mode,
  screen-reader text, and name privacy.

## Non-goals

- No audio (seam stays, sound off).
- No performer, hands, face, or camera footage from Reference A.
- No snowman or reindeer in v1. The spec's required element list has no
  creature; adding an articulated one is a separate scope. The scene is built so
  a static prop can be added later without rework.
- No accounts, backend, analytics, tracking, or saved state.
- No new sharing features; the existing `?from=` flow is unchanged.
- No game mechanics, score, or fail states.
- No repeat of the materialisation sequence, and no ambient loop that resets the
  world.
- Not a pre-rendered video, GIF, or image sequence.

## Anti-goals

Things that would make this a failure even if it "works":

- A conventional smooth 3D tree with ASCII sprinkled on top.
- A basic fade-in or scale-up pretending to be a materialisation.
- Glyphs so small or so dense that they read as generic pixel noise at normal
  viewing distance.
- A scene so busy that the tree and the name stop being the focal point.
- Jank, stutter, or a dropped build phase on a phone.
- The name banner colliding with the tree or overflowing; the greeting clipped
  on a short viewport.
- A long load before anything appears, or a blank first screen.
- Losing the personal card flow or the warm tone in pursuit of spectacle.
- Any visitor name leaving the device.

## Audience & context

Unchanged from v1: non-technical recipients opening a link in a chat app's
in-app browser, mostly on phones in portrait; short attention; the first three
seconds must earn the rest. Desktop is secondary but should look deliberate.

The new constraint is rendering: in-app browsers are the least predictable WebGL
environment. The scene must degrade gracefully rather than break, and the
cold-open/name-entry screen must be useful before the 3D engine is ready.

## Experience

### Composition

Portrait is the primary frame. The tree is the focal point, the summoning circle
sits on the ground beneath it, presents ring its base, the aurora crosses behind
the crown, and the greeting owns the bottom safe area.

```
┌───────────────────────────────┐
│   ✦    ·     ✦     ·    ✦    │  night sky + stars
│   ~~~~~~~~ aurora ~~~~~~~~    │  green curtain, slow drift
│    ╱╲       mountains      ╱╲ │  distant snowy ridges
│              ✦                │  golden star
│             ╱#╲               │
│            ╱###╲              │  ASCII tree, layered tiers
│           ╱#####╲             │
│          ╱#######╲            │
│   ─── ◯ summoning circle ◯ ───│  glowing ground medallion
│     ▣   ▣    ▣    ▣           │  presents
│                               │
│     Merry Christmas, Sam.     │  greeting (HUD)
│          — from Ada           │  sender (HUD)
│          pass it on →         │
└───────────────────────────────┘
```

Desktop/landscape widens the world rather than scaling the tree up: more
mountain, more aurora, more ground, tree still centred at roughly half the
viewport height. Short viewports shrink the whole composition and keep the
greeting inside the safe area; nothing is clipped.

### The cold open

The environment is already alive behind the name form: sky, stars, aurora,
mountains, snow, an empty summoning circle not yet lit. The form sits in a soft
vignette, centred. Submitting the name dissolves the form, eases the camera in
slightly, and starts the summoning at `t = 0`.

This means the first screen is beautiful rather than black, and Phase 1 of the
specification ("establish the environment") has effectively already happened by
the time the tree appears.

### The sequence (from submit)

| Clock | Beat | What the recipient sees |
|------:|------|-------------------------|
| 0.0s | Focus | Form dissolves; camera eases 4% closer; snow continues. |
| 0.8–3.6s | **Summoning circle** | Gold rings draw themselves on the ground, then spokes and rune ticks; a ring of particles lifts off. |
| 2.8–5.6s | **Energy accumulation** | Green motes spiral up from the circle and gather into a translucent conical silhouette above it; the trunk appears. |
| 4.6–9.8s | **Tree construction** | A bright scan ring climbs from base to crown; behind it foliage thickens from sparse points to a dense, lit surface; branch tiers extend in order. |
| 9.8–11.4s | **Lights** | Garlands and bulbs ignite sequentially around the tree; ornaments pop; their light warms nearby glyphs. |
| 10.6–11.8s | **Star** | The gold star condenses at the crown with a short flare, then settles into a pulse. |
| 11.6–13.6s | **Name reveal** | The visitor's name spells out in gold lights across the tree, holds a beat, then dissolves upward into motes. Skipped for names that cannot fit (see personalisation). |
| 12.8–14.6s | **Presents** | Boxes materialise around the base, ring by ring, each with a sparkle and ribbon glint. |
| 14.6–16.0s | **Settle** | Bloom eases, the aurora brightens, a short snow gust passes, ambient motes begin. |
| 16.0–18.0s | **Greeting** | `Merry Christmas, <name>.` fades in at the bottom; `— from <sender>` follows when present; `pass it on →` and the restart hint appear. |
| 18.0s+ | **Ambient** | Forever: independent twinkle, ASCII shimmer, snowfall, aurora drift, star pulse, occasional motes. Construction never repeats. |

Total to greeting: ~18 seconds. The name arrives at ~12 seconds, while the build
is still finishing, so the recipient is rewarded before the end.

A subtle `skip →` appears at 3s. It crossfades to the greeting state at 16.0s
(the finished tree, presents, star, ambient) without replaying anything. Skip is
a normal focusable button; tapping it must not trigger the star easter egg.

### Ambient state

- Bulbs twinkle on independent seeded phases; a few chase along garlands.
- The ASCII pass adds a per-cell shimmer: glyph choice and brightness vary
  slightly with time and low-frequency noise, so the tree "breathes" without
  flickering.
- Snow falls in three depth layers with a slow sine wind.
- The aurora drifts horizontally and modulates its curtains.
- The star pulses; occasional motes rise from the circle.
- The camera drifts by less than 1% for parallax; no cuts, no loops that reset.
- Tap the star: all bulbs flare white and snow speeds up for 1.5s (existing
  easter egg, now spatial).
- `R` restarts name entry; `pass it on →` opens the existing share panel.

## Decisions made with the partner

- **Direction:** upgrade the existing card; keep the personalised flow.
- **Rendering approach:** Three.js + a GPU ASCII post-process (Approach A below).
- **Pacing:** faithful cinematic build, ~18s, name ~12s, greeting ~16s, with a
  subtle skip.
- **Environment before tree:** name entry sits over the living environment;
  submitting starts the summoning.
- **No creature:** no snowman or reindeer in v1.
- **Name in lights:** keep the mid-show name reveal, now over the tree; the
  greeting-only fallback remains for names that cannot fit.
- **Static folder:** vendor Three.js locally; keep the no-build deployment.
- **Audio:** still deferred, seam preserved.
- **Deployment:** still one static link with a rich preview.

## Approaches considered

1. **Three.js + GPU ASCII post-process — chosen.** Render the 3D scene into a
   small offscreen buffer, then use a full-screen shader to turn blocks of pixels
   into glyph cells sampled from a runtime glyph atlas, tinted by the scene
   colour, with a cheap bloom. Real geometry, real depth and lighting; the ASCII
   look is a screen-space pass, exactly like the reference. Cost: shader/atlas
   work, a vendored Three.js (~600KB minified), and careful mobile scaling.
2. **2.5D canvas projector.** Keep the current Canvas 2D engine, store the scene
   as 3D points, project and depth-sort them each frame, draw glyphs. No
   dependency, but CPU-bound at the required density; lighting and bloom would be
   faked, and the result tends to read as a flat tree in perspective. Rejected:
   it does not meet the "genuine 3D geometry and lighting" bar on phones.
3. **Instanced 3D glyph cards.** Every foliage glyph is a billboarded quad on the
   tree surface. Truly 3D and crisp, but 10k–100k transparent instances create
   sorting and fill-rate pressure, and the reference's uniform screen-space grid
   is hard to reproduce. Rejected as more complexity for a look Approach 1 gets
   more cheaply; a fallback only if the shader proves unworkable.

CPU pixel sampling (`readPixels` every frame) was rejected outright: it stalls
the pipeline and the specification warns against it.

## Technical design

### Shape and deliverables

- `index.html` — shell, metadata, the form, share panel, hints.
- `css/card.css` — layout, safe areas, HUD and form styling, reduced-motion
  fallbacks.
- `src/` — vanilla ES modules, no build step.
- `vendor/three/` — a pinned, minified Three.js ES module plus its MIT licence.
  No CDN, no network font calls. The bundled monospace font ships with its OFL
  licence beside it.
- `Ref/` — development reference material only; excluded from the deployed
  folder (the video alone is 3.4MB).
- `og-image.png` — regenerated 1200×630 poster from the final scene.
- `favicon.svg`, `README.md`, `scripts/serve.mjs`, `scripts/make-og.mjs`.
- Deploys as the folder, unchanged, to GitHub Pages, Netlify, Vercel, or any
  static host.

### Layers

1. **DOM shell** — name form, share panel, skip, restart hint, typo guard,
   screen-reader live region. Real controls, real focus, safe areas.
2. **HUD canvas** — a transparent 2D canvas over the WebGL canvas for the name
   banner, greeting, and sender line. It uses the same monospace face but its own
   coarser text lattice (40–90 columns, 10–16px cells), so text stays legible even
   when the scene grid is dense.
3. **WebGL canvas** — the 3D scene and the ASCII post-process.
4. **App controller** — state, timeline, seeded generation, interactions,
   quality adaptation, test/debug hooks.

The existing `name.js`, `links.js`, `share.js`, `rng.js` and their tests are
retained. `text.js` is extended for the HUD. `renderer.js`, `scene.js`,
`tree.js`, `snow.js` are replaced by the new engine; `grid.js` is replaced by a
render-grid module that computes two lattices: the dense scene grid for the
ASCII pass and the larger HUD text grid. `timeline.js` is rewritten for the new
sequence. `app.js`
keeps its responsibilities but swaps the draw calls and adds the quality/loop
management.

### Rendering pipeline

```
3D scene ──► low-res HDR-ish render target (colour + depth)
              │
              ├─► bright pass at ¼ resolution
              │     └─► two-pass blur ──► bloom texture
              │
              └─► ASCII pass (full screen)
                    • group the target into glyph cells (2×2 or 3×3 samples)
                    • average colour, take max luminance, read depth/luma edges
                    • choose a glyph from a ramp (density) or directional set
                      (`/ \ | - _`) for edges
                    • sample the 1-bit glyph atlas, tint by cell colour
                    • add bloom, fog tint, vignette, subtle dither
                    ▼
              display canvas
```

- **Scene grid:** 90–240 glyph columns, sized from the viewport (~4–11 CSS px
  per cell, 0.55 width-to-height). This keeps the reference's dense texture on a
  390px phone (~98 columns) and legible glyphs on desktop (~180–220). The render
  target is 2× the glyph grid per axis so thin branches survive sampling. It uses
  an RGBA16F colour attachment when the device supports it (RGBA8 fallback) and a
  depth texture for edges and fog.
- **HUD lattice:** a separate 40–90-column, 10–16px-cell grid for the banner,
  greeting, and sender. It shares the font but not the scene cell metrics; the
  banner fit rule and the long-name fallback are evaluated against this coarser
  text lattice (fewer, larger cells).
- **Glyph atlas:** generated at runtime with Canvas 2D from one bundled OFL
  monospace face (default: IBM Plex Mono Medium) at cell size, thresholded to
  1-bit alpha for a crisp pixel-glyph look. Ramp: space, `.`, `:`, `;`, `*`, `+`,
  `o`, `#`, `%`, `@`, with directional glyphs for edges and a few shapes (`~`,
  `=`, `<`, `>`) for the aurora and ribbons. Atlas is white; tint happens in the
  shader.
- **Colour:** keep the scene's hue, lift saturation slightly, and bias toward a
  limited winter palette (deep navy, snow whites/blues, forest greens, mint
  highlights, gold, red, cyan, violet). Bright emissive lights stay near-white at
  the core with a coloured halo from the bloom.
- **Bloom:** threshold at ~0.7, ¼-res separable blur, intensity a quality-tier
  knob. The blurred bright-pass texture is composited inside the ASCII pass, so
  glyphs stay crisp while light spills around them.
- **Fog:** distance fog to navy; keeps the mountains and distant ground receding.
- **Shimmer:** a low-frequency noise term (seeded, time-based) nudges brightness
  and, occasionally, glyph index by one step; never so much that the tree boils.

### Scene components

Each is a module with `build(seed, quality)`, `update(t, state)` and `dispose()`:

- **Sky** — gradient backdrop, ~900 star points in a shallow shell, a handful of
  brighter cross flares, slow twinkle. Stable relative to the camera.
- **Aurora** — a wide curved shader plane behind the tree: two or three green
  bands with vertical curtain noise, additive, drifting sideways, intensity
  ramping in at the settle.
- **Mountains** — two or three low-poly ridge meshes at the horizon, white caps,
  blue-grey faces, fog. Static.
- **Terrain** — a displaced snow plane with a subtle sparkle; extends to the fog
  horizon. The ground reads as dense ASCII, like the reference.
- **Platform** — a flat summoning medallion on the ground: outer ring, two inner
  rings, radial spokes, rune ticks, a soft glow disc. Rings draw on sequentially;
  a particle ring orbits. It stays faintly lit in ambient.
- **Tree** — trunk, branch skeleton (phyllotaxis around a cone, drooping tips),
  foliage as a dense point surface with per-point green variation, arranged in
  6–7 ragged tiers to echo the reference silhouette. A coarse "ghost" version
  forms during energy accumulation. Construction is a world-height scan: a
  glowing ring mesh plus a shader threshold reveals density behind it. No scaling
  or fading of a finished tree.
- **Decorations** — garland curves with bulbs placed along them, plus scattered
  ornaments. ~120 bulbs; 6–8 real point lights near the camera-facing side, the
  rest emissive. Each bulb has a seeded twinkle phase. Bulb light warms nearby
  foliage through the foliage material.
- **Star** — a small low-poly star or layered billboard with a cross flare, gold
  emissive, one point light, seeded pulse. Its position is the tap target for the
  easter egg.
- **Presents** — 7–9 low-poly boxes of varied sizes and colours around the base,
  ribbon bands and simple bows, slight emissive rim. They appear with a scale and
  sparkle burst, never blocking the trunk or the greeting.
- **Snow** — 3D points in a box around the camera, three depth layers with
  different size/alpha/speed, sine wind, wrap-around. Count is a quality knob.
- **Motes** — a small ambient particle field plus the materialisation streams
  (active only during their beats).

Geometry is generated from the name seed, so a given name always grows the same
tree, places the same ornaments, and picks the same present colours.

### Timeline and state

A single clock, advanced by `requestAnimationFrame` with a clamped delta, drives
independent **track progress** functions rather than one monolithic phase enum:

- `platformProgress(t)`, `ghostProgress(t)`, `buildProgress(t)`,
  `lightsProgress(t)`, `starProgress(t)`, `bannerProgress(t)`,
  `presentsProgress(t)`, `greetingProgress(t)`.
- Each returns a clamped 0–1 value with its own easing. Components read only
  their track, so overlapping beats (star settling while the banner starts) are
  natural.
- A coarse `phaseAt(t)` remains for UI, accessibility text and tests:
  `DISSOLVE → SUMMON → BUILD → LIGHTS → BANNER → GREETING → IDLE`, with
  `COLD_OPEN`/`NAME_ENTRY` before the show.
- **Skip** jumps the clock to `GREETING_START` (16.0s), crossfades from the
  current frame over ~0.5s, and lets ambient continue. It does not reset seed or
  state.
- Restart returns to `NAME_ENTRY`, clears the tree, reseeds the environment, and
  leaves the camera at the cold-open framing.
- The loop pauses on `document.hidden`; on resume the clock continues from where
  it stopped (no time jump).

### Personalisation

- The normalised name (NFC, control-stripped, trimmed, 24 code points max,
  blank → `friend`) seeds `mulberry32` for tree silhouette, branch jitter,
  ornament placement, twinkle phases, present colours, and snow phase. Existing
  name/link logic and its tests are reused.
- **Name banner:** if `fitBanner(name, hudCols)` accepts the name, it is drawn in
  spaced gold glyphs across the tree at ~55% viewport height, with a soft glow
  and a dark halo so it stays legible over foliage. It holds, then dissolves upward into
  motes. Names that are too long, too wide, emoji, combining, or otherwise
  non-single-cell skip the banner and go straight to the greeting, exactly as
  v1 does.
- **Greeting:** `Merry Christmas, <name>.` wrapped to the safe width, centred in
  the bottom safe area; `— from <sender>` on the following line when a sender
  exists. Code-point/display-width safe, with the existing long-name tests
  adapted.
- **Sender:** parsed and normalised as today; never appears before the closing
  line.

### Camera and responsive layout

- Perspective camera, ~42° vertical FOV, aimed at the tree's mid-height.
- A framing solver picks distance and target height from the viewport aspect and
  the reserved HUD bands, so the tree, star, circle, and greeting all fit:
  - portrait: tree ~55–65% of width, base at ~70% of height, sky above;
  - landscape/desktop: tree ~50–60% of height, wider environment;
  - short/wide: scale down until the greeting and presents fit; never clip.
- HUD bands: bottom ~18% reserved for greeting and `pass it on`; banner at
  ~55%; name form in the middle of the cold open.
- Canvas backing store at `min(devicePixelRatio, tierCap)`; CSS size 100% of the
  viewport. The 3D canvas and HUD canvas are aligned; the HUD uses its own
  coarser text lattice, not the scene cells.
- On resize, rebuild the camera framing and render targets without resetting the
  show clock or regenerating the world (the v1 resize lesson).

### Cold open, loading, and fallbacks

- A lightweight CSS starfield/vignette sits behind the canvas so the first paint
  is never blank while the module and vendor script load. The WebGL canvas fades
  in when the scene is ready.
- **Submit before `ready`:** accept the name, dissolve the form, keep the CSS
  starfield, and start the show at `t = 0` once the scene is ready. If readiness
  never arrives, fall back to the static poster and greeting. The `?test`
  `ready` promise resolves after the scene is built, so tests can await it.
- **Browser baseline:** WebGL2 with a pinned current Three.js — iOS 15+/Safari
  15+, Android Chrome 90+, current Edge and Firefox. There is no WebGL1 path;
  older or blocked browsers get the static poster and greeting.
- Name entry is a real `<input>` with no autofocus (no keyboard shove), the
  existing validation, and the existing typo guard.
- **No WebGL / context lost:** show the static `og-image.png` poster behind the
  form (or the greeting after submit), keep name entry and sharing usable, and
  speak the greeting through the live region. Attempt a rebuild on
  `webglcontextrestored`; otherwise stay static.
- **Reduced motion:** render the finished scene as a still (tree, star,
  presents, environment) with the visitor's name and greeting; no materialisation,
  no loop, no shimmer. Sharing remains available.
- **Poster mode (`?poster=1`):** render the finished scene deterministically at
  1200×630 with no interactive UI, for `og-image.png`. Wait for a `ready` flag
  before screenshotting.

### HUD and accessibility

- The HUD canvas draws the banner, greeting, and sender in the bundled
  monospace on its own coarser lattice, sized in whole cells for crisp text.
- The live region announces the same text at each coarse phase; unchanged text
  is not rewritten (v1 fix).
- The name form, skip, pass-it-on, share panel, and restart hint are real
  focusable controls with labels. The canvas is `aria-hidden`.
- Skip and share are keyboard reachable. The star egg stays an optional visual
  flourish; the accessible experience never depends on it.
- Safe-area insets are respected for every bottom control.

### Performance and quality tiers

- Boot into `high`, `medium`, or `low` from viewport size, DPR, and
  `navigator.hardwareConcurrency`/`deviceMemory` where available.
- Measure a rolling frame time; step down a tier after sustained slow frames,
  step up at most once when stable. Knobs, in order of removal: render scale,
  bloom, snow/mote counts, tree point density, aurora layers, real lights, DPR
  cap.
- Budgets: < 40 draw calls typical, tree + particles well under 25k points,
  scene render target ≤ 240 glyph columns, bloom at ¼ resolution, no per-frame
  allocations in the hot path, textures under ~32MB.
- Targets: 60fps desktop at 1080p; 30fps on a mid-range phone at 390×844, DPR 2;
  never below ~24fps on the low tier. Quality degrades before the arc breaks.
- Validation: Edge with 4× CPU throttling in the automated suite, plus a real
  phone over LAN when one is available. If no device is available, the throttled
  emulation is the acceptance proxy; thresholds are tuned against that.
- Pause on hidden tabs; dispose geometries/materials on teardown.

### Privacy, security, and limits

- No network calls after load; Three.js is local; no analytics or storage.
- Names stay in memory except when the visitor explicitly shares a link.
- All URL text is parsed with `URLSearchParams`, normalised, capped, and rendered
  as text (no `innerHTML`). The existing link tests cover this.
- The scene is procedural; no remote assets to fail or track.

### Testing and debug hooks

- Unit tests (Node): track progress curves, `phaseAt`, camera framing across
  viewport sizes, glyph-ramp selection, seeded tree bounds/point counts, quality
  tier selection, HUD wrap/centre, existing name/link/share logic.
- End-to-end (Playwright/Edge): cold open; submit (including before `ready`);
  `advance()` through every beat; banner appears for a short name and is skipped
  for a long/emoji name; greeting and sender; skip; typo guard; `R`; share
  chain; reduced motion; poster; resize/centring; canvas is non-blank and
  changes between phases; ambient does not restart; no console errors.
- `?test=1` exposes a small object like v1: `phase()`, `name()`, `sender()`,
  `submit(value)`, `advance(seconds)`, `skip()`, `quality()`, `frames()`,
  `starPoint()`, `ariaText()`, and a `ready` promise. Advance drives the same
  clock as the render loop, so tests are deterministic without waiting in real
  time.
- Visual checkpoints (manual, with the partner): screenshots at 3s, 7s, 11s,
  14s, and 17s at 390×844 and 1280×800, compared against the references.

## Reference fidelity checkpoints

1. **Stage 2 — look:** static finished tree + environment at phone and desktop
   sizes. Compare with `final_design.jpg`. No animation yet. Partner signs off on
   the look before the sequence is built.
2. **Stage 4 — motion:** a recorded 18s run at phone size. Compare with
   `animation.mp4` for the ring scan, density, lighting and pacing. Partner signs
   off before polish.
3. **Stage 5 — polish:** side-by-side final stills and a final 18s capture.

These are **hard pauses**, not just review notes: the builder produces the stills
or capture, stops, and waits for the partner (the card's owner) to approve before
starting the next stage. They exist because visual fidelity is the main risk and
cannot be proven by unit tests.

## Risks

- **ASCII legibility vs. density.** Too few cells looks coarse; too many looks
  like noise. Mitigation: 90–240 scene columns, a separate larger HUD lattice,
  1-bit atlas, edge glyphs, 2× sampling, and the Stage 2 sign-off.
- **Mobile performance.** WebGL + bloom + particles on an in-app browser.
  Mitigation: low base resolution, point/instanced geometry, adaptive tiers,
  bloom off on low, pause when hidden, and a real-phone test over LAN.
- **The shader is the critical path.** If the ASCII pass looks muddy or slow,
  fall back to simpler glyph mapping (single sample, no edges) before considering
  Approach C; the look must not silently degrade to smooth 3D.
- **Visual fidelity is subjective.** The references are the authority; the
  checkpoints are the decision points.
- **The name banner over foliage.** Mitigation: dark halo/scrim, gold high
  contrast, cell-aligned text, and the existing greeting-only fallback.
- **Headless WebGL for the poster.** Use the same local Edge channel as v1, wait
  for `ready`, and verify the 1200×630 output.
- **Scope.** This is a new engine. The stages are ordered so a usable, beautiful
  static scene exists before motion, and motion exists before polish.

## Open questions

None outstanding. The product calls above are confirmed or explicitly delegated;
everything still open is an implementation choice listed below.

## What's left to the builder

- The exact tree-generation algorithm (branch curves, tier shape, point
  density), present geometry, and mountain shapes.
- The glyph ramp, atlas face, cell size, palette values, bloom and fog
  parameters.
- Aurora and terrain shaders; particle behaviours; easing curves.
- Exact timings within the table, skip crossfade, and camera drift.
- Quality-tier thresholds and the degradation order.
- The HUD's visual treatment (glow, halo, spacing) and the form's integration
  over the scene.
- Test implementation and the final performance tuning on real devices.
- Regenerating `og-image.png` and updating `README.md` for the new architecture.

None of these should change the product decisions: the flow, copy, privacy
stance, no audio, no creature, 18-second once-only build, or the static no-build
deliverable.

## Definition of done

1. The environment is alive before the tree; submit starts the summoning.
2. The circular platform draws itself.
3. Energy gathers and a green silhouette forms.
4. The tree builds from base to top with a real scan, not a fade or scale.
5. Its ASCII/voxel surface develops in density and colour during construction.
6. Lights, ornaments, and the star materialise in order.
7. The name appears in lights and dissolves; long/wide/emoji names fall back to
   the greeting alone.
8. Presents materialise around the base.
9. The finished composition matches the reference image's environment and
   colour.
10. The scene remains continuously animated and never restarts the build.
11. The build runs once per page load; skip goes to the finished state.
12. It holds the performance targets on phone and desktop, with graceful tiers.
13. It is genuine procedural rendering, not a pre-rendered animation.
14. All v1 product behaviour still works: name entry, typo guard, `R`, star egg,
    `?from`, share chain, reduced motion, poster, a11y, privacy.
15. The full unit and e2e suites are green; the poster is regenerated; the look
    has been signed off at the two checkpoints.
