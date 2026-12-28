---
status: ai-draft
---
# Chương 03 – USART tạo BREAK, SYNC, PID ở mức bit

> Bạn sẽ học: khung 8N1, BREAK 13 bit khác ngưỡng phát hiện 10/11 bit, và thời gian một frame ở 19.200 bit/s · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: 19.200 bit/s → shell, awk → bit của SYNC, bảng thời gian

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết mỗi phần chiếm bao nhiêu bit-time giúp hiểu vì sao timeout và khoảng nghỉ không phải con số tùy ý.

## Khái niệm cần nắm

- UART 8N1: start bit thấp, 8 bit dữ liệu LSB trước, stop bit cao. Byte 0x00 chỉ giữ thấp 9 bit-time.
- **BREAK LIN** giữ dominant ít nhất **13 bit-time**, rồi delimiter recessive. Gửi 0x00 không phải BREAK. `Lin_SendBreak()` dùng `USART_SendBreak(USART1)` (bit CR1.SBK).
- SYNC 0x55 gửi LSB trước: `1 0 1 0 1 0 1 0`, có start 0 và stop 1. Các cạnh luân phiên giúp đo timing, nhưng bản `Lin.c` này **không autobaud**.
- **Phát** BREAK ≥ 13 bit; **nhận**: CR2.LBDL chọn ngưỡng phát hiện 10 hoặc 11 bit; cờ SR.LBD báo. LBDL = 11 không làm BREAK phát chỉ 11 bit.
- BREAK có thể sinh một character lỗi kèm FE; đọc DR bừa sau BREAK có thể xóa luôn SYNC.

| Phần | Bit-time | Thời gian |
|---|---:|---:|
| BREAK | 13 | ≈ 677,08 µs |
| Delimiter | 1 | ≈ 52,08 µs |
| SYNC | 10 | ≈ 520,83 µs |
| PID | 10 | ≈ 520,83 µs |
| Header | 34 | ≈ 1,77 ms |
| RESPONSE 3 DATA + CS | 40 | ≈ 2,08 ms |
| Frame có 3 DATA | 74 | ≈ 3,85 ms |

- Đó là tổng bit tối thiểu, chưa gồm response space, inter-byte space, trễ ứng dụng. 3,85 ms không phải timeout của `Lin.c`.

## Thực hành từng bước

### Bước 1 – Các bit của SYNC trên dây

```bash
b=0x55; s="0"; for i in 0 1 2 3 4 5 6 7; do s="$s $(( (b >> i) & 1 ))"; done; echo "start..stop: $s 1"
```

**Kết quả mong đợi:** start 0, rồi 1 0 1 0 1 0 1 0, stop 1.

### Bước 2 – Thời gian ở 19.200 bit/s

```bash
awk "BEGIN { t = 1e6 / 19200; printf \"Tbit %.2f us\\n\", t; n = split(\"BREAK 13 Delimiter 1 SYNC 10 PID 10 Header 34 Response 40 Frame 74\", a, \" \"); for (i = 1; i < n; i += 2) printf \"%-9s %2d bit %8.2f us\\n\", a[i], a[i+1], a[i+1] * t }"
```

**Kết quả mong đợi:** Tbit ≈ 52,08 µs; header ≈ 1770,83 µs; frame ≈ 3854,17 µs.

### Bước 3 – Lời gọi phát BREAK

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -n "USART_SendBreak" Lin/Lin.c
```

## Ví dụ output thật

```text
start..stop: 0 1 0 1 0 1 0 1 0 1
```

```text
Tbit 52.08 us
BREAK     13 bit   677.08 us
Delimiter  1 bit    52.08 us
SYNC      10 bit   520.83 us
PID       10 bit   520.83 us
Header    34 bit  1770.83 us
Response  40 bit  2083.33 us
Frame     74 bit  3854.17 us
```

```text
559:    USART_SendBreak(USART1);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Gửi byte 0x00 là phát BREAK. → **Thực tế:** 0x00 chỉ thấp 9 bit-time; BREAK cần ≥ 13.
- **Hiểu sai:** LBDL = 11 nghĩa là BREAK phát 11 bit. → **Thực tế:** LBDL chỉ là ngưỡng phát hiện khi nhận.
- **Hiểu sai:** Thư viện tự dò baud từ SYNC. → **Thực tế:** không autobaud; hai bên phải cấu hình baud tương thích.
- **Hiểu sai:** 3,85 ms là timeout của frame. → **Thực tế:** đó chỉ là tổng bit tối thiểu.

## Tự kiểm tra

1. **BREAK LIN phải dài tối thiểu bao nhiêu bit-time?** Đáp án: ít nhất 13 bit-time, rồi delimiter.
2. **Một bit-time ở 19.200 bit/s dài bao lâu?** Đáp án: khoảng 52,08 µs.
3. **Header tối thiểu gồm bao nhiêu bit-time?** Đáp án: 34 bit-time (13 + 1 + 10 + 10).

## Tóm tắt

- 8N1, LSB trước.
- Phát 13 bit, phát hiện 10/11 bit.
- Thời gian tính là tối thiểu.

## Đọc tiếp

Chương 04 – Một byte đi từ chân RXD vào chương trình như thế nào?

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
