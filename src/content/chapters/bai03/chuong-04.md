---
status: ai-draft
---
# Chương 04 – Terminal A — build thủ công và kiểm tra ELF

> Bạn sẽ học: tạo object, link, tạo BIN và đọc kết quả · Cần biết trước: Bài 02 · Đầu vào → Công cụ → Đầu ra: main.c, startup, linker script → gcc -c, ld, objcopy → firmware.elf, .map, .bin

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

GDB cần một ELF có thông tin debug. Bài 02 đã đi qua .i và .s; ở đây tạo object thẳng bằng `-c` để tập trung vào lời gọi hàm. Sau đó bạn kiểm tra ELF nằm đúng Flash và SRAM.

## Khái niệm cần nắm

| Cờ | Ý nghĩa |
|---|---|
| `-O0` | Ít tối ưu, dễ theo dõi biến và lời gọi |
| `-g3` | Thông tin debug đầy đủ, kể cả macro |
| `-std=c11 -Wall -Wextra` | Chuẩn C11, bật cảnh báo |
| `-ffreestanding` | Môi trường nhúng |
| `-c` | Tạo object, chưa link |

- Linker script giống Bài 02: Flash 64K, RAM 20K, `_estack` = 0x20005000.
- `ASSERT` chỉ kiểm tra khoảng trống tĩnh lớn hơn 1024 byte. Nó không giới hạn stack ở 1024 byte và không phát hiện tràn stack lúc chạy.

## Thực hành từng bước

### Bước 1 – Tạo hai object

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
mkdir -p build/flash

arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O0 -g3 \
  -std=c11 -Wall -Wextra -ffreestanding \
  -c src/main.c -o build/flash/main.o

arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g3 \
  -c platform/startup_stm32f103.S -o build/flash/startup.o
```

**Kết quả mong đợi:** không có lỗi hay cảnh báo, có main.o và startup.o.

### Bước 2 – Link, tạo BIN, đọc kết quả

```bash
arm-none-eabi-ld -T platform/stm32f103c8.ld \
  -Map build/flash/firmware.map \
  build/flash/main.o build/flash/startup.o \
  -o build/flash/firmware.elf

arm-none-eabi-objcopy -O binary \
  build/flash/firmware.elf build/flash/firmware.bin

arm-none-eabi-size build/flash/firmware.elf
arm-none-eabi-readelf -lW build/flash/firmware.elf
arm-none-eabi-nm -n build/flash/firmware.elf
```

**Kết quả mong đợi:** text 504, data 4, bss 16. Số có thể khác với compiler khác; khi đó đối chiếu tên symbol, đừng sửa source để ép số.

### Bước 3 – Đối chiếu địa chỉ

| Nội dung | Lần build này | Cần xác nhận |
|---|---|---|
| Vector | 0x08000000 | Đầu Flash |
| SumRecursive | 0x080000ec | Trong vùng mã Flash |
| Data | 0x20000000 | Trong SRAM |
| Giá trị đầu của .data | 0x080001f8 | Trong Flash |
| .bss | từ 0x20000004, 16 byte | Trong SRAM |
| `_estack` | 0x20005000 | Đỉnh stack |

Kích thước BIN có thể xem bằng `ls -l build/flash/firmware.bin`.

Sửa main.c thì làm lại bước 1 và 2. Chỉ sửa linker script thì link và tạo BIN lại. GDB phải mở đúng ELF vừa build.

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
    504	      4	     16	    524	    20c	build/flash/firmware.elf
```

```text
  Type           Offset   VirtAddr   PhysAddr   FileSiz MemSiz  Flg Align
  LOAD           0x001000 0x08000000 0x08000000 0x001f8 0x001f8 R E 0x1000
  LOAD           0x002000 0x20000000 0x080001f8 0x00004 0x00014 RW  0x1000
```

Symbol (đã bỏ các handler W bằng `grep -v " W "`):

```text
08000000 R __vector_table
080000ec T SumRecursive
08000138 T SumLoop
08000180 T main
080001b4 T Reset_Handler
080001c8 T Startup_Data_Ready
080001d8 T Startup_BSS_Ready
080001de T Default_Handler
080001f8 A __data_load__
20000000 D Data
20000000 D __data_start__
20000004 B __bss_start__
20000004 D __data_end__
20000004 B Zero
20000008 B InitSum
2000000c B LoopSum
20000010 B Count
20000014 B __bss_end__
20000018 B _end
20005000 R _estack
```

BIN dài 508 byte (lệnh `stat -c "%s %n" build/flash/firmware.bin`).

## Lỗi hiểu thường gặp

- **Hiểu sai:** Phải đi qua .i và .s mới build được. → **Thực tế:** -c tạo object trực tiếp từ .c.
- **Hiểu sai:** ASSERT giới hạn stack ở 1024 byte. → **Thực tế:** nó chỉ kiểm tra khoảng trống tĩnh lúc link.
- **Hiểu sai:** Kích thước khác ví dụ thì build sai. → **Thực tế:** compiler khác cho mã khác; đối chiếu tên và vùng nhớ.
- **Hiểu sai:** Chỉ cần nhìn địa chỉ đầu của section. → **Thực tế:** phải xem cả kích thước để chắc nó nằm gọn trong vùng.
- **Hiểu sai:** Sửa linker script thì phải compile lại main.c. → **Thực tế:** chỉ link và tạo BIN lại.

## Tự kiểm tra

1. **Cờ nào giúp GDB biết tên biến và dòng source?** Đáp án: -g3.
2. **SumRecursive nằm ở địa chỉ nào trong lần build này?** Đáp án: 0x080000ec.
3. **Vì sao segment thứ hai có MemSiz 0x14 mà FileSiz chỉ 0x4?** Đáp án: 4 byte của Data có giá trị đầu, 16 byte .bss chỉ cần chỗ khi chạy.
4. **BIN dài bao nhiêu byte?** Đáp án: 508 = 504 byte vector và mã + 4 byte giá trị đầu của Data.
5. **Chỉ sửa linker script thì làm lại bước nào?** Đáp án: link và tạo BIN.

## Tóm tắt

- Hai object, một lệnh link, một lệnh objcopy.
- text 504, data 4, bss 16, BIN 508 byte.
- Mã ở Flash, biến ở SRAM, đỉnh stack 0x20005000.
- ASSERT không đo stack lúc chạy.
- GDB luôn mở đúng ELF vừa build.

## Đọc tiếp

Chương 05: đọc một stack frame từ disassembly.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
