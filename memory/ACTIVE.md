# ACTIVE – Where the project stands

Updated: 2026-12-26

## Done

M1 (design system), M1b (the guide direction), M2 (landing page), M3
(motion), M4 (lesson pages) and M5 (teaching widgets) are finished and
committed. M3b was dropped on purpose. Everything up to M5 was pushed to GitHub on 2026-12-26.

The site has a landing page, 24 lesson pages, a styleguide and a 404 page.

**There is no content yet, and the site says so.** The sample chapters were
removed on purpose: all 24 lessons show "Bài này chưa có hướng dẫn", the
landing ring reads 0 / 24, and no tick or "Đã có hướng dẫn" appears
anywhere. Sample material exists only on `/styleguide`, to check the
components. The three sample lesson files are in `_to_delete/`.

## What to look at in the browser

Run `npm run dev`, then:

| Page | What to check |
|---|---|
| http://localhost:4321/ | hero animation, the coverage ring counting up, the roadmap, the cards lifting under the pointer |
| http://localhost:4321/bai/bai02 | a lesson page with no guide: header, source credit, empty state, previous/next |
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

- `ChapXX_Huong_dan.md`: `XX` is read as the **lesson** number, and several
  `## Chương` headings in one file become several chapters. If that is not
  how you number the files, say so — it is a one-line change.
- The landing ring counts **bài** (0 / 24), not chương, because 24 is a
  real number from `docs/lesson-list.md` while the real chapter total is
  not known until guide files arrive. Say the word if you would rather it
  counted chương once real chapters exist.
- `npm run build` prints two warnings about the empty `lessons`
  collection. That is correct for now and goes away with the first file.
- `_to_delete/` holds the three sample lesson files (no longer tracked by
  git; they slipped into one commit and stay in its history). Delete them whenever
  you like; nothing reads them.
- The small shadcn button sizes may still feel cramped; say the word and
  they go up a step.
- The Node backup at `~/.local/node.bak-20261225` can be deleted once
  things have been stable for a while.

## Next

M6 — real content. Drop the first `ChapXX_Huong_dan.md` into `inbox/` and
run `/update-lesson`. Once no placeholder is left, set `sample` to `false`
in `src/content/course.json` and the banner disappears by itself.
