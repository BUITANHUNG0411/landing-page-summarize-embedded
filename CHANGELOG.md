# CHANGELOG – Lesson content update log

The agent writes an entry after every `/update-lesson`, newest at the top.

<!-- Template:
## 2026-12-25 – Bài 02
- Done: 1.1, 1.2, 1.3, 1.4, 1.5. In progress: 2.1.
- Added: 12 takeaway cards, 7 misconception cards, 5 real outputs, 10 quiz questions.
- Needs review: (quote any statement suspected of being technically wrong)
-->

## 2026-12-26 – Bài 02
- Guide written: 2.1 "Chuẩn bị Terminal và thư mục", 2.2 "Đọc source trước khi build". Added as not yet written: 2.3 "Kiểm chứng header và macro sau preprocess" (name taken from the "Đọc tiếp" line of 2.2). Lesson now 2 of 3 chapters.
- Added: 32 concepts (13 + 19), 17 steps (8 + 9), 5 outputs (4 real, 1 illustrative), 15 common mistakes (7 + 8), 10 self-check questions (5 + 5), 10 summary lines.
- Sanitized: the course directory path in 2.1 was cut down to `Bai_02_C_To_ELF/project`, and the `pwd` output to `…/Bai_02_C_To_ELF/project`.
- Written by the agent, not in the guide: the wrong options of the self-check questions (the guide gives only the answer) and the short question heading on each mistake card.
- Not shown as such: the C code excerpts, tables and ASCII diagrams of the guide. Their content is in the step text, because no component renders a code excerpt yet.
- Needs review: nothing found technically wrong. One line was tightened: "DataOk khác 1 thì không cần đọc BssOk" became "BssOk không được đọc", since short-circuit evaluation means it is not read at all.
