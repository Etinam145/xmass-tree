# Christmas Card — Design

**Date:** 2026-12-01
**Status:** Draft for partner approval
**Owner:** partner (gift-giver); builder: implementation agent

## Intent

A single-link holiday card. Someone shares one URL with friends, family, and
colleagues; the recipient opens it in any browser — usually a phone — and is
greeted by a dark, snowing screen asking their name. They type it, and a short
ASCII animation plays, building a Christmas tree and revealing their name in
lights before settling into a quiet, looping snowscape.

It should feel like a small handmade gift, not a template: warm, a little
playful, and worth a screenshot. It must work with zero setup, on a phone, from
a link pasted into any chat app. Recipients can pass it on, optionally signing
their name so the next person sees who sent it.

## Goals

- Open from one URL on any modern phone or desktop browser, with no install,
  account, or setup.
- Make the recipient feel personally addressed: their name is typed by them and
  appears mid-show as a genuine second reveal, then in the closing greeting.
- Let recipients **pass the card on**, attaching an optional sender name (or no
  name at all) to the link they share.
- Captivate within ~5 seconds and complete its arc in ~35–45 seconds, then idle
  gracefully without demanding attention.
- Look deliberately designed — crisp ASCII, considered palette, steady timing —
  not like a stock animation.
- Be respectful and safe: the visitor's name never leaves the device; the
  sender name travels only in the shared URL; reduced-motion is honoured; sound
  is off by default (and absent in v1).
- Be reusable next year by regenerating the art, not rewriting the engine.

## Non-goals

- No server, backend, database, analytics, or tracking of any kind.
- No accounts, saved state, or per-recipient links; the recipient types their
  own name.
- No external fonts, audio files, or CDNs; no network calls after load. The one
  hosted asset is the static link-preview image (see below).
- Not a game: no score, no fail state, no progression.
- Not a terminal program; browser only.
- No verification or authority behind the sender name — it is a gift card, not
  an identity system.

## Anti-goals

Things that would make this a failure even if it "works":

- Flicker, jank, or dropped frames on a mid-range phone.
- Text that becomes unreadable or overflows on narrow screens.
- A keyboard that pops up and shoves the layout as the page loads.
- A visitor's typed name leaking anywhere off-device.
- Anything that reads as a stock template or a corporate e-card.
- A show that drags, or a reveal that's over before it lands.
- A shared link whose sender name is broken, encoded oddly, or overflows the
  closing line.

## Audience & context

- Recipients are non-technical and open the link inside chat apps (iMessage,
  WhatsApp, Instagram, Messenger), whose in-app browsers have quirks.
- Mostly phones, portrait, possibly small. Desktop is secondary but should look
  intentional.
- Audio cannot autoplay; it must wait for a gesture, or not exist.
- Attention is short and the card is unsolicited — the first three seconds must
  earn the rest.
- The **first** impression is often the unfurl when the URL is pasted into a
  chat, before the card is even opened. The preview has to look like a gift.

## Experience

### Storyboard

1. **Cold open.** Near-black screen. A few flakes drift. After a beat, a single
   glowing line fades up with a blinking caret:

   ```
      *   .        .     *        .    .
           .   ~  ~  ~  ~  ~  ~  ~   .
      .      w h o ' s   t h i s   f o r ?
           .                         .
      *        ┌───────────────┐   .
           .   │  Sam▏          │      *
      .        └───────────────┘   .
                 [ enter ]
   ```

2. **Entry.** The visitor types, presses Enter (or taps the arrow). The field's
   border and text dissolve into flakes that scatter upward.

3. **Build.** The trunk and lowest branch tier assemble; tiers stack upward,
   each appearing slightly faster than the last.

4. **Lights.** Ornaments pop in one at a time around the tree, never
   overlapping, each with a soft bloom.

5. **Star.** The star ignites at the crown with a short flare, then settles into
   a slow twinkle.

6. **Name reveal (the second beat).** A garland/banner beneath the tree lights
   up and spells the visitor's name, holds a beat, then dissolves.

7. **Greeting.** `Merry Christmas, Sam.` fades in below the tree. If the link
   carried a sender, a second line follows: `— from Ada`. If not, the card is
   simply anonymous.

8. **Idle.** The card settles into a calm loop: drifting snow in layers, the
   star twinkling, occasional ornament shimmer. A quiet `pass it on →` sits at
   the bottom. Tapping or moving shakes the snow; a hidden interaction opens one
   small easter egg.

9. **Pass it on (optional).** Tapping `pass it on →` opens a small panel: an
   optional name field and a share button. Sharing builds a link tagged with the
   sender's name (or untagged if left blank) and hands it to the OS share sheet,
   or copies it.

### Timing (target, tunable)

| Clock | Beat |
|------:|------|
| 0.0s | Black; first flakes enter |
| 0.6s | Prompt and caret fade up |
| — | Visitor types and submits |
| +0.0s | Input dissolves |
| +0.4s | Trunk and bottom tier appear |
| +1.4s | Tree fully assembled |
| +1.4–4.0s | Ornaments light one by one |
| +4.0s | Star ignites with flare |
| +5.0s | Name banner lights up |
| +7.5s | Banner dissolves |
| +8.0s | Greeting fades in |
| +10.0s | Enter idle loop; `pass it on →` fades in at ~+12s |

Total to greeting: ~10 seconds; idle thereafter. Long enough to land, short
enough not to overstay.

## Decisions made with the partner

- **Venue:** a browser link, opened by anyone the giver sends it to; the gift is
  a shareable holiday card.
- **Personalisation:** recipients type their own name before the show begins. No
  per-recipient links.
- **Name reveal:** option **B** — the name appears earlier as a lit banner, then
  dissolves into the closing greeting. Option **A** (greeting only) is the
  automatic fallback for names that cannot fit. Option **C** (name seeds the
  tree so a given name always grows the same tree) is folded in for free.
- **Rendering:** canvas character grid.
- **Tone:** warm and a little playful, not meme-y.
- **Interaction:** light — tap to shake snow, one hidden easter egg. Not a game.
- **Audio:** deferred for v1; the build must leave a clean seam (a disabled
  audio module behind one flag) so a chiptune can drop in later without
  reworking the show. Sound stays off by default.
- **Sending / sign-off:** the closing line is attributed only if the link carries
  a sender. Senders sign through the share flow (optional name or nickname), and
  the name is bundled into the shared URL. Leaving it blank shares an anonymous
  card.
- **Link preview:** yes — a rich unfurl (title, description, one 1200×630 poster
  image) so the link looks like a gift in chat. This relaxes "single file" to
  `index.html` plus the preview image.
- **Wording:** explicitly `Merry Christmas`; the star-topped tree motif stays.
- **Typo guard:** for ~1.5s after submitting, a small `not you? edit` appears;
  pressing `R` during the idle loop restarts name entry.
- **Easter egg:** generic — tap the star, every ornament flares and the snow
  falls harder.

## Approaches considered

1. **Canvas character grid — chosen.** Draw a fixed grid of monospace cells,
   each glyph with its own colour. Full per-cell colour and glow control, crisp
   on high-DPI screens, fast on phones, still authentically ASCII. Cost: glyph
   metrics are managed by us, and because output is pixels we must supply a
   hidden text equivalent and a static fallback.
2. **DOM `<pre>` with per-character spans.** Literal, selectable, accessible
   text. Rejected: colouring and animating thousands of spans thrashes layout
   and cannot hold 60fps on mid-range phones; glow is expensive.
3. **CSS/SVG animation.** Smooth and lightweight for simple motion. Rejected:
   layered snow, per-ornament twinkle, and the name banner become unwieldy; we
   would fight the tool for the effects that make the card good.

Chosen because the card's quality lives in per-character colour and motion,
which the canvas grid gives cheaply, and because a static folder of ES modules
deploys anywhere with no build step.

## Technical design

### Shape and deliverables

- `index.html` — the shell (canvas, name field, share panel, preview meta tags);
  loads ES modules.
- `css/card.css` — styles.
- `src/*.js` — vanilla ES modules; no runtime dependencies, no build step.
- `og-image.png` — one static 1200×630 poster for link previews.
- `favicon.svg` — small icon.
- Deployable to GitHub Pages, Netlify, Vercel, or any static host by serving the
  folder as-is.
- Vanilla JS with a small state machine:
  `COLD_OPEN → NAME_ENTRY → DISSOLVE → BUILD → LIGHTS → STAR → BANNER →
  GREETING → IDLE`, with `IDLE → SHARE_PANEL` and `IDLE → NAME_ENTRY` (restart)
  branches.

### Rendering

- Logical grid sized to the viewport: columns clamped to roughly 40–96, rows
  derived from the aspect ratio so cells stay roughly 0.55 wide-to-tall
  (monospace proportions). The tree is procedural, so it adapts to the grid
  rather than assuming fixed art.
- Cell pixel size = floor(min(width / cols, height / rows)); the grid is centred
  and letterboxed in the background colour.
- Canvas backing store scaled by `devicePixelRatio`, capped at 2 for
  performance.
- Static layers (trunk/branches) cached to an offscreen canvas; only dynamic
  layers (ornaments, star, snow, banner, greeting, share affordance) redraw each
  frame.
- Fixed-timestep simulation inside a `requestAnimationFrame` loop; pause when
  the tab is hidden; budget < 8ms/frame on a mid-range phone.
- Palette: near-black navy background, cool snow whites/blues, warm golds and
  reds, a limited set (~12–16) of flat colours with dithered transitions rather
  than gradients, to keep the terminal feel.
- Font: system monospace stack (`ui-monospace`, `SFMono-Regular`, `Consolas`,
  `monospace`); measure one cell at startup. Unicode glyphs (`✦`, `•`, `~`) are
  allowed with an ASCII fallback set.

### Behaviour

- **Seeded RNG:** a hash of the normalised name seeds a `mulberry32` generator
  that drives tree silhouette, ornament placement, snow phase, and twinkle
  offsets — same name, same tree, every time; different names feel different.
- **Ornaments:** sampled from cells inside the tree silhouette, rejected when
  within a minimum distance of another ornament, so nothing overlaps.
- **Snow:** three depth layers (near/fast/bright, mid, far/slow/dim) with sine
  wind and wrap-around; a tap or pointer move triggers a short gust.
- **Name banner:** the name is laid out in the garland area, scaling cell size
  and spacing to fit; if it cannot fit legibly (e.g. > 24 characters or a very
  narrow grid), fall back to greeting-only.
- **Greeting:** `Merry Christmas, <name>.` wrapped to the grid. Attribution
  follows on a second line as `— from <sender>` when a sender name is present.
- **Easter egg:** tapping the star flares every ornament and intensifies the
  snow for a beat.

### Sender attribution and sharing

- **URL parameter:** `?from=<name>` carries the sender. Parsed on load:
  safely decoded, control characters stripped, trimmed, internal whitespace
  collapsed, capped at 24 characters. Empty or missing → anonymous.
- **Display:** the sender appears only in the closing sign-off (`— from Ada`),
  not in the cold open, to keep the opening uncluttered. Rendered as canvas
  text, so no HTML injection surface.
- **Share panel:** opened from `pass it on →` in the idle state. Contains an
  optional name field (blank = anonymous), a share button, and a dismiss.
  Prefills blank; it does not inherit the sender it received.
- **Sharing mechanics:** build `currentURL` with `from` replaced (not chained)
  by the entered name. Use `navigator.share` when available (mobile), else copy
  the URL to the clipboard and show a brief "link copied" confirmation. If
  neither works, show the URL selectable as a last resort.
- **No tracking:** sharing is a client-side link construction; nothing is sent
  anywhere.

### Link preview

- `<title>`, `og:title`, `og:description`, `og:image`, `og:type`, and a
  `twitter:card = summary_large_image` alias.
- `og:image` points at `og-image.png`; use an absolute URL at deploy time, since
  some unfurlers do not resolve relative paths.
- The poster is a rendered frame of the card (tree, snow, `Merry Christmas`) —
  generic, since it cannot know the recipient or sender.

### Name entry

- A real `<input>` for native keyboard, IME, and paste support, styled to sit
  inside the scene (transparent background, glowing caret, ASCII-ish frame).
- Enter submits; a visible tap target also submits. **No autofocus** on load —
  on mobile that yanks the keyboard up and shifts the layout.
- Trim whitespace; collapse internal runs; cap at 24 characters; preserve the
  visitor's capitalisation rather than guessing at title case.
- Blank submission falls back to `friend`.
- The name is held only in memory for the session. No cookies, no
  `localStorage`, no network requests.

### Accessibility & fallbacks

- A visually hidden textual description of the card and its message, including
  the visitor's name and any sender attribution, for screen readers.
- `prefers-reduced-motion: reduce` → skip the animated show and render a static
  poster frame (tree, name, greeting) with no loop; the share affordance
  remains available as a normal button.
- Static poster also used if canvas or `requestAnimationFrame` is unavailable.
- Name entry and the share panel are real focusable controls with labels.
- In-app browser safe-area insets respected so the share affordance is never
  under the home indicator.

### Failure modes to handle

- In-app browser viewport quirks and safe-area insets.
- Very long or wide names; emoji and combining characters, in both the
  visitor's name and the sender name.
- Sender name arriving malformed, double-encoded, or absurdly long.
- Fonts that fail to load or report unexpected metrics.
- Low-end devices: degrade by capping frame rate and reducing bloom, never by
  breaking the arc.
- `navigator.share`/clipboard denied or unavailable.
- Offline after first load: no runtime network calls, so the card keeps working.

## Copy (provisional)

- Prompt: `who's this for?`
- Placeholder: `your name`
- Fallback name: `friend`
- Greeting: `Merry Christmas, <name>.`
- Attribution: `— from <sender>` (omitted when anonymous)
- Share affordance: `pass it on →`
- Share panel: `add your name (optional)` / `share` / `copy link`
- Typo guard: `not you? edit`
- Restart hint: `press R to start over`

## Risks

- Perceived slowness if the build/light phases drag; timing must be tuned on a
  real phone.
- The name banner is the riskiest visual — arbitrary strings must not overflow
  or look broken.
- The sender name is a second arbitrary string on the most-viewed screen.
- Chat-app in-app browsers are the least predictable environment; test there,
  not just in Chrome.

## Open questions for the partner

None outstanding. All decisions above are confirmed; anything the builder still
needs is listed below.

## What's left to the builder

- Final art tuning: branch silhouettes, palette values, glow intensity, snow
  density.
- Exact timings after testing on real devices.
- Produce `og-image.png` from the poster render.
- Design the share panel's look to match the scene.
- Leave the audio seam (a disabled module + flag) without shipping sound.
- Performance tuning against the stated budget.
- Writing the build plan and tests.
