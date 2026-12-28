# How to use this (for me)

> Twin file: `HUONG_DAN.md` is the Vietnamese version of this page. Whenever one of the two changes, change the other to match.

## First time

1. Open a terminal in this directory.
2. Run `opencode` (or `claude`).
3. Type `/init`. Read the plan the agent gives, and type "ok" to agree.
4. When it finishes, run `npm run dev` and open http://localhost:4321.

## Day to day

| What I want | Type |
|---|---|
| Agent does the next task in the plan | `/next` |
| I just finished a part and dropped a `.md` file into `inbox/` | `/update-lesson` |
| Have the agent draft every chapter of one lesson (marked "Chưa kiểm duyệt") | `/generate-lesson` + the lesson number, e.g. `/generate-lesson 03` |
| Something does not look good enough yet | `/fix-ui` + a description, e.g. `/fix-ui phần lộ trình nhìn rối, thẻ sát nhau quá` |
| Something is broken (blank page, red error, …) | `/fix-bug` + the error pasted in, or a description |
| Sweep the whole site | `/check` |

I can add my own text after `/next` to assign something specific, e.g. `/next làm phần hero trước`.

## Tips

- One task per session. When a milestone is done, open a new session and type `/next`; the agent reads `memory/` to find out where things stand.
- Describing how it feels is enough ("chưa sang", "rối", "chữ khó đọc"). A screenshot helps even more.
- To go back to an earlier version: say "quay lại bản trước" and the agent will list the safe points for me to choose from.
- See the plan: `memory/PLAN.md`. See what is in progress: `memory/ACTIVE.md`.
- To change a rule (e.g. the primary colour): edit it in `docs/`, or have the agent edit it. Do not just say it out loud in one session.
- The site runs locally only for now. It is backed up to a GitHub repo; the agent only pushes when I write the word "push" in my message.
- The agent works on its own inside this directory, so I am not asked about every command. It still stops and asks for: `rm`, `sudo`, `dnf`, `git push`, `git reset --hard`, `git clean`, and anything outside this directory. `dd` and `mkfs` are refused outright. For `sudo` I type my own password — it is never stored anywhere.

## Hard rule for chapter content

Chapter content is taken word for word from my guide file: never rewritten, summarized, merged, and commands are never changed. Only the flip cards and the quiz are lifted out, and they use the file's exact wording. Spelling is corrected only when I agree. (This rule is in the hard rules of `AGENTS.md`.)

## The rules files

- `AGENTS.md`: the starting point (OpenCode reads it directly; Claude Code reads it through `CLAUDE.md`).
- `docs/01-PRD.md`: which pages the site has.
- `docs/02-DESIGN.md`: colour, type, style.
- `docs/03-MOTION.md`: motion.
- `docs/04-TECH.md`: technology, directories.
- `docs/05-CONTENT.md`: how lesson content gets updated.
- `docs/06-QA.md`: checks before reporting done.
- `docs/07-GIT.md`: safe points and going back.
- `docs/lesson-list.md`: the 24 lessons and their groups.
- `docs/workflows/`: the procedures the `/` commands point at.
- `memory/`: the plan, the current state, the decision log.
