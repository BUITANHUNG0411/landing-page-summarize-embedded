# ACTIVE – Where the project stands

Updated: 2026-12-28

## Done

M1 (design system), M1b (the guide direction), M2 (landing page), M3
(motion), M4 (lesson pages) and M5 (teaching widgets) are finished. M3b was
dropped on purpose. M6b (lesson and chapter pages on Starlight) is finished,
approved, and pushed on 2026-12-28 (commit 91aa209), which also republished
the public site.

**The site is live.** Cloudflare Workers serves it at
https://landing-page-summarize-embedded.hbui7915.workers.dev and republishes
it on every push to `main` (`wrangler.jsonc`, `docs/04-TECH.md` section 9).
A push is therefore also a publish.

**Lesson and chapter pages now use Starlight's layout** (`docs/04-TECH.md`
section 10): a sidebar of 4 groups → lessons → every chapter (unwritten
ones dimmed with "Chưa có"), Pagefind search, a "Trên trang này" table of
contents and previous/next links. The home page, `/styleguide` and 404 did
not change (pixel-identical screenshots). The chapters are still rendered
word for word by our own loader; `npm run verbatim` passes.

Every chapter file now starts with frontmatter `status: studied` ("Đã học")
or `status: ai-draft` ("Chưa kiểm duyệt"), and that label opens the chapter
page. The two Bài 02 chapters are `studied`.

Permissions (2026-12-28): both tools may read `~/Github_Project/learning-stm32`
(read only) and use `~/stm32-scratch` without asking (`AGENTS.md` section 3,
`docs/04-TECH.md` section 8). `~/stm32-scratch` exists.

## What to look at in the browser

Run `npm run dev`, then:

| Page | What to check |
|---|---|
| http://localhost:4321/ | unchanged: hero animation, coverage ring, roadmap, cards |
| http://localhost:4321/bai/bai02 | Starlight layout: sidebar, lesson header, chapter list |
| http://localhost:4321/bai/bai02/chuong-02 | "Đã học" label, the guide word for word, flip cards, quiz, "Chép", "Trên trang này", previous/next |
| http://localhost:4321/bai/bai02/chuong-03 | a chapter with no guide file: "Chưa có hướng dẫn" |
| Ctrl+K on a lesson page | search; "khoi tao" finds "khởi tạo" |
| http://localhost:4321/styleguide | now also shows the two chapter status labels |

Search runs only on a build: `npm run build && npm run preview`.

Before/after images of the Starlight move: `screenshots/before-after/`
(not committed).

## Decided alone, worth knowing

- Five Starlight parts are replaced by ours (`src/components/starlight/`):
  site title, theme start-up script, theme menu, content wrapper, page title.
- Theme and motion are one setting for the whole site; the boot script
  (`src/lib/boot-prefs.ts`) sets both the `dark` class and `data-theme`.
- Chapters without a guide file are kept out of the search index.
- The build prints one warning that cannot go away: Starlight's `docs`
  collection is empty on purpose.

## Open

- The sitemap lists `/styleguide`, which carries `noindex`. Harmless; it
  would need `@astrojs/sitemap` added directly (with a filter) to drop it.
- Search: "d" does not find "đ" (in `memory/PLAN.md`, ideas for later).
- `/generate-lesson XX` exists (2026-12-28, `docs/workflows/generate-lesson.md`).
  Decided with it: scratch paths in output are rewritten to the course path;
  "Phần mở rộng"/"Phụ lục" are sources, not chapters; the template is the
  two Bài 02 files only. `qemu-system-arm` is **not installed** yet (the
  workflow proposes `sudo dnf install qemu-system-arm`); the debugger is
  `gdb-multiarch` (no `arm-none-eabi-gdb` on this machine).
- Bài 02 Chương 03–11 drafted and pushed on 2026-12-28 (`/generate-lesson 02`,
  commits 52de6f8 and bcf76d8, so the public site shows them); QEMU
  11.1.4 is now installed. Lessons in body text must not use numbered lists
  or a `gdb` code fence: the verbatim test then fails (numbers are drawn by
  CSS; the fence label shows as "plaintext"). Use `-` bullets and `text`.
- `scripts/` is a new top-level directory (it holds `build-syllabus.mjs`);
  `docs/04-TECH.md` lists it, but you have not approved it yet.
- Text diagrams: arrows and box-drawing characters come from a fallback
  font (proposed fix in `memory/PLAN.md`, M6).
- Chương 02, Bước 4: "DataOk khác 1 thì không cần đọc BssOk" could be
  tightened in your own file (BssOk is not read at all). Shown as written.
- Bài 02 has no `tagline` and no pipeline widget yet.
- The landing ring counts **bài**, not chương (241 chapters are known from
  `syllabus.json`); say the word to switch.
- `_to_delete/` still holds the three sample lesson files (not tracked by
  git); nothing reads them.
- The small shadcn button sizes may still feel cramped.
- The Node backup at `~/.local/node.bak-20261225` can be deleted once
  things have been stable for a while.

## Batch run (started 2026-12-28)

I asked for `/generate-lesson` on every remaining lesson, one after another,
without waiting for my review. Order and ticks: `memory/PLAN.md`, "Generate
lessons". For each lesson: follow `docs/workflows/generate-lesson.md` (course
repo clean before and after), `npm run qa` must pass, commit
`content: baiXX ai-draft`, rewrite this file, add a CHANGELOG entry, go on.

Per-lesson notes from my check of the course repo:
- Bài 07: `make check` / `make test` / `make matrix` fail because `tests/` is
  missing from the course repo. Record it as a course bug, use plain `make`,
  never write the test scripts yourself.
- Bài 21: run `prepare_vendor.sh` inside the `~/stm32-scratch` copy before `make`.
- Bài 24: the skeleton firmware stops at `#error` on purpose (student work).
  Never change code to make it build; say so in the guide.
- Bài 01, 09, 12, 24 are mostly board work: concepts, what builds on the
  machine, "Cần mạch – tạm bỏ qua", self-check.

When something goes wrong:
- A command still failing after 2 fixes: put it in the lesson's report, mark
  the chapter below, go on.
- A whole lesson that does not build, or qa failing after 2 fixes:
  `git stash` that lesson's work, list it under "Skipped lessons", go on.
- Stop and ask me only when: the course repo is not clean, sudo or a new
  system package is needed, or a file outside `~/stm32-scratch` must be deleted.
- Never push during the run. At the end, report: a table of all 24 lessons
  with terminal / nửa / mạch counts, skipped lessons or chapters and why,
  places that differ from the course and deserve a look.

### Progress

| Lesson | terminal | nửa | mạch | Notes |
|---|---|---|---|---|
| 02 | 7 | 2 | 0 | Chương 01–02 `studied`; pushed 2026-12-28 |
| 03 | 6 | 6 | 0 | QEMU for all GDB parts; numbers match the course |
| 04 | 6 | 6 | 0 | Course link bug: Startup_* labels lack .type (binutils 2.45 refuses the branches); guide patches a copy in build/; addresses match the course; GDB on QEMU |
| 05 | 6 | 6 | 0 | Build: text 784 (course 780), UDF at 0x08000270 (course 0x0800026C); QEMU Fault.Shcsr 0x40008 in UsageFault case (USGFAULTACT); added delete before watch Fault.Done |
| 17 | 7 | 1 | 0 | Theory; numbers re-checked in shell; make matrix OK (O0 1944, Og 1452, Os 1312 text); GDB read-out left as expected values (no QEMU outside 02–05) |
| 21 | 6 | 1 | 0 | Theory; prepare_vendor.sh needs the Bai 12 folder next to the copy; all-matrix 36/36, 0 warnings; CRC-21 0x08AAF8 quoted from the course, not recomputed |
| 22 | 11 | 1 | 0 | Theory; every number incl. CRC-11 and CRC-24 recomputed in shell and matches; make matrix OK; GDB read-out left as expected values |
| 23 | 10 | 2 | 0 | Software model; all-matrix 15/15, 0 warnings; codec, bitstream, dynamic and TIM2 numbers recomputed and match; TIM2 vector checked in ELF; GDB read-out and the course DWT timings not re-measured |
| 06 | 6 | 5 | 1 | Course link bug again (Startup_ labels lack .type); text 1332 vs 1324; STR at 0x080003FA/0x08000408 vs course 0x080003F2/0x08000400; static-assert exercise run on a scratch copy; all GDB parts need a board |
| 07 | 2 | 4 | 0 | Course bug: make check/test/matrix need tests/ which is missing; used plain make all/inspect; -Og text 984; SPL masks, BSRR/BRR stores, startup calls and exercise answers checked; register reads need a board |
| 08 | 13 | 8 | 1 | Builds clean; BIN 2092 vs course 2096; board register values quoted from the course and decoded; all breakpoint lines checked on the ELF; flashing/GDB on chip need a board |
| 10 | 3 | 1 | 1 | Builds clean, BIN 2108 matches course; register values quoted from the course and decoded; line 241 checked on the ELF; flashing/GDB/PA0 need a board |
| 11 | 6 | 4 | 4 | Builds clean; ADC math, divider logic, addresses, vector checked; board steps and course sample values left as expected |
| 13 | 4 | 0 | 0 | Both projects build; BRR, ring, packet, vectors checked; guide has no board steps |
| 14 | 11 | 0 | 0 | All 4 firmware build; mode table, exchange table, SCK math, enums checked; guide has no board steps |
| 15 | 11 | 0 | 0 | Master/Slave build; address bytes, CCR/TRISE, payload, enums checked; guide has no board steps |
| 16 | 6 | 1 | 0 | 1 half-board chapter (06 GDB); text 1060 vs course 1064, decoder 0x080002BC vs 0x080002C0 |
| 18 | 12 | 2 | 0 | 2 half-board chapters (02 transceiver, 12 GDB); all PIDs, checksums, BRR/CR2 match the course |
| 19 | 12 | 1 | 0 | 1 half-board chapter (12 GDB); CRC15 0x71CD and stuff bits recomputed in bash, match the course |
| 20 | 3 | 3 | 0 | 3 half-board chapters (01 BTR, 03 filter/FIFO, 06 GDB loopback); 75/75 ELF; every computed value matches the course |
| 09 | 1 | 4 | 0 | 4 half-board chapters (GDB, flash, restore); P01 BIN 1456 vs the course's 1448 |
| 12 | 6 | 1 | 0 | 1 half-board chapter (06 two boards); every build target OK; the course says the two-board silicon run is not accepted |
| 24 | 7 | 3 | 0 | 3 half-board chapters (03 wiring, 08 bring-up, 09 GDB); the firmware is a deliberate #error skeleton and was not modified |
| 01 | 6 | 2 | 0 | 2 half-board chapters (03 wiring, 04 two-window session); batch finished, all 24 lessons are ai-draft |

### Chapters with a problem

(none)

### Skipped lessons

(none)

## Next

The batch run is finished (2026-12-28): all 24 lessons have ai-draft
chapters. All batch commits were pushed on 2026-12-29 (up to c5505f2), which
republished the public site with every lesson marked "Chưa kiểm duyệt". Next
is the owner's review of the ai-draft lessons in the browser. Push only when
the owner writes "push"; a push also republishes the public site.
