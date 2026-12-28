---
status: ai-draft
---
# Chương 01 – Chuẩn bị Terminal và project

> Bạn sẽ học: đứng đúng project và kiểm tra toolchain · Cần biết trước: Bài 02 · Đầu vào → Công cụ → Đầu ra: project Bài 03 → shell và Arm GNU Toolchain → môi trường build sẵn sàng

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi lệnh trong bài dùng đường dẫn tương đối tính từ project. Đứng sai thư mục thì lệnh build không tìm thấy tệp. Bài này chỉ có một tệp C, nên kiểm tra rất nhanh.

## Khái niệm cần nắm

- **Project**: thư mục có `src/` và `platform/`. Terminal phải đứng ở đây.
- **main.c**: toàn bộ ứng dụng của bài: hai cách tính tổng và vòng lặp chính.
- **startup_stm32f103.S**: chuẩn bị bộ nhớ rồi gọi main.
- **stm32f103c8.ld**: đặt mã vào Flash, dữ liệu và stack vào SRAM.
- **Đường dẫn tương đối**: tính từ thư mục hiện tại, ví dụ `build/flash/main.o`.

| Công cụ | Dùng trong bài |
|---|---|
| arm-none-eabi-gcc | Tạo object |
| arm-none-eabi-ld | Link thành ELF |
| arm-none-eabi-objcopy | Tạo BIN |
| arm-none-eabi-objdump | Đọc mã máy của từng hàm |
| arm-none-eabi-readelf, nm | Đọc segment và symbol |
| gdb-multiarch, QEMU | Quan sát lời gọi hàm (từ chương 06) |

## Thực hành từng bước

### Bước 1 – Vào project

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
pwd
ls src/main.c platform/startup_stm32f103.S platform/stm32f103c8.ld
```

**Kết quả mong đợi:** pwd kết thúc bằng `Bai_03_Memory_Stack/project`, ls tìm đủ ba tệp.

### Bước 2 – Kiểm tra toolchain

```bash
arm-none-eabi-gcc --version
arm-none-eabi-ld --version
arm-none-eabi-objcopy --version
arm-none-eabi-objdump --version
arm-none-eabi-readelf --version
arm-none-eabi-nm --version
```

**Kết quả mong đợi:** sáu lệnh in phiên bản. GDB và QEMU chỉ cần từ chương 06. Máy chỉ có `gdb-multiarch` thì dùng tên đó thay cho `arm-none-eabi-gdb`.

### Bước 3 – Quy ước khi gõ lệnh

- Khối `bash` gõ trong shell. Khối lệnh GDB trong bài được ghi vào tệp rồi chạy bằng `gdb-multiarch -batch -x`.
- Không chép dấu nhắc hay output vào lệnh.
- Dấu `\` ở cuối dòng nối lệnh sang dòng sau.
- Lệnh lỗi thì dừng lại; không dùng tệp cũ của lần build trước.

## Ví dụ output thật

```text
~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
platform/startup_stm32f103.S
platform/stm32f103c8.ld
src/main.c
```

Đường dẫn đã rút gọn thành ~.

```text
arm-none-eabi-gcc (Fedora 15.2.0-5.fc45) 15.2.0
GNU ld (Fedora 2.45-5.fc45) 2.45
GNU objcopy (Fedora 2.45-5.fc45) 2.45
GNU objdump (Fedora 2.45-5.fc45) 2.45
GNU readelf (Fedora 2.45-5.fc45) 2.45
GNU nm (Fedora 2.45-5.fc45) 2.45
```

(dòng đầu của mỗi lệnh `--version`)

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đứng ở Bai_03_Memory_Stack là đủ. → **Thực tế:** phải đứng trong project, nơi có src và platform.
- **Hiểu sai:** Bài này cần nhiều tệp C. → **Thực tế:** toàn bộ ứng dụng nằm trong main.c.
- **Hiểu sai:** Phải có board mới bắt đầu được. → **Thực tế:** build và đọc mã máy làm hết trên máy tính.
- **Hiểu sai:** Thiếu arm-none-eabi-gdb là không debug được. → **Thực tế:** gdb-multiarch dùng được thay thế.
- **Hiểu sai:** Lệnh lỗi nhưng tệp cũ còn thì dùng tiếp được. → **Thực tế:** tệp cũ không chứng minh lệnh vừa chạy thành công.

## Tự kiểm tra

1. **pwd phải kết thúc bằng gì?** Đáp án: Bai_03_Memory_Stack/project.
2. **Ba tệp đầu vào của bài là gì?** Đáp án: src/main.c, platform/startup_stm32f103.S, platform/stm32f103c8.ld.
3. **build/flash/main.o nằm ở đâu trên đĩa?** Đáp án: trong project/build/flash/main.o.
4. **Không có arm-none-eabi-gdb thì dùng gì?** Đáp án: gdb-multiarch.
5. **Chương nào bắt đầu cần GDB?** Đáp án: chương 06.

## Tóm tắt

- Đứng trong project trước mọi lệnh.
- Ba tệp đầu vào, một tệp C duy nhất.
- Sáu công cụ build phải in được phiên bản.
- GDB và QEMU dùng từ chương 06.
- Dừng lại ngay khi một lệnh lỗi.

## Đọc tiếp

Chương 02: đọc main.c và tự tính kết quả trước khi chạy.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
