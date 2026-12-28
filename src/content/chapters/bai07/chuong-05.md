---
status: ai-draft
---
# Chương 05 – Định thời tương đối, build và debug

> Bạn sẽ học: delay_ms không phải timer, build bằng Makefile, và quy trình đọc thanh ghi trên board · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: project → make all, make inspect, nm → ELF ba mức tối ưu

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn build firmware bằng Makefile, biết giới hạn của vòng chờ, và chuẩn bị cho lần đọc thanh ghi trên board.

## Khái niệm cần nắm

- `delay_ms()`: hai vòng `for`, vòng trong `volatile uint32_t loopCount` lặp 8.000 lần. Không phải 500 ms thật; phụ thuộc CPU, compiler, mức tối ưu.
- `volatile` giữ các truy cập; không khóa CPU, không biến code thành timer. Không dùng vòng chờ này làm timeout UART.
- Makefile chỉ biên dịch `src/main.c`, `system_stm32f10x.c`, `stm32f10x_gpio.c`, `stm32f10x_rcc.c`, startup MD và `platform/linker.ld`.
- Output nằm ở `output/gnu/<OPT>/`. ELF có symbol, DWARF; BIN là ảnh byte.
- **Khác giáo trình**: `make check`, `make test`, `make matrix` gọi `tests/audit_vendor.py` nhưng thư mục `tests/` không có trong repo giáo trình, nên ba lệnh này dừng lỗi. Hướng dẫn này dùng `make all` và `make inspect`.
- Đọc thanh ghi ở **hai thời điểm**: trước và sau API. Nếu bit đã là 1 từ trước, lần đọc chưa chứng minh sự thay đổi.
- GDB chỉ chứng minh trạng thái lúc CPU dừng; điện áp và thời gian cần dụng cụ đo.

## Thực hành từng bước

### Bước 1 – Build và xuất file đọc

```bash
cd ~/Github_Project/learning-stm32/Bai_07_GPIO_Thu_Vien_SPL/project
make clean
make OPT=-Og all
make OPT=-Og inspect
arm-none-eabi-nm -n output/gnu/Og/firmware.elf | grep -E " (Reset_Handler|SystemInit|main|GPIO_Init|GPIO_WriteBit)$"
```

### Bước 2 – Thử make check

```bash
make OPT=-Og check 2>&1 | tail -3
```

**Kết quả mong đợi:** lỗi vì thiếu `tests/audit_vendor.py`. Đây là lỗi của repo giáo trình, không phải của bạn.

### Bước 3 – So ba mức tối ưu

```bash
for o in -O0 -Os; do make OPT=$o all 2>&1 | grep -A1 "text" | tail -1; done
make OPT=-O0 inspect >/dev/null 2>&1; make OPT=-Os inspect >/dev/null 2>&1; for o in O0 Og Os; do printf "%s delay_ms: " $o; arm-none-eabi-nm -S output/gnu/$o/firmware.elf | grep -E " delay_ms$" || echo "(inline)"; done
```

Cột thứ hai của `nm -S` là kích thước hàm. Ở `-Os`, compiler gộp `delay_ms` vào `main`.

## Cần mạch – tạm bỏ qua

- `st-info --probe`, sao lưu Flash 64 KiB bằng `st-flash read` vào một thư mục backup, ghi SHA-256.
- `st-flash write output/gnu/Og/firmware.bin 0x08000000`, đọc ngược và so với BIN.
- OpenOCD (Terminal A), `gdb-multiarch output/gnu/Og/firmware.elf` (Terminal B), dừng ở `src/main.c:67` và đọc RCC, GPIOC như chương 03, 04.
- Kết thúc: `disable breakpoints`, `monitor resume`, `disconnect`, `quit`.
- Chưa chạy trên board.

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
    984	      0	      0	    984	    3d8	output/gnu/Og/firmware.elf
```

(trích cuối output `make OPT=-Og all`)

```text
0800010c W Reset_Handler
0800017c T main
080002b0 T SystemInit
08000300 T GPIO_Init
080003b0 T GPIO_WriteBit
```

```text
python3 tests/audit_vendor.py
python3: can't open file '~/Github_Project/learning-stm32/Bai_07_GPIO_Thu_Vien_SPL/project/tests/audit_vendor.py': [Errno 2] No such file or directory
make: *** [Makefile:137: vendor-check] Error 2
```

```text
   1360	      0	      0	   1360	    550	output/gnu/O0/firmware.elf
    884	      0	      0	    884	    374	output/gnu/Os/firmware.elf
O0 delay_ms: 08000152 0000003e t delay_ms
Og delay_ms: 08000152 0000002a t delay_ms
Os delay_ms: (inline)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** delay_ms(500) chờ đúng 500 ms. → **Thực tế:** chỉ là số vòng lặp, chưa hiệu chuẩn.
- **Hiểu sai:** volatile làm vòng chờ chính xác. → **Thực tế:** volatile chỉ giữ truy cập biến.
- **Hiểu sai:** make check lỗi là build hỏng. → **Thực tế:** thiếu thư mục tests/ trong repo; ELF vẫn build được.
- **Hiểu sai:** Đọc một lần là chứng minh API có tác dụng. → **Thực tế:** cần đọc trước và sau.
- **Hiểu sai:** Makefile build mọi module SPL. → **Thực tế:** chỉ GPIO, RCC và system.

## Tự kiểm tra

1. **Vòng trong của delay_ms lặp bao nhiêu lần mỗi đơn vị?** Đáp án: 8.000 lần.
2. **Vì sao make check dừng lỗi?** Đáp án: thiếu tests/audit_vendor.py trong repo giáo trình.
3. **text của bản -Og là bao nhiêu?** Đáp án: 984 byte.
4. **Ở -Os, delay_ms đi đâu?** Đáp án: bị gộp vào main.
5. **Vì sao phải đọc thanh ghi trước và sau API?** Đáp án: để thấy sự thay đổi, không chỉ trạng thái.

## Tóm tắt

- delay_ms là chờ bận.
- make all và inspect chạy được; check, test, matrix thiếu tests/.
- Ba mức tối ưu cho kích thước khác nhau.
- Nạp và đọc thanh ghi cần board.

## Đọc tiếp

Chương 06: bài tập và củng cố.

Dựa trên Bài 07 – Dùng STM32F10x SPL để điều khiển GPIO
