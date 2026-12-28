---
status: ai-draft
---
# Chương 12 – Build và kiểm chứng trên STM32F103 bằng GDB

> Bạn sẽ học: build ma trận tối ưu, tìm dòng breakpoint cuối main và các giá trị GDB cần thấy trên board · Cần biết trước: Chương 11 · Đầu vào → Công cụ → Đầu ra: project → make, gdb-multiarch, nm → firmware, địa chỉ dòng 182, biến kết quả

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mô phỏng chạy trên Cortex-M3 thật trong SRAM. Build và tra địa chỉ trên máy trước, rồi mới nối board.

## Khái niệm cần nắm

- `make clean`, `make matrix`, `make OPT=-Og inspect`. Firmware ở `output/<O0|Og|Os>/`. Ưu tiên -O0 hoặc -Og để step.
- Đây là chương trình mô phỏng trong SRAM, không có điện áp CAN_H, CAN_L.
- Nạp qua ST-Link ghi đè Flash; sao lưu nếu cần.
- Breakpoint cuối đặt ở dòng `nop` của `while (1)`; bản source hiện tại là dòng 182. Số dòng đổi thì tìm lại lệnh nop.
- Biến local `AStep`, `BStep`, `CountB` chỉ xem được khi dừng trong phạm vi của chúng.
- Chỉ đọc dấu vết khi `Finished = 1`.

## Thực hành từng bước

### Bước 1 – Build ma trận và inspect

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
make clean >/dev/null; make matrix 2>&1 | grep -A1 text | grep elf; make OPT=-Og inspect >/dev/null 2>&1; ls output/Og | grep firmware
```

### Bước 2 – Dòng breakpoint cuối main

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
sed -n 180,183p src/main.c; gdb-multiarch -q -nx -batch -ex "info line main.c:182" output/Og/firmware.elf
```

### Bước 3 – Biến kết quả trong RAM

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
arm-none-eabi-nm -n -S output/Og/firmware.elf | grep -E " B (Done|Finished|RpmAtB|SyncStatus|NoSyncStatus|Session|Arbitration)$"
```

**Kết quả mong đợi:** Session chiếm 0x19A8 byte SRAM.

## Cần mạch – tạm bỏ qua

- Chạy `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c 'adapter speed 400'`; trong GDB: `target extended-remote localhost:3333`, `monitor reset halt`, `load`, `compare-sections`, `break main`, `continue`, `tbreak main.c:182`, `continue`.
- Kết quả mong đợi (course): `Finished = Done = 1`, `RpmAtB = 2400`; `Session.Timing.Counters[2]` có `Time_ps = 400000`, `CountA = 2`, `CountB = 0`; `Session.Timing.Bits[0].BSample_ps = 1624000`; CRC 0x71CD; 66 bit-time với 3 stuff bit; ACK Source, Bus, Captured = 1, 0, 0.
- Kết thúc bằng `detach`, `quit`.
- Chưa chạy trên board.

## Ví dụ output thật

```text
   9832	      0	   6664	  16496	   4070	output/O0/firmware.elf
   5948	      0	   6664	  12612	   3144	output/Og/firmware.elf
   5048	      0	   6664	  11712	   2dc0	output/Os/firmware.elf
firmware.bin
firmware.elf
firmware.lst
firmware.map
firmware.symbols
```

```text
    while (1)
    {
        __asm volatile("nop");
    }
Line 182 of "src/main.c" starts at address 0x8000270 <main+72> and ends at 0x8000272 <main+74>.
```

```text
20000000 00000001 B Done
20000001 00000001 B Finished
20000004 00000002 B RpmAtB
2000000a 00000001 B SyncStatus
2000000b 00000001 B NoSyncStatus
2000000c 00000052 B Arbitration
20000060 000019a8 B Session
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đọc biến ở đầu main là đã có kết quả. → **Thực tế:** ở đầu main Finished và Done còn 0.
- **Hiểu sai:** Giữ nguyên số dòng 182 cho mọi phiên bản source. → **Thực tế:** tìm lại dòng nop nếu source đổi.
- **Hiểu sai:** Chương trình phát tín hiệu CAN thật. → **Thực tế:** chỉ mô phỏng trong SRAM.

## Tự kiểm tra

1. **Breakpoint cuối đặt ở đâu?** Đáp án: dòng nop của vòng while (1) cuối main.c (dòng 182 ở bản hiện tại).
2. **Ở đầu main, Finished bằng bao nhiêu?** Đáp án: Finished = 0; mô phỏng chưa chạy.
3. **Nạp firmware qua ST-Link có ảnh hưởng gì?** Đáp án: ghi đè Flash hiện tại; cần sao lưu nếu cần.

## Tóm tắt

- Build và tra địa chỉ trên máy.
- Đợi Finished = 1 rồi mới đọc.
- Đây là mô phỏng, không có bus thật.

## Đọc tiếp

Chương 13 – Những gì source mô phỏng được và chưa mô phỏng

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
