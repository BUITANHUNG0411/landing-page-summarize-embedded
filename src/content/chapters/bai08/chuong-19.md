---
status: ai-draft
---
# Chương 19 – Chuẩn bị và build

> Bạn sẽ học: kiểm tra công cụ, build firmware -Og và đọc các thông tin của ELF và BIN · Cần biết trước: Bài 07 · Đầu vào → Công cụ → Đầu ra: project → make, size, readelf, sha256sum → firmware.elf, firmware.bin 2092 byte

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi số dòng breakpoint của bài khớp với bản build GNU -Og. Phải build đúng bản đó trước khi debug.

## Khái niệm cần nắm

- GCC biên dịch; Make chạy quy tắc build; OpenOCD là debug server; GDB đọc ELF và điều khiển CPU; stlink-tools làm việc với ST-Link.
- `make` mặc định GNU -Og, tạo `output/gnu/Og/firmware.elf` và `firmware.bin`.
- ELF chứa section, symbol, debug info. BIN là byte nạp vào Flash.
- `make inspect` tạo listing, bảng symbol, bảng section.
- Kích thước BIN phụ thuộc compiler; không lấy nó làm điều kiện đúng duy nhất.
- `make matrix` build lần lượt -O0, -Og, -Os. GDB dùng bản -Og.
- Sửa source thì phải build lại và kiểm tra lại số dòng breakpoint.

## Thực hành từng bước

### Bước 1 – Kiểm tra công cụ

```bash
for v in "arm-none-eabi-gcc --version" "make --version" "openocd --version" "gdb-multiarch --version" "st-info --version" "python3 --version"; do $v 2>&1 | head -1; done
```

Thiếu công cụ trên Fedora thì cài bằng `dnf`; giáo trình ghi lệnh `apt` cho Ubuntu, Debian.

### Bước 2 – Build

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
make
make inspect
```

### Bước 3 – Kiểm tra ELF và BIN

```bash
arm-none-eabi-size output/gnu/Og/firmware.elf; arm-none-eabi-readelf -h output/gnu/Og/firmware.elf | grep -E "Class|Machine|Entry"; stat -c "%s byte" output/gnu/Og/firmware.bin; sha256sum output/gnu/Og/firmware.bin
```

**Kết quả mong đợi:** ELF32, ARM; BIN khoảng 2 KiB.

### Bước 4 – Build ba mức tối ưu

```bash
make matrix
```

## Ví dụ output thật

```text
arm-none-eabi-gcc (Fedora 15.2.0-5.fc45) 15.2.0
GNU Make 4.4.1
Open On-Chip Debugger 0.12.0+dev-snapshot (2026-07-22-00:00)
GNU gdb (Fedora Linux) 18.1-1.fc45
v1.8.0
Python 3.15.3
```

```text
arm-none-eabi-size output/gnu/Og/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   2088	      4	     84	   2176	    880	output/gnu/Og/firmware.elf
arm-none-eabi-objcopy -O binary output/gnu/Og/firmware.elf output/gnu/Og/firmware.bin
```

```text
   text	   data	    bss	    dec	    hex	filename
   2088	      4	     84	   2176	    880	output/gnu/Og/firmware.elf
  Class:                             ELF32
  Machine:                           ARM
  Entry point address:               0x800010d
2092 byte
c39b888c86fd4e9e14416d3abcc1b619b6fb4ab702cbcead7dd2a033ba72fb3e  output/gnu/Og/firmware.bin
```

`make matrix` (dòng size của -O0 và -Os):

```text
   3280	      4	     84	   3368	    d28	output/gnu/O0/firmware.elf
   1856	      4	     84	   1944	    798	output/gnu/Os/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** BIN phải đúng 2.096 byte như giáo trình. → **Thực tế:** kích thước đổi theo compiler; trên máy này là 2092 byte.
- **Hiểu sai:** Build -Os rồi dùng số dòng breakpoint của bài. → **Thực tế:** số dòng của bài khớp với bản -Og.
- **Hiểu sai:** ELF và BIN giống nhau. → **Thực tế:** ELF có symbol và debug info; BIN chỉ là byte nạp Flash.

## Tự kiểm tra

1. **make mặc định tạo firmware ở đâu?** Đáp án: output/gnu/Og/firmware.elf và firmware.bin.
2. **sha256sum dùng để làm gì?** Đáp án: nhận diện chính xác firmware, để so khi nạp và đọc lại.
3. **make matrix build những mức nào?** Đáp án: -O0, -Og và -Os.

## Tóm tắt

- Kiểm tra công cụ trước.
- Debug bằng bản -Og.
- Kích thước BIN không phải tiêu chuẩn duy nhất.

## Đọc tiếp

Chương 20 – Nhận diện board, backup và nạp.

Dựa trên Bài 08 – RCC và Clock Tree
