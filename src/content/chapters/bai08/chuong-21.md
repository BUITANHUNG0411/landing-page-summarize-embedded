---
status: ai-draft
---
# Chương 21 – Debug bằng Terminal A và Terminal B

> Bạn sẽ học: chạy OpenOCD và GDB ở hai terminal, đọc RCC qua bốn checkpoint · Cần biết trước: Chương 15–20 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (kiểm tra dòng trên máy), OpenOCD (cần board) → bảng thanh ghi bốn mốc

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phép tính chỉ là lý thuyết. GDB đọc thanh ghi thật để xác nhận từng giai đoạn clock.

## Khái niệm cần nắm

- Terminal A chạy OpenOCD (debug server, cổng 3333). Terminal B chạy GDB và kết nối tới đó.
- `thbreak`: breakpoint phần cứng, tự xóa sau lần dừng đầu; không sửa byte Flash.
- `monitor reset halt`: reset và dừng CPU. Startup sẽ khởi tạo lại .data, .bss khi chạy tiếp.
- `p` đọc biến qua symbol; `x/wx` đọc một word hex ở địa chỉ thanh ghi.
- Dừng ở dòng gán `ClockStage` thì dòng đó chưa chạy; `next` trước rồi mới đọc biến.
- `next` đi qua cả lời gọi hàm. Ở mức tối ưu khác, kiểm tra vị trí bằng `list`, `info line`, `disassemble`.
- ODR13 cho biết mức output được yêu cầu, không tự chứng minh LED vật lý sáng.

| Mốc | Dòng | RCC_CR | RCC_CFGR | FLASH_ACR | SYSCLK/HCLK/PCLK1/PCLK2/ADC (MHz) |
|---|---|---|---|---|---|
| Startup | 88 | 0x03039F83 | 0x001D040A | 0x32 | 72/72/36/72/36 |
| HSI | 169 | 0x00009F83 | 0x001D0000 | 0x30 | 8/8/8/8/4 |
| PLL | 241 | 0x03039F83 | 0x001D840A | 0x32 | 72/72/36/72/12 |
| Chia bus | 255 | 0x03039F83 | 0x001DA48A | 0x32 | 72/36/18/18/3 |

Các giá trị trong bảng lấy từ giáo trình (đọc trên board mẫu), không đo trên máy này.

## Thực hành từng bước

### Bước 1 – Xác nhận dòng checkpoint có mã máy trong bản -Og

GDB đọc ELF, không cần board.

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
gdb-multiarch -q -nx -batch -ex "info line src/main.c:88" -ex "info line src/main.c:169" -ex "info line src/main.c:241" -ex "info line src/main.c:255" -ex "info line src/main.c:263" -ex "info line src/main.c:265" output/gnu/Og/firmware.elf
```

### Bước 2 – Xem nội dung các dòng đó

```bash
for n in 88 169 241 255 263 265; do printf "%3d: " $n; sed -n "$n"p src/main.c | sed "s/^ *//"; done
```

## Cần mạch – tạm bỏ qua

- Terminal A: `openocd -f interface/stlink.cfg -c "transport select hla_swd" -f target/stm32f1x.cfg -c "adapter speed 100" -c "reset_config none" -c "bindto 127.0.0.1"`. Chờ dòng `Listening on port 3333 for gdb connections`.
- Gặp `UNEXPECTED idcode` với ID `0x2ba01477`: xác minh chip bằng st-info rồi thêm `-c "set CPUTAPID 0x2ba01477"` trước `-f target/stm32f1x.cfg`. Không áp cho mọi board.
- Terminal B: `gdb-multiarch output/gnu/Og/firmware.elf`, rồi `set pagination off`, `target extended-remote localhost:3333`, `monitor reset halt`, `info registers pc sp`.
- Bốn checkpoint: `thbreak src/main.c:88`, `:169`, `:241`, `:255`, mỗi lần `continue` rồi đọc struct, `SystemCoreClock`, `x/wx 0x40021000`, `x/wx 0x40021004`, `x/wx 0x40022000`, `p ClockError`.
- Kiểm chứng LED: dừng ở dòng 263, `next`, `p/x (*(unsigned int *)0x4001100c) & 0x2000`; rồi `thbreak src/main.c:265`, `continue`, `next`, đọc lại. **Kết quả mong đợi:** 0x0 rồi 0x2000.
- Kết thúc: `monitor reset run`, `disconnect`, `quit`; Ctrl+C ở Terminal A.
- Phục hồi firmware cũ: `st-flash write backup/before.bin 0x08000000`, đọc lại và `cmp` toàn bộ 64 KiB.
- Chưa chạy trên board.

## Ví dụ output thật

```text
Line 88 of "src/main.c" starts at address 0x800019e <main+14> and ends at 0x80001a4 <main+20>.
Line 169 of "src/main.c" starts at address 0x8000278 <main+232> and ends at 0x800027e <main+238>.
Line 241 of "src/main.c" starts at address 0x8000318 <main+392> and ends at 0x800031e <main+398>.
Line 255 of "src/main.c" starts at address 0x800033e <main+430> and ends at 0x8000342 <main+434>.
Line 263 of "src/main.c" starts at address 0x8000342 <main+434> and ends at 0x800034e <main+446>.
Line 265 of "src/main.c" starts at address 0x8000352 <main+450> and ends at 0x800035c <main+460>.
```

```text
 88: ClockStage = CLOCK_STAGE_STARTUP;
169: ClockStage = CLOCK_STAGE_HSI;
241: ClockStage = CLOCK_STAGE_PLL;
255: ClockStage = CLOCK_STAGE_DIVIDED;
263: GPIO_ResetBits(GPIOC, GPIO_Pin_13);
265: GPIO_SetBits(GPIOC, GPIO_Pin_13);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Dừng ở dòng gán ClockStage là biến đã đổi. → **Thực tế:** dòng chưa chạy; `next` trước khi đọc.
- **Hiểu sai:** ODR13 = 0 chứng minh LED đã sáng. → **Thực tế:** ODR chỉ là mức output được yêu cầu.
- **Hiểu sai:** Dùng `load` để nạp lại trong GDB. → **Thực tế:** BIN đã được nạp và đọc lại ở Chương 20.
- **Hiểu sai:** Dùng st-flash khi OpenOCD còn chạy. → **Thực tế:** OpenOCD đang giữ ST-Link; đóng nó trước.

## Tự kiểm tra

1. **thbreak khác break thế nào?** Đáp án: thbreak là breakpoint phần cứng, tự xóa sau lần dừng đầu.
2. **Ở mốc Chia bus, CFGR bằng bao nhiêu?** Đáp án: 0x001DA48A theo giáo trình.
3. **Sau `next` ở dòng 263, bit ODR13 bằng bao nhiêu?** Đáp án: 0x0, PC13 mức thấp, LED active-low sáng.

## Tóm tắt

- Hai terminal: OpenOCD và GDB.
- Bốn checkpoint ứng với bốn cấu hình clock.
- Kiểm tra dòng breakpoint trên ELF trước khi lên board.

## Đọc tiếp

Chương 22 – Xử lý lỗi.

Dựa trên Bài 08 – RCC và Clock Tree
