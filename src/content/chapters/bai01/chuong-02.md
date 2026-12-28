---
status: ai-draft
---
# Chương 02 – Chuẩn bị công cụ

> Bạn sẽ học: hai công cụ cần cài, tên lệnh GDB trên từng hệ điều hành, kiểm tra sau cài đặt và cách mở hai cửa sổ A, B · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: máy đã cài công cụ → command -v, --version → đường dẫn và phiên bản OpenOCD, GDB, hai tệp cấu hình

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tìm thấy chương trình chưa đủ: phải chạy được và in phiên bản. Kiểm trước khi cắm ST-Link giúp tách lỗi cài đặt khỏi lỗi phần cứng.

## Khái niệm cần nắm

| Công cụ | Vai trò | Tên lệnh |
|---|---|---|
| OpenOCD | Giao tiếp ST-Link, cung cấp kết nối cho GDB | `openocd` |
| GDB hỗ trợ ARM | Nhập lệnh quan sát MCU | `arm-none-eabi-gdb` hoặc `gdb-multiarch` |

- Course dùng OpenOCD 0.12 với hai tệp có sẵn trong bộ cài: `interface/stlink.cfg` (ST-Link) và `target/stm32f1x.cfg` (STM32F1). Không cần tự viết tệp cấu hình.
- GDB có trong Arm GNU Toolchain; trên Linux có thể dùng `gdb-multiarch`, lệnh bên trong GDB giống nhau.
- Windows: PowerShell `Get-Command`, `--version`; macOS, Linux: `command -v`, `--version`. `command not found` hoặc `The term ... is not recognized` → kiểm thư mục `bin` trong PATH; Windows mở PowerShell mới sau khi sửa PATH.
- Nhiều bản OpenOCD hoặc GDB → kiểm đường dẫn để biết đang dùng bản nào. Đạt khi cả hai in được phiên bản mà không lỗi khởi chạy.
- Hai cửa sổ: **A** chạy OpenOCD, **B** chạy GDB. Lệnh khởi động nhập ở dấu nhắc hệ điều hành; lệnh GDB chỉ nhập sau khi thấy `(gdb)`. Không chép dấu nhắc `$` hay `(gdb)` cùng lệnh.

## Thực hành từng bước

### Bước 1 – Tìm hai chương trình

```bash
command -v openocd; command -v gdb-multiarch
```

### Bước 2 – In phiên bản

```bash
openocd --version 2>&1 | head -1; gdb-multiarch --version | head -1
```

**Kết quả mong đợi:** cả hai in phiên bản, không lỗi khởi chạy.

### Bước 3 – Hai tệp cấu hình đi kèm OpenOCD

```bash
ls /usr/share/openocd/scripts/interface/stlink.cfg /usr/share/openocd/scripts/target/stm32f1x.cfg
```

**Kết quả mong đợi:** đường dẫn thư mục script có thể khác theo bộ cài.

## Ví dụ output thật

```text
/usr/bin/openocd
/usr/local/bin/gdb-multiarch
```

```text
Open On-Chip Debugger 0.12.0+dev-snapshot (2026-07-22-00:00)
GNU gdb (Fedora Linux) 18.1-1.fc45
```

```text
/usr/share/openocd/scripts/interface/stlink.cfg
/usr/share/openocd/scripts/target/stm32f1x.cfg
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** `command -v openocd` tìm thấy đường dẫn là cài xong. → **Thực tế:** phải chạy được `openocd --version`; báo thiếu thư viện thì chưa xong.
- **Hiểu sai:** Sửa PATH trên Windows xong dùng tiếp cửa sổ cũ. → **Thực tế:** mở PowerShell mới rồi thử lại.
- **Hiểu sai:** Chép cả dấu nhắc `(gdb)` vào lệnh. → **Thực tế:** chỉ nhập phần lệnh sau dấu nhắc.

## Tự kiểm tra

1. **Trên Ubuntu/Debian dùng tên lệnh GDB nào?** Đáp án: gdb-multiarch thay cho arm-none-eabi-gdb.
2. **Hai tệp cấu hình OpenOCD của bài là gì?** Đáp án: interface/stlink.cfg và target/stm32f1x.cfg.
3. **Khi nào bước kiểm tra cài đặt đạt?** Đáp án: khi cả OpenOCD và GDB đều in được phiên bản mà không báo lỗi khởi chạy.
4. **Cửa sổ nào chạy OpenOCD?** Đáp án: cửa sổ A; cửa sổ B chạy GDB.

## Tóm tắt

- Kiểm cả đường dẫn và phiên bản.
- Hai tệp cấu hình có sẵn.
- A chạy OpenOCD, B chạy GDB.

## Đọc tiếp

Chương 03 – Đấu nối phần cứng

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
