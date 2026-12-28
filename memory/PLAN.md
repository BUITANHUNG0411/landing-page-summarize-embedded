# PLAN – Site build milestones

The agent ticks `[x]` when a task is done. Every milestone has criteria I can approve in the browser; a milestone only counts as finished once I have approved it.

## M0 – Initialization
- [x] Astro + React + Tailwind v4 + shadcn/ui + Motion + Lucide + Playwright project (`/init`)
- [x] Content schema and `course.json` with all 24 lessons
- [x] The `dev`, `build`, `check`, `shots`, `qa` scripts all run
- [x] First commit

**I approve by:** running `npm run dev` and opening http://localhost:4321 to see an empty page with no errors.

## M1 – Design system (approve the "vibe" before any real page)
- [x] Self-hosted fonts; tokens for colour / type / spacing / radii / shadows (dark and light)
- [x] Motion tokens in `motion.ts`
- [x] `/styleguide`: the palette, the type scale, buttons, cards, status labels, code blocks, and every motion pattern running
- [x] `ThemeToggle`, `MotionToggle`
- [x] Three vibes (A / B / C) switchable on `/styleguide`, sharing one set of components
- [x] I pick one vibe; the other two token sets, the vibe switch and the per-vibe screenshots are deleted and `docs/02-DESIGN.md` is rewritten to match

**I approve by:** opening `/styleguide` and feeling "modern, deep, cute, technical, uncluttered". If I am not happy, use `/fix-ui` until I am, before moving to M2.

## M1b – Turn the site into a public guide (not a study diary)
- [x] `docs/01-PRD.md`, `docs/05-CONTENT.md`, `docs/workflows/update-lesson.md` rewritten
- [x] Schema: a lesson is a list of chapters; each chapter carries the eight template blocks; `misconceptions` became `commonMistakes` (`wrong`, `actual`), `myAnswer` gone
- [x] Status says only whether a chapter's guide is written
- [x] `course.json` carries `chaptersTotal` / `chaptersDone`, a `source` credit line and a `sample` flag
- [x] Sample chapters written for lessons 01, 02 and 03

**I approve by:** nothing on the site reading like a diary, and every lesson page carrying the source credit line.

## M2 – Static landing page (sample data, clearly labelled as sample)
- [x] Hero (static isometric SVG first)
- [x] Coverage: how many chapters have a guide
- [x] The 24-lesson roadmap, 4 groups
- [x] Start here, How to use this guide, Footer
- [x] Responsive 360 px → wide screens

**I approve by:** the layout and content matching the PRD order, and looking good on both phone and laptop.

## M3 – Landing page motion
- [x] 2.5D hero (SVG): blocks flying into the chip, the chip lighting up, tilt following the cursor
- [x] Reveal, stagger and draw for the roadmap; count up for the coverage figures
- [x] Hover lift and tilt on lesson cards
- [x] Smooth transition from a card into the lesson page
- [x] Reduced-motion mode

**I approve by:** it being smooth in Firefox with no stutter, and still complete with motion switched off.

## M3b – (Dropped) 3D hero
Dropped on 2026-12-25: the 2.5D SVG hero is what gets built, and no 3D version is tried.

## M4 – Lesson page shell
- [x] Page header with the source credit line, chapter list, sticky table of contents, navigation
- [x] The eight template blocks rendered in order for every chapter
- [x] `EmptyState` "Chưa có hướng dẫn" for every block and for a `todo` chapter
- [x] `ConceptList`, `StepList`, `SummaryCard`, `CommonMistakeCard` (flip card), `ReadNext`, `TerminalBlock`
- [x] A proper 404 page

**I approve by:** a lesson with no guide yet still looking good and reading clearly, and a written chapter reading like a guide a beginner can follow.

## M5 – Teaching widgets
- [x] `PipelineDiagram` for Lesson 02
- [x] `Quiz` for "Tự kiểm tra", `PredictReveal`
- [x] `MemoryMap` (in place, showing "Chưa có số liệu" until there are real build figures)

**I approve by:** the quiz scoring correctly, the diagram reading clearly on a phone, and no invented figures anywhere.

## M6 – Import real content
- [x] Drop the first guide file into `inbox/` and run `/update-lesson` (Bài 02, chapters 2.1 and 2.2, on 2026-12-26)
- [ ] Re-read the chapter and correct any wrong statements
- [x] Set `sample` to `false` in `course.json` once no placeholder is left

- [x] Show each chapter word for word from its guide file, one page per chapter (`/bai/baiXX/chuong-YY`), with the real chapter list of all 24 lessons; only the flip cards and the quiz are lifted out (2026-12-26)
- [x] Re-import Bai02_Chap01 and Bai02_Chap02 word for word (2026-12-26)
- ~~Proposed: a code-excerpt block inside a step~~ (no longer needed: code blocks, tables and diagrams now show as written)
- [ ] Proposed: give the code font the arrows and box-drawing characters (→ │ ┐ ┼ ┘) used in the text diagrams; today they come from a fallback font and look small (needs your OK)

**I approve by:** the lesson page showing exactly what the guide file says, with nothing invented, and the sample banner gone.

## M6b – Lesson and chapter pages on Starlight
- [x] Starlight 0.43.4 lays out `/bai/baiXX` and `/bai/baiXX/chuong-YY`; the home page, `/styleguide` and 404 unchanged (pixel-identical screenshots)
- [x] Sidebar: 4 groups → lessons → every chapter from `syllabus.json`; unwritten chapters dimmed with "Chưa có"
- [x] Vietnamese UI; Pagefind search, diacritics ignored ("khoi tao" finds "khởi tạo"; "đ" still differs from "d")
- [x] "Mạch đêm" tokens mapped onto Starlight; site brand, theme and motion buttons shared with the home page
- [x] Flip cards and the self-marked quiz kept; `npm run verbatim` passes
- [x] Status label from frontmatter: `studied` → "Đã học", `ai-draft` → "Chưa kiểm duyệt"
- [x] Public `site` URL set in `astro.config.mjs`, so the sitemap is built
- [x] Approved on 2026-12-28 (before/after screenshots); the lost card-to-lesson transition is accepted

**I approve by:** opening `/bai/bai02/chuong-02`, using the sidebar and the search, and feeling it is the same site as the home page.

## M7 – Lesson 02 scrollytelling
- [ ] "Hành trình một biến" (only once there are real build figures)

## M8 – Polish
- [ ] Run `/check` and fix the high-severity issues
- [ ] Performance budgets and Lighthouse targets met per `docs/06-QA.md` section 4

## Generate lessons
- [x] Write the `/generate-lesson` workflow (`docs/workflows/generate-lesson.md` and both command pointers). **Mandatory step**: before and after every run, `git -C ~/Github_Project/learning-stm32 status --porcelain` must print nothing; if it prints anything, stop and tell me, and never restore it yourself.

Batch order (2026-12-28, run without stopping; rules in `memory/ACTIVE.md`, "Batch run"):
- [x] Bài 02 (chapters 03–11; 01–02 are `studied`) – drafted 2026-12-28
- [x] Bài 03 – drafted 2026-12-28
- [x] Bài 04 – drafted 2026-12-28
- [x] Bài 05 – drafted 2026-12-28
- [x] Bài 17 – drafted 2026-12-28
- [x] Bài 21 – drafted 2026-12-28
- [x] Bài 22 – drafted 2026-12-28
- [x] Bài 23 – drafted 2026-12-28
- [x] Bài 06 – drafted 2026-12-28
- [x] Bài 07 – drafted 2026-12-28
- [x] Bài 08 – drafted 2026-12-28
- [x] Bài 10 – drafted 2026-12-28
- [x] Bài 11 – drafted 2026-12-28
- [x] Bài 13 – drafted 2026-12-28
- [x] Bài 14 – drafted 2026-12-28
- [x] Bài 15 – drafted 2026-12-28
- [x] Bài 16 – drafted 2026-12-28
- [x] Bài 18 – drafted 2026-12-28
- [x] Bài 19 – drafted 2026-12-28
- [x] Bài 20 – drafted 2026-12-28
- [x] Bài 09 – drafted 2026-12-28
- [x] Bài 12 – drafted 2026-12-28
- [x] Bài 24 – drafted 2026-12-28
- [x] Bài 01 – drafted 2026-12-28

## Ideas for later (not started)
- Search: make "d" find "đ" ("dinh" → "định"); Pagefind has no option for it, so it needs a workaround
- A Blue Pill chip mascot (needs my agreement)
- A page collecting every "Lỗi hiểu thường gặp" card from all lessons, for fast revision
