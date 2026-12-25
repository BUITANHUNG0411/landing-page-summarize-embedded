# Procedure: fix a bug (`/fix-bug`)

I paste the error, describe the symptom, or send a screenshot in `$ARGUMENTS`.

1. Read `AGENTS.md`, `memory/ACTIVE.md`, and the documents relevant to where the bug is.
2. Reproduce it: run the matching command (`npm run dev`, `npm run build`, open the page) until you see the exact error I reported. If you cannot reproduce it, ask me for more: which browser, which page, what I did when it broke.
3. Find the root cause. State it briefly in plain language: what it is actually caused by.
4. Fix as little as possible. Do not rewrite a whole component, swap a library, or bump a version "to see if that helps".
5. Re-run the exact steps that reproduced it to confirm it is gone; then run the checks in section 1 of `docs/06-QA.md` (and section 2 if the interface was touched).
6. Two failed attempts: stop, follow section 3 of `docs/07-GIT.md`, and tell me what options are left.
7. Commit `fix: ...`. If the bug could come back, write a short lesson into `memory/DECISIONS.md`.
8. Report: what the bug was, its cause, how it was fixed, and how I can verify it.
