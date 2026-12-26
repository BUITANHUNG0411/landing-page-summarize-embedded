# 03 – Motion system

Smooth and meaningful. Every animation must answer: "what does this help the reader understand or navigate?" If it cannot, drop it.

## 1. Motion tokens

Declared once in `src/lib/motion.ts` (for Motion) with matching CSS variables in `src/styles/global.css`. Components use these names only and never invent their own numbers.

| Name | Value | Used for |
|---|---|---|
| `duration.instant` | 120 ms | colour change on hover, focus |
| `duration.fast` | 200 ms | button press, toggle, tooltip |
| `duration.base` | 350 ms | element entering, opening a card |
| `duration.slow` | 500 ms | flipping a card, moving a large block |
| `duration.story` | 800 ms | each hero step, each story step |
| `ease.out` | `[0.22, 1, 0.36, 1]` | entering the viewport |
| `ease.inOut` | `[0.65, 0, 0.35, 1]` | moving back and forth |
| `spring.soft` | stiffness ~260, damping ~30 | hover lift, card tilt |
| `spring.flip` | stiffness ~200, damping ~24 | card flip, drag |
| `stagger` | 60 ms | elements appearing in sequence |
| `distance.reveal` | 16–24 px | slide distance on entry |

Limits: the whole hero stays under 3 seconds; stagger covers at most about 8 elements per group; never use `linear` except for evenly looping motion; a spring never oscillates more than once.

## 2. Motion pattern library (use only these patterns)

| Pattern | Description | Where |
|---|---|---|
| **Reveal** | fade in, slide up by `distance.reveal`, `duration.base`, `ease.out`, once on entering the viewport | most blocks |
| **Stagger reveal** | Reveal in sequence, `stagger` apart | card grids, lists |
| **Hover lift** | card rises 2–4 px with a stronger shadow, `spring.soft` | clickable cards |
| **Tilt** | 3D tilt of at most 6–8° following the cursor, disabled on touch screens | roadmap cards, hero |
| **Draw** | an SVG path drawing itself via `stroke-dashoffset` | the roadmap path, diagram arrows, progress ring |
| **Count up** | a number counting from 0 to its real value, `duration.slow` | overall progress |
| **Flip** | card flips about its Y axis, `spring.flip`, with no mirrored text showing through | misconception cards |
| **Shared layout** | an element moves smoothly when the layout changes (Motion layout animation) | opening stage details, filtering cards |
| **Page transition** | Astro View Transitions: a lesson card "flies" into the lesson page header | roadmap → lesson page |
| **Scrub** | the diagram changes state with scroll position, in discrete steps rather than pixel by pixel | scrollytelling |
| **Celebrate** | a small effect on a correct answer or a finished section: the chip blinks an LED, a few particles, ≤ 800 ms | quiz, section completion |

A new pattern goes into this table first (with its justification), and only then into the code.

## 3. Technique

- Animate `transform` and `opacity` only. `filter` and `clip-path` only when truly needed and verified jank-free. Never animate `width`, `height`, `top`, `left` or `margin`; to change size, use layout animation.
- 60 fps on a mainstream laptop and a mid-range phone. Do no heavy work in `scroll` handlers; use Motion's `useScroll` / `useInView`, or `IntersectionObserver`.
- Never shift the layout: reserve space for every element that will appear.
- Never leave `will-change` on permanently.
- Flip and other two-faced 3D cards: every face carries `backface-visibility: hidden` **and its own 3D transform** — the back face `rotateY(180deg)`, the front face `rotateY(0deg)` even though it looks like a no-op. Firefox only hides the back of a face that has a transform of its own; without it the front face shows through mirrored after the flip (this happened to `CommonMistakeCard` on 2026-12-26).
- 3D scenes: `dpr` capped at 2, rendering stopped when off-screen or when the tab is hidden, `frameloop="demand"` while at rest, simple models, few lights.

## 4. Behaviour rules

- **Never hijack scrolling**: no fake smooth-scroll, no scroll locking, no changing the scroll speed.
- Reveal runs once. Scrollytelling follows scroll position, and reverses when the reader scrolls back up.
- At most **one** large animation per screen at any moment.
- Nothing flashes more than 3 times per second. No infinite loops, apart from very small, slow indicators.
- **Content never depends on motion**: the main prose is rendered at build time; the final state is the default state; JS only adds the effect.
- A user action always gets feedback within ≤ 100 ms (at minimum a colour or state change), even when the effect itself runs longer.

## 5. Reduced motion

- Wrap the app in `MotionConfig reducedMotion="user"`.
- When `prefers-reduced-motion: reduce` is set, or I switch `MotionToggle` off: drop sliding, scaling, tilt, parallax and scroll-driven storytelling (show the steps as a static list instead), and replace 3D scenes with a static image; keep only opacity changes of ≤ 150 ms.
- The `MotionToggle` choice is stored in `localStorage` (wrapped in try/catch) and defaults to the operating-system setting.

## 6. How to check motion

- View it in Firefox at normal speed and with reduced motion enabled.
- Use the browser's Performance tool on the pages with the hero, the roadmap and the scrollytelling: no sustained dropped frames, no layout shift.
- Screenshot the first and last state of every new effect for me to approve (see `06-QA.md`).
