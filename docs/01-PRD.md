# 01 – Product description (PRD)

## Why this site exists

I am teaching myself the STM32F103 Blue Pill course (24 lessons, Vietnamese material). The lessons are hard, long and easy to give up on. This site exists so that I can:

- see clearly how far I have come, and stay motivated to continue;
- revise quickly: key takeaways, the things I used to get wrong, real commands and output;
- test myself with questions;
- be ready to share the learning journey openly later.

## Audience

- **Me** (primary): on a laptop (Firefox, Fedora) and on a phone, for revision.
- **Strangers** (secondary): arriving via a link, who need to understand immediately what this is and to find it beautiful and well made.

**For now the site runs locally only** (`npm run dev` / `npm run preview`). Publishing it publicly is for later and there is no procedure for it yet. The requirements aimed at strangers, and the performance and accessibility targets, all stay exactly as they are, so that publishing can be switched on later without rework.

## The feeling to aim for

Beautiful enough that I want to open it and study. Modern, with depth, cute but still genuinely technical. Smooth. Never cluttered. The details are in `02-DESIGN.md` and `03-MOTION.md`.

## The pages

### Landing page `/`

Top to bottom:

1. **Hero**: the course name, a one-sentence introduction, and the main scene: a cute isometric Blue Pill chip with the blocks `.c → .i → .s → .o → .elf → .bin` flying along a curve and plugging into the chip, which then lights up. Plays once, then holds still, tilting gently with the cursor. Two buttons: "Học tiếp" (to the lesson in progress) and "Xem lộ trình".
2. **Overall progress**: how many lessons are done / in progress / not started, with a progress ring drawing itself when scrolled into view.
3. **The 24-lesson roadmap**: a winding path or a card grid, split into 4 groups: Nền tảng (01–06), Ngoại vi (07–16), Mạng xe LIN/CAN/FlexRay (17–23), Đồ án (24). Each card shows the lesson number, title, status and percentage, and tilts gently on hover. Clicking a card opens the lesson page with a smooth transition.
4. **Currently studying**: the lesson, the section in progress, the update date, and a "Học tiếp" button.
5. **How I study**: 3 steps — predict first → run it → compare and fix what I got wrong.
6. **Footer**: last update date, credits for fonts and libraries, repo link if I allow it.

### Lesson page `/bai/baiXX`

Top to bottom. Anything without data shows a nicely made "Chưa học" placeholder — never hidden, never invented.

1. **Page header**: lesson number, title, a one-sentence "what this lesson solves", and a row of progress dots for the sections (1.1, 1.2, …).
2. **The lesson's main diagram**, clickable. Lesson 02: the isometric build chain; clicking a stage reveals its inputs, tools, outputs, commands and real output.
3. **Scrollytelling**: the diagram sticks to one side while the prose scrolls on the other. Lesson 02: "Hành trình một biến", following `MemorySections_Init` from `.c` to `.bin`. Only show steps that have real data.
4. **Key takeaways**: short cards.
5. **Things I used to get wrong**: flip cards. Front: a question I once got wrong. Back: why it was wrong, and the correct explanation. Cards I now understand carry a checkmark. **The most important part.**
6. **Real output**: commands and output that were actually run, with highlighting, a copy button, and an "output thật" label.
7. **Quick reference**: tables of commands, flags and file extensions, plus "which file did you change → which step to re-run".
8. **Self-check**: a scored quiz with explanations; plus a "predict first, then reveal" experiment.
9. **Navigation**: previous / next lesson, back to the roadmap; a sticky table of contents on wide screens.

### Secondary pages

- `/styleguide`: an internal page showing every colour, type size, button, card, status and sample animation. I use it to approve the "vibe" before any real page is built. Not in the menu, and not indexed (`noindex`).
- `/404`: a cute error page with a button back to the home page.

## Out of scope (do not build)

- Login, accounts, comments, email forms, newsletters.
- A backend, a database, a custom API. The site is entirely static.
- Multiple languages (Vietnamese only).
- Fake figures, reviews or praise. Stock photography. Anyone else's copyrighted characters or logos.

## What success looks like

- I open the site and feel like studying.
- I drop a progress file into `inbox/`, type `/update-lesson`, and a few minutes later the lesson page is correctly updated without me touching any code.
- The site loads fast on a phone (Lighthouse mobile ≥ 90) and runs smoothly in Firefox, measured on the local build.

## Milestones

The milestone list and its approval criteria live in `memory/PLAN.md`. That file is the single source of truth for how far the site build has got.
