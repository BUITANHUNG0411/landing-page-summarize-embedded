---
status: ai-draft
---
# Chương 04 – Kiểm tra công cụ trên Linux và Windows

> Bạn sẽ học: kiểm tra đủ công cụ trước khi build và debug · Cần biết trước: Bài 08 · Đầu vào → Công cụ → Đầu ra: terminal → các lệnh --version → phiên bản từng công cụ

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Thiếu một công cụ thì chỉ phát hiện ra giữa chừng. Kiểm tra trước giúp biết ngay máy có đủ để build, nạp và debug không.

## Khái niệm cần nắm

- Cần: GCC ARM, objcopy, make, Python 3, OpenOCD, GDB (`gdb-multiarch`).
- Trang này chỉ dùng Linux. Giáo trình có hướng dẫn Windows (MSYS2 UCRT64, `arm-none-eabi-gdb`), không trình bày ở đây.
- Không gõ đường dẫn Linux của người khác; dùng đường dẫn trên máy mình.

## Thực hành từng bước

### Bước 1 – In phiên bản từng công cụ

```bash
for v in "arm-none-eabi-gcc --version" "arm-none-eabi-objcopy --version" "make --version" "python3 --version" "openocd --version" "gdb-multiarch --version"; do $v 2>&1 | head -1; done
```

**Kết quả mong đợi:** mỗi lệnh in một dòng phiên bản, không có "command not found".

## Ví dụ output thật

```text
arm-none-eabi-gcc (Fedora 15.2.0-5.fc45) 15.2.0
GNU objcopy (Fedora 2.45-5.fc45) 2.45
GNU Make 4.4.1
Python 3.15.3
Open On-Chip Debugger 0.12.0+dev-snapshot (2026-07-22-00:00)
GNU gdb (Fedora Linux) 18.1-1.fc45
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Có GCC là đủ. → **Thực tế:** còn cần OpenOCD và GDB để debug trên chip.
- **Hiểu sai:** Fedora cần arm-none-eabi-gdb. → **Thực tế:** máy này dùng gdb-multiarch.
- **Hiểu sai:** Copy nguyên đường dẫn trong giáo trình là chạy được. → **Thực tế:** đường dẫn phụ thuộc máy.

## Tự kiểm tra

1. **Công cụ nào làm debug server?** Đáp án: OpenOCD.
2. **Trên máy này dùng GDB nào?** Đáp án: gdb-multiarch.
3. **Vì sao cần objcopy?** Đáp án: để tạo firmware.bin từ ELF.

## Tóm tắt

- Kiểm tra công cụ trước khi build.
- Linux dùng gdb-multiarch.
- Đường dẫn theo máy mình.

## Đọc tiếp

Chương 05 – Thực hành — Bước 1: Build và phân tích firmware.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
