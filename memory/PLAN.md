# PLAN – Site build milestones

The agent ticks `[x]` when a task is done. Every milestone has criteria I can approve in the browser; a milestone only counts as finished once I have approved it.

## M0 – Initialization
- [x] Astro + React + Tailwind v4 + shadcn/ui + Motion + Lucide + Playwright project (`/init`)
- [x] Content schema and `course.json` with all 24 lessons
- [x] The `dev`, `build`, `check`, `shots`, `qa` scripts all run
- [x] First commit

**I approve by:** running `npm run dev` and opening http://localhost:4321 to see an empty page with no errors.

## M1 – Design system (approve the "vibe" before any real page)
- [x] Self-hosted fonts; tokens for colour / type / spacing / radii / shadows (dark and light)
- [x] Motion tokens in `motion.ts`
- [x] `/styleguide`: the palette, the type scale, buttons, cards, status labels, code blocks, and every motion pattern running
- [x] `ThemeToggle`, `MotionToggle`
- [x] Three vibes (A / B / C) switchable on `/styleguide`, sharing one set of components
- [ ] I pick one vibe; the other two token sets, the vibe switch and the per-vibe screenshots are deleted and `docs/02-DESIGN.md` is rewritten to match

**I approve by:** opening `/styleguide` and feeling "modern, deep, cute, technical, uncluttered". If I am not happy, use `/fix-ui` until I am, before moving to M2.

## M2 – Static landing page (sample data, clearly labelled as sample)
- [ ] Hero (static image first)
- [ ] Overall progress
- [ ] The 24-lesson roadmap, 4 groups
- [ ] Currently studying, How I study, Footer
- [ ] Responsive 360 px → wide screens

**I approve by:** the layout and content matching the PRD order, and looking good on both phone and laptop.

## M3 – Landing page motion
- [ ] 2.5D hero (SVG): blocks flying into the chip, the chip lighting up, tilt following the cursor
- [ ] Reveal, stagger and draw for the roadmap; count up for the progress
- [ ] Hover lift and tilt on lesson cards
- [ ] Smooth transition from a card into the lesson page
- [ ] Reduced-motion mode

**I approve by:** it being smooth in Firefox with no stutter, and still complete with motion switched off.

## M3b – (Optional) 3D hero
- [ ] Try it on a `try/hero-3d` branch and compare it with the 2.5D version on looks and load time
- [ ] I choose whether to keep 3D or 2.5D

## M4 – Lesson page shell
- [ ] Page header, progress dots, sticky table of contents, navigation
- [ ] `EmptyState` "Chưa học" for every block
- [ ] `RememberCard`, `MisconceptionCard` (flip card), `TerminalBlock`

**I approve by:** the page of a lesson I have not studied still looking good and reading clearly.

## M5 – Study widgets
- [ ] `PipelineDiagram` for Lesson 02
- [ ] `Quiz`, `PredictReveal`
- [ ] `MemoryMap` (in place, showing "Chưa học" until there are real build figures)

## M6 – Import real content
- [ ] Drop the first Lesson 02 progress file into `inbox/` and run `/update-lesson`
- [ ] I re-read the cards and correct any wrong statements

**I approve by:** the Lesson 02 page showing exactly what I have actually studied, with nothing invented.

## M7 – Lesson 02 scrollytelling
- [ ] "Hành trình một biến" (only once there are real build figures)

## M8 – Polish
- [ ] Run `/check` and fix the high-severity issues
- [ ] Performance budgets and Lighthouse targets met per `docs/06-QA.md` section 4

## Ideas for later (not started)
- A Blue Pill chip mascot (needs my agreement)
- A page collecting every "misconception" card from all lessons for fast revision
