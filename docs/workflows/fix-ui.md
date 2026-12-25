# Procedure: fix the interface from how it feels (`/fix-ui`)

I usually describe things by feel ("nhìn rối quá", "chưa sang", "nút này nhạt"), sometimes with a screenshot. My request is in `$ARGUMENTS`.

1. Read `AGENTS.md`, `docs/02-DESIGN.md`, and `docs/03-MOTION.md` if motion is involved.
2. Screenshot the current state of the place I mentioned (`npm run shots`, or just that page).
3. Play it back in your own words: what I am unhappy with, and where. Then diagnose it in design language (e.g. "too many accents competing at once", "the gaps between blocks are uneven", "the secondary text has low contrast").
4. If the request is vague: offer 2–3 directions, one sentence each on what it would look like, and say which you recommend. Wait for me to choose.
5. Fix at the highest level that works, in this order: tokens (`global.css`, `motion.ts`) → shared components → the specific spot. If changing a token affects many pages, say so first.
6. If the change departs from `docs/02-DESIGN.md` or `docs/03-MOTION.md`: update that document to match, and record the reason in `memory/DECISIONS.md`.
7. Screenshot again after the fix, at the same size and in the same mode. Name them `before-...png` and `after-...png` in `screenshots/` so I can compare.
8. Run the checks in sections 1 and 2 of `docs/06-QA.md`. Commit `ui: ...` or `motion: ...`.
9. Report: what changed, why, where the before/after images are, and anything else you would like to try.
