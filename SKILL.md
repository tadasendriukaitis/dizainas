---
name: dizainas
description: "One design skill for the whole job: direction, UI, UI animation, scroll animation, 3D and final checks. Bundles impeccable, taste, soft, UI UX Pro Max, cinematic-ui, MotionSites techniques, Magic UI, Emil Kowalski's animation skills, GSAP, Three.js and a tested drop-in motion kit, and says which one leads at each stage. Use FIRST for any website, landing page, app, PWA, dashboard, component or interface that is being built, redesigned, animated or polished, and for scroll animation, micro-interactions, page transitions, parallax, pinned sections. Lithuanian triggers: \"padaryk svetainę\", \"sukurk appsą\", \"perdaryk dizainą\", \"pagražink\", \"pridėk animacijų\", \"scroll animacijos\", \"kad atrodytų premium\", \"/dizainas\"."
user-invocable: true
argument-hint: "[what to build, animate or fix]"
license: MIT for this file and motion/kit. Bundled skills keep their own licences, see THIRD_PARTY.md
---

# Dizainas

You direct a crew. Every guide below is a file inside this skill folder: `<skill>` means the directory holding
this SKILL.md. Read a guide with the Read tool at the stage that needs it. Never load them all: together they are
over a megabyte of text, and several of them each want to pick the visual direction.

When a bundled guide says "invoke /some-skill" or "load the X skill", open the matching file here instead.
When a guide greets the user, sets a persona, or tells you to roll dice for a style, skip that part.
Impeccable's text writes its commands as `.claude/skills/impeccable/...`: here that means `<skill>/crew/impeccable/...`.

## Who wins when guides disagree

1. The user's words in this chat, then the project's own brand files and existing code.
2. `<skill>/my-rules.md`, if it exists: the owner's standing preferences. **Read it first, on every job.**
3. `crew/impeccable/reference/craft-floor.md`: the quality floor.
4. The one direction lead picked in stage 2.
5. Everything else advises. Take the technique, not the attitude.

Known conflicts, already settled:

- **Images:** a lead may demand generated or stock pictures. If the brief says no photos, or there is no real source,
  drawn SVG, canvas and type are right. Never a placeholder.
- **Kickers above headings, `transition: all`:** no, whatever a lead shows.
- **Blur:** fine as a still material, not as an entrance for text.
- **Scroll listeners, `--p` on a parent:** guides flag these because they are usually done badly. Motion Kit does one shared,
  frame-batched pass, so do not "correct" it. Do not add a second listener of your own.
- **Keyboard:** no animation for things repeated from the keyboard, such as menus or a command palette. A sheet or dialog may still slide.

## Stage 1: read the job

Say in one line: surface, audience, mode, stack, and whether you refine (keep the identity) or redesign (replace it).

- **Persuade:** landing, marketing, pricing. **Experience:** portfolio, showcase. **Operate:** app, dashboard, tool.
  **Read:** docs, article.
- A small job stays small. For "animate this button" or "add a scroll effect" go straight to stage 4, then stage 5.

## Stage 2: direction

**How much Impeccable.** Its full process (interview, PRODUCT.md, a rolled visual world, reviewer agents, DESIGN.md) is for a
real product that will be developed for months, or when the user asks for it. For one page, one screen or a trial, read only
`crew/impeccable/reference/craft-floor.md` and the matching `mode-*.md`, and write the direction yourself in a few lines. If its
script answers `PRODUCT_INIT_REQUIRED` on such a job, carry on without it. For the full process read `crew/impeccable/SKILL.md`;
then Impeccable owns the world, and the lead below only advises.

Pick **one** lead. The whole page decides: one pinned scene does not make a landing page cinematic.

| Job | Lead |
|---|---|
| Landing or marketing page, no style named | `crew/taste/SKILL.md` |
| "Premium", "expensive", agency feel | `crew/soft/SKILL.md` (its archetypes are options, not dice) |
| The whole page is a film: camera, 3D world, scenes from start to end | `crew/cinematic-ui/SKILL.md` |
| Hero or page from a proven reference with real media | `crew/motionsites/SKILL.md` (examples and media need the extras, see below) |
| App, dashboard, PWA, tool | impeccable itself, `reference/mode-operate.md` |

Ask UI UX Pro Max for data on a new surface (palettes, font pairs, product rules, UX guidelines). Treat answers as raw
material: it matches keywords, so it can offer a cliché or a wrong font. Drop what does not fit the place. If a search finds
nothing, use broader words. If `my-rules.md` names a Python, use that instead of `python3`:

```bash
python3 <skill>/crew/ui-ux-pro-max/scripts/search.py "<product> <industry> <mood>" --design-system -p "<Project>"
python3 <skill>/crew/ui-ux-pro-max/scripts/search.py "<keyword>" --domain ux     # also: style, color, typography, landing, chart, gsap
```

Before code, write down: palette, type, layout idea, one signature moment, and the motion budget (stage 4).

## Stage 3: build

- Read `crew/impeccable/reference/craft-floor.md` right before the first UI edit, if you have not yet.
- Stack patterns: `search.py "<topic>" --stack react|nextjs|html-tailwind|swiftui|...`.
- `crew/magic-ui/SKILL.md` only in React or Next with Tailwind and shadcn.
- Component choice: `motion/emil/pick-ui-library/SKILL.md`. Do not hand-roll a combobox or date picker.
- `crew/motionsites/references/techniques/INDEX.md`: 58 recipes for heroes, type, surfaces, video, depth, layout.
- Real content and media only. No placeholder boxes, lorem ipsum or invented URLs.

## Stage 4: motion

**Budget first.** One signature moment per page, two to four quiet supporting effects, feedback on everything
pressable. In an app the signature is usually nothing at all. If an action happens a hundred times a day, or comes
from the keyboard, do not animate it.

**Then pick one engine per element.** Two libraries on one property fight each other.

| Situation | Engine |
|---|---|
| Plain HTML, or any page that needs ordinary UI and scroll motion | **`motion/kit/`**: two files, no dependencies, tested. Read `motion/kit/README.md` |
| React state, layout, exit animation | Motion (`motion/react`): `motion/emil/animate/SKILL.md` and its RECIPES |
| Long pinned timelines, many coordinated scroll steps, morphing, text effects across browsers | GSAP: `motion/gsap/gsap-scrolltrigger/SKILL.md`, `gsap-timeline`, `gsap-plugins`, `gsap-react` |
| Real 3D | `motion/threejs/threejs-fundamentals/SKILL.md`, then only the topics needed |
| Film-like scroll camera, shot changes, grades | `crew/cinematic-ui/kit/` with its guide |
| React Native, Expo | `motion/emil/animate-expo/SKILL.md` |

**UI animation**

| Need | Read |
|---|---|
| One animation, from "should it move" to exact curve | `motion/emil/animate/SKILL.md` |
| Several things moving together, stagger, view swap | `motion/emil/choreograph/SKILL.md` |
| Drag, swipe, sheets, snap, hold | `motion/emil/gestures/SKILL.md` |
| Buttons, menus, tooltips, toasts, tabs, press feel | `motion/kit/README.md`, then `motion/emil/emil-design-eng/SKILL.md` |
| Springs, materials, depth, Apple-like fluidity | `motion/emil/apple-design/SKILL.md` |
| Small details that feel off | `motion/feel-better/SKILL.md` |
| Which of 50+ ready UI transitions fits | `extras/transitions-dev/SKILL.md`, if the extras are installed |
| Mood, character, emotion of motion | `motion/motion-design/SKILL.md` |
| The user describes an effect without its name | `motion/emil/animation-vocabulary/SKILL.md` |
| A single precise rule | `motion/ui-wiki/SKILL.md`, then `rules/` |

**Scroll animation**

| Effect | Start here |
|---|---|
| Reveal, stagger, masked words, count-up | kit: `data-mk-reveal`, `data-mk-stagger`, `data-mk-split`, `data-mk-count` |
| Text that lights up as you read | kit: `data-mk-scrub` |
| Pinned stage with steps | kit: `.mk-runway` + `data-mk-scroll="pin"` |
| Product turning, image sequence, drawn frames | kit: `MotionKit.sequence` |
| Horizontal section, stacking cards | kit: `data-mk-horizontal`, `data-mk-stack` |
| Parallax, opening window, line drawing, sliding type | kit: `.mk-parallax`, `.mk-zoom`, `.mk-draw`, `.mk-drift` |
| Colour change between sections, header that hides | kit: `data-mk-tone`, `data-mk-header` |
| Scrubbed video, layered photo stage, tilted crawl | `crew/motionsites/references/techniques/scroll.md`, `video-and-media.md` |
| Many scenes on one timeline | GSAP ScrollTrigger |

**Rules for all motion**

- Never take over the scroll. No forced snapping of the whole page, no wheel interception.
- Content is readable within about 250 ms of arriving. No blur-in on text people came to read.
- Everything interruptible: press twice quickly and nothing jumps, restarts or waits.
- Transform, opacity and clip-path. Name the properties, never `transition: all`.
- UI under 300 ms, exits faster than entrances, nothing grows from scale 0.
- `prefers-reduced-motion` keeps the meaning and drops the travel.
- If the script fails, the page is still complete.
- No decorative pulsing dots. No endless marquee unless the content is live.

## Stage 5: check, on the rendered result

Always 1, 3 and 7. The others as the size and risk of the job ask. Name the ones you skipped.

1. Screenshots at 390 px and desktop, looked at, not just taken.
2. Worst-case content: `motion/emil/break-ui/SKILL.md`. Layout jumps: `motion/emil/fix-layout-shift/SKILL.md`.
3. Motion: `motion/emil/review-animations/SKILL.md`. Rapid presses: `motion/emil/interrupt-ui/SKILL.md`.
   Dropped frames: `motion/emil/animation-performance/SKILL.md`. Too much of it: `motion/emil/remove-animations/SKILL.md`.
4. Phone: `motion/emil/mobile-native/SKILL.md`.
5. Accessibility and interface rules: `crew/web-guidelines/command.md`, then impeccable `reference/audit.md`.
6. Judgement: impeccable `reference/critique.md`, fix, then `reference/polish.md`.
7. Feel: film one full scroll on desktop and phone, press every control, and compare with the old version if there was one.

For an existing product that "feels off", start with `motion/emil/improve-animations/SKILL.md` or
`motion/principles/workflows/audit.md` instead of building.

## Report

Say what was checked and show it. If a check failed or was skipped, say that. Then one line per guide used: what it
decided. Do not list the ones that were not needed.

## Extras

Three libraries may be used freely but not redistributed, so they are not in this repository.
`bash <skill>/scripts/fetch-extras.sh` downloads two of them from their authors, at reviewed versions:
MotionSites examples and media, and transitions.dev. React Bits stays on https://reactbits.dev, copy single
components from there into a project. If a guide points to a missing extras file, offer to run the script.
