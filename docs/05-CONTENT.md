# 05 – Content and the inbox workflow

## 1. Principles

- The site is a **public guide for beginners**, not a study diary. A chapter shows whether its guide is written and, once written, its `status` (below); nothing else records study progress.
- **My guide file is the source; the site only displays it.** A chapter page shows the guide file word for word: every code block, table, text diagram, list and bold word. The agent never rewrites, summarizes, merges or reorders it, never changes a command, and never adds explanations of its own. Spelling is corrected only when I agree.
- Only two sections are lifted out to be interactive, using the file's exact wording: "Lỗi hiểu thường gặp" becomes flip cards and "Tự kiểm tra" becomes a self-marked quiz. Everything else is decorated with CSS only (code blocks with a copy button, tables, callouts for "Kết quả mong đợi" and "Tự kiểm tra" inside a step).
- Lesson content lives only in `src/content/`. The interface only reads from there.
- Never take figures from the agent's memory, and never copy the original course material: the guide files are written in my own words.
- A content update **must not** change the interface, the layout or the tokens.

## 2. What `inbox/` accepts

Only files named `BaiXX_ChapYY_Huong_dan.md`, where `XX` is the lesson number (`01` to `24`) and `YY` the chapter number as the course numbers it (`Chương 01` … `Chương 11` for Bài 02, never `2.1`). Everything else in `inbox/` — including any `Nhat_ky_hoc` file — is **ignored and never read**: a study diary is not what this site publishes.

A guide file usually follows this template (the site does not depend on it, except for the two lifted sections):

```markdown
# Chương 02 – Đọc source trước khi build

> Bạn sẽ học: … · Cần biết trước: … · Đầu vào → Công cụ → Đầu ra: …

## Vì sao cần bước này
## Khái niệm cần nắm
## Thực hành từng bước
### Bước 1 – …
**Kết quả mong đợi:** …
## Ví dụ output thật
## Lỗi hiểu thường gặp
- **Hiểu sai:** … → **Thực tế:** …
## Tự kiểm tra
1. **Câu hỏi?** Đáp án: …
## Tóm tắt
## Đọc tiếp
```

The two lifted sections are recognized by their `##` heading ("Lỗi hiểu thường gặp", "Tự kiểm tra") and are lifted out only when **every** line has the shape shown above. If even one line is shaped differently, the section stays plain Markdown, so nothing is ever lost.

## 3. Where things live, and the schema

| File | What it holds |
|---|---|
| `src/content/course.json` | name, group and place of each of the 24 lessons; the course credit line; `sample` |
| `src/content/syllabus.json` | the real chapter list of every lesson: number and name only |
| `src/content/chapters/baiXX/chuong-YY.md` | one guide file, copied in as written (sanitized only, section 6) |
| `src/content/lessons/baiXX.json` | optional per-lesson extras: `tagline`, `source`, `widgets`, `pipeline`, `facts` |

All of it is validated with zod in `src/content.config.ts`. Bad data must make `npm run check` and `npm run build` fail.

### `syllabus.json`

Built by `scripts/build-syllabus.mjs` from the `##` headings of each lesson's `BAI_*.md` in the course folder (read only; the folder is passed as an argument, it lives outside this project). Only the number and the name of each chapter are taken:

- A lesson whose headings are numbered (`## 1. …`, `## Chương 1. …`) gets exactly those headings as chapters, numbered as the course numbers them.
- A lesson with no numbered headings uses its parts (`## Phần I — …`, `## PHẦN A — …`), numbered 1, 2, 3 … in order.
- Always skipped: Mở đầu, Giới thiệu, Phụ lục, Phần mở rộng, Tài liệu / Nguồn tham khảo, Kết luận, and any other unnumbered heading.
- Chapter names never come from a guide's "Đọc tiếp" line.

Rerun the script only when the course itself changes, and review the diff.

### Chapter files

`src/content/chapters/baiXX/chuong-YY.md` is the guide file `BaiXX_ChapYY_Huong_dan.md`, byte for byte apart from sanitizing and a frontmatter block at the very top:

```md
---
status: studied
---
# Chương 02 – …
```

`status` is required, or the build fails: `studied` (I studied the chapter and wrote or checked the guide; shown as "Đã học") or `ai-draft` (written by an AI and not yet reviewed; shown as "Chưa kiểm duyệt"). `ai-draft` files are written by `/generate-lesson` (`docs/workflows/generate-lesson.md`). The frontmatter is data about the file, not guide text: the loader and `npm run verbatim` both skip it. A guide file from `inbox/` that has no frontmatter gets `status: studied`, since those are my own files; the report says so. Its chapter number must exist in `syllabus.json` for that lesson, or the build fails. The loader (`src/lib/chapter-loader.ts`) renders it with Astro's own Markdown processor, with smart punctuation off so `--version` never turns into `–version`, and stores it as an ordered list of parts:

- `markdown`: the guide's own text as HTML;
- `mistakes`: the "Hiểu sai" / "Thực tế" pairs, word for word;
- `selfCheck`: each question and its "Đáp án", word for word.

`tests/verbatim.mjs` (part of `npm run qa`) checks every built chapter page against its file: every code block character for character, and every word in order.

### `lessons/baiXX.json`

```json
{
  "title": "Từ mã C đến ELF và BIN",
  "tagline": "",
  "updated": "2026-12-26",
  "source": "",
  "widgets": [],
  "pipeline": [],
  "facts": {}
}
```

- `source`: leave empty to use the course-wide credit line from `course.json`; set it only when a lesson needs its own.
- `facts`: real figures (addresses, sizes, bytes, …), each shaped as `{ "value": "...", "source": "the command run or the file read" }`. No source means no entry.
- `widgets`: which teaching widgets the lesson page shows above its table of contents. Allowed: `"pipeline"` and `"memory-map"`. Set by hand, never from a guide file.
- `pipeline`: the stages the `"pipeline"` widget draws, each `{ "id", "label", "title", "tool", "input", "output", "command" }`. Written from what the chapters say, never invented. The widget is skipped when the list is empty.
- The `"memory-map"` widget draws only the entries of `facts` it knows: `flashSize`, `sramSize`, `textSize`, `dataSize`, `bssSize`, `stackSize`. With none of them present it says "Chưa có số liệu" and draws nothing.

### `course.json`

- `sample`: `true` while any figure on the site is a placeholder; the interface then shows a "Đây là dữ liệu mẫu" banner.
- `source`: the credit line for the original course material, shown on every lesson page.
- `group`: `foundation` (01–06), `peripherals` (07–16), `vehicle-bus` (17–23), `capstone` (24). The Vietnamese group names live in `src/lib/strings.ts`.

New fields may be added; renaming or deleting a field requires asking first. When adding one, update both the zod schema and this section.

## 3b. Where the numbers come from

`course.json` stores only the name and the place of each lesson. How many
chapters a lesson has comes from `syllabus.json`; how many are written is
**the number of chapter files** in `src/content/chapters/baiXX/`. Both are
worked out in `src/lib/course-data.ts`.

A tick, the words "Đã có hướng dẫn", or a "2/11" can therefore only appear
because a real guide file exists. Never write a chapter file by hand to make
the site look fuller — sample content belongs on `/styleguide` alone (its
sample chapter is `src/components/styleguide/sample-chapter/`).

## 4. Pages

- `/bai/baiXX`: the lesson header and its table of contents — every chapter of the syllabus, written or not.
- `/bai/baiXX/chuong-YY`: one page per chapter. A written chapter shows its file, with a table of contents of its `##` and `###` headings beside it and previous/next chapter links. A chapter with no file shows its number, its name and "Chưa có hướng dẫn".

## 5. Updating a chapter

A new version of a guide file **replaces** the chapter file. There is no merging: the file is the source, so the newest file is the chapter. Record the change in `CHANGELOG.md`.

## 6. Sanitizing, so the content is always ready to be public

- Sanitizing is the **only** edit allowed to a guide file, and it changes as little as possible.
- Absolute paths that name a user (`/home/<name>/...`, `/Users/<name>/...`, `C:\Users\<name>\...`): ask me how to shorten them, because changing a path inside a command changes the command. Paths under `~/` stay as written (decided 2026-12-26).
- Strip machine names, system usernames, email addresses, tokens, keys, phone numbers and every other personal detail.
- Strip anything that reads as a diary: dates of study, "hôm nay mình…", a named person's progress.
- Never copy in photographs of ST documentation, SPL/CMSIS source, or long excerpts from the original course material. Our own wording and output that was really run are fine.

## 7. Reviewing for technical accuracy

- Read the whole file. Quote every sentence that looks technically wrong (compiler, linker, ELF, Cortex-M3, Linux, …), or that you are unsure about, in the report, with the reason for the doubt.
- Do **not** fix or drop it yourself: the file goes up as written. I decide whether to correct my file (then drop the new version into `inbox/`) or to hold the chapter back.
- Likewise, list spelling mistakes in the report; fix them only once I agree.
- Anything removed while sanitizing (section 6) is also listed in the report.

## 8. Processed files

Move them into `inbox/processed/` named `YYYY-MM-DD_baiXX_<original name>.md`. Never edit the original file's content.

`inbox/` is excluded from git (see `.gitignore`), apart from `inbox/processed/.gitkeep`. The raw files may carry machine paths and private notes, so only the sanitized content in `src/content/` ever reaches GitHub.
