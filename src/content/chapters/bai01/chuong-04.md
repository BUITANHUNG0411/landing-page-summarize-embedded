---
status: ai-draft
---
# Chương 04 – Thực hành trên hai cửa sổ lệnh

> Bạn sẽ học: chạy OpenOCD ở cửa sổ A, mở GDB ở cửa sổ B, kết nối và đọc dữ liệu, bật tắt LED PC13 bằng lệnh, kết thúc đúng nhánh và ý nghĩa từng phần của lệnh · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: OpenOCD, GDB chưa có board → openocd, gdb-multiarch → thông báo thiếu probe, Connection refused

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một phiên quan sát có thứ tự: server trước, GDB sau, đọc trước, ghi sau, và kết thúc theo đúng việc đã làm để board không giữ cấu hình thử nghiệm.

## Khái niệm cần nắm

- Không cần nạp sẵn chương trình blink: board chưa có firmware hợp lệ vẫn đọc được thông tin chip và thử GPIO qua SWD. CPU sẽ được dừng khi kết nối và đọc thanh ghi. Phần LED ghi RCC/GPIOC, không ghi Flash.
- **Cửa sổ A**: `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg`. Chờ dòng `Listening on port 3333 for gdb connections`; dòng này chỉ có ý nghĩa sau khi MCU đã được nhận.
- **Cửa sổ B**: `arm-none-eabi-gdb -q -nx` hoặc `gdb-multiarch -q -nx`, chờ `(gdb)`. Khối đọc: `set pagination off`, `target extended-remote 127.0.0.1:3333`, `monitor halt`, `monitor targets`, `monitor mdw 0xE000ED00 1`, `monitor mdw 0xE0042000 1`, `monitor mdh 0x1FFFF7E0 1`, `monitor mdw 0x1FFFF7E8 3`, `monitor mdw 0x08000000 8`, `monitor mdw 0x20000000 8`, `monitor reg pc force`, `monitor reg sp force`, `monitor reg lr force`, `monitor reg xpsr force`.

| Nhóm kết quả | Nhận biết | Cần quan sát |
|---|---|---|
| CPUID | Dòng `0xe000ed00` | Thông tin lõi |
| IDCODE | Dòng `0xe0042000` | Mã nhóm thiết bị, phiên bản silicon |
| Flash size | Dòng `0x1ffff7e0` | `0040` là 64 KiB |
| UID | Ba word từ `0x1ffff7e8` | Mã 96 bit |
| Flash | Dòng `0x08000000`, `0x08000010` | Tám word, 32 byte |
| SRAM | Dòng `0x20000000`, `0x20000010` | Tám word, 32 byte |
| Thanh ghi CPU | `pc`, `sp`, `lr`, `xpsr` | Bốn giá trị khi CPU dừng |

- Cảnh báo thiếu tệp thực thi/symbol có thể xuất hiện vì chưa mở ELF; khác lỗi không truy cập được MCU.
- **LED PC13** (nối 3V3 → điện trở → LED → PC13, sáng khi PC13 thấp): chuẩn bị `monitor halt`, `monitor mmw 0x40021018 0x00000010 0`, `monitor mww 0x40011010 0x00002000`, `monitor mmw 0x40011004 0x00600000 0x00F00000`; bật `monitor mww 0x40011010 0x20000000`; tắt `monitor mww 0x40011010 0x00002000`. Nhập từng dòng, kiểm không lỗi rồi mới nhập dòng sau.
- **Kết thúc**: chỉ đọc → có thể `monitor resume`, `monitor targets` (báo `running`); đã ghi `mmw`/`mww` → bỏ resume, giữ CPU dừng. Rồi `detach`, `quit`. Cửa sổ A: Ctrl+C; nếu đã ghi RCC/GPIO thì rút USB ST-Link rồi cắm lại.

| Thành phần | Ý nghĩa |
|---|---|
| `-f interface/stlink.cfg` | Cấu hình ST-Link; đặt trước cấu hình MCU |
| `-f target/stm32f1x.cfg` | Họ STM32F1, cách truy cập lõi/Flash |
| GDB `-q` / `-nx` | Giảm thông báo / bỏ qua tệp thiết lập người dùng |
| `target extended-remote 127.0.0.1:3333` | Kết nối GDB server trên chính máy, cổng 3333 |
| `monitor` | Chuyển phần lệnh phía sau cho OpenOCD |

- Course: với bộ HLA, OpenOCD tự chọn SWD, hiển thị `hla_swd`, tốc độ ban đầu 1.000 kHz. Bản OpenOCD 0.12.0+dev trên máy này, khi chưa có probe, báo `auto-selecting transport "swd (dapdirect)"` thay vì `hla_swd`; với ST-Link thật cần xem thông báo thực tế. Chưa dùng ELF nên chưa ánh xạ được địa chỉ về tên hàm, biến, dòng mã.

## Thực hành từng bước

### Bước 1 – Cửa sổ A khi chưa có probe

```bash
timeout 15 openocd -f interface/stlink.cfg -f target/stm32f1x.cfg 2>&1 | grep -E "Error|Warn|Listening"; echo "exit ${PIPESTATUS[0]}"
```

**Kết quả mong đợi:** không có dòng Listening on port 3333 nếu chưa nhận được probe.

### Bước 2 – Cửa sổ B kết nối khi chưa có server

```bash
timeout 20 gdb-multiarch -q -nx -batch -ex "set tcp auto-retry off" -ex "target extended-remote 127.0.0.1:3333" 2>&1 | tail -1
```

**Kết quả mong đợi:** `Connection refused` khi cửa sổ A không chạy.

### Bước 3 – Địa chỉ đầu mỗi dòng khi đọc tám word

```bash
for base in 0x08000000 0x20000000; do for l in 0 1; do printf "dong %d: 0x%08x (4 word)\n" $l $(( base + 16 * l )); done; done
```

**Kết quả mong đợi:** 0x08000000, 0x08000010, 0x20000000, 0x20000010.

## Cần mạch – tạm bỏ qua

- Cửa sổ A chạy OpenOCD. Kết quả mong đợi (course): `Info : stm32f1x.cpu: hardware has 6 breakpoints, 4 watchpoints` và `Info : Listening on port 3333 for gdb connections`.
- Cửa sổ B dán khối đọc. Kết quả mong đợi (course): trạng thái `halted` và dữ liệu ở các địa chỉ đã yêu cầu; ví dụ minh họa của course có `0xe000ed00: 411fc231`, `0xe0042000: 20036410`, `0x1ffff7e0: 0040`.
- Phần LED: sau bước bật LED PC13 sáng; sau bước tắt LED tắt.
- Kết thúc đúng nhánh (mục Kết thúc ở trên); Ctrl+C ở cửa sổ A.
- Chưa chạy trên board.

## Ví dụ output thật

```text
Warn : DEPRECATED: auto-selecting transport "swd (dapdirect)". Use 'transport select swd' to suppress this message.
Info : Listening on port 6666 for tcl connections
Info : Listening on port 4444 for telnet connections
Error: open failed
exit 1
```

```text
could not connect: Connection refused.
```

```text
dong 0: 0x08000000 (4 word)
dong 1: 0x08000010 (4 word)
dong 0: 0x20000000 (4 word)
dong 1: 0x20000010 (4 word)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Phải nạp blink trước mới đọc được chip. → **Thực tế:** board chưa có firmware hợp lệ vẫn đọc được qua SWD.
- **Hiểu sai:** Thấy `Listening on port 3333` là MCU đã nhận. → **Thực tế:** dòng này chỉ có ý nghĩa khi trước đó không còn lỗi nhận target.
- **Hiểu sai:** Đã thử LED thì `monitor resume` là xong. → **Thực tế:** đã ghi mmw/mww thì bỏ resume, đóng công cụ rồi cho board khởi động lại.
- **Hiểu sai:** Cảnh báo thiếu symbol là lỗi kết nối MCU. → **Thực tế:** chỉ vì chưa mở ELF.
- **Hiểu sai:** Số Flash, SRAM, UID phải giống ví dụ. → **Thực tế:** ví dụ là minh họa, không phải kết quả đo của board đang dùng.

## Tự kiểm tra

1. **Cổng GDB server của OpenOCD trong bài là bao nhiêu?** Đáp án: cổng 3333 trên 127.0.0.1.
2. **Lệnh nào bật LED PC13?** Đáp án: monitor mww 0x40011010 0x20000000.
3. **Đã nhập ít nhất một lệnh mmw hoặc mww thì kết thúc thế nào?** Đáp án: bỏ khối resume, detach, quit, đóng OpenOCD rồi cho board khởi động lại.
4. **Tiền tố monitor làm gì?** Đáp án: chuyển phần lệnh phía sau cho OpenOCD.

## Tóm tắt

- Server trước, GDB sau.
- Đọc trước, ghi sau, từng dòng.
- Kết thúc theo nhánh đã làm.

## Đọc tiếp

Chương 05 – Đọc hiểu thông tin chip và bộ nhớ

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
