# 01 – Product description (PRD)

## Why this site exists

This is a **public, free guide to the STM32F103 Blue Pill course (24 lessons)**, written for someone starting out. A beginner who lands on it should be able to follow a chapter from start to finish and end up with something working, without having the original course material in front of them.

It is **not** a study diary. Nothing on the site records how far anyone has got, what anyone got wrong, or when anyone studied. The only thing a status says is whether a chapter's guide has been written yet.

Goals:

- a beginner can follow a chapter end to end and reach a working result;
- every step says **why** it is needed before saying what to type;
- the mistakes beginners usually make are stated plainly, together with what is actually true;
- the reader can check themselves at the end of each chapter;
- it is honest: real output is labelled as real, an illustration is labelled as an illustration, and anything not written yet says so.

## Audience

- **Beginners** (primary): someone who has bought or found the course and is stuck, or who wants to follow it without the material. On a phone as often as on a laptop.
- **The author** (secondary): as a reference while writing more chapters.

**For now the site runs locally only** (`npm run dev` / `npm run preview`). Publishing it publicly is for later and there is no procedure for it yet. The requirements aimed at strangers, and the performance and accessibility targets, all stay exactly as they are, so that publishing can be switched on later without rework.

## The feeling to aim for

Beautiful enough that someone wants to keep reading. Modern, with depth, cute but still genuinely technical. Smooth. Never cluttered. The details are in `02-DESIGN.md` and `03-MOTION.md`.

## Content shape

The course has **24 lessons** (`bài`). Each lesson holds the **chapters** (`chương`) the course gives it, numbered as the course numbers them (Chương 01 … 11 for Bài 02); their names come from the course's own headings (`src/content/syllabus.json`).

A chapter's guide is a Markdown file I write, and the site shows it **word for word**: every code block, table, text diagram and list. The guide usually follows this template: Vì sao cần bước này, Khái niệm cần nắm, Thực hành từng bước, Ví dụ output thật, Lỗi hiểu thường gặp, Tự kiểm tra, Tóm tắt, Đọc tiếp. Only "Lỗi hiểu thường gặp" (flip cards) and "Tự kiểm tra" (a self-marked quiz) are made interactive, in the file's own words.

A chapter is written when its guide file exists. A lesson shows **how many of its chapters have a guide**. See `05-CONTENT.md` for the data shape and `docs/workflows/update-lesson.md` for how a file in `inbox/` becomes a chapter.

## The pages

### Landing page `/`

Top to bottom:

1. **Hero**: what this guide is, who it is for, and the main scene — a cute isometric Blue Pill chip with the blocks `.c → .i → .s → .o → .elf → .bin` flying along a curve and plugging into the chip, which then lights up. Plays once, then holds still, tilting gently with the cursor. Two buttons: "Bắt đầu từ bài 01" and "Xem lộ trình".
2. **Coverage**: how many chapters already have a guide, out of how many known, drawn by a ring that fills when scrolled into view. Never phrased as anyone's progress.
3. **The 24-lesson roadmap**: a card grid in 4 groups — Nền tảng (01–06), Ngoại vi (07–16), Mạng xe LIN/CAN/FlexRay (17–23), Đồ án (24). Each card shows the lesson number, title, group and how many of its chapters have a guide, and tilts gently on hover. Clicking a card opens the lesson page with a smooth transition.
4. **Start here**: the first lessons that are ready to read, with a direct link.
5. **How to use this guide**: 3 steps — read why → do the steps yourself → check yourself at the end.
6. **Footer**: last update date, the credit line for the original course material, credits for fonts and libraries, repo link if allowed.

### Lesson page `/bai/baiXX`

Top to bottom. Anything not written yet shows a nicely made "Chưa có hướng dẫn" placeholder — never hidden, never invented.

1. **Page header**: lesson number, title, a one-sentence summary, how many chapters have a guide, and the **source credit line** for the original course material.
2. **The lesson's main diagram** where it helps, clickable. Lesson 02: the isometric build chain; clicking a stage reveals its inputs, tools, outputs and commands.
3. **Table of contents**: every chapter of the lesson, by number and name, marked "Đã có hướng dẫn" or "Chưa có hướng dẫn", each linking to its own page.
4. **Navigation**: previous / next lesson.

### Chapter page `/bai/baiXX/chuong-YY`

1. Breadcrumb back to the lesson.
2. The guide file, word for word, starting with its own `#` heading. Code blocks have a copy button, tables scroll sideways on a phone, and a paragraph opening with **Kết quả mong đợi:** or **Tự kiểm tra:** is drawn as a callout.
3. A table of contents of the chapter's `##` and `###` headings: beside the text on wide screens, folded above it on a phone.
4. Previous / next chapter; at either end, back to the lesson's table of contents.

A chapter with no guide file shows its number, its name and "Chưa có hướng dẫn".

### Secondary pages

- `/styleguide`: an internal page showing every colour, type size, button, card, status and sample animation. Not in the menu, and not indexed (`noindex`).
- `/404`: a cute error page with a button back to the home page.

## Out of scope (do not build)

- Login, accounts, comments, email forms, newsletters.
- A backend, a database, a custom API. The site is entirely static.
- Multiple languages (Vietnamese only).
- Any record of who studied what, or when.
- Fake figures, reviews or praise. Stock photography. Anyone else's copyrighted characters or logos.
- Reproducing the original course material. The guide is written in our own words, and it credits the material it is based on.

## What success looks like

- A beginner follows a chapter and it works, without needing the original material.
- A guide file dropped into `inbox/` becomes a chapter page a few minutes later, with no code touched.
- The site loads fast on a phone (Lighthouse mobile ≥ 90) and runs smoothly in Firefox, measured on the local build.

## Milestones

The milestone list and its approval criteria live in `memory/PLAN.md`. That file is the single source of truth for how far the site build has got.
