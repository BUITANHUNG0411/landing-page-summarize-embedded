# Procedure: draft a lesson's chapters (`/generate-lesson XX`)

Use this to have the agent write AI drafts (`status: ai-draft`) of every
chapter of one lesson, from the course material, with output it really ran.
The argument is the two-digit lesson number, e.g. `/generate-lesson 03`.
**One lesson per session.** The order is in `memory/PLAN.md`, "Generate lessons".

Below, `COURSE` is `~/Github_Project/learning-stm32`, `LESSON_DIR` is the
lesson's folder `COURSE/Bai_XX_<name>/`, and `SCRATCH` is `~/stm32-scratch/BaiXX/`.

## 1. Before anything else: the course repo must be clean

1. Run `git -C ~/Github_Project/learning-stm32 status --porcelain`.
2. It must print nothing. If it prints anything: **stop**, show me the output,
   and do nothing else. Never restore, stash, reset or clean it yourself.
3. If `$ARGUMENTS` is not a lesson number 01–24, ask for it and stop.
4. If this repo has uncommitted changes, tell me and ask before going on, so
   the final commit holds only this lesson.

## 2. Read (read only)

- `AGENTS.md`, `docs/05-CONTENT.md` (sections 3, 6, 7), and
  `docs/workflows/update-lesson.md`.
- The template: `src/content/chapters/bai02/chuong-01.md` and `chuong-02.md`.
- `src/content/syllabus.json`: the chapter numbers and names of lesson `XX`.
  Each chapter is a `## N.` section of `LESSON_DIR/BAI_XX_*.md`. Extension
  parts and appendices ("Phần mở rộng", "Phụ lục") are not chapters: use them
  only as a source for the chapter they belong to.
- `LESSON_DIR`: the lesson file, `project/`, `assets/`.
- Never write, build, or run `make` inside `COURSE`. Every command that
  creates a file runs in `SCRATCH`.

## 3. Copy the project to the scratch folder

```sh
rm -rf ~/stm32-scratch/BaiXX
mkdir -p ~/stm32-scratch/BaiXX
cp -a ~/Github_Project/learning-stm32/Bai_XX_<name>/project ~/stm32-scratch/BaiXX/
```

If the lesson has no `project/`, say so; only reading commands can run then.
Keep a run log, `SCRATCH/run.log`: every command, its full output and its
exit status. Every "real output" in a chapter comes from this log.

## 4. Classify every chapter, and skip the studied ones

- If `src/content/chapters/baiXX/chuong-YY.md` exists with `status: studied`,
  **skip that chapter: never overwrite it**. An `ai-draft` chapter is replaced.
- Classify each remaining chapter:
  - **terminal**: everything runs on this machine;
  - **nửa** (half): some steps need the board (flashing, ST-Link, a pin, a
    probe, a transceiver);
  - **mạch** (board): the chapter is about work on the board.
- Write the list into `SCRATCH/plan.txt` before running anything.

## 5. Run the terminal commands for real

- Run the chapter's commands in `SCRATCH` with the toolchain on this
  machine: the build by hand or with `make`, `arm-none-eabi-nm`, `objdump`,
  `readelf`, `size`, `xxd`, reading the `.map`, host tests if the lesson has
  them. Record `arm-none-eabi-gcc --version` and `arm-none-eabi-ld --version`
  for the environment line.
- **GDB through QEMU (lessons 02–05).** Check `command -v qemu-system-arm`.
  If it is missing, propose `sudo dnf install qemu-system-arm` once (I type
  my own password); if I decline, the GDB parts become "Kết quả mong đợi".
  The debugger on this machine is `gdb-multiarch` (there is no
  `arm-none-eabi-gdb`). Run QEMU in the background, then GDB in batch mode,
  then stop QEMU:

  ```sh
  qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
    -kernel <elf> -S -gdb tcp::3333 &
  QEMU_PID=$!
  gdb-multiarch -batch -ex "target remote :3333" -ex "<command>" ... <elf>
  kill $QEMU_PID
  ```

  QEMU emulates an STM32F405 (Cortex-M4), not the STM32F103. Use it only for
  core things (registers, stack, symbols, memory contents). Anything that
  touches a peripheral (RCC, GPIO, timers, buses) is not shown from QEMU.
  Every chapter that shows QEMU output says, in one sentence: "Output này
  chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103
  thật; giá trị có thể khác trên board."
- A command that fails: keep its error in the log, do not guess a fix that
  changes the course's command, and list it in the report.

## 6. Write `BaiXX_ChapYY_Huong_dan.md` for each chapter

Write each file into `inbox/`. Follow the two Bài 02 files exactly:

1. Frontmatter `---` / `status: ai-draft` / `---`.
2. `# Chương YY – <name from syllabus.json>`.
3. The `> Bạn sẽ học: … · Cần biết trước: … · Đầu vào → Công cụ → Đầu ra: …`
   line, then `Môi trường: Linux`, then the `Output thực tế:` line with the
   versions recorded in step 5.
4. The sections, in this order: `## Vì sao cần bước này`,
   `## Khái niệm cần nắm`, `## Thực hành từng bước` (with `### Bước N – …`),
   `## Ví dụ output thật`, `## Lỗi hiểu thường gặp`, `## Tự kiểm tra`,
   `## Tóm tắt`, `## Đọc tiếp`, then the line `Dựa trên Bài XX – <lesson title>`.
5. The lifted lines keep the exact Bài 02 shape, or the site shows them as
   plain text:
   - `- **Hiểu sai:** … → **Thực tế:** …`
   - `1. **<question>?** Đáp án: …`

Writing rules:

- Outside `## Tự kiểm tra`, use `-` bullets, never numbered lists, and only
  `bash` or `text` code fences (no `gdb`): numbered lists and unknown fence
  labels make `npm run verbatim` fail. A quiz answer must not be a bare
  number (`Đáp án: 8.` renders as an empty list item): write `Đáp án: bằng 8.`
- Linux only. Short sentences. Rewrite in our own words so it is easy to
  learn; never copy long passages of the course.
- Paths in commands are always the course path on my machine:
  `~/Github_Project/learning-stm32/Bai_XX_<name>/project`.
- Real output: only output from this run's log, at most 40 lines under
  `## Ví dụ output thật`. Replace `/home/<user>` with `~`, and the scratch
  path `~/stm32-scratch/BaiXX/project` with the course path above (say so in
  the report). Remove machine names and usernames. Never edit a line in any
  other way; to shorten, show a contiguous excerpt and say which part it is.
- Output inside a step is either from the log or labelled
  `**Kết quả mong đợi:**`. Anything that could not be run is
  "Kết quả mong đợi", never presented as real.
- Steps that need the board go into `## Cần mạch – tạm bỏ qua` (after
  `## Thực hành từng bước`): a short list of the steps left out.
- A **mạch** chapter holds only: the heading block, `## Khái niệm cần nắm`,
  `## Cần mạch – tạm bỏ qua`, `## Tự kiểm tra`, and the `Dựa trên` line.
- Not sure about a technical detail: leave it out and put it in the report.
  Never guess.

## 7. Put the files on the site

1. Follow `docs/workflows/update-lesson.md` step 3 for every file, with two
   differences: the frontmatter is already `ai-draft` (keep it), and a
   chapter whose site file is `studied` is never replaced.
2. Run `npm run qa`. On an error, fix the data, never the schema, a
   component or the test.
3. Open the chapter screenshots at 360 px and 1440 px and look at them.
4. Write one `CHANGELOG.md` entry for the lesson.
5. **Run the check from section 1 again.** It must still print nothing. If
   it prints anything: stop, do not commit, and tell me.
6. Commit `content: baiXX ai-draft`. Push only when I write "push".
7. Tick the lesson in `memory/PLAN.md` and update `memory/ACTIVE.md`.

## 8. Report

- How many chapters of each kind (terminal, nửa, mạch), and which were
  skipped because they are `studied`.
- Which commands failed and why (the error line from the log).
- Anything I should check: doubtful details, paths that were rewritten,
  steps written as "Kết quả mong đợi".
- The link to each chapter page, e.g. http://localhost:4321/bai/baiXX/chuong-YY.
