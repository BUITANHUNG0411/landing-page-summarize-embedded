# CHANGELOG – Lesson content update log

The agent writes an entry after every `/update-lesson`, newest at the top.

<!-- Template:
## 2026-12-27 – Bài 02
- Guide written: Chương 03 "…" (new) / Chương 01 (replaced by a new version). Lesson now 3 / 11.
- Interactive parts: 6 flip cards, 5 quiz questions.
- Sanitized: (what was removed or shortened, or "nothing")
- Needs review: (quote any sentence suspected of being technically wrong, and spelling mistakes)
-->

## 2026-12-28 – Bài 01, AI drafts (`/generate-lesson 01`)
- Bai 01 (ST-Link, SWD) ai-draft: 8 chapters. It is a board lesson, so the machine part covers: openocd and gdb-multiarch found, with versions; the stlink.cfg and stm32f1x.cfg scripts exist; and the real errors without a probe (OpenOCD 'Error: open failed', GDB 'Connection refused', nothing on port 3333). It also decodes the course's example values (CPUID, IDCODE, Flash size, UID, xPSR, vector, RCC/CRH/BSRR masks). Chapters 03 and 04 have 'needs a board' parts. The chapter 08 quiz is the course's 10 questions, verbatim. This OpenOCD dev snapshot auto-selects 'swd (dapdirect)' where the course says hla_swd.

## 2026-12-28 – Bài 24, AI drafts (`/generate-lesson 24`)
- Bai 24 (two-ECU CAN lamp project) ai-draft: 10 chapters. The starter kit stops at #error on purpose in body_ecu/main.c:47 and cluster_ecu/main.c:35. The code was not changed; chapter 08 shows the error and says so. All 7 modules compile on their own (exit 0); CanProtocol, BodyControl and ClusterControl have 0 bytes of text because their bodies are unimplemented. Checked on the machine: the Config values (read with gdb from the .o files), bit timing 500 kbit/s with an 83.3% sample point, the 5 payloads, a bus load of 8710 bit/s (1.74%), filter IDs, hysteresis, uint32 elapsed time across wraparound, debounce and the MMIO addresses. Spec: 47 requirements, 48 tests all NOT_RUN, 47 trace links. Chapters 03, 08 and 09 have 'needs a board' parts.

## 2026-12-28 – Bài 12, AI drafts (`/generate-lesson 12`)
- Bai 12 (Software UART) ai-draft: 7 chapters. make OPT=-Og all, make matrix and make dual-build all exit 0. Checked on the machine: bit times, the frame bits and parity of 0x03/0x55/7E1, PSC 0 with ARR 3749/1874 at a 72 MHz timer clock, the TX edge times for 0x03, the 1.5-stop sample points, the FIFO's 15 usable slots, the MMIO addresses, the TIM2/TIM3/EXTI15_10 vectors and the post-Init breakpoint lines (ecu_a 45, ecu_b 59). Chapter 06 has a 'needs a board' part; the course itself says the two-board run was never accepted. The host test suite the course mentions is not in the project (the course says so).

## 2026-12-28 – Bài 09, AI drafts (`/generate-lesson 09`)
- Bai 09 (EXTI, NVIC, SysTick) ai-draft: 5 chapters. Both projects build (Og, plus the O0/Os matrix). The EXTI0 and SysTick vectors (0x08000155 = handler + 1), the breakpoint lines 124 (P01) and 85/122/138 (P02), the CRL/EXTICR/IPR values, the NVIC_Init priority 0x80, the LOAD table and the unsigned wrap difference of 500 were checked on the machine. Course difference: the P01 BIN is 1456 bytes against the course's 1448 (GCC 12.2.1); P02 is 1280, the same. Chapters 01, 03, 04 and 05 have 'needs a board' parts (flash, GDB, restore).

## 2026-12-28 – Bài 20, AI drafts (`/generate-lesson 20`)
- Bai 20 (Classical CAN and bxCAN with SPL) ai-draft: 6 chapters, one per part A-F of the guide. make all-matrix builds 75/75 ELF. Recomputed on the machine and matching the course: CRC15 and stuff bits of the four frames (0x71CD/3, 0x786D/4, 0x4490/4, 0x1F85/6), BRP 9, sample point 87.5%, BTR 0x011C0008 and 0x411C0008, filter FR1/FR2 for examples 03/04/08, bus load 6.936%, the t=0 schedule, the stale table, the retry, TEC, ABOM and overload timings, and the IRQ 19/20 vectors. Chapters 01, 03 and 06 have 'needs a board' parts (GDB register reads, loopback results).

## 2026-12-28 – Bài 19, AI drafts (`/generate-lesson 19`)
- Bai 19 (CAN theory) ai-draft: 13 chapters. The matrix and inspect targets build. CRC15 0x71CD, the 7-step CRC trace, the stuff bits at 10/16/27, the 66 bit-time total, the arbitration bitmask trace, the RPM encoding, the timing drift, the bxCAN 500 kbit/s and 77.8% sample point and the line-182 breakpoint were recomputed or checked on the machine; all match the course. Chapter 12 (GDB on the board) has a 'needs a board' part.

## 2026-12-28 – Bài 18, AI drafts (`/generate-lesson 18`)
- Bai 18 (LIN library) ai-draft: 14 chapters. All eight example firmware build (make all-examples), and matrix and inspect were run as well. Every PID and checksum in the four examples, the 0xFF88 signal packing, the 19,200 bit/s timing table, the DWT tick counts, BRR 0x0EA6 and CR2 0x4060, the 31-slot FIFO and the USART1 vector were checked on the machine. Chapters 02 (transceiver wiring) and 12 (GDB on the board) have a 'needs a board' part.

## 2026-12-28 – Bài 16, AI drafts (`/generate-lesson 16`)
- Bai 16 (internal Flash) ai-draft: 7 chapters. The build, inspect and matrix targets were run; text is 1060 bytes and the BIN 1068 bytes, against the course's 1064 and 1072. FlashRecord_Decode sits at 0x080002BC (the course gives 0x080002C0); the final loop is at 0x08000170, the same as the course. The little-endian bytes, the XOR checksum, the range checks and the enums were checked on the machine. Chapter 06 (GDB on the board) has a 'needs a board' part.

## 2026-12-28 – Bài 15, AI drafts (`/generate-lesson 15`)
- Bai 15 (I2C hardware) ai-draft: 11 chapters. Master and Slave build with make EXAMPLE=... and make matrix. Address bytes 0xA0/0xA1, CCR 180 and TRISE 37 (from the SPL formula with PCLK1 36 MHz), the Tx/Expected/payload arrays, every result code and the RAM variables were checked on the machine. The guide has no board steps, so all chapters are terminal.

## 2026-12-28 – Bài 14, AI drafts (`/generate-lesson 14`)
- Bai 14 (SPI) ai-draft: 11 chapters. All four firmware (SPI_Hardware and SPI_Software, Master and Slave) build with make EXAMPLE=... and make matrix. Bit order, the four modes, the 0x96/0x3C exchange table, SCK for every prescaler, the init order and all enums/result codes were checked on the machine. The guide has no board steps, so all chapters are terminal.

## 2026-12-28 – Bài 13, AI drafts (`/generate-lesson 13`)
- Bai 13 (USART hardware) ai-draft: 4 chapters. project01 and project02 build cleanly with make and make matrix (P01 Og text 2156, P02 Og text 2716). Bit order, bit/frame times, BRR 0x0271, ring layout (72 bytes, 63 usable), full condition, DMB in the code, the 7-byte packet in .data and the IRQ37/IRQ14 vectors were checked on the machine. The guide has no board steps, so all four chapters are terminal.

## 2026-12-28 – Bài 11, AI drafts (`/generate-lesson 11`)
- Bai 11 (ADC + DMA) ai-draft: 14 chapters. make all/inspect/matrix build cleanly (Og text 3052, BIN 3060 bytes; O0 5036, Os 2600). LSB, conversion time, ADC divider choice, register addresses, buffer layout, enum values and the DMA1_Channel1 vector checked on the machine. Board GDB values and the course's sample run (codes near 1950) are quoted as expected values; flashing, GDB on chip and voltage measurement need a board.

## 2026-12-28 – Bài 10, AI drafts (`/generate-lesson 10`)
- Bai 10 (TIM2 PWM) ai-draft: 5 chapters. make all/inspect/matrix build cleanly (Og text 2100, BIN 2108 bytes as in the course; O0 3272, Os 1808). PSC/ARR/CCR1 arithmetic, TIM2 register addresses, SPL mode codes and the GDB checkpoint line 241 checked on the machine; the course's board register readings and DWT table are quoted as expected values. Flashing, GDB on chip and PA0 measurements need a board.

## 2026-12-28 – Bài 08, AI drafts (`/generate-lesson 08`)
- Bai 08 (RCC and Clock Tree) ai-draft: 22 chapters. make, make inspect and make matrix build cleanly (Og text 2088, O0 3280, Os 1856; BIN 2092 bytes vs 2096 in the course). Every SPL mask, flag code, bit-band address and base address was looked up or computed on the machine; the course's board readings of RCC_CR, RCC_CFGR and FLASH_ACR are quoted as expected values and decoded with shell arithmetic; all GDB breakpoint lines (88, 169, 213, 228, 241, 250, 251, 253, 255, 263, 265) checked on the ELF with gdb-multiarch. Flashing and register reads need a board.

## 2026-12-28 – Bài 07, AI drafts (`/generate-lesson 07`)
- Bai 07 (GPIO with SPL) ai-draft: 6 chapters. Course bug: make check / test / matrix call tests/audit_vendor.py but tests/ is not in the course repo, so they stop with an error; the guide uses plain make all / inspect instead (no test scripts written). -Og text 984, -O0 1360, -Os 884; startup bl SystemInit/bl main, SPL masks, BSRR/BRR stores and exercise answers checked on the machine; register reads need a board.

## 2026-12-28 – Bài 06, AI drafts (`/generate-lesson 06`)
- Bai 06 (GPIO API) ai-draft: 12 chapters. The course link command fails with binutils 2.45 (Startup_ labels lack .type, same as Bai 04); the guide patches a copy in build/. text 1332 (course 1324 with GCC 10.3.1); BSRR stores at 0x080003FA/0x08000408 (course 0x080003F2/0x08000400). Register arithmetic and the static-assert exercise checked on the machine; all direct register writes and GDB steps need a board.

## 2026-12-28 – Bài 23, AI drafts (`/generate-lesson 23`)
- Bai 23 (FlexRay software) ai-draft: 12 chapters. all-matrix builds 15 ELF with 0 warnings. Header packing, CRC-11/CRC-24, corrupted-byte CRCs, packed bitstream (128 bit, Bits[0]=0x06), dynamic start 210, PSC 71/ARR 99 and the TIM2 vector entry checked on the machine. Reading the example variables in GDB needs a board and is listed as expected values.

## 2026-12-28 – Bài 22, AI drafts (`/generate-lesson 22`)
- Bai 22 (FlexRay theory) ai-draft: 12 chapters. Schedule, dynamic-segment, ppm drift, header bytes, CRC-11 0x195 and CRC-24 (51D1DE, 378BDB, test vectors 7979BD, 1F23B8) all recomputed in shell and match the course. make matrix builds O0/Og/Os; the GDB read-out needs a board and is listed as expected values.

## 2026-12-28 – Bài 21, AI drafts (`/generate-lesson 21`)
- Bai 21 (CAN FD software) ai-draft: 7 chapters. prepare_vendor.sh was run in a scratch copy that also holds the Bai 12 platform folder (the script copies from ../../Bai_12_UART_Software). make all-matrix built 36/36 firmware with no warnings. Timing, DLC, SBC and Gray-code numbers were re-checked in shell; the CRC-21 value 0x08AAF8 and the 19 stuff-bit positions are quoted from the course, not recomputed.

## 2026-12-28 – Bài 17, AI drafts (`/generate-lesson 17`)
- Bai 17 (LIN theory) ai-draft: 8 chapters. Every number (PID 0x92, DATA 88 FF 53, checksums 0x24 and 0x91, 52.083 us, 1.771 ms, 3.854 ms) re-checked with shell arithmetic. make matrix builds O0/Og/Os. The GDB variable read-out needs a board, so chapter 08 lists the course's expected values under Cần mạch.

## 2026-12-28 – Bài 05, AI drafts (`/generate-lesson 05`)
- Bai 05 (GDB Fault) ai-draft: 12 chapters. Normal, HardFault and UsageFault experiments run on QEMU; every flag matches the course (Type/Active 3 and 6, CFSR 0x10000, HFSR FORCED only in Mode 1, Count 5, sizeof 1/1/64). Build differs: text 784 instead of 780, UDF at 0x08000270 instead of 0x0800026C.

## 2026-12-28 – Bài 04, AI drafts (`/generate-lesson 04`)
- Bai 04 (Startup) ai-draft: 12 chapters. The course link command fails with binutils 2.45 (Unknown destination type for the global NOTYPE labels Startup_*); the guide patches a copy in build/ by adding .type ... %function. All addresses match the course (Reset_Handler 0x08000154, 416/4/16, BIN 420). GDB steps on QEMU.

## 2026-12-28 – Bài 03, AI drafts (`/generate-lesson 03`)
- Guide written: Chương 01–12 (new), all `ai-draft`. Lesson now 12 / 12.
- Kinds: terminal 01–05, 10; half 06–09, 11, 12 (GDB on QEMU netduinoplus2; OpenOCD, load and board checks under "Cần mạch – tạm bỏ qua"); none board-only.
- Every figure matched the course on this toolchain: text/data/bss 504/4/16, BIN 508, SumRecursive 0x080000ec, frame 32 byte, SP 0x20004ff8 → 0x20004f78 (136 byte), returns 7/15/24/34, exercise 19 and 24, `.su` 32/32/8.
- Differences: the course runs GDB in one session from 6.3 to 9.2; the drafts use one GDB command file per chapter, each started from reset.
- Needs review: Chương 03 reads the ELF built in Chương 04 (it says so).

## 2026-12-28 – Bài 02, AI drafts (`/generate-lesson 02`)
- Guide written: Chương 03–11 (new), all `status: ai-draft` ("Chưa kiểm duyệt"). Chương 01–02 stay `studied`, untouched. Lesson now 11 / 11.
- Written by the agent from the course file, with output really run in `~/stm32-scratch/Bai02/` (Fedora, GCC 15.2.0, binutils 2.45; Chương 09 also QEMU 11.1.4 netduinoplus2 and gdb-multiarch 18.1).
- Kinds: terminal 03–08 and 11; half 09 and 10 (board steps listed under "Cần mạch – tạm bỏ qua"); none board-only.
- Interactive parts: 6/6/6/7/7/6/6/6/6 flip cards (Chương 03–11), 5 quiz questions each, 7 in Chương 11.
- Paths: the scratch path in linker error output (Chương 10) was rewritten to the course path; `/home/<user>` became `~`.
- Needs review: see the report of that day (QEMU is an STM32F405, not the F103; GCC deleted an old `.i` when a preprocess failed).

## 2026-12-26 – Bài 02, re-imported word for word
- Chapters are now shown word for word from the guide files: `src/content/chapters/bai02/chuong-01.md` and `chuong-02.md` are byte-for-byte copies of `Bai02_Chap01_Huong_dan.md` and `Bai02_Chap02_Huong_dan.md` (nothing needed sanitizing; the `cd ~/Github_Project/…` command was kept as written, by decision).
- Chapters are numbered as the course numbers them: Bài 02 has Chương 01–11 (from `syllabus.json`), so the lesson now reads 2 / 11. The former "2.3" entry named after the "Đọc tiếp" line is gone.
- Interactive parts: Chương 01 has 7 flip cards and 5 quiz questions; Chương 02 has 8 flip cards and 5 quiz questions.
- Removed: everything the agent had written itself in the previous import (rewritten prose, the wrong quiz options, the question heading on each mistake card, the tightened short-circuit line).
- Needs review: nothing found technically wrong, no spelling mistakes found. One loose wording you may want to tighten in your own file: Chương 02, Bước 4: "&& có short-circuit: DataOk khác 1 thì không cần đọc BssOk." — with short-circuit evaluation BssOk is not read at all, not just "not needed".

## 2026-12-26 – Bài 02
- Guide written: 2.1 "Chuẩn bị Terminal và thư mục", 2.2 "Đọc source trước khi build". Added as not yet written: 2.3 "Kiểm chứng header và macro sau preprocess" (name taken from the "Đọc tiếp" line of 2.2). Lesson now 2 of 3 chapters.
- Added: 32 concepts (13 + 19), 17 steps (8 + 9), 5 outputs (4 real, 1 illustrative), 15 common mistakes (7 + 8), 10 self-check questions (5 + 5), 10 summary lines.
- Sanitized: the course directory path in 2.1 was cut down to `Bai_02_C_To_ELF/project`, and the `pwd` output to `…/Bai_02_C_To_ELF/project`.
- Written by the agent, not in the guide: the wrong options of the self-check questions (the guide gives only the answer) and the short question heading on each mistake card.
- Not shown as such: the C code excerpts, tables and ASCII diagrams of the guide. Their content is in the step text, because no component renders a code excerpt yet.
- Needs review: nothing found technically wrong. One line was tightened: "DataOk khác 1 thì không cần đọc BssOk" became "BssOk không được đọc", since short-circuit evaluation means it is not read at all.
