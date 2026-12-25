# ACTIVE – Where the project stands

Updated: 2026-12-25

## Done

M1 (design system), M1b (the guide direction), M2 (landing page), M3
(motion), M4 (lesson pages) and M5 (teaching widgets) are finished and
committed locally. M3b was dropped on purpose. Nothing has been pushed.

The site has a landing page, 24 lesson pages, a styleguide and a 404 page.
Three lessons carry sample content; the other 21 show "Bài này chưa có
hướng dẫn". `course.json` has `sample: true`, so every page shows the
sample banner at the top.

## What to look at in the browser

Run `npm run dev`, then:

| Page | What to check |
|---|---|
| http://localhost:4321/ | hero animation, the coverage ring counting up, the roadmap, the cards lifting under the pointer |
| http://localhost:4321/bai/bai02 | a full lesson: the clickable build chain, the six chapters, the flip cards, the quiz |
| http://localhost:4321/bai/bai03 | the memory map saying "Chưa có số liệu", and a lesson that is only part written (2/5) |
| http://localhost:4321/bai/bai07 | a lesson with no guide at all |
| http://localhost:4321/styleguide | every colour, every component and every motion pattern on one page |
| http://localhost:4321/khong-co-trang-nay | the 404 page |

Try as well: the two buttons at the top right (theme, motion), a flip card
with the mouse and with Tab then Space, answering a quiz question, and
clicking a block of the build chain.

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

## Open

- `ChapXX_Huong_dan.md`: `XX` is read as the **lesson** number, and several
  `## Chương` headings in one file become several chapters. If that is not
  how you number the files, say so — it is a one-line change.
- No real figures exist yet, so the memory map and every "Ví dụ output
  thật" block are empty on purpose. They fill themselves from `facts` and
  `outputs` the moment a guide file brings real numbers.
- The small shadcn button sizes may still feel cramped; say the word and
  they go up a step.
- The Node backup at `~/.local/node.bak-20261225` can be deleted once
  things have been stable for a while.

## Next

M6 — real content. Drop the first `ChapXX_Huong_dan.md` into `inbox/` and
run `/update-lesson`. Once no placeholder is left, set `sample` to `false`
in `src/content/course.json` and the banner disappears by itself.
