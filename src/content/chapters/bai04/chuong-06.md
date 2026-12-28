---
status: ai-draft
---
# Chương 06 – Terminal A — build thủ công và đọc ELF

> Bạn sẽ học: build firmware, gặp lỗi link với binutils mới, sửa trên bản sao và đọc ELF · Cần biết trước: chương 04 và 05 · Đầu vào → Công cụ → Đầu ra: main.c, startup, linker script → gcc -c, ld, objcopy → firmware.elf, .map, .bin

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Các chương sau cần một ELF chạy được. Trên máy này, lệnh link của giáo trình **báo lỗi** với binutils 2.45. Chương này cho bạn thấy lỗi thật, nguyên nhân, và cách sửa trên một bản sao mà không đụng vào source.

## Khái niệm cần nắm

- **Symbol type**: mỗi symbol trong object có kiểu: `FUNC` (hàm), `OBJECT` (dữ liệu) hoặc `NOTYPE` (chưa rõ).
- Bốn nhãn `Startup_...` được khai báo `.global` nhưng không có `.type`, nên là `NOTYPE`.
- Lệnh nhảy tới một symbol toàn cục cần relocation. binutils 2.45 không biết đích `NOTYPE` là mã Arm hay Thumb, nên từ chối: `Unknown destination type (ARM/Thumb)`.
- Bản minh họa của giáo trình dùng GCC 10.3.1 với binutils cũ hơn, nên không gặp lỗi này.

## Thực hành từng bước

### Bước 1 – Tạo hai object

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
mkdir -p build/flash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O0 -g3 \
  -std=c11 -Wall -Wextra -ffreestanding \
  -c src/main.c -o build/flash/main.o
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g3 \
  -c startup/startup_stm32f103.s -o build/flash/startup.o
```

**Kết quả mong đợi:** không lỗi, có main.o và startup.o.

### Bước 2 – Link theo giáo trình: báo lỗi

```bash
arm-none-eabi-ld -T linker/stm32f103c8.ld \
  -Map build/flash/firmware.map \
  build/flash/main.o build/flash/startup.o \
  -o build/flash/firmware.elf
```

**Kết quả mong đợi trên binutils 2.45:** hai lỗi `dangerous relocation` ở `Startup_Data_Copy` và `Startup_Bss_Clear`, không có ELF.

### Bước 3 – Xem kiểu symbol

```bash
arm-none-eabi-readelf -s build/flash/startup.o | grep -E "Startup_|Reset_Handler|Default_Handler"
```

Reset_Handler và Default_Handler là `FUNC`; bốn nhãn Startup_ là `NOTYPE`.

### Bước 4 – Vá trên bản sao trong build

```bash
sed -E "s/^\.global (Startup_[A-Za-z_]+)$/.global \1\n.type \1, %function/" \
  startup/startup_stm32f103.s > build/flash/startup_fix.s
diff startup/startup_stm32f103.s build/flash/startup_fix.s
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g3 \
  -c build/flash/startup_fix.s -o build/flash/startup.o
arm-none-eabi-ld -T linker/stm32f103c8.ld \
  -Map build/flash/firmware.map \
  build/flash/main.o build/flash/startup.o \
  -o build/flash/firmware.elf && echo LINK_OK
```

- `sed` thêm một dòng `.type ..., %function` sau mỗi `.global Startup_...`. Tệp gốc trong `startup/` không đổi.
- `diff` phải chỉ ra đúng bốn dòng được thêm.
- Từ đây, mọi chương dùng startup.o tạo từ `build/flash/startup_fix.s`.

**Kết quả mong đợi:** in `LINK_OK`.

### Bước 5 – Tạo BIN và đọc ELF

```bash
arm-none-eabi-objcopy -O binary \
  build/flash/firmware.elf build/flash/firmware.bin
arm-none-eabi-size build/flash/firmware.elf
arm-none-eabi-readelf -lW build/flash/firmware.elf
arm-none-eabi-objdump -h build/flash/firmware.elf
arm-none-eabi-nm -n build/flash/firmware.elf
arm-none-eabi-objdump -d --disassemble=Reset_Handler build/flash/firmware.elf
```

| Nội dung | Lần build này |
|---|---|
| .isr_vector | 236 byte từ 0x08000000 |
| .data | 4 byte, VMA 0x20000000, LMA 0x080001a0 |
| .bss | 16 byte, 0x20000004 đến trước 0x20000014 |
| Reset_Handler | 0x08000154 |
| Startup_Data_Copy / Done | 0x0800015a / 0x0800016c |
| Startup_Bss_Clear / Done | 0x08000172 / 0x08000180 |
| size / BIN | 416 / 4 / 16, BIN 420 byte |

Các địa chỉ trùng với bản minh họa của giáo trình. Khác biệt: GDB sẽ hiện tên tệp `startup_fix.s`, và các lệnh nhảy trong vòng lặp là bản `.w` 4 byte.

## Ví dụ output thật

**1. Lỗi link với startup gốc**

```text
arm-none-eabi-ld: build/flash/startup.o(Startup_Data_Copy): Unknown destination type (ARM/Thumb) in build/flash/startup.o
build/flash/startup.o: in function `Reset_Handler':
~/Github_Project/learning-stm32/Bai_04_Startup/project/startup/startup_stm32f103.s:63:(.text.Reset_Handler+0x14): dangerous relocation: unsupported relocation
arm-none-eabi-ld: build/flash/startup.o(Startup_Bss_Clear): Unknown destination type (ARM/Thumb) in build/flash/startup.o
~/Github_Project/learning-stm32/Bai_04_Startup/project/startup/startup_stm32f103.s:77:(.text.Reset_Handler+0x28): dangerous relocation: unsupported relocation
```

**2. Kiểu symbol**

```text
    22: 00000001    72 FUNC    GLOBAL DEFAULT    6 Reset_Handler
    23: 00000001     4 FUNC    GLOBAL DEFAULT    8 Default_Handler
    27: 00000006     0 NOTYPE  GLOBAL DEFAULT    6 Startup_Data_Copy
    28: 00000018     0 NOTYPE  GLOBAL DEFAULT    6 Startup_Data_Done
    31: 0000001e     0 NOTYPE  GLOBAL DEFAULT    6 Startup_Bss_Clear
    32: 0000002c     0 NOTYPE  GLOBAL DEFAULT    6 Startup_Bss_Done
```

(bỏ hai dòng SECTION đầu của output grep)

**3. Bản vá và kết quả**

```text
57a58
> .type Startup_Data_Copy, %function
65a67
> .type Startup_Data_Done, %function
72a75
> .type Startup_Bss_Clear, %function
79a83
> .type Startup_Bss_Done, %function
LINK_OK
```

```text
420 build/flash/firmware.bin
   text	   data	    bss	    dec	    hex	filename
    416	      4	     16	    436	    1b4	build/flash/firmware.elf
```

(kích thước BIN in bằng `stat -c "%s %n" build/flash/firmware.bin`)

## Lỗi hiểu thường gặp

- **Hiểu sai:** Lỗi link nghĩa là code C sai. → **Thực tế:** lỗi nằm ở kiểu symbol trong startup assembly.
- **Hiểu sai:** Phải sửa tệp startup gốc. → **Thực tế:** vá trên bản sao trong build để source giữ nguyên.
- **Hiểu sai:** Bản vá đổi cách startup chạy. → **Thực tế:** chỉ thêm kiểu symbol; lệnh và địa chỉ không đổi.
- **Hiểu sai:** Toolchain nào cũng cho cùng kết quả. → **Thực tế:** binutils mới kiểm tra relocation chặt hơn bản cũ.
- **Hiểu sai:** Lệnh link lỗi vẫn để lại ELF dùng được. → **Thực tế:** không có ELF; dừng và sửa trước.
- **Hiểu sai:** Sửa linker script thì phải compile lại main.c. → **Thực tế:** chỉ link và tạo BIN lại.

## Tự kiểm tra

1. **Vì sao linker báo Unknown destination type?** Đáp án: nhãn đích là symbol toàn cục kiểu NOTYPE, linker không biết đó là mã Arm hay Thumb.
2. **Bản vá thêm gì vào startup?** Đáp án: một dòng .type ..., %function cho mỗi nhãn Startup_.
3. **Tệp startup gốc có bị sửa không?** Đáp án: Không; bản vá nằm ở build/flash/startup_fix.s.
4. **.data có VMA và LMA là bao nhiêu?** Đáp án: VMA 0x20000000, LMA 0x080001a0.
5. **BIN dài bao nhiêu byte?** Đáp án: bằng 420 = 416 + 4.

## Tóm tắt

- Lệnh link của giáo trình lỗi với binutils 2.45.
- Nguyên nhân: nhãn toàn cục không có kiểu.
- Vá trên bản sao bằng .type ..., %function.
- Sau vá, mọi địa chỉ trùng bản minh họa.
- Ghi lại lỗi này khi báo cáo về giáo trình.

## Đọc tiếp

Chương 07: chạy firmware và xác nhận điểm bắt đầu.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
