# Procedure: update lesson content (`/update-lesson`)

Use this when a guide file has just been dropped into `inbox/`.

1. Read `AGENTS.md`, `docs/05-CONTENT.md`, and sections 1 and 3 of `docs/06-QA.md`.
2. List the `.md` files in `inbox/` (excluding `inbox/processed/`).
   - Only `BaiXX_ChapYY_Huong_dan.md` (or the older `ChapXX_Huong_dan.md`) is processed, per section 2 of `docs/05-CONTENT.md`. Any other file — a `Nhat_ky_hoc` file above all — is left where it is and named in the report as skipped.
   - If there is nothing to process, say so and stop. If there are several, do them one at a time in order of lesson number.
3. For each file:
   1. Read the whole file. `XX` gives the lesson and `YY`, when present, the chapter. If a number does not match the content, ask.
   2. Read `src/content/lessons/baiXX.json` (create it from the schema if absent) and `src/content/course.json`.
   3. Split the file into chapters. A `## Chương …` heading starts a new one; a file with no such heading is a single chapter. Within a chapter, map the eight blocks onto `why`, `concepts`, `steps`, `outputs`, `commonMistakes`, `selfCheck`, `summary`, `readNext`. Read for meaning, not for exact heading text.
   4. Sanitize per section 6 of `docs/05-CONTENT.md`. Strip every diary-like sentence: the site never says who studied what or when.
   5. Review for technical accuracy per section 7. Anything doubtful stays out and goes into the report.
   6. Set each chapter's `status`: `done` when the eight blocks are written, `todo` otherwise. Merge per section 5; never blind-overwrite.
   7. Label outputs: `real: true` only for output that was really produced; anything else is `real: false` with a `note` saying what it illustrates.
   8. Update `updated` in `course.json`. Chapter counts are not stored there: they are counted from the lesson file (section 3b of `docs/05-CONTENT.md`). When the guide names a later chapter that has no file yet, add it as a `todo` chapter with that name, so the lesson is not shown as complete. If every placeholder on the site is now gone, set `sample` to `false`.
   9. Move the file into `inbox/processed/` with the correct name.
4. Run `npm run check` and `npm run build`. On a schema error, fix the data — **never** the schema or a component.
5. Run the checks in section 3 of `docs/06-QA.md`; screenshot the lesson page at 360 px and 1440 px and look at the images.
6. If the new content needs a component that does not exist yet (e.g. a new diagram): stop there, say so, and propose adding the task to `memory/PLAN.md`. Never build new interface work inside this command.
7. Write `CHANGELOG.md`: the date, the lesson, which chapters gained a guide, how many concepts, steps, mistakes and questions were added, and anything that needs checking.
8. Commit `content: baiXX ...`.
9. Update `memory/ACTIVE.md`.
10. Report:
    - which chapters now have a guide, and the new count for the lesson;
    - how many concepts, steps, outputs, mistakes and questions were added;
    - anything suspected of being technically wrong (quote it verbatim, with the reason);
    - any file skipped, and why;
    - the link to the page to look at.
