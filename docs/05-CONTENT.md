# 05 – Content and the inbox workflow

## 1. Principles

- The site is a **public guide for beginners**, not a study diary. Nothing records how far anyone has studied; a status only says whether a chapter's guide has been written.
- Lesson content lives only in `src/content/`. The interface only reads from there.
- The source is the guide files dropped into `inbox/`. Never take figures from the agent's memory, and never copy the original course material: the guide is written in our own words and credits the material it is based on.
- A content update **must not** change the interface, the layout or the tokens.

## 2. What `inbox/` accepts

Only files named `BaiXX_ChapYY_Huong_dan.md`, where `XX` is the lesson number (`01` to `24`) and `YY` the chapter number inside that lesson (`01` becomes chapter id `X.1`). The older form `ChapXX_Huong_dan.md` (`XX` = lesson, chapters taken from its `## Chương` headings) is still accepted. Everything else in `inbox/` — including any `Nhat_ky_hoc` file — is **ignored and never read**: a study diary is not what this site publishes.

Each file follows this template, in this order:

```markdown
# Bài 02 — Từ mã C đến ELF và BIN

## Chương 2.1 — Toolchain là gì
### Vì sao cần bước này
### Khái niệm cần nắm
### Thực hành từng bước
### Ví dụ output thật
### Lỗi hiểu thường gặp
### Tự kiểm tra
### Tóm tắt
### Đọc tiếp

## Chương 2.2 — ...
```

A file may hold one chapter or several. If it has no `## Chương` headings at all and only the eight blocks, it becomes a single chapter of that lesson. A `BaiXX_ChapYY` file holds one chapter; its heading may be a top-level `# Chương YY – …`. Read for meaning, not for exact heading text: wording may drift.

## 3. Schema

Defined with zod in `src/content.config.ts`. Bad data must make `npm run check` and `npm run build` fail.

`src/content/course.json`:

```json
{
  "updated": "2026-12-25",
  "sample": true,
  "source": "Dựa trên giáo trình tự học STM32F103 Blue Pill (24 bài), bản tiếng Việt.",
  "lessons": [
    { "id": "bai02", "number": 2, "title": "Từ mã C đến ELF và BIN",
      "shortTitle": "Từ C đến ELF và BIN", "group": "foundation",
      "chaptersTotal": 6, "chaptersDone": 6 }
  ]
}
```

- `sample`: `true` while any figure on the site is a placeholder. The interface then shows a "Đây là dữ liệu mẫu" banner. Set it to `false` in the first update that replaces every placeholder with real content.
- `source`: the credit line for the original course material, shown on every lesson page.
- `group`: `foundation` (01–06), `peripherals` (07–16), `vehicle-bus` (17–23), `capstone` (24). The Vietnamese group names shown to the reader live in `src/lib/strings.ts`, not in the data.
- `chaptersTotal`: how many chapters the lesson is known to have; `0` while unknown. `chaptersDone`: how many of them have a written guide. `chaptersDone` can never exceed `chaptersTotal`, and both must agree with `src/content/lessons/baiXX.json` when that file exists.
- All 24 lessons exist from the start.

`src/content/lessons/baiXX.json`:

```json
{
  "title": "Từ mã C đến ELF và BIN",
  "tagline": "Một dòng C đi qua những chương trình nào để thành file nạp được.",
  "updated": "2026-12-25",
  "source": "",
  "chapters": [
    {
      "id": "2.1",
      "title": "Toolchain là gì và vì sao cần toolchain riêng cho ARM",
      "status": "done",
      "why": "...",
      "concepts": [{ "term": "Host", "explain": "..." }],
      "steps": [{ "title": "...", "detail": "...", "command": "..." }],
      "outputs": [{ "command": "...", "output": "...", "real": true, "note": "" }],
      "commonMistakes": [
        { "question": "...", "wrong": "...", "actual": "...", "why": "" }
      ],
      "selfCheck": [
        { "question": "...", "options": ["", ""], "answer": 0, "explain": "..." }
      ],
      "summary": ["..."],
      "readNext": [{ "label": "...", "href": "#2.2" }]
    }
  ],
  "widgets": [],
  "pipeline": [],
  "facts": {}
}
```

- The chapter fields are the eight template blocks in order: `why`, `concepts`, `steps`, `outputs`, `commonMistakes`, `selfCheck`, `summary`, `readNext`.
- `status`: `done` (the guide is written) or `todo` (not yet). Nothing else. A chapter that is only a title stays `todo` with every other field empty — the page then shows the "Chưa có hướng dẫn" placeholder for it.
- `commonMistakes`: `wrong` is what a beginner usually believes, `actual` is what is really true, `why` is the one line that explains the difference. There is no "my answer" field: the site never speaks about one particular reader.
- `outputs[].real`: `true` only when the output was really produced and appears in a guide file; the interface then labels it "Output thật". A worked example gets `false`, is labelled "Ví dụ minh họa", and explains itself in `note`.
- `source`: leave empty to use the course-wide credit line from `course.json`; set it only when a lesson needs its own.
- `facts`: real figures (addresses, sizes, bytes, …), each shaped as `{ "value": "...", "source": "the command run or the file read" }`. No source means no entry.
- `widgets`: which teaching widgets this lesson shows above its chapters. Allowed: `"pipeline"` (the clickable build chain) and `"memory-map"` (the to-scale Flash and SRAM map). An empty list means no widget. A guide file does not carry this field; it is set by hand when a lesson is one the widget suits.
- `pipeline`: the stages the `"pipeline"` widget draws, in order, each `{ "id", "label", "title", "tool", "input", "output", "command" }`. Written from what the chapters already say, never invented. The widget is skipped when the list is empty.
- The `"memory-map"` widget draws only the entries of `facts` it knows: `flashSize`, `sramSize`, `textSize`, `dataSize`, `bssSize`, `stackSize`. With none of them present it says "Chưa có số liệu" and draws nothing.
- New fields may be added; renaming or deleting a field requires asking first. When adding one, update both the zod schema and this section.

## 3b. Where the numbers come from

`course.json` stores only the name and the place of each lesson. How many
chapters a lesson has, and how many of them are written, are **counted from
`src/content/lessons/baiXX.json`** by `src/lib/course-data.ts`. A lesson
with no file is 0 of 0 and the interface then shows "Chưa có hướng dẫn"
instead of a number.

This is deliberate: a tick, the words "Đã có hướng dẫn", or any chapter
count can only appear because a real guide file produced it. Never add a
count back into `course.json`, and never write a lesson file by hand to
make the site look fuller — sample content belongs on `/styleguide` alone.

## 4. Status mapping

| In the guide file | `status` |
|---|---|
| the chapter has all eight blocks written | `done` |
| only a heading, or blocks still marked as to be written | `todo` |

A chapter that is already `done` never falls back to `todo` unless the new file says the old guide was wrong.

## 5. Merge rules

- Add new chapters, concepts, steps, mistakes and questions. Update statuses.
- Never delete existing content unless the new file explicitly says it was wrong. When it does, fix it and record it in `CHANGELOG.md`.
- Duplicates (same mistake, same takeaway): merge into one, keeping the clearer wording.
- Keep chapters in the order of their `id`.

## 6. Sanitizing, so the content is always ready to be public

- Absolute paths (`/home/...`, `/Users/...`, `C:\...`) → paths relative to the lesson directory (e.g. `Bai_02_C_To_ELF/project`).
- Strip machine names, system usernames, email addresses, tokens, keys, phone numbers and every other personal detail.
- Strip anything that reads as a diary: dates of study, "hôm nay mình…", a named person's progress.
- Never copy in photographs of ST documentation, SPL/CMSIS source, or long excerpts from the original course material. Our own wording and output that was really run are fine.
- Output longer than 40 lines: keep the relevant part and mark the elision with `…`.

## 7. Reviewing for technical accuracy

- Read every sentence that will appear as a takeaway, a concept or an "actual" line. Any sentence that is technically wrong (compiler, linker, ELF, Cortex-M3, Linux, …) or that you are unsure about does **not** go up.
- Put those sentences in the report, with the reason for the doubt. A guide that teaches a beginner something false is worse than a gap.

## 8. Processed files

Move them into `inbox/processed/` named `YYYY-MM-DD_baiXX_<original name>.md`. Never edit the original file's content.

`inbox/` is excluded from git (see `.gitignore`), apart from `inbox/processed/.gitkeep`. The raw files may carry machine paths and private notes, so only the sanitized content in `src/content/` ever reaches GitHub.
