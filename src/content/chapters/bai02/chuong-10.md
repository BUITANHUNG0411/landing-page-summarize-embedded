---
status: ai-draft
---
# Chương 10 – Xử lý lỗi

> Bạn sẽ học: đọc thông báo lỗi của gcc và ld, tìm đúng nguyên nhân · Cần biết trước: chương 03–08 · Đầu vào → Công cụ → Đầu ra: lệnh build bị lỗi → đọc thông báo, pwd, command -v, nm → nguyên nhân và cách sửa

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Thông báo có thể khác một chút trên máy bạn.

## Vì sao cần bước này

Lỗi là chuyện bình thường khi build. Điều quan trọng là đọc đúng thông báo và sửa đúng chỗ. Chương này cố tình gây vài lỗi để bạn quen mặt chúng.

## Khái niệm cần nắm

- **Exit status khác 0**: lệnh thất bại. Dừng lại, đừng chạy bước sau.
- **fatal error**: lỗi làm gcc dừng ngay.
- **undefined reference**: linker không tìm thấy định nghĩa của một symbol.
- **PATH**: danh sách thư mục shell tìm chương trình. `command -v tên` cho biết shell tìm thấy chương trình ở đâu.

| Dấu hiệu | Kiểm tra và cách xử lý |
|---|---|
| Không tìm thấy compiler hoặc linker | `command -v arm-none-eabi-gcc`; cài gói hoặc sửa PATH |
| `No such file or directory` với tệp đầu vào | `pwd`, tên tệp, chữ hoa và chữ thường |
| `opening output file ...: No such file or directory` | Thư mục đầu ra chưa có; chạy `mkdir -p` |
| `undefined reference` | Đọc nm của các object; lệnh ld có đủ ba object chưa |
| `will not fit in region` | Vùng nhớ trong script quá nhỏ hoặc firmware quá lớn |
| Kết quả không đổi sau khi sửa | Chạy lại cả chuỗi từ .c, đừng dùng tệp trung gian cũ |

## Thực hành từng bước

### Bước 1 – Shell có tìm thấy công cụ không

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
command -v arm-none-eabi-gcc arm-none-eabi-ld
```

**Kết quả mong đợi:** mỗi công cụ in một đường dẫn. Không in gì nghĩa là shell không tìm thấy.

### Bước 2 – Gõ sai tên tệp đầu vào

```bash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -ffreestanding \
  -E src/Main.c -o build/flash/main.i; ls build/flash/main.i
```

Linux phân biệt chữ hoa: `Main.c` khác `main.c`. Ở lần chạy này, gcc còn xóa luôn `main.i` cũ khi lệnh lỗi. Đừng dựa vào việc tệp cũ còn hay mất để đoán lệnh có thành công không; hãy đọc thông báo và exit status.

Chạy lại lệnh đúng để có lại main.i:

```bash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -ffreestanding \
  -E src/main.c -o build/flash/main.i
```

**Kết quả mong đợi:** lệnh sai báo `fatal error`; lệnh đúng chạy im lặng.

### Bước 3 – Thư mục đầu ra chưa có

```bash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -ffreestanding \
  -E src/main.c -o build/nothere/main.i
```

`-o` không tự tạo thư mục. Thông báo nói về **output file**, không phải tệp nguồn.

**Kết quả mong đợi:** `opening output file build/nothere/main.i: No such file or directory`.

### Bước 4 – Link thiếu Memory.o

```bash
arm-none-eabi-ld -T platform/stm32f103c8.ld \
  build/flash/main.o build/flash/startup.o -o build/flash/missing.elf
ls build/flash/missing.elf
```

- Linker báo `undefined reference` cho CheckMemory, DataOk, BssOk.
- Dòng `dangerous relocation` đi kèm vì linker không biết đích của lệnh gọi. Nguyên nhân gốc vẫn là thiếu CheckMemory.
- Không có missing.elf: ở lần chạy này, linker không để lại tệp khi lỗi.
- Sửa bằng cách link đủ ba object như chương 07.

**Kết quả mong đợi:** ba lỗi undefined reference và không có missing.elf.

## Cần mạch – tạm bỏ qua

- GDB báo không có symbol mới hoặc không tìm thấy source khi debug trên board.
- `load` hoặc `verify_image` báo lỗi khi nạp Flash.
- Breakpoint không dừng đúng hàm, hoặc hết watchpoint phần cứng trên chip thật.
- Hai cờ kiểm tra bằng 0 sau khi chạy trên board.

## Ví dụ output thật

**1. Đường dẫn công cụ**

```text
/usr/bin/arm-none-eabi-gcc
/usr/bin/arm-none-eabi-ld
```

**2. Sai tên tệp đầu vào**

```text
cc1: fatal error: src/Main.c: No such file or directory
compilation terminated.
ls: cannot access 'build/flash/main.i': No such file or directory
```

**3. Thiếu thư mục đầu ra**

```text
cc1: fatal error: opening output file build/nothere/main.i: No such file or directory
compilation terminated.
```

**4. Link thiếu Memory.o**

```text
arm-none-eabi-ld: build/flash/main.o: in function `main':
~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project/src/main.c:25:(.text.main+0x4): undefined reference to `CheckMemory'
arm-none-eabi-ld: (CheckMemory): Unknown destination type (ARM/Thumb) in build/flash/main.o
~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project/src/main.c:25:(.text.main+0x4): dangerous relocation: unsupported relocation
arm-none-eabi-ld: ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project/src/main.c:30:(.text.main+0x24): undefined reference to `DataOk'
arm-none-eabi-ld: ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project/src/main.c:30:(.text.main+0x28): undefined reference to `BssOk'
```

```text
ls: cannot access 'build/flash/missing.elf': No such file or directory
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Lỗi undefined reference nghĩa là thiếu #include. → **Thực tế:** compile đã qua nhờ header; linker thiếu object chứa định nghĩa.
- **Hiểu sai:** No such file luôn là tệp nguồn sai. → **Thực tế:** đọc kỹ: có thể là thư mục đầu ra chưa có.
- **Hiểu sai:** main.c và Main.c là một tệp. → **Thực tế:** Linux phân biệt chữ hoa và chữ thường.
- **Hiểu sai:** Dòng dangerous relocation là một lỗi riêng cần sửa. → **Thực tế:** nó đi kèm việc thiếu CheckMemory; thêm Memory.o là hết.
- **Hiểu sai:** Lệnh lỗi thì tệp cũ chắc chắn vẫn còn. → **Thực tế:** gcc có thể xóa tệp đầu ra; hãy dựa vào thông báo và exit status.
- **Hiểu sai:** Sửa một tệp rồi chỉ link lại là đủ. → **Thực tế:** phải chạy lại từ bước đầu tiên chịu ảnh hưởng.

## Tự kiểm tra

1. **Lệnh nào cho biết shell tìm thấy arm-none-eabi-gcc ở đâu?** Đáp án: command -v arm-none-eabi-gcc.
2. **Thông báo opening output file ... No such file or directory nghĩa là gì?** Đáp án: thư mục đầu ra chưa tồn tại; tạo nó bằng mkdir -p.
3. **Link thiếu Memory.o thì báo thiếu những symbol nào?** Đáp án: CheckMemory, DataOk, BssOk.
4. **Vì sao compile main.c vẫn thành công dù thiếu Memory.o?** Đáp án: compiler chỉ cần khai báo trong header.
5. **Sau lệnh link lỗi, có missing.elf để dùng không?** Đáp án: Không; ở lần chạy này linker không để lại tệp, và tệp từ lệnh lỗi không bao giờ được dùng.

## Tóm tắt

- Exit status khác 0: dừng lại và đọc thông báo.
- Đọc kỹ thông báo nói về tệp đầu vào hay tệp đầu ra.
- undefined reference là lỗi của bước link.
- Linux phân biệt chữ hoa và chữ thường.
- Sửa xong thì chạy lại từ bước bị ảnh hưởng.

## Đọc tiếp

Chương 11: bài tập, đổi linker script trên bản sao và xem kết quả.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
