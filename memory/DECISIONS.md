# DECISIONS – Decision log

One entry per decision, newest at the top. Record: the date, the decision, the reason, and who decided (me, or the agent proposed and I agreed). Never delete an old entry; when a decision is superseded, add a new entry saying which one it replaces.

## 2026-12-25 — No sample content outside /styleguide (decided by me)

The sample chapters made `/bai/bai02` look like a finished lesson: ticks,
"Đã có hướng dẫn", "6/6 chương". I asked for them to go.

What changed:

- The three sample lesson files moved to `_to_delete/`. All 24 lessons now
  show "Bài này chưa có hướng dẫn".
- `chaptersTotal` and `chaptersDone` were removed from `course.json`. They
  are counted from the lesson files instead, in `src/lib/course-data.ts`,
  so a number cannot exist unless a real file produced it. This replaces
  the stored counts that the earlier schema had.
- Sample material lives on `/styleguide` only, under a line saying so. The
  "dữ liệu mẫu" banner is shown there too, so it stays visible while
  `sample` is `false` everywhere else.
- The landing ring counts **bài**, not chương: 24 is a real number from
  `docs/lesson-list.md`, whereas the real chapter total is unknown until
  guide files arrive. Under the ring a line says there is no chapter yet.
  When real chapters exist, that line gives the chapter count, and we can
  move the ring back to chapters if that reads better.


## 2026-12-25 — Interaction without JavaScript wherever it fits

The flip card for a common mistake and the "đoán trước rồi mở" reveal are
built from a hidden checkbox and CSS, not from a React island or a script.
They work with the mouse, by touch and from the keyboard before any
JavaScript has run, and they cost nothing in bundle size. Only the quiz
needs state across several questions, so only the quiz is an island.

## 2026-12-25 — Which lesson shows which widget is data, not code

A lesson's JSON carries `widgets: ["pipeline" | "memory-map"]` and, for the
pipeline, a `pipeline` array of stages. Nothing about lesson 02 or 03 is
written into a component. The alternative — checking the lesson id inside
the page — would have put lesson content in code, which `docs/04-TECH.md`
forbids. The stage data itself is copied from what the chapters already
say, so no new claim is made.

The memory map draws only the `facts` keys it knows (`flashSize`,
`sramSize`, `textSize`, `dataSize`, `bssSize`, `stackSize`). There are no
such facts yet, so it honestly says "Chưa có số liệu".

## 2026-12-25 — Frosted headers went from 72% to 88% opaque

Text scrolling under a sticky header stayed readable through the glass and
the two layers fought each other. 88% keeps the frosted look and settles
the header down.

## 2026-12-25 – Landing-page motion runs on Motion's DOM API, and the toggles are plain HTML
Decided by the agent while building M3:

- The landing page carries **no framework JavaScript**. Its motion lives in `src/lib/landing-motion.ts` and uses Motion's DOM API (`animate`, `inView`, `hover`) instead of React islands, because hydrating 24 roadmap cards to fade them in would cost far more than the effect is worth. Every effect is additive: the built markup is already the finished state and the script only adds movement.
- `ThemeToggle` and `MotionToggle` became `.astro` components with a delegated click handler in `src/lib/toggles.ts`. Keeping them as React islands pulled React onto every page: the landing page went from **122.7 KB to 38.9 KB gzip**, and a lesson page from 5.7 KB to 6.4 KB with no React at all. `src/lib/prefs.ts` is now framework-free and the React hooks moved to `src/lib/use-prefs.ts`, which only `/styleguide` loads.
- A `motion-off:` Tailwind variant was added so a component can show a different face when motion is off, without waiting for JavaScript.
- Astro's `ClientRouter` is switched on for the card-to-lesson transition. A view transition replaces the `<html>` attributes, so the inline boot script re-applies the theme on `astro:after-swap`.

Checked: the hero chain finishes in about 1.9 s (budget 3 s), reduced motion leaves every element at full opacity and no transform, the theme survives a navigation, and CLS is 0 on every page.

## 2026-12-25 – The site is a public guide for beginners, not a study diary
The site stops being a record of my own learning and becomes a free, public guide for someone starting the STM32F103 Blue Pill course. Nothing on it records how far anyone has studied. `docs/01-PRD.md`, `docs/05-CONTENT.md` and `docs/workflows/update-lesson.md` were rewritten around that, and the data model with them:

- A lesson (`bài`) is a list of chapters (`chương`). Every chapter carries the eight blocks of the guide template: `why`, `concepts`, `steps`, `outputs`, `commonMistakes`, `selfCheck`, `summary`, `readNext`.
- `misconceptions` became `commonMistakes` with `wrong` (what a beginner usually believes) and `actual` (what is really true). `myAnswer` and `resolved` are gone, because the site never speaks about one particular reader.
- `status` has only two values, `done` and `todo`, and means "this chapter's guide is written" or "it is not". The old `learning` value and the `progress` and `current` fields are gone. The `--status-learning` token was renamed `--status-partial`, which now only describes a lesson card that is part written.
- `course.json` carries `chaptersTotal` and `chaptersDone` per lesson, a course-wide `source` credit line shown on every lesson page, and a `sample` flag.
- `inbox/` accepts only `ChapXX_Huong_dan.md`. Any `Nhat_ky_hoc` file is ignored and never read.
- M3b (the 3D hero) is dropped; the 2.5D SVG hero is the one that gets built.

My decision.

## 2026-12-25 – How the sample content is kept honest
Decided by the agent while putting M1b in place, inside the rule "never invent figures":

- `course.json` has `sample: true` and the interface shows a "Đây là dữ liệu mẫu" banner while it is set. `/update-lesson` turns it off once no placeholder is left.
- Sample chapters were written for lessons 01, 02 and 03 (12 chapters with a guide out of 108 known). Their prose is ordinary, checkable technical fact about the toolchain, the linker and Cortex-M3 — no addresses, byte counts or build results are invented.
- `outputs` is left **empty** everywhere in the sample content, so the "Ví dụ output thật" block shows its placeholder instead of output nobody ran. The same goes for `facts`.
- `XX` in `ChapXX_Huong_dan.md` is read as the **lesson** number, and a file that contains several `## Chương` headings becomes several chapters of that lesson. If a file was meant to be one chapter of a numbered-by-chapter series instead, say so and the workflow doc is a one-line change.

## 2026-12-25 – Three vibes are tried side by side before M1 is approved
`/styleguide` carries three complete token sets, switched by `data-vibe="a" | "b" | "c"` on `<html>`: A "Mạch đêm" (the direction already in `docs/02-DESIGN.md`), B "Lò hàn" (warm, orange and pink) and C "Giấy pastel" (light, pastel). Every one of them shares the same components; only the tokens differ, which is the proof that the token layer really is the only place the vibe lives. All three are temporary: once one is chosen the other two blocks, the `VibeSwitch`, the `data-vibe` attribute, the vibe helpers in `src/lib/prefs.ts` and the vibe loop in `tests/shots.mjs` are deleted, and `docs/02-DESIGN.md` is rewritten to match. My request; the agent chose the three palettes.

## 2026-12-25 – Design system details settled while building M1
Decided by the agent, inside the bounds `docs/02-DESIGN.md` sets:

- **Fonts** are taken from the Fontsource files (the same files Google Fonts serves) and stored in `public/fonts/` with their OFL licences, rather than installed as npm packages, because `docs/02-DESIGN.md` asks for `public/fonts/`. Only latin and vietnamese subsets, only weights 400/500/700 for the body face and 400 for the code face: 140 KB in total against a 250 KB budget. `@fontsource-variable/geist`, added at `/init`, was removed.
- **Radii**: the three named values stay (small 8, medium 14, large 24) and three in-between steps were added (10, 18, 32) because shadcn's components reference the whole `--radius-*` ladder. `--radius` itself is 14 px, so a default button is softly rounded rather than a pill.
- **shadcn's `--secondary`** is the purple/pink accent from the design file rather than shadcn's usual faint grey, so a secondary button really is the secondary accent. `--destructive` is an alias of `--danger`.
- **Theme default**: when nothing is stored the site follows the operating system's light/dark setting, falling back to dark. `docs/02-DESIGN.md` calls dark "the default"; following the reader's own setting is friendlier and it is what makes the light screenshots in `npm run shots` meaningful.
- **Syntax highlighting**: Shiki is given a theme whose colours are CSS variables (`src/lib/code-theme.ts`), so highlighted code follows the active vibe and theme like every other colour instead of being frozen to one palette.
- **Screenshots** are taken with motion switched off, so every element is caught in its finished state instead of part-way through a reveal. `tests/shots.mjs` also stops the `astro preview` daemon, which Astro 7 leaves running.
- **`src/components/styleguide/`** holds the components that exist only to be looked at on `/styleguide`. It is not in the directory list in `docs/04-TECH.md`, but it is a sub-folder of `components/`, not a new top-level directory, and it keeps the throwaway code in one place.

## 2026-12-25 – Installed versions at /init, and the Node upgrade
Installed: astro 7.5.3, @astrojs/react 7.1.11, react / react-dom 19.3.1, @tailwindcss/vite + tailwindcss 4.3.5, motion 15.0.3, lucide-react 1.96.0, zod 4.6.7; dev: @astrojs/check 0.9.12, @playwright/test 1.66.1, typescript 6.0.3. shadcn/ui initialised with style `base-nova`, base colour `neutral`, CSS variables on, alias `@/*` → `./src/*`.

Astro 7 requires Node >= 22.23.4 and the machine had 22.14.0, installed by hand under `~/.local/node` rather than by dnf. I chose to upgrade Node rather than hold Astro back at 6.x. The official v22.24.0 tarball was verified against nodejs.org's SHASUMS256.txt and unpacked over `~/.local/node`; the previous install is backed up at `~/.local/node.bak-20261225` and every global tool (codex, repomix, codegraph, playwright-cli, ocr) still works. `.nvmrc` pins v22.24.0 and `package.json` `engines.node` is `>=22.23.4`. My decision.

`astro:content` no longer re-exports `z` in Astro 7, so `zod` is imported directly and pinned as a dependency; it was already on the approved list in `docs/04-TECH.md`.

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

## 2026-12-26 – Guide files are named per chapter
The first real guide files arrived as `Bai02_Chap01_Huong_dan.md` and `Bai02_Chap02_Huong_dan.md`: one file per chapter, with the lesson and the chapter both in the name. `docs/05-CONTENT.md` section 2 and the `/update-lesson` workflow now take `BaiXX_ChapYY_Huong_dan.md` as the main form (`YY` = chapter `X.Y`) and still accept the older `ChapXX_Huong_dan.md`. When a guide's "Đọc tiếp" names a chapter that has no file yet, that chapter is added as `todo` with the name the guide gives it, so a lesson with two written chapters is shown as part written, not complete. Decided by the agent from the file names.

## 2026-12-26 – Flip cards: every face needs its own 3D transform
In Firefox, `backface-visibility: hidden` only hides a face that has a 3D transform of its own. The front face of `CommonMistakeCard` had none, so after the flip its text showed through mirrored over the back face (Chromium was fine). The front face now carries `rotateY(0deg)`. Any future flip or 3D card must give every face an explicit transform, and be checked in Firefox, not only Chromium.

## 2026-12-26 – The site is deployed by Cloudflare Workers, on every push to main
The site is served as static assets by Cloudflare Workers, connected to the GitHub repo through Workers Builds: every push to `main` runs `npm run build`, then `npx wrangler deploy`, and the public site updates by itself. The first build failed at `wrangler deploy` because the repo had no Wrangler configuration; `wrangler.jsonc` now names the Worker and serves `./dist` with `not_found_handling: "404-page"`. Checked against the current Cloudflare docs and with `npx wrangler deploy --dry-run` (Wrangler 4.177.0: 91 files read, no config warnings). Since a push now publishes, `docs/07-GIT.md` says so: the word "push" is also the approval to publish. My decision; the configuration was given by me.

## 2026-12-26 – My guide files are the source; the site only displays them
Chapter pages show the guide file `BaiXX_ChapYY_Huong_dan.md` word for word: every code block, table, text diagram, list and bold word. The agent no longer maps a file onto JSON blocks, because that rewrote, summarized and merged my text and dropped the code excerpts, tables and diagrams, which made Bài 02 hard to learn from. Only "Lỗi hiểu thường gặp" (flip cards, "Hiểu sai" / "Thực tế") and "Tự kiểm tra" (a self-marked quiz, question and "Đáp án") are lifted out, in the file's exact wording; if a line of those sections has an unexpected shape, the section stays plain Markdown. The rest is styled with CSS only. Spelling is corrected only when I agree. The rule is in the hard rules of `AGENTS.md`. My decision.

## 2026-12-26 – One page per chapter, numbered as the course numbers it
Chapters live at `/bai/baiXX/chuong-YY` with previous/next links and a table of contents of their `##`/`###` headings; `/bai/baiXX` keeps only the lesson header and its table of contents. Chapters are numbered Chương 01, 02 … as in the course, never 2.1, 2.2. The chapter list of all 24 lessons is `src/content/syllabus.json`, built by `scripts/build-syllabus.mjs` from the course's `##` headings: numbered headings when the lesson has them, otherwise its "Phần" headings; Mở đầu, Phụ lục, Phần mở rộng and reference lists are skipped. Chapter names never come from a "Đọc tiếp" line. My decision on the rules, agent's on the details.

## 2026-12-26 – The quiz is self-marked
The guide gives only a question and its answer, so the quiz offers no choices: the reader thinks, opens the answer, then marks themself "Đúng" or "Chưa đúng", and the score counts those marks. The answer sits in a native `<details>`, so it opens without JavaScript. My decision.

## 2026-12-26 – Guide files are rendered by our own loader, with no new library
`src/lib/chapter-loader.ts` renders each chapter file with Astro's built-in Markdown processor, created directly with smart punctuation off: Astro's default turns `--version` in running text into `–version`, which would change a command. Code-block bars, table scroll boxes and callouts are added by a small string pass over the rendered HTML (`src/lib/chapter-markdown.ts`), not by a Markdown plugin, so no package was added. The files are read through Vite's `import.meta.glob`, so the loader needs no Node type definitions. `tests/verbatim.mjs` (in `npm run qa`) fails the build check if any word or code character of a guide file is missing from its page. Decided by the agent.

## 2026-12-26 – The JSON chapter blocks are gone
`ConceptList`, `StepList`, `SummaryCard`, `ReadNext`, `TerminalBlock`, `SelfCheck` and `Chapter` rendered the old eight-block JSON and are no longer used; they were moved to `_to_delete/src-components-lesson/`, and `/styleguide` shows a sample chapter rendered the same way as a real one instead. `_to_delete/` is excluded from `astro check`. Decided by the agent.


## 2026-12-28 – The agent may read the course repo and use a scratch folder without asking
To generate lessons without approving each step, both tools now allow two folders outside the project: `~/Github_Project/learning-stm32/` read only (edits refused), and `~/stm32-scratch/` for reading, writing and running commands. Syntax was checked against the documentation of the installed versions (OpenCode 2.5.1 V2 `permissions` rules; Claude Code 2.1.358). Two deviations from my request, both from the docs: Claude Code gets only an `Edit(...)` deny rule, because a `Write(path)` rule is accepted but never matches and `Edit` already covers writing; and `additionalDirectories` uses project-relative paths, the documented form, since the docs do not say `~` is expanded there. Details in `docs/04-TECH.md` section 8. My decision.

## 2026-12-28 – The course repo is checked before and after every lesson generation
A shell command can still write into `~/Github_Project/learning-stm32`, and neither tool can block that fully. So the `/generate-lesson` workflow, when written, must run `git -C ~/Github_Project/learning-stm32 status --porcelain` before and after every run; any output means stop and report to me, never restore it yourself. The exception itself is now a hard rule in `AGENTS.md` section 3, and `~/stm32-scratch` was created. My decision.

## 2026-12-28 – Lesson and chapter pages use Starlight's layout, our own content
`/bai/baiXX` and `/bai/baiXX/chuong-YY` are still our own routes, wrapped in Starlight's `<StarlightPage>`; the guide files are still rendered by our loader, never by Starlight's Markdown pipeline. Reason: letting Starlight render the files would re-render code blocks and could break `npm run verbatim`, the "Chép" button and the lifted flip cards and quiz. The home page, `/styleguide` and 404 stay plain Astro pages. The `docs` collection Starlight requires is empty on purpose. Two libraries added with your agreement: `@astrojs/starlight` and `@astrojs/starlight-tailwind` (Pagefind comes with Starlight). Checked against the docs of the installed versions (Starlight 0.43.4, Pagefind 1.6.0). My request; the agent chose the approach.

## 2026-12-28 – Five Starlight parts replaced so the two layouts feel like one site
Site title (our "F1" brand), theme provider and theme menu (one `stm32:theme` / `stm32:motion` setting for every page; the boot script sets both the `dark` class and Starlight's `data-theme`), the content wrapper (no Starlight Markdown styles; `.chapter-prose` styles the guide text) and the page title (status label; a written chapter's title is its own `#` heading). Tailwind's Preflight is loaded in the lowest cascade layer on these pages because our components rely on it. Decided by the agent.

## 2026-12-28 – A chapter file carries its status in frontmatter
`status: studied` ("Đã học") or `status: ai-draft` ("Chưa kiểm duyệt"), required. The frontmatter is data about the file, not guide text: the loader and `npm run verbatim` skip it. A file from `inbox/` without one gets `studied`. Chapters without a file are kept out of search. My request on the labels; the agent's on the rest.

## 2026-12-28 – Search ignores diacritics but not "đ"
Pagefind 1.6 matches without diacritics by default ("khoi tao" finds "khởi tạo"), but "đ" is a letter of its own, so "dinh" does not find "định"; Starlight exposes no option for it. Left as is; noted under "Ideas for later" in `memory/PLAN.md`. My decision.

## 2026-12-28 – Approved: the Starlight move, its trade-offs and the site URL
Approved from before/after screenshots. The card-to-lesson view transition is gone (Starlight pages have no `ClientRouter`), accepted. Sidebar groups keep the home page names ("Mạng xe LIN/CAN/FlexRay"). `site` is the Cloudflare Workers address, so the sitemap is built. The old components in `_to_delete/src-components-lesson/` and `_to_delete/src-components-lesson-starlight/` were deleted. My decision.
