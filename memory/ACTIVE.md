# ACTIVE – Where the project stands

Updated: 2026-12-26

## Done

M1 (design system), M1b (the guide direction), M2 (landing page), M3
(motion), M4 (lesson pages) and M5 (teaching widgets) are finished and
committed. M3b was dropped on purpose. Everything up to M5 was pushed to GitHub on 2026-12-26.

**The site is live.** Cloudflare Workers serves it and republishes it on
every push to `main` (`wrangler.jsonc`, `docs/04-TECH.md` section 9). A push
is therefore also a publish.

The site has a landing page, 24 lesson pages, a styleguide and a 404 page.

**The first real content is in.** Bài 02 has chapters 2.1 "Chuẩn bị
Terminal và thư mục" and 2.2 "Đọc source trước khi build" written, plus 2.3
"Kiểm chứng header và macro sau preprocess" listed as not yet written (its
name comes from the "Đọc tiếp" line of 2.2). The lesson reads 2 / 3 and is
shown as part written. The other 23 lessons still show "Bài này chưa có
hướng dẫn". Sample material exists only on `/styleguide`.

Guide files now arrive one per chapter as `BaiXX_ChapYY_Huong_dan.md`;
`docs/05-CONTENT.md` section 2 and the workflow were updated for that.

## What to look at in the browser

Run `npm run dev`, then:

| Page | What to check |
|---|---|
| http://localhost:4321/ | hero animation, the coverage ring counting up, the roadmap, the cards lifting under the pointer |
| http://localhost:4321/bai/bai02 | the first real lesson: chapters 2.1 and 2.2 written, 2.3 still empty |
| http://localhost:4321/bai/bai03 | a lesson page with no guide: header, source credit, empty state, previous/next |
| http://localhost:4321/styleguide | every colour, component, widget and motion pattern, with sample data clearly labelled as such |
| http://localhost:4321/khong-co-trang-nay | the 404 page |

Try as well: the two buttons at the top right (theme, motion). The flip
card, the quiz and the clickable build chain are all on `/styleguide`:
lift a flip card with the mouse and with Tab then Space, answer a quiz
question, and click a block of the build chain.

## Decided alone, worth knowing

- The flip card and the "đoán trước rồi mở" reveal use a hidden checkbox,
  so they work before any JavaScript loads. Only the quiz and the build
  chain are React islands.
- Which lesson shows which widget is stored in the lesson's JSON
  (`widgets`, `pipeline`), not written into a component.
- Frosted headers went from 72% to 88% opaque so text underneath stops
  showing through.
- The 404 page was built as part of the site shell, although no milestone
  asked for it.
- Chapter counts are no longer stored in `course.json`. They are counted
  from the lesson files, so no number can exist without a real file.

## Open

- Bài 02: the C code excerpts, tables and ASCII diagrams of the guide are
  written out as prose in the steps, because no component shows a code
  excerpt yet. A code-excerpt block is proposed in `memory/PLAN.md` (M6);
  it waits for your OK.
- Bài 02: the wrong options of the self-check questions and the question
  heading on each mistake card were written by the agent (the guide gives
  only the answers). Worth a read.
- Bài 02 has no `tagline` and no pipeline widget yet. The pipeline can be
  filled in once the chapters with the real build commands arrive.
- The landing ring counts **bài** (0 / 24), not chương, because 24 is a
  real number from `docs/lesson-list.md` while the real chapter total is
  not known until guide files arrive. Say the word if you would rather it
  counted chương once real chapters exist.
- `_to_delete/` holds the three sample lesson files (no longer tracked by
  git; they slipped into one commit and stay in its history). Delete them whenever
  you like; nothing reads them.
- The small shadcn button sizes may still feel cramped; say the word and
  they go up a step.
- The Node backup at `~/.local/node.bak-20261225` can be deleted once
  things have been stable for a while.

## Next

Read Bài 02 on the site and correct anything wrong (M6, second item). Then
drop the next guide file (`Bai02_Chap03_Huong_dan.md`) into `inbox/` and run
`/update-lesson`, or say yes to the code-excerpt block first.
