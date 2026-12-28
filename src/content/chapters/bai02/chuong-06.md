---
status: ai-draft
---
# Chương 06 – Startup và linker script

> Bạn sẽ học: startup cần những symbol nào, linker script đặt Flash và SRAM ở đâu · Cần biết trước: chương 05 · Đầu vào → Công cụ → Đầu ra: startup_stm32f103.S, stm32f103c8.ld → arm-none-eabi-gcc -c, nm, objdump → startup.o và bản đồ bộ nhớ trên giấy

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai tệp C chưa đủ để thành firmware. Cần startup để chạy trước main, và cần linker script để biết Flash, SRAM nằm ở đâu. Chương này tạo object thứ ba và đọc script trước khi link.

## Khái niệm cần nắm

- **Startup**: mã chạy ngay sau reset. Nó copy `.data`, xóa `.bss`, rồi gọi main.
- **Bảng vector**: bảng ở đầu Flash. Word đầu là giá trị stack ban đầu, word thứ hai là địa chỉ Reset_Handler.
- **Linker script (.ld)**: văn bản đầu vào cho linker. Nó mô tả vùng nhớ và cách gom section.
- **VMA**: địa chỉ khi chạy. **LMA**: địa chỉ chứa nội dung trong ảnh nạp.
- **Location counter `.`**: vị trí linker đang đặt nội dung.
- **Weak symbol (W)**: định nghĩa mặc định, có thể bị định nghĩa khác thay thế khi link.

| Dòng trong script | Ý nghĩa |
|---|---|
| `ENTRY(Reset_Handler)` | Ghi entry point vào ELF |
| `FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 64K` | Vùng Flash 64 KiB |
| `RAM (rwx) : ORIGIN = 0x20000000, LENGTH = 20K` | Vùng SRAM 20 KiB |
| `_estack = ORIGIN(RAM) + LENGTH(RAM)` | Đỉnh stack, ngay trên SRAM |
| `> RAM AT > FLASH` | .data chạy ở RAM, giá trị đầu cất ở Flash |
| `__data_load__ = LOADADDR(.data)` | Địa chỉ nguồn để startup copy |
| `.bss (NOLOAD)` | Vùng cần SRAM nhưng không có byte để nạp |
| `ASSERT(...)` | Báo lỗi nếu khoảng trống còn lại không quá 1024 byte |

## Thực hành từng bước

### Bước 1 – Tạo startup.o

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g -c \
  platform/startup_stm32f103.S -o build/flash/startup.o
ls -l build/flash/startup.o
```

Đuôi `.S` viết hoa: GCC chạy preprocess cho tệp assembly này trước. Không cần sửa startup trong bài này.

**Kết quả mong đợi:** không có lỗi, có startup.o. Giờ đã có ba object: main.o, Memory.o, startup.o.

### Bước 2 – Startup cần những symbol nào

```bash
arm-none-eabi-nm -n build/flash/startup.o
arm-none-eabi-nm -u build/flash/startup.o
```

- `nm -n` in cả symbol được định nghĩa và symbol còn thiếu.
- `nm -u` chỉ in symbol còn thiếu.
- Thiếu `main`: main.o sẽ cung cấp.
- Thiếu `_estack`, `__data_load__`, `__data_start__`, `__data_end__`, `__bss_start__`, `__bss_end__`: linker script sẽ cung cấp.
- Có `T Reset_Handler` và nhiều handler `W`.

**Kết quả mong đợi:** `nm -u` in đúng bảy tên.

### Bước 3 – Đọc Reset_Handler

```bash
arm-none-eabi-objdump -dr -j .text.Reset_Handler build/flash/startup.o
```

Đọc theo ba khối:

- Đầu Reset_Handler nạp ba địa chỉ vào r0, r1, r2, rồi lặp `ldr.w` và `str.w`: copy từng word của .data.
- `Startup_Data_Ready` ghi 0 lặp đi lặp lại: xóa .bss.
- `Startup_BSS_Ready` có `bl 0 <main>` kèm `R_ARM_THM_CALL main`.

Cuối output có năm `R_ARM_ABS32` cho các symbol ranh giới. Linker sẽ điền chúng.

**Kết quả mong đợi:** thấy hai vòng lặp và lời gọi main.

### Bước 4 – Đọc các dòng chính của linker script

```bash
nl -ba platform/stm32f103c8.ld
grep -n "ENTRY\|ORIGIN\|_estack =\|AT > FLASH\|LOADADDR\|NOLOAD\|ASSERT" platform/stm32f103c8.ld
```

Chỉ đọc, không gõ các dòng script vào shell. Lệnh grep lọc ra những dòng quan trọng nhất.

**Kết quả mong đợi:** tìm được MEMORY, `_estack`, khối .data có `AT > FLASH` và khối .bss có `NOLOAD`.

### Bước 5 – Tự tính ranh giới vùng nhớ

Hậu tố K bằng 1024. Kiểm tra phép tính bằng shell:

```bash
printf "%d %d\n" 0x10000 0x5000
printf "0x%08X 0x%08X\n" $((0x08000000+64*1024)) $((0x20000000+20*1024))
```

- Flash: 64 × 1024 = 65536 byte, kết thúc trước 0x08010000, byte cuối 0x0800FFFF.
- SRAM: 20 × 1024 = 20480 byte, kết thúc trước 0x20005000, byte cuối 0x20004FFF.
- `_estack` = 0x20005000. Stack đi xuống địa chỉ thấp hơn.

**Kết quả mong đợi:** 65536, 20480, 0x08010000, 0x20005000.

## Ví dụ output thật

**1. Symbol của startup.o (10 dòng đầu)**

```text
         U __bss_end__
         U __bss_start__
         U __data_end__
         U __data_load__
         U __data_start__
         U _estack
         U main
00000000 T Reset_Handler
00000000 R __vector_table
00000014 T Startup_Data_Ready
```

Trong bảng đầy đủ có 52 handler mang chữ W (đếm bằng `grep -c " W "`).

**2. Reset_Handler (trích)**

```text
00000000 <Reset_Handler>:
   0:	480b      	ldr	r0, [pc, #44]	@ (30 <Default_Handler+0x6>)
   2:	490c      	ldr	r1, [pc, #48]	@ (34 <Default_Handler+0xa>)
   4:	4a0c      	ldr	r2, [pc, #48]	@ (38 <Default_Handler+0xe>)
   6:	4291      	cmp	r1, r2
   8:	d204      	bcs.n	14 <Startup_Data_Ready>
   a:	f850 3b04 	ldr.w	r3, [r0], #4
   e:	f841 3b04 	str.w	r3, [r1], #4
  12:	e7f8      	b.n	6 <Reset_Handler+0x6>
```

```text
00000024 <Startup_BSS_Ready>:
  24:	f7ff fffe 	bl	0 <main>
			24: R_ARM_THM_CALL	main
```

**3. Các dòng chính của linker script**

```text
2:ENTRY(Reset_Handler)
7:    FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 64K
8:    RAM   (rwx) : ORIGIN = 0x20000000, LENGTH = 20K
12:_estack = ORIGIN(RAM) + LENGTH(RAM);
47:    } > RAM AT > FLASH
48:    __data_load__ = LOADADDR(.data);
51:    .bss (NOLOAD) :
66:    ASSERT(_end < _estack - 1024, "Static RAM margin must exceed 1024 bytes")
```

**4. Phép tính ranh giới**

```text
65536 20480
0x08010000 0x20005000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CPU đọc ENTRY trong ELF để biết chạy từ đâu. → **Thực tế:** khi reset, CPU lấy stack và địa chỉ Reset_Handler từ bảng vector.
- **Hiểu sai:** FLASH và RAM trong script là biến C. → **Thực tế:** đó là tên vùng chỉ dùng trong script.
- **Hiểu sai:** _estack là một biến 4 byte ở 0x20005000. → **Thực tế:** đó là một giá trị địa chỉ, không chiếm chỗ.
- **Hiểu sai:** -mcpu=cortex-m3 cho linker biết dung lượng Flash. → **Thực tế:** dung lượng nằm trong MEMORY của script.
- **Hiểu sai:** NOLOAD nghĩa là .bss không cần SRAM. → **Thực tế:** .bss vẫn cần SRAM, chỉ không có byte để nạp.
- **Hiểu sai:** Linker chạy vòng copy .data. → **Thực tế:** linker chỉ tính địa chỉ; startup copy khi CPU chạy.
- **Hiểu sai:** ASSERT đo stack thật lúc chạy. → **Thực tế:** nó chỉ kiểm tra khoảng trống tĩnh lúc link.

## Tự kiểm tra

1. **startup.o còn thiếu những symbol nào?** Đáp án: main và sáu symbol bộ nhớ: _estack, __data_load__, __data_start__, __data_end__, __bss_start__, __bss_end__.
2. **Ai cung cấp main, ai cung cấp _estack?** Đáp án: main.o cung cấp main; linker script cung cấp _estack.
3. **Byte cuối hợp lệ của SRAM là gì?** Đáp án: 0x20004FFF.
4. **AT > FLASH trong khối .data nghĩa là gì?** Đáp án: giá trị đầu của .data được cất trong Flash, tức LMA ở Flash.
5. **Hai word đầu của bảng vector là gì?** Đáp án: giá trị stack ban đầu (_estack) và địa chỉ Reset_Handler.

## Tóm tắt

- startup.o là object thứ ba, cung cấp bảng vector và Reset_Handler.
- Startup copy .data, xóa .bss, rồi gọi main.
- Linker script đặt Flash ở 0x08000000 và SRAM ở 0x20000000.
- .data có VMA ở RAM và LMA ở Flash.
- Linker tính địa chỉ; startup làm việc khi CPU chạy.

## Đọc tiếp

Chương 07: link ba object thành firmware.elf và firmware.map.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
