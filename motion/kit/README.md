# Motion Kit

UI and scroll animation in two files. No dependencies, no build step. Open `demo.html` to see everything running.

## Set up

Copy `motion.css` and `motion.js` into the project, then:

```html
<head>
  <script>
    /* Hides things before their reveal only while the script is really coming. */
    document.documentElement.classList.add('mk-on');
    setTimeout(function () { if (!('mkReady' in document.documentElement.dataset)) document.documentElement.classList.remove('mk-on'); }, 3000);
  </script>
  <link rel="stylesheet" href="motion.css">
  <script src="motion.js" defer></script>
</head>
```

Starts by itself. For markup added later call `MotionKit.init(node)`. In a single-page app call `MotionKit.destroy()` when
the view unmounts (it also drops `onProgress` and `sequence` callbacks, so register those again). Take only the CSS rules you use.

Colours and speeds are variables: `--mk-surface`, `--mk-ink`, `--mk-accent`, `--mk-radius`, `--mk-out`, `--mk-base`,
`--mk-reveal`, `--mk-distance`. The kit gives motion and mechanics. The look is yours.

## Scroll

| Recipe | Markup |
|---|---|
| Reveal once | `<div data-mk-reveal>` or `="left"`, `="right"`, `="scale"`, `="fade"`, `="clip"` |
| Reveal one after another | `<ul data-mk-stagger="60">` around `data-mk-reveal` children. Only items arriving together wait for each other |
| Words rise from a mask | `<h1 data-mk-split>` (inner tags survive) |
| Text lights up while reading | `<p data-mk-scrub>` |
| Count up once | `<span data-mk-count="1284">1,284</span>` |
| Reading progress | `<div class="mk-bar" data-mk-scroll="page">` |
| Header leaves and returns | `<header data-mk-header>`, sticky unless you set `position: fixed` |
| Section colour | `<section data-mk-tone="moss">` sets `html[data-mk-tone]`, style it in CSS |
| Parallax | `<div class="mk-parallax" data-mk-scroll><img></div>`, strength `--mk-depth` |
| Window that opens | `<div class="mk-zoom" data-mk-scroll="enter"><div>...</div></div>` |
| Line drawing | `<svg class="mk-draw" data-mk-scroll="enter"><path pathLength="1">` |
| Type sliding sideways | `<div class="mk-drift" data-mk-scroll><div>...</div></div>`, distance `--mk-travel` |
| Stacking cards | `<div data-mk-stack>` with each card wrapped: `<div><article>...</article></div>` |

**Your own effect.** `data-mk-scroll` writes `--p` from 0 to 1 on the element, and any CSS below can use it.
Modes: `through` (whole pass, default), `enter`, `pin`, `page`. Add `data-mk-smooth` to soften a stepped mouse wheel.
Move a **child**, never the measured element, and do not put a second `data-mk-scroll` on that child: it would get its own `--p`.
In JavaScript: `MotionKit.onProgress(el, (p) => { ... })`.

**Reduced motion:** the kit's own effects stop by themselves. Yours, written with `--p`, do not. Put them inside
`@media (prefers-reduced-motion: no-preference)`, or switch between still states with `data-mk-at`.

**Pinned stage**

```html
<section class="mk-runway" data-mk-scroll="pin" data-mk-smooth style="--mk-screens: 4">
  <div class="mk-stage">
    <div class="mk-steps">
      <div data-mk-step>First</div>
      <div data-mk-step>Second</div>
    </div>
    <canvas id="film"></canvas>
  </div>
</section>
```

```js
MotionKit.sequence(film, { frames: 120, src: (i) => `/frames/${String(i).padStart(3, '0')}.webp` });
MotionKit.sequence(film, { frames: 240, draw(ctx, i, w, h) { /* or draw it */ } });
```

`mk-steps` puts the steps in one place. The runway carries the current step number in `data-mk-at` (from 0), so CSS can follow it:
`.runway[data-mk-at="1"] .dial { ... }`. Without the script the runway collapses and the steps read one after another.

Keep a sequence near 60 to 120 WebP frames, at most 1600 px wide. No parent of `.mk-stage` may have `overflow: hidden`, use `clip`.

**Horizontal section**: pinned for a mouse, an ordinary swipe row on touch and with reduced motion.

```html
<section data-mk-horizontal style="--mk-gutter: 24px">
  <div class="mk-h-stage"><div class="mk-h-track"> ...cards... </div></div>
</section>
```

**Snap rail**: `<div data-mk-rail><button data-mk-prev>..</button><div class="mk-rail">...</div><button data-mk-next>..</button></div>`

## Interface

| Recipe | Markup or call |
|---|---|
| Press | `class="mk-press"` |
| Loading, then the real result | `MotionKit.busy(button, promise, { done: 'Saved', error: 'Could not save' })`. A failure shows the cross and rejects |
| Hold to confirm | `<button class="mk-hold" data-mk-hold="1000">Delete<span class="mk-fill" aria-hidden="true">Delete</span></button>`, listen for `mk:hold` |
| Icon swap | `<span class="mk-swap"><svg/><svg/></span>`, toggle `data-on` |
| Menu | `<div data-mk-menu><button>Options</button><div class="mk-menu" role="menu"><button role="menuitem">...` |
| Dialog | `<button data-mk-open="#d">`, `<dialog class="mk-dialog" id="d" aria-labelledby="title">`, `data-mk-close` inside |
| Sheet you can drag | the same with `class="mk-sheet"`: `<div class="mk-handle">` first, a fixed top row if you want one, and **all long content in the last child**, which is the part that scrolls |
| Toast | `MotionKit.toast('Archived', { action: 'Undo', onAction: fn })` |
| Tooltip | `data-mk-tip="Copy link"`. The button still needs its own `aria-label` |
| Tabs | `<div data-mk-tabs><div class="mk-tabs" role="tablist"><span class="mk-pill"></span><button role="tab" aria-selected="true" aria-controls="a">` |
| Accordion | `<div data-mk-accordion><button aria-expanded="false">...</button><div class="mk-acc-panel"><div>...</div></div></div>` |
| Skeleton to content | `<div class="mk-skeleton" data-loading>` with placeholder and content, remove `data-loading` |
| Reorder or add | `MotionKit.flip(list, () => { /* change the DOM */ })` |
| Remove one | `MotionKit.remove(item)` |
| Shake an invalid field | `MotionKit.shake(input)`, always with a written error |
| Page or view change | `MotionKit.view(() => { /* change the DOM */ })`, matching `view-transition-name` morphs |
| Lean toward the mouse, lift | `data-mk-tilt="7"`, `class="mk-lift"` |

## What the tests cover

`tests/kit.test.mjs` runs the demo in Chromium: pinning, travel, stacking, keyboard use, interrupted sheets, toasts, phone width,
long sheets, reduced motion, a page without JavaScript, stop and restart. Safari and Firefox are not covered by the tests. Entry animation of
dialogs uses `@starting-style`: an older browser simply shows them without it.
