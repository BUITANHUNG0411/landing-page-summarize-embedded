# ACTIVE – Current state

This file records the state **right now**, kept short — about one page at most. The agent rewrites it (never appends) after every task.

## Current milestone
M1 – Design system: **built, waiting for the vibe to be chosen**. M0 is done.

## Just finished
The whole design system, plus three style directions to choose from.

- Fonts self-hosted in `public/fonts/`: Be Vietnam Pro 400/500/700 and JetBrains Mono 400, latin + vietnamese subsets only, 140 KB in total, each with its OFL licence. `@fontsource-variable/geist` removed.
- `src/styles/global.css` holds every token: colour, type scale (`clamp`), radii, shadows, easing. Components only ever use token names.
- Three vibes live side by side as `data-vibe="a" | "b" | "c"` on `<html>`, each with a dark and a light set: **A "Mạch đêm"** (deep blue-black, teal + purple, the direction in `docs/02-DESIGN.md`), **B "Lò hàn"** (warm charcoal, orange + pink), **C "Giấy pastel"** (light lilac paper, jade + lavender). Same components, only tokens differ.
- `src/lib/motion.ts` (motion tokens and the shared Reveal / Stagger variants), `src/lib/strings.ts` (Vietnamese labels), `src/lib/prefs.ts` (theme / vibe / motion, stored in localStorage, restored before the first paint by an inline script in `BaseLayout.astro`).
- `/styleguide` rebuilt: vibe switch, every colour group, the type scale with Vietnamese diacritics, spacing / radii / shadows, all button variants and states, cards (solid, frosted glass, large), status labels, a highlighted code block, and all eleven motion patterns running.
- `ThemeToggle`, `MotionToggle`, `StatusBadge`; Shiki highlighting driven by CSS variables so code colours follow the vibe.
- `tests/shots.mjs` now captures `/styleguide` once per vibe (24 screenshots) and stops the `astro preview` daemon when it finishes.

Checks: `npm run qa` clean (0 errors, 0 warnings, 0 hints, 27 pages, 24 screenshots). Contrast verified by script — every text pair is at or above 4.5:1 and every technical colour at or above 3:1, in all six token sets. No horizontal overflow at 360 px or 1440 px in any vibe, no console errors, no failed requests, CLS 0, 22 tab stops all with a visible focus ring, and with motion off nothing is left faded. Styleguide JS 136.5 KB gzip (budget 200), CSS 8.2 KB gzip, fonts 140 KB.

## Next task
Wait for the vibe to be chosen on `/styleguide`. Then, in one task: delete the two losing token blocks from `src/styles/global.css`, delete `src/components/styleguide/` (the vibe switch and the motion gallery stay only if still wanted — the gallery is worth keeping), drop the vibe loop from `tests/shots.mjs`, remove `useVibe` / `setVibe` / `getVibe` from `src/lib/prefs.ts` and the `data-vibe` attribute from `BaseLayout.astro`, and rewrite `docs/02-DESIGN.md` section 2 with the chosen palette. After that, M2 (static landing page).

## In progress
Nothing.

## Open questions
- Which vibe. If none of the three feels right, say what is wrong and a fourth can be mixed from the parts you liked.
- Buttons use shadcn's compact base-nova sizes (32 px tall by default) next to 17 px body text. They may feel small on a landing page — say so and the size scale can be bumped.
- Node's old install is still backed up at `~/.local/node.bak-20261225`; delete it once everything has been working for a while.

## Notes for the next session
`docs/02-DESIGN.md` has **not** been touched yet: it still describes vibe A only, which is correct because A is the direction it originally set. It gets rewritten once a vibe is chosen.
