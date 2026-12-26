# 07 – Safe points with git

I am not fluent in code, so git is my "undo button". Every finished task that has passed the checks is a safe point.

## 1. Rules

- The agent **may** make local commits after every task that has passed `06-QA.md`.
- The agent pushes **only when I write the word "push" in my message**. Without that word it never pushes, however finished the work is; after a milestone it may remind me to push.
- The agent **never** force-pushes, adds or changes a remote, or deletes a branch on GitHub. It may not run `git reset --hard` or rewrite history without asking.
- Deploying and publishing are still never the agent's to do (see `AGENTS.md` section 3). **But a push to `main` now republishes the public site** through Cloudflare Workers (`docs/04-TECH.md` section 9), so the word "push" is also my approval to publish. Before pushing, `npm run build` must pass.
- Never commit: `node_modules/`, `dist/`, `.astro/`, `screenshots/`, `_to_delete/`, `.env`, or any file over 5 MB.
- Work on `main` for small tasks. For a large or experimental task (e.g. trying 3D, changing the style direction), create a `try/<short-name>` branch and only merge into `main` once it is finished and I have approved it.

## 2. Commit messages

English, one line, starting with the kind of work:

- `ui: ...` – interface change
- `motion: ...` – animation change
- `content: bai02 ...` – lesson content update
- `fix: ...` – bug fix
- `chore: ...` – structure, configuration, dependencies
- `docs: ...` – changes to `docs/` or `memory/`

Example: `content: bai02 finish sections 1.1-1.5, add 6 misconception cards`.

## 3. When something breaks

- Two failed fix attempts: stop, run `git stash` or save the work in progress on a branch (`git switch -c wip/<name>`), return to the last good commit on `main`, then tell me.
- When I say "quay lại bản trước": list the last 5 commits in plain language (`git log --oneline -5`), ask me which version I want, then undo with `git revert` (never by deleting history).

## 4. Initializing

If the directory has no git yet: `git init`, create the `.gitignore` from section 1, and make the first commit `chore: initialize project`. Connecting a remote is mine to do (section 1).
