---
status: ai-draft
---
# Chương 05 – Thực hành — Bước 1: Build và phân tích firmware

> Bạn sẽ học: build firmware -Og, tạo các tệp tra cứu, và kiểm tra vector ngắt DMA · Cần biết trước: Chương 03, Chương 04 · Đầu vào → Công cụ → Đầu ra: project → make, nm, objdump → firmware.elf, .bin 3060 byte, .map, .lst, vector DMA1_Channel1

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Debug cần ELF và BIN cùng một lần build. Các tệp tra cứu giúp kiểm tra section, symbol và mã máy trước khi lên chip.

## Khái niệm cần nắm

- `make clean`, `make OPT=-Og all`, `make OPT=-Og inspect`, `make matrix`.
- Output ở `output/gnu/Og/`: firmware.elf, .bin, .map, .lst, .symbols, .sections.
- `matrix` build -O0, -Og, -Os; GDB dùng -Og.
- Build thành công không chứng minh MCU chạy đúng.
- DMA1 Channel 1 là IRQ số 11; vector nằm ở offset 0x40 + 11 × 4 = 0x6C. Giá trị trong bảng là địa chỉ handler với bit 0 = 1 (Thumb).

## Thực hành từng bước

### Bước 1 – Build và tạo tệp tra cứu

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
make clean
make OPT=-Og all
make OPT=-Og inspect
ls output/gnu/Og/
```

### Bước 2 – Build ma trận tối ưu

```bash
make matrix
```

### Bước 3 – Kiểm tra vector ngắt DMA1 Channel 1

```bash
arm-none-eabi-nm output/gnu/Og/firmware.elf | grep DMA1_Channel1_IRQHandler; arm-none-eabi-objdump -s -j .isr_vector --start-address=0x0800006c --stop-address=0x08000070 output/gnu/Og/firmware.elf | tail -1
```

**Kết quả mong đợi:** word ở 0x0800006C (little-endian) bằng địa chỉ handler cộng 1.

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
   3052	      8	     92	   3152	    c50	output/gnu/Og/firmware.elf
inspect OK
firmware.bin
firmware.elf
firmware.lst
firmware.map
firmware.sections
firmware.symbols
3060 byte
```

`make matrix` (dòng size của -O0 và -Os):

```text
   5036	      8	     92	   5136	   1410	output/gnu/O0/firmware.elf
   2600	      8	     92	   2700	    a8c	output/gnu/Os/firmware.elf
```

```text
08000304 T DMA1_Channel1_IRQHandler
 800006c 05030008                             ....
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Build xong là MCU chạy đúng. → **Thực tế:** build chỉ chứng minh mã biên dịch được.
- **Hiểu sai:** Vector chứa đúng địa chỉ handler. → **Thực tế:** bit 0 bằng 1 để báo chế độ Thumb.
- **Hiểu sai:** Debug bằng bản -Os cũng khớp số dòng. → **Thực tế:** bài dùng bản -Og.

## Tự kiểm tra

1. **make matrix build những mức nào?** Đáp án: -O0, -Og và -Os.
2. **Vector của DMA1 Channel 1 nằm ở offset nào?** Đáp án: 0x6C, vì đó là IRQ số 11.
3. **Vì sao ELF và BIN phải cùng một lần build?** Đáp án: để symbol và số dòng GDB khớp với byte đã nạp.

## Tóm tắt

- Build -Og, có .map, .lst, .symbols.
- Kiểm tra vector ngắt trong ELF.
- Build không phải bằng chứng chạy thật.

## Đọc tiếp

Chương 06 – Thực hành — Bước 2: Admission, backup, Flash và readback.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
