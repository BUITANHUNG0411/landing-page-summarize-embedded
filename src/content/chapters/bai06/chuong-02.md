---
status: ai-draft
---
# Chương 02 – Terminal A — build project có sẵn

> Bạn sẽ học: build sáu object, link ra ELF, đọc vector và symbol · Cần biết trước: chương 01, Bài 04 · Đầu vào → Công cụ → Đầu ra: src và startup → arm-none-eabi-gcc, size, nm → firmware.elf text 1332

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Cần một ELF thật trước khi thí nghiệm. Các chương sau giải thích code đang chạy trong ELF này.

## Khái niệm cần nắm

- `-c` tạo object, chưa link. `-Iinclude` tìm header; header không tạo object riêng.
- `-O0 -g3` giúp đọc source và debug. `-ffunction-sections -fdata-sections` tách từng hàm, biến để linker bỏ phần không dùng.
- `-nostdlib` dùng startup và linker của bài. `-T` chọn linker script. `--gc-sections` bỏ section không dùng.
- MAP ghi vị trí section, symbol. ELF có symbol, debug. BIN chỉ là ảnh byte.
- Vector: 59 word = 236 byte ở 0x08000000; MSP đầu 0x20005000; word reset là địa chỉ Reset_Handler kèm bit Thumb.
- Linker script: FLASH 64 KiB ở 0x08000000, RAM 20 KiB ở 0x20000000; `.data` chạy ở SRAM, initializer trong Flash; `.bss` được startup xóa.
- `Gpio_ReadOutput`, `Gpio_ReadInput` có trong `Gpio.o` nhưng bị `--gc-sections` bỏ khỏi ELF vì main chưa gọi. Không phải lỗi.
- **Khác giáo trình**: với binutils 2.45, lệnh link gốc báo `Unknown destination type (ARM/Thumb)` cho `Startup_Data_Copy` và `Startup_Bss_Clear` (giống Bài 04). Hướng dẫn này vá **một bản sao** startup trong `build/`, không sửa file gốc.

## Thực hành từng bước

### Bước 1 – Build năm object C

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
mkdir -p build
for f in main System Rcc Gpio Board_Config; do arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -O0 -g3 \
  -Wall -Wextra -Werror -ffreestanding -fno-builtin \
  -ffunction-sections -fdata-sections -Iinclude \
  -c src/$f.c -o build/$f.o || echo FAIL $f; done
```

Vòng `for` chạy đúng lệnh gcc của giáo trình cho từng file.

### Bước 2 – Vá bản sao startup rồi assemble

```bash
sed -E "s/^\.global (Startup_[A-Za-z_]+)$/.global \1\n.type \1, %function/" startup/startup_stm32f103.s > build/startup_fix.s
diff startup/startup_stm32f103.s build/startup_fix.s
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g3 -c build/startup_fix.s -o build/startup.o
```

`sed` thêm dòng `.type ..., %function` sau mỗi `.global Startup_...` để linker biết đó là code Thumb.

### Bước 3 – Link và xuất file

```bash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -nostdlib \
  -T linker/stm32f103c8.ld \
  -Wl,--gc-sections,--build-id=none,-Map=build/firmware.map \
  build/main.o build/System.o build/Rcc.o build/Gpio.o \
  build/Board_Config.o build/startup.o -o build/firmware.elf
arm-none-eabi-objcopy -O binary build/firmware.elf build/firmware.bin
arm-none-eabi-objdump -d -S build/firmware.elf > build/firmware.lst
arm-none-eabi-nm -n build/firmware.elf > build/firmware.symbols
arm-none-eabi-size build/firmware.elf
```

### Bước 4 – Đọc vector và symbol

```bash
arm-none-eabi-objdump -s -j .isr_vector build/firmware.elf | sed -n "4,5p"
arm-none-eabi-nm -n build/Gpio.o | grep " T "
grep -E " (main|System_Init|Rcc_EnableGpioClock|Gpio_Init|Gpio_WritePin|Gpio_ReadOutput|Gpio_ReadInput|Reset_Handler)$" build/firmware.symbols
```

**Kết quả mong đợi:** ELF được tạo; vector bắt đầu `00500020 e1040008`; `Gpio_ReadOutput` có trong Gpio.o nhưng không có trong ELF.

## Ví dụ output thật

Lệnh link gốc (chưa vá):

```text
build/startup.o: in function `Reset_Handler':
~/Github_Project/learning-stm32/Bai_06_GPIO_API/project/startup/startup_stm32f103.s:63:(.text.Reset_Handler+0x14): dangerous relocation: unsupported relocation
```

```text
57a58
> .type Startup_Data_Copy, %function
65a67
> .type Startup_Data_Done, %function
72a75
> .type Startup_Bss_Clear, %function
79a83
> .type Startup_Bss_Done, %function
```

```text
   text	   data	    bss	    dec	    hex	filename
   1332	      4	      8	   1344	    540	build/firmware.elf
```

Giáo trình (GCC 10.3.1) ghi text 1324; bản GCC 15.2 cho 1332.

```text
Contents of section .isr_vector:
 8000000 00500020 e1040008 29050008 29050008  .P. ....)...)...
```

```text
00000000 T Gpio_Init
00000000 T Gpio_ReadInput
00000000 T Gpio_ReadOutput
00000000 T Gpio_WritePin
```

```text
08000114 T main
080001bc T System_Init
08000300 T Rcc_EnableGpioClock
080003a8 T Gpio_WritePin
08000414 T Gpio_Init
080004e0 T Reset_Handler
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Header cũng được biên dịch thành object. → **Thực tế:** header được chèn vào file .c khi preprocess.
- **Hiểu sai:** Gpio_ReadOutput mất khỏi ELF là lỗi link. → **Thực tế:** --gc-sections bỏ hàm không ai gọi.
- **Hiểu sai:** BIN có symbol để debug. → **Thực tế:** BIN chỉ là byte; GDB dùng ELF.
- **Hiểu sai:** Lỗi relocation là do code C sai. → **Thực tế:** label Startup_ trong startup thiếu .type.
- **Hiểu sai:** Kích thước text phải đúng 1324. → **Thực tế:** compiler khác cho kích thước khác.

## Tự kiểm tra

1. **-c làm gì?** Đáp án: tạo object, chưa link.
2. **Vector có bao nhiêu byte?** Đáp án: 236 byte, tức 59 word.
3. **MSP ban đầu là bao nhiêu?** Đáp án: 0x20005000.
4. **Vì sao Gpio_ReadInput không có trong ELF?** Đáp án: main chưa gọi nên --gc-sections bỏ nó.
5. **.data chạy ở đâu và initializer nằm ở đâu?** Đáp án: chạy ở SRAM, initializer nằm trong Flash.

## Tóm tắt

- Sáu object, một lệnh link.
- binutils 2.45 cần vá bản sao startup.
- text 1332, data 4, bss 8.
- Hàm không gọi bị gc bỏ.

## Đọc tiếp

Chương 03: điều khiển PC13 trực tiếp bằng GDB.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
