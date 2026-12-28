# Procedure: update lesson content (`/update-lesson`)

Use this when a guide file has just been dropped into `inbox/`.

The guide file is the source and the site only displays it: the chapter is
the file, word for word. Never rewrite, summarize, merge or reorder it, and
never change a command (hard rule in `AGENTS.md`).

1. Read `AGENTS.md`, `docs/05-CONTENT.md`, and sections 1 and 3 of `docs/06-QA.md`.
2. List the `.md` files in `inbox/` (excluding `inbox/processed/`).
   - Only `BaiXX_ChapYY_Huong_dan.md` is processed, per section 2 of `docs/05-CONTENT.md`. Any other file — a `Nhat_ky_hoc` file above all — is left where it is and named in the report as skipped.
   - If there is nothing to process, say so and stop. If there are several, do them one at a time in order of lesson, then chapter.
3. For each file:
   1. Read the whole file. `XX` gives the lesson and `YY` the chapter. Check that chapter `YY` exists for lesson `XX` in `src/content/syllabus.json` and that its name matches the file's `#` heading. If not, ask.
   2. Copy the file to `src/content/chapters/baiXX/chuong-YY.md`, replacing any older version of that chapter. If the file has no frontmatter, add `---` / `status: studied` / `---` at the top (`docs/05-CONTENT.md` section 3, Chapter files) and say so in the report.
   3. Sanitize the copy per section 6 of `docs/05-CONTENT.md` — the only edit allowed. Anything that would change a command: ask first.
   4. Review it per section 7: doubtful sentences and spelling mistakes go into the report, not into edits.
   5. Check that the two lifted sections were recognized: the chapter page should show flip cards under "Lỗi hiểu thường gặp" and a quiz under "Tự kiểm tra". If one of them shows as plain text, a line has an unexpected shape; say which line in the report (do not reshape it).
   6. Update `updated` in `course.json`. Chapter counts are not stored anywhere: they come from the syllabus and the chapter files (section 3b of `docs/05-CONTENT.md`).
   7. Move the original into `inbox/processed/` with the correct name.
4. Run `npm run qa` (check, build, the verbatim test, screenshots). On a schema or verbatim error, fix the data — **never** the schema, a component or the test.
5. Run the checks in section 3 of `docs/06-QA.md`; open the chapter screenshots at 360 px and 1440 px and look at them.
6. If the new content needs a component that does not exist yet (e.g. a new diagram): stop there, say so, and propose adding the task to `memory/PLAN.md`. Never build new interface work inside this command.
7. Write `CHANGELOG.md`: the date, the lesson, which chapters gained or replaced a guide, and anything that needs checking.
8. Commit `content: baiXX chuong-YY`.
9. Update `memory/ACTIVE.md`.
10. Report:
    - which chapters now have a guide, and the new count for the lesson (e.g. 3 / 11);
    - how many flip cards and quiz questions the chapter got;
    - anything suspected of being technically wrong, and spelling mistakes (quote them verbatim, with the reason);
    - anything removed or shortened while sanitizing;
    - any file skipped, and why;
    - the link to the chapter page to look at.
