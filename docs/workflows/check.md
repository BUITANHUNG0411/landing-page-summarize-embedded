# Procedure: sweep the whole site (`/check`)

Use this to review the entire site, e.g. after many changes. This command **only checks and reports**; it never fixes anything itself.

1. Read `AGENTS.md`, `docs/06-QA.md`.
2. Run `npm run qa`.
3. Go through the whole checklist in `docs/06-QA.md` (sections 1, 2, 3 and 4) across every page.
4. Compare the pages against `docs/02-DESIGN.md` and `docs/03-MOTION.md`: look for hard-coded values, effects outside the pattern table, and components that drift from the style.
5. Sweep the content: personal information, absolute paths, figures without a source.
6. Report as a list, one issue per line: severity (high / medium / low), where it is, what it is, and a suggested fix. Ask me which ones I want fixed; the ones I choose go into `memory/PLAN.md`.
