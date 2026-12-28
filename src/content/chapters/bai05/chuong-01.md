---
status: ai-draft
---
# Chương 01 – Chuẩn bị project và công cụ

> Bạn sẽ học: đứng đúng project và kiểm tra công cụ cho bài fault · Cần biết trước: Bài 02–04 · Đầu vào → Công cụ → Đầu ra: project Bài 05 → shell, toolchain, GDB → môi trường sẵn sàng

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài này tạo lỗi có chủ đích rồi lần ngược từ handler về lệnh gây lỗi. Bạn cần build được ELF và mở được GDB trước khi bắt đầu.

## Khái niệm cần nắm

- **src/main.c**: chương trình có ba chế độ: bình thường, HardFault, UsageFault.
- **startup/startup_stm32f103.S**: vector và startup. Đuôi .S viết hoa: có qua preprocess.
- **linker/stm32f103c8.ld**: Flash 64 KiB, SRAM 20 KiB.
- Bài không cần make. Mọi lệnh build gõ tay.
- Chương 02–06 làm được không cần board. Từ chương 07 cần board, hoặc QEMU trên máy tính.

## Thực hành từng bước

### Bước 1 – Vào project

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
pwd
ls src/main.c startup/startup_stm32f103.S linker/stm32f103c8.ld
```

**Kết quả mong đợi:** pwd kết thúc bằng `Bai_05_GDB_Fault/project`, ls tìm đủ ba tệp.

### Bước 2 – Kiểm tra công cụ

```bash
arm-none-eabi-gcc --version
arm-none-eabi-objcopy --version
arm-none-eabi-objdump --version
arm-none-eabi-readelf --version
arm-none-eabi-nm --version
gdb-multiarch --version
```

Trên Linux chỉ có `gdb-multiarch`; dùng nó thay `arm-none-eabi-gdb`. `openocd --version` chỉ cần khi làm với board.

**Kết quả mong đợi:** các lệnh in được phiên bản.

## Ví dụ output thật

```text
~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
linker/stm32f103c8.ld
src/main.c
startup/startup_stm32f103.S
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bài fault cần board ngay từ đầu. → **Thực tế:** chương 02–06 chỉ cần máy tính.
- **Hiểu sai:** Phải có make. → **Thực tế:** bài này build bằng lệnh gõ tay.
- **Hiểu sai:** Startup của bài này giống hệt Bài 04. → **Thực tế:** tệp .S khác, tên symbol biên cũng khác.
- **Hiểu sai:** Thiếu arm-none-eabi-gdb là hết cách. → **Thực tế:** gdb-multiarch dùng được.
- **Hiểu sai:** Đứng ở thư mục bài là đủ. → **Thực tế:** phải đứng trong project.

## Tự kiểm tra

1. **pwd phải kết thúc bằng gì?** Đáp án: Bai_05_GDB_Fault/project.
2. **Chương nào bắt đầu cần board hoặc QEMU?** Đáp án: chương 07.
3. **Trên Linux dùng debugger nào?** Đáp án: gdb-multiarch.
4. **Bài này có dùng make không?** Đáp án: Không; build bằng lệnh gõ tay.
5. **Ba chế độ của chương trình là gì?** Đáp án: bình thường, HardFault, UsageFault.

## Tóm tắt

- Đứng trong project trước mọi lệnh.
- Ba tệp đầu vào ở src, startup, linker.
- Build tay, không cần make.
- Từ chương 07 dùng GDB với board hoặc QEMU.

## Đọc tiếp

Chương 02: chương trình cần quan sát.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
