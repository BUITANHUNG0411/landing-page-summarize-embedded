---
status: ai-draft
---
# Chương 05 – Linker, vùng nhớ và bằng chứng từ ELF

> Bạn sẽ học: vì sao dành riêng trang cuối, VMA và LMA của .data, và kiểm section, symbol, map mà không cần board · Cần biết trước: Chương 01, Chương 04 · Đầu vào → Công cụ → Đầu ra: project → make, size, nm, objdump → kích thước, symbol, section

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Không dành riêng trang cuối thì khi firmware lớn lên, mã có thể nằm đè lên vùng record. Flash_Init không phát hiện được xung đột đó.

## Khái niệm cần nắm

- `linker.ld` chia FLASH 63 KiB, CONFIG_FLASH 1 KiB từ 0x0800FC00, RAM 20 KiB. Không output section nào nạp vào CONFIG_FLASH: linker không tạo record.
- `__flash_config_start__`, `__flash_config_end__` là mốc địa chỉ trong ELF, map; không sinh 1 KiB trong firmware.bin.
- `.data` có **VMA** (runtime, SRAM 0x20000000) và **LMA** (giá trị khởi tạo trong Flash, startup copy ra). `.data > RAM AT > FLASH`, `_sidata = LOADADDR(.data)`. Có assertion kiểm load image không đè CONFIG_FLASH.
- `.bss` NOLOAD; startup xóa nên ValueFromFlash = 0.
- Trang vừa erase: Init OK, ReadWords OK, Words[0] = 0xFFFFFFFF, Decode INVALID_MAGIC, ActiveValue 123. Không phải lỗi.
- Mass erase của công cụ nạp vẫn xóa được vùng cấu hình.
- Build thành công chứng minh source và memory layout được chấp nhận, không chứng minh chip có record.

## Thực hành từng bước

### Bước 1 – Build và inspect

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
make clean >/dev/null; make OPT=-Og all 2>&1 | tail -2; make OPT=-Og inspect >/dev/null 2>&1; ls output/gnu/Og | grep firmware
```

**Kết quả mong đợi:** course ghi text/data/bss 1064/8/12; số này đổi theo compiler.

### Bước 2 – Symbol cần tra

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
arm-none-eabi-nm -n output/gnu/Og/firmware.elf | grep -E "flash_config|Flash_|FlashRecord_Decode| main$"
```

**Kết quả mong đợi:** __flash_config_start__ 0x0800FC00, __flash_config_end__ 0x08010000.

### Bước 3 – Section headers

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
arm-none-eabi-objdump -h output/gnu/Og/firmware.elf | grep -E "isr_vector|\.text|\.data|\.bss"
```

**Kết quả mong đợi:** `.data` VMA 0x20000000, LMA nằm ngay sau `.text` trong Flash.

### Bước 4 – CONFIG_FLASH trong map

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -n "CONFIG_FLASH" output/gnu/Og/firmware.map | cut -c1-120
```

### Bước 5 – Ma trận tối ưu

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
make matrix 2>&1 | grep -A1 text | grep elf
```

## Ví dụ output thật

```text
   1060	      8	     12	   1080	    438	output/gnu/Og/firmware.elf
arm-none-eabi-objcopy -O binary output/gnu/Og/firmware.elf output/gnu/Og/firmware.bin
firmware.bin
firmware.elf
firmware.lst
firmware.map
firmware.sections
firmware.symbols
```

```text
08000154 T main
080001c8 T Flash_Init
08000254 T Flash_ReadWords
080002bc T FlashRecord_Decode
0800fc00 R __flash_config_start__
08010000 R __flash_config_end__
```

```text
  0 .isr_vector   0000010c  08000000  08000000  00001000  2**0
  1 .text         00000318  0800010c  0800010c  0000110c  2**2
  2 .data         00000008  20000000  08000424  00002000  2**2
  3 .bss          0000000c  20000008  0800042c  00002008  2**2
```

```text
56:CONFIG_FLASH     0x0800fc00         0x00000400         r
68:                0x0800fc00                        __flash_config_start__ = ORIGIN (CONFIG_FLASH)
69:                0x08010000                        __flash_config_end__ = (ORIGIN (CONFIG_FLASH) + LENGTH (CONFIG_FLAS
240:                0x00000001                        ASSERT (((ORIGIN (FLASH) + LENGTH (FLASH)) == ORIGIN (CONFIG_FLASH
241:                0x00000001                        ASSERT (((ORIGIN (CONFIG_FLASH) + LENGTH (CONFIG_FLASH)) == 0x8010
242:                0x00000001                        ASSERT (((LOADADDR (.data) + SIZEOF (.data)) <= ORIGIN (CONFIG_FLA
```

```text
   1372	      8	     16	   1396	    574	output/gnu/O0/firmware.elf
    952	      8	     12	    972	    3cc	output/gnu/Os/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Khai báo CONFIG_FLASH là đã có record. → **Thực tế:** linker chỉ dành vùng, không tạo dữ liệu.
- **Hiểu sai:** Nhìn địa chỉ .data trong RAM là biết firmware chiếm bao nhiêu Flash. → **Thực tế:** phải xét cả LMA của .data.
- **Hiểu sai:** Linker bảo vệ vùng cấu hình khỏi mọi thao tác. → **Thực tế:** mass erase vẫn xóa được.
- **Hiểu sai:** Build thành công là chip đã có record. → **Thực tế:** đó là việc phải quan sát riêng bằng GDB.

## Tự kiểm tra

1. **LMA của .data là gì?** Đáp án: vị trí lưu giá trị khởi tạo của .data trong Flash, startup copy ra SRAM.
2. **__flash_config_end__ bằng bao nhiêu?** Đáp án: 0x08010000.
3. **Trang cấu hình vừa erase cho LastRecordResult nào?** Đáp án: FLASH_RECORD_INVALID_MAGIC, ActiveValue giữ 123.

## Tóm tắt

- Linker dành vùng, không tạo record.
- .data có VMA và LMA.
- Build không chứng minh nội dung chip.

## Đọc tiếp

Chương 06 – Quan sát trên STM32 bằng GDB, tách rõ bằng chứng

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
