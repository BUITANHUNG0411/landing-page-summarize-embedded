# Procedure: initialize the project (`/init`)

Run once only, while the directory has no `package.json`.

1. Read `AGENTS.md`, `docs/01-PRD.md`, `docs/02-DESIGN.md`, `docs/03-MOTION.md`, `docs/04-TECH.md`, `docs/07-GIT.md`, `memory/PLAN.md`.
2. Check that Node and npm are on the machine (`node -v`, `npm -v`). If either is missing, give me the `dnf` command to install it myself, then stop.
3. State a short plan (at most 5 bullets) and wait for my agreement.
4. Create the Astro project in the current directory (do not create a subdirectory), TypeScript strict, no demo template. Do not overwrite any existing file (`AGENTS.md`, `CLAUDE.md`, `GUIDE.md`, `CHANGELOG.md`, `docs/`, `memory/`, `inbox/`, `.opencode/`, `.claude/`, `.gitignore`).
5. Add React, Tailwind v4, shadcn/ui, Motion, Lucide and Playwright (dev) following each one's official guide for the version being installed.
6. Create exactly the directory layout in `docs/04-TECH.md`, the npm scripts in section 3 of that file, `.nvmrc`, and `.gitignore`.
7. Create `src/content.config.ts` with the schema from `docs/05-CONTENT.md`, and `src/content/course.json` with all 24 lessons in `todo` status, titles and groups taken from `docs/lesson-list.md`.
8. Create empty `index.astro`, `bai/[id].astro`, `styleguide.astro` and `404.astro` pages — shells only, enough for the build to run.
9. Run `npm run qa`. Fix until it passes.
10. Initialize git and commit per `docs/07-GIT.md`.
11. Tick milestone M0 in `memory/PLAN.md`, update `memory/ACTIVE.md`, and record the installed library versions in `memory/DECISIONS.md`.
12. Report per section 5 of `AGENTS.md`, including the command for me to run myself: `npm run dev`, then open http://localhost:4321.
