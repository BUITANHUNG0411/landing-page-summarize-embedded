# Procedure: update lesson content (`/update-lesson`)

Use this when I have just dropped a progress `.md` file into `inbox/`.

1. Read `AGENTS.md`, `docs/05-CONTENT.md`, and sections 1 and 3 of `docs/06-QA.md`.
2. List the `.md` files in `inbox/` (excluding `inbox/processed/`). If there are none, say so and stop. If there are several, process them one at a time in chronological order.
3. For each file:
   1. Read the whole file. Identify the lesson (its number). If unsure, ask me.
   2. Read `src/content/lessons/baiXX.json` (create it from the schema if absent) and `src/content/course.json`.
   3. Extract per section: status, `remember`, `misconceptions`, `outputs`, `review`, following the status mapping and merge rules in `docs/05-CONTENT.md`.
   4. Sanitize per section 6 of `docs/05-CONTENT.md`.
   5. Review for technical accuracy per section 7. Note anything doubtful and leave it out.
   6. Where the material supports it: add quiz questions for the sections that have just become `done` (2–5 per section, each with an explanation), based on the very things I used to get wrong.
   7. Update `course.json`: `status`, `progress`, `current`, `updated`.
   8. Move the file into `inbox/processed/` with the correct name.
4. Run `npm run check` and `npm run build`. On a schema error, fix the data — **never** the schema or a component.
5. Open the lesson page (preview) and run the checks in section 3 of `docs/06-QA.md`; screenshot the lesson page at 360 px and 1440 px.
6. If the new content needs a component that does not exist yet (e.g. a new diagram): stop here, tell me, and propose adding the task to `memory/PLAN.md`. Never build new interface work inside this command.
7. Write `CHANGELOG.md`: the date, the lesson, which sections changed status, how many cards were added, and anything I need to review.
8. Commit `content: baiXX ...`.
9. Update `memory/ACTIVE.md`.
10. Report to me:
    - which sections moved to done / in progress;
    - how many takeaway cards, misconception cards, outputs and quiz questions were added;
    - anything suspected of being technically wrong (quote it verbatim, with the reason);
    - anything unclear in the file;
    - the link to the page to look at.
