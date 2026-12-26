# ACTIVE – Where the project stands

Updated: 2026-12-26

## Done

M1 (design system), M1b (the guide direction), M2 (landing page), M3
(motion), M4 (lesson pages) and M5 (teaching widgets) are finished and
committed. M3b was dropped on purpose. Everything up to M5 was pushed to GitHub on 2026-12-26.

**The site is live.** Cloudflare Workers serves it and republishes it on
every push to `main` (`wrangler.jsonc`, `docs/04-TECH.md` section 9). A push
is therefore also a publish.

The site has a landing page, 24 lesson pages, one page per chapter (241 in all, 2 written), a styleguide and a 404 page.

**The first real content is in, word for word.** Bài 02 Chương 01 "Chuẩn
bị Terminal và thư mục" and Chương 02 "Đọc source trước khi build" are the
guide files themselves (`src/content/chapters/bai02/`), each on its own page.
Bài 02 reads 2 / 11. Every lesson now lists its real chapters (from
`src/content/syllabus.json`); unwritten chapters show "Chưa có hướng dẫn".
Sample material exists only on `/styleguide`.

How a chapter is shown changed on 2026-12-26 (see `memory/DECISIONS.md`):
the guide file is the source and the site only displays it. Only "Lỗi hiểu
thường gặp" (flip cards) and "Tự kiểm tra" (self-marked quiz) are lifted
out. `npm run qa` now includes `npm run verbatim`, which fails if a chapter
page drops a word or a code character of its file.

The screenshots of Chương 02 at 1440 px and 360 px were sent for approval.
**Nothing is pushed yet** (a push publishes the site).

## What to look at in the browser

Run `npm run dev`, then:

| Page | What to check |
|---|---|
| http://localhost:4321/ | hero animation, the coverage ring counting up, the roadmap, the cards lifting under the pointer |
| http://localhost:4321/bai/bai02 | the lesson's table of contents: Chương 01–11, two written |
| http://localhost:4321/bai/bai02/chuong-02 | a chapter word for word: code blocks with "Chép", tables, callouts, flip cards, the self-marked quiz, the side table of contents, previous/next |
| http://localhost:4321/bai/bai02/chuong-03 | a chapter with no guide file yet |
| http://localhost:4321/bai/bai03 | a lesson page with no guide: header, source credit, empty state, previous/next |
| http://localhost:4321/styleguide | every colour, component, widget and motion pattern, with sample data clearly labelled as such |
| http://localhost:4321/khong-co-trang-nay | the 404 page |

Try as well: the two buttons at the top right (theme, motion). On a chapter
page, flip a card with the mouse and with Tab then Space, open an answer and
mark yourself, and press "Chép" on a code block.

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
- Chapter counts are not stored anywhere: the total comes from
  `syllabus.json`, the written count from the chapter files.

## Open

- Waiting for your approval of the Chương 02 screenshots, then "push".
- `scripts/` is a new top-level directory (it holds `build-syllabus.mjs`); `docs/04-TECH.md` lists it, but you have not approved it yet.
- Text diagrams: arrows and box-drawing characters come from a fallback font (proposed fix in `memory/PLAN.md`, M6). The `┐` in the Chương 02 diagram sits one column right of `┼`; that is how the guide file has it.
- Chương 02, Bước 4: "DataOk khác 1 thì không cần đọc BssOk" could be tightened in your own file (BssOk is not read at all). Shown as written.
- Bài 02 has no `tagline` and no pipeline widget yet.
- `_to_delete/src-components-lesson/` holds the seven old chapter-block components. Delete them whenever you like.
- The landing ring counts **bài**, not chương. The real chapter total is
  now known (241, from `syllabus.json`), so it could count chương instead;
  say the word.
- `_to_delete/` also holds the three sample lesson files (not tracked by
  git). Delete them whenever you like; nothing reads them.
- The small shadcn button sizes may still feel cramped; say the word and
  they go up a step.
- The Node backup at `~/.local/node.bak-20261225` can be deleted once
  things have been stable for a while.

## Next

Look at the Chương 02 screenshots and the page itself; say "push" when it is
right. Then drop `Bai02_Chap03_Huong_dan.md` into `inbox/` and run
`/update-lesson`, or say yes to the code-font fix first.
