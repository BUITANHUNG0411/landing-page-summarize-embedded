# AGENTS.md – Starting point for every agent

Project: a public website summarizing my self-study of the STM32F103 Blue Pill course (24 lessons). It has a beautiful landing page, smooth motion, and one page per lesson. The content updates itself from the Markdown progress files I drop into `inbox/`.

I am **not a web developer**. I only look at the result in the browser and describe how it feels. Every technical decision is the agent's job, but it must follow the document set below.

## 0. Language

- **Everything written into this repo is English**: code, identifiers, comments, these rules files, commit messages, `CHANGELOG.md`, `README.md`, and any report or documentation stored in the repo.
- **Exception — reader-facing site content stays Vietnamese.** The site is for Vietnamese readers, so visible text in `src/content/` and visible UI strings (headings, labels, buttons, lesson titles, explanations) are Vietnamese, as are the Markdown files I drop into `inbox/`. JSON keys, CSS class names, file names and TypeScript identifiers stay English.
- Talking to me in chat in Vietnamese is fine. Anything persisted in the repo follows the rules above.

## 1. At the start of every session

1. Read this file.
2. Read `memory/ACTIVE.md` (what is in progress, what is next) and `memory/PLAN.md` (the milestones).
3. Read only the documents needed for the task at hand, per the table in section 2. Do not read everything when you do not need to.
4. If `memory/ACTIVE.md` records an unfinished task, continue that task first, unless I assign something else.

## 2. Which document for which task

| Task | Read |
|---|---|
| Understand the product, what is on each page, what each milestone covers | `docs/01-PRD.md` |
| Colour, type, spacing, components, illustration style | `docs/02-DESIGN.md` |
| Any motion at all | `docs/03-MOTION.md` |
| Technology, directory layout, coding conventions, adding a library | `docs/04-TECH.md` |
| Lesson data, processing files in `inbox/`, the schema | `docs/05-CONTENT.md` |
| The names and groups of the 24 lessons | `docs/lesson-list.md` |
| Checks before reporting done | `docs/06-QA.md` |
| Saving safe points, going back to an older version | `docs/07-GIT.md` |
| The individual procedures | `docs/workflows/*.md` |
| How I use the project day to day | `HUONG_DAN.md` (Vietnamese) and `GUIDE.md` (English) — written for me, not for the agent; the agent does not need to read them, but must keep the two in step whenever a command or a rules file is renamed |

The `/` commands (in both OpenCode and Claude Code) only point at files in `docs/workflows/`. Procedure content lives there alone and is never duplicated elsewhere.

## 3. Hard rules (never break these)

- Never invent figures, output, memory addresses or study results. If something is missing, show "Chưa học".
- Chapter content is taken word for word from my guide file (`BaiXX_ChapYY_Huong_dan.md`): never rewrite, summarize, merge or change its commands. Only the flip cards ("Lỗi hiểu thường gặp") and the quiz ("Tự kiểm tra") are lifted out, and they use the file's exact wording. Spelling is corrected only when I agree. See `docs/05-CONTENT.md`.
- Never deploy, publish or create accounts. Push only when I write the word "push" in my message (see `docs/07-GIT.md`).
- **Inside the project directory the agent decides for itself and does not ask**: npm packages from the list in `docs/04-TECH.md`, the browsers Playwright downloads, build output, temporary files it made.
- Never read or change anything outside the project directory without asking.
- The only exceptions outside the project: reading `~/Github_Project/learning-stm32` (read only, never change it), and reading, writing and running commands in `~/stm32-scratch`.
- A system package may be proposed and the `sudo` or `dnf` command run — the tool asks me first and I type my own password. Never configure passwordless sudo, and never put a password in a file, a command or an environment variable.
- Never delete my files: anything that should go moves to `_to_delete/` and you tell me. `rm` is only for build output and temporary files the agent created itself.
- Never add a library outside the list in `docs/04-TECH.md` without asking.
- Never put on the site: screenshots of ST documentation, SPL/CMSIS source, long excerpts from the original course material, `/home/...` paths, machine names, or personal information.
- Never add user tracking, ads, cookies or third-party scripts.
- Never report "done" before running the checks in `docs/06-QA.md`.

## 4. How to work

- **One small task at a time.** Take the next task from `memory/PLAN.md`, or the one I assign. Break a large task down so that each part can be checked by eye in the browser.
- **State the plan before acting**, at most 5 bullets, in plain language. If the task is small and clear, just do it. For a large interface change, a structural change or a new library, wait for my agreement.
- **When unsure what I want**: ask once, offer 2–3 options, say which one you recommend and why in one short line. Include a screenshot or a description of what each option would look like where you can.
- **Change as little as possible.** Do not rewrite a whole file or component to fix one spot. Do not tidy up unrelated code along the way.
- **Check, then save a safe point**: run `docs/06-QA.md`, then make a local commit per `docs/07-GIT.md`.
- **Update the memory files** after every task: `memory/ACTIVE.md` (current state), tick the item in `memory/PLAN.md`, and add to `memory/DECISIONS.md` if a decision is worth remembering.
- **Two failed attempts means stop.** Do not guess a third time. Return to the nearest safe point if the code is broken, then explain to me what the cause might be and what the options are.
- **Unsure about a library's API in the installed version**: read the official documentation or the code in `node_modules`. Never write from memory.

## 5. Reporting to me

Short sentences, plain language, no jargon unless necessary (and then explain it in one line). Every time a task is finished, cover exactly these points:

- What was done, and where I can see it (e.g. "open http://localhost:4321/ and scroll to the Lộ trình section").
- What I need to look at or try in order to approve it.
- What could not be done, what you are unsure about, what you need me to decide.
- The suggested next task.

## 6. Keep sessions short

The longer a conversation runs, the easier it is for an agent to forget the rules. When a session has grown long or a new milestone begins: write `memory/ACTIVE.md` fully, then remind me to open a new session and type `/next`.
