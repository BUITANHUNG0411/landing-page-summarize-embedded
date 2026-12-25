# Procedure: do the next task (`/next`)

Use this when opening a new session, or to have the agent pick up the next task itself.

1. Read `AGENTS.md`, `memory/ACTIVE.md`, `memory/PLAN.md`.
2. If `ACTIVE.md` records an unfinished task, continue it. Otherwise take the first unticked item of the current milestone in `PLAN.md`. If I typed something after the command (`$ARGUMENTS`), that takes priority.
3. Read only the documents this task needs (the table in section 2 of `AGENTS.md`).
4. State a short plan: what you will do, which files it touches, what I will see. For a large task or a broad interface change, wait for my agreement; for a small one, just do it.
5. Work in small steps. After every step with a visible result, run `npm run check`.
6. When finished: run the checks in `docs/06-QA.md`.
7. Commit per `docs/07-GIT.md`.
8. Tick the item in `memory/PLAN.md`; rewrite `memory/ACTIVE.md` (what was just finished, what is next, what is still open); add to `memory/DECISIONS.md` if a new decision was made.
9. Report per section 5 of `AGENTS.md`. If a milestone has just been completed, list its approval criteria so I can check them in the browser myself.
