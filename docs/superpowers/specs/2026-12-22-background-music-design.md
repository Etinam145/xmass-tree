# Background Music — Design

**Date:** 2026-12-22
**Status:** Implemented (small change; approved via the request "let's do a good
fast job, do verification at the end")
**Supersedes:** the "No audio" non-goal in
`2026-12-02-cinematic-christmas-card-design.md`.

## Intent

Let the card's ASCII show open with music. The track is the supplied
`Ref/audio.mp3`, credited to **Vitorviolinist** (Facebook). It must be fully
ready before the animation starts, begin with the show, play as a loop through
the settled scene, and be easy to pause and resume from any screen size.

## Requirements

- Music starts when the visitor submits their name and the show begins, not
  before.
- The audio is preloaded at page load, before the animation starts.
- The music icon sits in the top-right corner for every viewport size, below
  the safe-area insets.
- While playing, the icon shows its own small equalizer/wave animation.
- Tapping the icon pauses the music; tapping again resumes from the same spot.
- `R` / "not you? edit" restart rewinds and hides the icon.
- Poster / reduced-motion static modes never autoplay or show the icon.
- Attribution to Vitorviolinist (Facebook) is visible next to the icon and in
  the README.

## Approaches

1. **HTMLAudioElement in the page + small controller module (chosen).** The
   `<audio preload="auto" loop>` tag starts fetching from the HTML preload
   scanner; `src/audio.js` wraps it in a testable `idle → playing ↔ paused`
   state machine. `play()` is called synchronously inside the submit handler,
   satisfying mobile autoplay rules, and a rejected promise falls back to the
   paused state so one tap retries. Simple, local, no Web Audio graph needed.
2. **Web Audio API with `decodeAudioData`.** More control over fades and
   analysis, but adds an AudioContext, memory for a decoded buffer, and extra
   unlock/state handling for a single looping track. Not worth the complexity.
3. **`<audio autoplay>` from page load.** Violates the requirement that music
   only begins with the animation and is blocked by autoplay policies anyway.

## Design

- `audio/vitorviolinist.mp3` is a tracked copy of `Ref/audio.mp3` (`Ref/` stays
  gitignored). The static server maps `.mp3` to `audio/mpeg`.
- `index.html` holds `<audio id="music" preload="auto" loop>` plus a
  `#music-control` cluster (44px round toggle button with four animated bars
  and a small "Vitorviolinist" credit).
- `src/audio.js` exports `AUDIO_ENABLED`, `AUDIO_SRC`, `AUDIO_CREDIT`, and
  `createAudio({ element, src, onChange })`. Methods: `preload()`, `start()`,
  `pause()`, `resume()`, `toggle()`, `stop()`, `getState()`, `isPlaying()`,
  `isActive()`. Element `play`/`pause`/`error` events keep state in sync.
- `src/app.js` creates the controller at boot, calls `preload()`, calls
  `audio.start()` from `beginShow()` (same submit gesture), `audio.stop()` from
  `restart()`, wires the button to `audio.toggle()`, and mirrors state into
  `#music-control` / `aria-label` / `data-state`.
- CSS animates the four bars only in `data-state="playing"`; paused bars
  flatten. Motion is disabled under `prefers-reduced-motion`.
- Test hook: `window.__card.audio()` and `window.__card.toggleMusic()`.

## Delivery feel and page lifecycle

The supplied track averages about -16.4 dBFS (peak -0.9 dBFS) and starts strong,
so it is delivered at a `volume` of **0.62** (roughly -20.6 dBFS average) and
eased rather than started abruptly. `AUDIO_MIX` holds the values:

- `fadeInMs: 2400` — slow smoothstep fade-in when the show starts.
- `fadeOutMs: 200` — short fade-out before the element actually pauses on tap.
- `resumeFadeMs: 650` — quicker fade-in when resumed by tap or on return.
- `tickMs: 16` — volume tween interval.

Volume is tweened on the media element instead of via a Web Audio graph:
simpler, no AudioContext unlock issues, and the fades are short enough that
media-element volume steps are smooth.

Leaving the page:

- `document` `visibilitychange` (hidden/visible) and `window`
  `pagehide`/`pageshow` (including bfcache `persisted`) drive
  `audio.suspend()` and `audio.resumeIfSuspended()`.
- `suspend()` only acts when the track is actually playing. It remembers the
  suspended intent, immediately mutes and pauses (background tabs throttle
  timers, so no timed fade), and flips the icon to paused.
- `resumeIfSuspended()` resumes only if the track was playing when the page was
  left; a manual pause is never overridden. Resume starts from volume 0 with the
  `resumeFadeMs` fade.
- `restart()` resets suspension state along with everything else.

## Verification

- Unit tests: preload, start, fade-in envelope, toggle pause/resume, fade-out
  before pause, suspend/resume, manual-pause preservation, stop, blocked play,
  external events, inert fallback.
- Browser tests: preload before submit, start-on-submit with real input,
  wave animation while playing, tap pause/resume, top-right across 360/768/1280
  widths, restart stop/hide, poster hidden, fade to 0.62, hidden/visible
  auto-pause and resume, manual pause surviving page hide, pagehide/pageshow.
- Full existing unit and e2e suites remain green.
