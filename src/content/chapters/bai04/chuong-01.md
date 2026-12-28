---
status: ai-draft
---
# Chương 01 – Chuẩn bị và thư mục làm việc

> Bạn sẽ học: đứng đúng project và kiểm tra toolchain · Cần biết trước: Bài 02 và 03 · Đầu vào → Công cụ → Đầu ra: project Bài 04 → shell và Arm GNU Toolchain → môi trường build sẵn sàng

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài này đi qua khoảng thời gian từ reset tới main. Mọi lệnh dùng đường dẫn tính từ project. Project này xếp tệp khác Bài 03: startup và linker script nằm ở hai thư mục riêng.

## Khái niệm cần nắm

- **src/main.c**: kiểm tra Data và Zero sau startup.
- **startup/startup_stm32f103.s**: bảng vector, vòng copy .data, vòng xóa .bss, lời gọi main.
- **linker/stm32f103c8.ld**: địa chỉ Flash, SRAM và các symbol biên.
- **.s viết thường**: assembly không qua preprocess (khác `.S` của Bài 02 và 03).

## Thực hành từng bước

### Bước 1 – Vào project

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
pwd
ls src/main.c startup/startup_stm32f103.s linker/stm32f103c8.ld
```

**Kết quả mong đợi:** pwd kết thúc bằng `Bai_04_Startup/project`, ls tìm đủ ba tệp.

### Bước 2 – Kiểm tra toolchain

```bash
arm-none-eabi-gcc --version
arm-none-eabi-ld --version
arm-none-eabi-objcopy --version
arm-none-eabi-objdump --version
arm-none-eabi-readelf --version
arm-none-eabi-nm --version
```

**Kết quả mong đợi:** sáu lệnh in phiên bản. Từ chương 07 cần thêm GDB; trên máy tính dùng `gdb-multiarch` và QEMU.

## Ví dụ output thật

```text
~/Github_Project/learning-stm32/Bai_04_Startup/project
linker/stm32f103c8.ld
src/main.c
startup/startup_stm32f103.s
```

Đường dẫn đã rút gọn thành ~. Phiên bản công cụ giống Bài 03: GCC 15.2.0, binutils 2.45.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Startup nằm trong platform như Bài 03. → **Thực tế:** bài này có thư mục startup và linker riêng.
- **Hiểu sai:** Tệp .s và .S giống nhau. → **Thực tế:** .S viết hoa đi qua preprocess, .s viết thường thì không.
- **Hiểu sai:** Đứng ở Bai_04_Startup là build được. → **Thực tế:** phải đứng trong project.
- **Hiểu sai:** Cần board để bắt đầu. → **Thực tế:** chương 01–06 làm hết trên máy tính.
- **Hiểu sai:** Thiếu arm-none-eabi-gdb là không debug được. → **Thực tế:** gdb-multiarch dùng được.

## Tự kiểm tra

1. **Ba tệp đầu vào nằm ở đâu?** Đáp án: src/main.c, startup/startup_stm32f103.s, linker/stm32f103c8.ld.
2. **pwd phải kết thúc bằng gì?** Đáp án: Bai_04_Startup/project.
3. **Đuôi .s viết thường khác .S viết hoa ở điểm nào?** Đáp án: .s không qua preprocess.
4. **Chương nào bắt đầu cần GDB?** Đáp án: chương 07.
5. **Trên máy tính, dùng gì thay cho board để chạy startup?** Đáp án: QEMU.

## Tóm tắt

- Đứng trong project trước mọi lệnh.
- Ba tệp ở ba thư mục: src, startup, linker.
- Sáu công cụ build phải in phiên bản.
- Chương 07–10 dùng GDB, trên máy tính chạy với QEMU.

## Đọc tiếp

Chương 02: đọc main.c và dự đoán trạng thái các biến.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
