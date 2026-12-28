---
status: ai-draft
---
# Chương 06 – Terminal A — build thủ công và đọc ELF

> Bạn sẽ học: build firmware và xác nhận lệnh UDF gây lỗi trong ELF · Cần biết trước: chương 03 và 05 · Đầu vào → Công cụ → Đầu ra: main.c, startup, linker script → gcc, objcopy, objdump → firmware.elf và lệnh udf

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi dự đoán của bài dựa trên một lệnh UDF trong Fault_Test. Bạn phải thấy lệnh đó trong ELF trước khi chạy thí nghiệm.

## Khái niệm cần nắm

- `-fno-builtin` hạn chế compiler tự nhận diện hàm thư viện. Nó không tắt `__builtin_trap` được gọi rõ ràng.
- `-ffunction-sections -fdata-sections` cùng `--gc-sections`: tách từng hàm, biến rồi bỏ phần không dùng.
- `-nostdlib`: không link startup và libc của toolchain.
- **ELF** cho GDB, **BIN** là byte ảnh nạp, **LST** để đọc lệnh xen source.
- `udf #255`: opcode 0xDEFF. Số 255 không phải số exception. Trong Flash, hai byte là `FF DE` (little-endian).

## Thực hành từng bước

### Bước 1 – Compile và assemble

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
mkdir -p build
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -O0 -g3 \
  -Wall -Wextra -Werror -ffreestanding -fno-builtin \
  -ffunction-sections -fdata-sections \
  -c src/main.c -o build/main.o
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g3 \
  -c startup/startup_stm32f103.S -o build/startup.o
```

### Bước 2 – Link, tạo BIN và LST

```bash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -nostdlib \
  -T linker/stm32f103c8.ld \
  -Wl,--gc-sections,-Map=build/firmware.map,--build-id=none \
  build/main.o build/startup.o -o build/firmware.elf
arm-none-eabi-objcopy -O binary build/firmware.elf build/firmware.bin
arm-none-eabi-objdump -d -S build/firmware.elf > build/firmware.lst
arm-none-eabi-size build/firmware.elf
```

**Kết quả mong đợi:** text = 784, data = 0, bss = 72. Giáo trình (GCC 10.3.1) ghi text = 780. .data rỗng vì Mode khởi tạo bằng 0 nên nằm trong .bss.

### Bước 3 – Tìm lệnh UDF

```bash
arm-none-eabi-objdump -d --disassemble=Fault_Test build/firmware.elf
grep -n -A1 "__builtin_trap" build/firmware.lst
```

**Kết quả mong đợi:** `udf #255` ở 0x08000270. Giáo trình ghi 0x0800026C; lệch 4 byte vì compiler khác. Dùng địa chỉ của ELF bạn vừa build.

Nếu thấy BKPT, lời gọi abort, hoặc không có UDF: dừng lại, đừng dùng bảng dự đoán của bài.

### Bước 4 – Đọc vector, section, symbol

```bash
arm-none-eabi-objdump -h build/firmware.elf
arm-none-eabi-objdump -s -j .isr_vector build/firmware.elf
arm-none-eabi-nm -n build/firmware.elf
arm-none-eabi-readelf -h build/firmware.elf
```

- Vector 236 byte từ 0x08000000. Word 0 = 0x20005000.
- Word 3 = 0x080001f5 (HardFault_Handler + 1), word 6 = 0x08000203 (UsageFault_Handler + 1).
- Startup của bài này dùng tên `__data_load__`, `__data_start__`, `__data_end__`, `__bss_start__`, `__bss_end__`.

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
    784	      0	     72	    856	    358	build/firmware.elf
```

```text
 800026a:	4b06      	ldr	r3, [pc, #24]	@ (8000284 <Fault_Test+0x58>)
 800026c:	2202      	movs	r2, #2
 800026e:	701a      	strb	r2, [r3, #0]
 8000270:	deff      	udf	#255	@ 0xff
 8000272:	bf00      	nop
```

(năm dòng cuối phần lệnh của Fault_Test; `movs r2, #2` và `strb` là Stage = 2)

```text
Contents of section .isr_vector:
 8000000 00500020 cd020008 f7020008 f5010008  .P. ............
 8000010 11020008 1f020008 03020008 00000000  ................
```

BIN dài 784 byte (đọc bằng `stat -c "%s %n" build/firmware.bin`).

## Lỗi hiểu thường gặp

- **Hiểu sai:** udf #255 gây exception số 255. → **Thực tế:** 255 chỉ là số đi kèm lệnh; lỗi là UsageFault.
- **Hiểu sai:** -fno-builtin tắt __builtin_trap. → **Thực tế:** builtin gọi rõ ràng vẫn được sinh mã.
- **Hiểu sai:** .data rỗng là thiếu bước build. → **Thực tế:** Mode khởi tạo bằng 0 nên nằm trong .bss.
- **Hiểu sai:** Địa chỉ UDF luôn là 0x0800026C. → **Thực tế:** compiler khác cho địa chỉ khác; đọc ELF của bạn.
- **Hiểu sai:** 00500020 là số 0x00500020. → **Thực tế:** đọc little-endian thành 0x20005000.

## Tự kiểm tra

1. **Lệnh UDF trong lần build này ở địa chỉ nào?** Đáp án: 0x08000270.
2. **Opcode của udf #255 là gì?** Đáp án: 0xDEFF.
3. **Vì sao .data bằng 0 byte?** Đáp án: Mode khởi tạo bằng 0 nên được đặt vào .bss.
4. **Word vector 3 bằng bao nhiêu?** Đáp án: 0x080001f5, HardFault_Handler cộng bit Thumb.
5. **Nếu không thấy UDF, làm gì?** Đáp án: dừng lại, giữ ELF để kiểm tra, không dùng bảng dự đoán.

## Tóm tắt

- Build bằng hai khối lệnh.
- text = 784 (giáo trình 780).
- UDF ở 0x08000270 (giáo trình 0x0800026C).
- Vector index 3 và 6 trỏ tới hai handler C.

## Đọc tiếp

Chương 07: kết nối, nạp và xác nhận điểm bắt đầu.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
