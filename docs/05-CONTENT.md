# 05 – Content and the inbox workflow

## 1. Principles

- Lesson content lives only in `src/content/`. The interface only reads from there.
- The source of truth is the progress files I drop into `inbox/` and the real output I ran myself. Never take figures from the original course material or from the agent's memory.
- A content update **must not** change the interface, the layout or the tokens.

## 2. Schema

Defined with zod in `src/content.config.ts`. Bad data must make `npm run check` and `npm run build` fail.

`src/content/course.json`:

```json
{
  "updated": "2026-12-25",
  "lessons": [
    { "id": "bai02", "number": 2, "title": "Từ mã C đến ELF và BIN",
      "shortTitle": "Từ C đến ELF và BIN",
      "group": "foundation", "status": "learning", "progress": 0.3,
      "current": "2.1" }
  ]
}
```

- `group`: `foundation` (01–06), `peripherals` (07–16), `vehicle-bus` (17–23), `capstone` (24). The Vietnamese group names shown to the reader live in the UI strings, not in the data.
- `status`: `done` | `learning` | `todo`. `progress`: 0–1, equal to the number of `done` sections divided by the lesson's known total.
- All 24 lessons exist from the start; a lesson not yet studied has `status: "todo"` and `progress: 0`.

`src/content/lessons/baiXX.json`:

```json
{
  "id": "bai02",
  "title": "Từ mã C đến ELF và BIN",
  "tagline": "",
  "updated": "2026-12-25",
  "sections": [
    {
      "id": "1.2",
      "title": "Kiểm tra toolchain",
      "status": "done",
      "remember": ["Host là máy chạy compiler; target là CPU chạy firmware."],
      "misconceptions": [
        { "question": "", "myAnswer": "", "why": "", "correct": "", "resolved": true }
      ],
      "outputs": [
        { "command": "", "output": "", "real": true, "note": "" }
      ],
      "review": ["Phân biệt CPU chạy compiler và CPU chạy firmware."]
    }
  ],
  "quiz": [
    { "question": "", "options": [""], "answer": 0, "explain": "", "section": "1.2" }
  ],
  "facts": {}
}
```

- `facts`: real figures from the build (addresses, sizes, bytes, …), each value shaped as `{ "value": "...", "source": "the command run or the file read" }`. No source means no entry.
- `outputs[].real`: `true` only when the output was run by me and appears in a progress file. A hypothetical example gets `false` and an explanation in `note`.
- `quiz`: only covers sections that are `done`; the answers must match verified content; every question has an explanation.
- New fields may be added; renaming or deleting a field requires asking first. When adding one, update both the zod schema and this section.

## 3. The workflow for a new file in `inbox/`

Triggered by `/update-lesson`. The step-by-step version is in `docs/workflows/update-lesson.md`. In summary:

1. Read the new file and the lesson's existing data. Read for meaning, not for exact heading names (the file format may change).
2. Identify the lesson. If unsure, ask.
3. Extract per section: status, key takeaways, misconceptions, commands and real output, points to review.
4. Merge; never blind-overwrite.
5. Sanitize.
6. Review for technical accuracy.
7. Write the data, run the checks, save a safe point, report.

## 4. Status mapping

| In the progress file | `status` |
|---|---|
| ĐẠT, HOÀN TẤT, xong, đã kiểm chứng | `done` |
| ĐANG HỌC, đang làm, chưa trả lời | `learning` |
| not mentioned, chưa học | `todo` |

A section that is already `done` never falls back to `learning` unless the new file explicitly says it has to be relearned.

## 5. Merge rules

- Add new sections, cards and outputs. Update statuses.
- Never delete old content unless the new file explicitly says the old one was wrong. When it does, fix it and record it in `CHANGELOG.md`.
- A misconception that has been cleared up: keep the card and set `resolved: true`.
- Duplicates (same question, same takeaway): merge into one, keeping the clearer wording.

## 6. Sanitizing, so the content is always ready to be public

- Absolute paths (`/home/...`, `/Users/...`, `C:\...`) → paths relative to the lesson directory (e.g. `Bai_02_C_To_ELF/project`).
- Strip machine names, system usernames, email addresses, tokens, keys, phone numbers and every other personal detail.
- Never copy in photographs of ST documentation, SPL/CMSIS source, or long excerpts from the original course material. Summarized wording and output I ran myself are fine.
- Output longer than 40 lines: keep the relevant part and mark the elision with `…`.

## 7. Reviewing for technical accuracy

- Read every sentence that will appear as a "takeaway" or a "correct explanation". Any sentence that is technically wrong (compiler, linker, ELF, Cortex-M3, Linux, …) or that you are unsure about does **not** go up as fact.
- Put those sentences in the report to me, with the reason for the doubt.
- Never "correct" one yourself and treat it as something I have learned: I have to understand it first.

## 8. Processed files

Move them into `inbox/processed/` named `YYYY-MM-DD_baiXX_<original name>.md`. Never edit the original file's content.

`inbox/` is excluded from git (see `.gitignore`), apart from `inbox/processed/.gitkeep`. The raw progress files carry machine paths and personal notes, so only the sanitized content in `src/content/` ever reaches GitHub. The originals stay on my machine, which is also why they are never edited: they are the record I check the site against.
