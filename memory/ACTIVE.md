# ACTIVE – Current state

This file records the state **right now**, kept short — about one page at most. The agent rewrites it (never appends) after every task.

## Current milestone
M0 – Initialization: **done**, waiting for my approval. Next is M1 (design system).

## Just finished
`/init`. Astro 7.5.3 project in the repo root: React 19, Tailwind v4, shadcn/ui (base-nova, neutral), Motion, Lucide, Playwright, zod 4, TypeScript strict with the `@/*` alias. `src/content.config.ts` holds the zod schema and `src/content/course.json` all 24 lessons at `todo`. Four page shells (`index`, `bai/[id]`, `styleguide` with noindex, `404`) plus `BaseLayout.astro`. `npm run qa` passes clean: 0 errors, 0 warnings, 0 hints, 27 pages built, 16 screenshots.

## Next task
M1 – the design system: self-hosted fonts, colour / type / spacing / radius / shadow tokens for dark and light, motion tokens in `src/lib/motion.ts`, the `/styleguide` page, `ThemeToggle` and `MotionToggle`.

## In progress
Nothing.

## Open questions
Node had to be upgraded (22.14.0 → 22.24.0) because Astro 7 needs ≥ 22.23.4. The old install is backed up at `~/.local/node.bak-20261225`; delete it once everything has been working for a while.

## Notes for the next session
The pages are deliberately bare shells — M0 only proves the build runs. Nothing should be judged on how it looks yet.
