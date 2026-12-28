---
status: ai-draft
---
# Chương 07 – Link: tạo ELF và MAP từ ba object

> Bạn sẽ học: linker nối symbol, đặt địa chỉ và ghi báo cáo MAP · Cần biết trước: chương 05 và 06 · Đầu vào → Công cụ → Đầu ra: main.o, Memory.o, startup.o, stm32f103c8.ld → arm-none-eabi-ld → firmware.elf, firmware.map

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đây là lúc mọi symbol U được nối với định nghĩa của nó. Linker đặt từng section vào Flash hoặc SRAM theo script. Bạn sẽ đọc ELF và MAP để biết mỗi biến nằm ở đâu và đến từ tệp nào.

## Khái niệm cần nắm

- **ELF thực thi (EXEC)**: tệp đã có địa chỉ cuối cùng, symbol và thông tin debug.
- **MAP**: báo cáo văn bản của linker: section nào, từ object nào, đặt ở đâu.
- **Output section**: section trong ELF cuối, ví dụ `.data`. **Input section**: section từ object, ví dụ `.data.MemorySections_Init`.
- **Segment**: vùng mô tả cách nạp, gồm một hoặc nhiều section.
- **FileSiz / MemSiz**: số byte có trong tệp / số byte cần khi chạy.

| Cờ của ld | Ý nghĩa |
|---|---|
| `-T ...ld` | Dùng linker script này |
| `-Map ...map` | Ghi báo cáo MAP |
| `--gc-sections` | Bỏ section không ai dùng |
| `--build-id=none` | Không thêm build-id |
| `-o ...elf` | Tên ELF đầu ra |

## Thực hành từng bước

### Bước 1 – Link ba object

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
arm-none-eabi-ld -T platform/stm32f103c8.ld \
  -Map build/flash/firmware.map --gc-sections --build-id=none \
  build/flash/main.o build/flash/Memory.o build/flash/startup.o \
  -o build/flash/firmware.elf
ls -l build/flash/firmware.elf build/flash/firmware.map
```

Linker chỉ dùng các tệp bạn đưa vào. Nó không tự thêm startup hay thư viện C.

**Kết quả mong đợi:** không báo thiếu symbol, không báo tràn vùng nhớ.

### Bước 2 – Mọi symbol đã có địa chỉ

```bash
arm-none-eabi-readelf -h build/flash/firmware.elf
arm-none-eabi-nm -n -S build/flash/firmware.elf
arm-none-eabi-nm -u build/flash/firmware.elf
```

- Type là `EXEC`. Entry point là `0x800016d`: địa chỉ Reset_Handler cộng 1 (bit Thumb).
- main, CheckMemory ở Flash 0x08...; biến ở SRAM 0x20....
- `nm -u` không in gì: không còn symbol thiếu.

**Kết quả mong đợi:** `nm -u` trống.

### Bước 3 – Section và hai loại địa chỉ

```bash
arm-none-eabi-objdump -h build/flash/firmware.elf
arm-none-eabi-readelf -SW build/flash/firmware.elf
```

- `.data` có VMA 0x20000000 (chạy ở SRAM) và LMA 0x080001b0 (giá trị đầu cất ở Flash).
- `.bss` dài 0x10 = 16 byte, kiểu `NOBITS`. Đừng dùng LMA của .bss để tìm dữ liệu: nó không có byte nào.
- `File off` là vị trí trong tệp ELF trên đĩa, không phải địa chỉ MCU.

**Kết quả mong đợi:** .data có VMA khác LMA.

### Bước 4 – Đọc MAP: biến đến từ object nào

```bash
grep -n -A8 "^\.data " build/flash/firmware.map
grep -n -A14 "^\.bss " build/flash/firmware.map
```

Có thể mở cả tệp map bằng editor. Đọc khối .data:

- Dòng đầu: output section `.data`, dài 0x4, kèm `load address`.
- `*(.data*)`: quy tắc lấy từ script.
- `.data.MemorySections_Init ... build/flash/Memory.o`: input section và object đóng góp.
- Các dòng `__data_start__ = .` cho thấy giá trị ranh giới.

Khối .bss: Count đến từ main.o, ba biến còn lại đến từ Memory.o. Tổng 0x10.

**Kết quả mong đợi:** chỉ ra được object đóng góp cho từng biến.

### Bước 5 – Program header

```bash
arm-none-eabi-readelf -lW build/flash/firmware.elf
```

- Segment 1: mã và vector, chỉ đọc và thực thi (`R E`), ở Flash.
- Segment 2: `.data .bss`. FileSiz 0x4 nhưng MemSiz 0x14. 20 − 4 = 16 byte là .bss.
- PhysAddr của segment 2 là 0x080001b0, tức LMA của .data.

**Kết quả mong đợi:** giải thích được vì sao MemSiz lớn hơn FileSiz.

### Bước 6 – Lời gọi đã có đích thật, và dung lượng

```bash
arm-none-eabi-objdump -d -S build/flash/firmware.elf
arm-none-eabi-size build/flash/firmware.elf
```

Tìm `<main>:`. Ở chương 05, lệnh gọi là `bl 0 <CheckMemory>`. Giờ nó là `bl 800011c <CheckMemory>`, đúng địa chỉ của CheckMemory.

`size` chia thành text, data, bss. Tổng `dec` không phải kích thước tệp ELF hay BIN.

**Kết quả mong đợi:** text 432, data 4, bss 16 (số có thể khác với compiler khác).

## Ví dụ output thật

**1. Symbol sau link (đã lọc bỏ các handler W bằng `grep -v " W "`)**

```text
08000000 R __vector_table
080000ec 00000030 T main
0800011c 00000050 T CheckMemory
0800016c T Reset_Handler
08000180 T Startup_Data_Ready
08000190 T Startup_BSS_Ready
08000196 T Default_Handler
080001b0 A __data_load__
20000000 D __data_start__
20000000 00000004 D MemorySections_Init
20000004 B __bss_start__
20000004 00000004 B Count
20000004 D __data_end__
20000008 00000004 B MemorySections_Bss
2000000c 00000004 B DataOk
20000010 00000004 B BssOk
20000014 B __bss_end__
20000018 B _end
20005000 R _estack
```

**2. Program header**

```text
  Type           Offset   VirtAddr   PhysAddr   FileSiz MemSiz  Flg Align
  LOAD           0x001000 0x08000000 0x08000000 0x001b0 0x001b0 R E 0x1000
  LOAD           0x002000 0x20000000 0x080001b0 0x00004 0x00014 RW  0x1000
```

**3. Khối .data trong MAP**

```text
122:.data           0x20000000        0x4 load address 0x080001b0
123-                0x20000000                        . = ALIGN (0x4)
124-                0x20000000                        __data_start__ = .
125- *(.data*)
126- .data.MemorySections_Init
127-                0x20000000        0x4 build/flash/Memory.o
128-                0x20000000                MemorySections_Init
```

**4. Lời gọi sau link và dung lượng**

```text
080000ec <main>:
 80000ec:	b580      	push	{r7, lr}
 80000ee:	af00      	add	r7, sp, #0
 80000f0:	f000 f814 	bl	800011c <CheckMemory>
```

```text
   text	   data	    bss	    dec	    hex	filename
    432	      4	     16	    452	    1c4	build/flash/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Include Memory.h là đủ để link. → **Thực tế:** linker cần Memory.o chứa định nghĩa.
- **Hiểu sai:** LMA và VMA của .data luôn bằng nhau. → **Thực tế:** VMA ở SRAM, LMA ở Flash.
- **Hiểu sai:** File off là địa chỉ trên MCU. → **Thực tế:** đó là vị trí trong tệp ELF trên đĩa.
- **Hiểu sai:** Section và segment là một. → **Thực tế:** segment mô tả vùng nạp và có thể chứa nhiều section.
- **Hiểu sai:** MemSiz lớn hơn FileSiz nghĩa là linker đã xóa SRAM. → **Thực tế:** startup xóa .bss khi CPU chạy.
- **Hiểu sai:** Tổng dec của size là kích thước tệp BIN. → **Thực tế:** đó chỉ là tổng ba nhóm thống kê.
- **Hiểu sai:** Entry 0x800016d sai vì địa chỉ lẻ. → **Thực tế:** bit thấp bằng 1 đánh dấu mã Thumb.

## Tự kiểm tra

1. **Sau link, nm -u in gì?** Đáp án: không in gì; mọi symbol đã có định nghĩa.
2. **VMA và LMA của .data là bao nhiêu trong lần build này?** Đáp án: VMA 0x20000000, LMA 0x080001b0.
3. **Biến Count đến từ object nào?** Đáp án: main.o, theo dòng .bss.Count trong MAP.
4. **Vì sao segment thứ hai có FileSiz 0x4 nhưng MemSiz 0x14?** Đáp án: 4 byte .data có nội dung, 16 byte .bss chỉ cần chỗ khi chạy.
5. **Lệnh bl trong main giờ trỏ tới đâu?** Đáp án: 0x0800011c, địa chỉ của CheckMemory.

## Tóm tắt

- ld nối ba object theo linker script thành ELF và MAP.
- Mọi symbol U đã được nối; nm -u trống.
- .data chạy ở SRAM, giá trị đầu cất ở Flash.
- MAP cho biết từng biến đến từ object nào.
- Lệnh gọi đã có đích thật sau link.

## Đọc tiếp

Chương 08: tạo firmware.bin và tìm giá trị đầu của biến trong đó.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
