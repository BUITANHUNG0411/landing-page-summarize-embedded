# DECISIONS – Decision log

One entry per decision, newest at the top. Record: the date, the decision, the reason, and who decided (me, or the agent proposed and I agreed). Never delete an old entry; when a decision is superseded, add a new entry saying which one it replaces.

## 2026-12-25 – Tool permissions configured for both tools
`opencode.json` and `.claude/settings.json` let the agent work without approving each command inside the project: edits, npm scripts, the packages in `docs/04-TECH.md` section 1, and Playwright's browser download. Still asked: `rm`, `sudo`, `dnf`, `git push`, `git reset --hard`, `git clean`, and anything outside the project directory. Refused: `dd`, `mkfs`, reading `.env`. I type my own sudo password and passwordless sudo is never configured. The two files are written differently because OpenCode takes the **last** matching rule (broad rules first, exceptions last) while Claude Code resolves deny > ask > allow. OpenCode's older `permission` key is deprecated in the published schema, so the current `permissions` ruleset form is used; the installed build (v2.5.1) carries `Permission.Ruleset` and accepts it. My decision.

## 2026-12-25 – The backup repo is public, and the agent may push on request
The backup repo is `BUITANHUNG0411/landing-page-summarize-embedded` and it is **public**, not private as the entry below assumed; this entry supersedes that part of it. The agent pushes only when I write the word "push" in my message, and never force-pushes, changes a remote or deletes a branch. `inbox/` is kept out of git so the raw progress files, which hold machine paths and personal notes, stay off GitHub; only the sanitized content in `src/content/` is published. My decision.

## 2026-12-25 – Local only for now; I back up to a private GitHub repo myself
Deploy is set aside: the site runs locally (`npm run dev` / `npm run preview`) and there is no publishing procedure. For a backup I may connect a private GitHub repo and push to it myself. The agent never adds a remote, pushes, deploys or publishes, even once a remote exists; after a milestone it may only remind me to push. The requirements aimed at strangers, and the performance and accessibility targets, stay in place so publishing can be switched back on later without rework. My decision.

## 2026-12-25 – Repo language is English, site content stays Vietnamese
Everything written into the repo (code, rules, commits, changelog, reports stored in the repo) is English; reader-facing site text and the files I drop into `inbox/` stay Vietnamese. Reason: keep the codebase consistent and portable while the site still reads naturally for its Vietnamese audience. My decision.

## 2026-12-25 – No deploy in the rule set
The deploy procedure, the `/deploy` command and the pre-deploy checklist were removed. The agent never pushes, deploys or publishes. Reason: publishing is mine to do, when I decide to. Its performance and budget checks were kept in `docs/06-QA.md` section 4 as part of the full-site sweep, since they are useful independently of publishing. My decision.

## 2026-12-25 – A framework instead of plain HTML
Astro + React + Tailwind v4 + shadcn/ui + Motion. Reason: plain HTML/CSS/JS did not look good enough to keep me motivated. Astro keeps pages light (prose pre-rendered) and React is only used for interactive parts. My decision.

## 2026-12-25 – Content separated from presentation
Lesson content lives in `src/content/*.json`, validated with zod. Updating a lesson never touches the interface. Reason: I drop an MD file in and the agent updates everything without breaking the design.

## 2026-12-25 – One rule set shared by OpenCode and Claude Code
The rules live in `AGENTS.md` and `docs/`; `CLAUDE.md` only imports `AGENTS.md`; the `/` commands of both tools only point at `docs/workflows/`. Reason: I switch between the two tools and the rules must not drift apart.

## 2026-12-25 – The agent may commit locally but never push
Every task that is finished and has passed the checks becomes a commit, so I have an undo button. Pushing is mine to do.
