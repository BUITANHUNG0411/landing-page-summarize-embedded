---
status: ai-draft
---
# Chương 02 – Nhắc UART vừa đủ: tại sao một byte không thể thay BREAK?

> Bạn sẽ học: một byte 8N1 dài bao nhiêu bit-time và vì sao 0x00 không phải BREAK · Cần biết trước: chương 01 · Đầu vào → Công cụ → Đầu ra: baud 19200 → awk → độ dài bit-time

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

LIN dựng trên UART. Bạn cần thấy vì sao byte 0x00 vẫn chỉ là một byte bình thường, nên LIN phải có một dấu mốc riêng là BREAK.

## Khái niệm cần nắm

- **8N1**: 1 start bit (0), 8 data bit từ D0 đến D7, 1 stop bit (1). Tổng **10 bit-time**.
- Byte `0x00`: start 0 cộng 8 bit 0 là **9 bit-time thấp**, rồi stop bit 1 kéo đường về cao.
- **BREAK** của LIN: dominant liên tục **ít nhất 13 bit-time**, rồi **delimiter** recessive ít nhất 1 bit-time.

| Đại lượng | Con số | Nói về gì |
|---|---:|---|
| UART 0x00 ở 8N1 | 9 bit-time thấp | Start + tám bit 0 |
| BREAK phía phát | ≥ 13 bit-time | Điều kiện của trường BREAK |
| Ngưỡng nhận BREAK của USART STM32F103 | 10 hoặc 11 bit-time | Chọn bằng bit LBDL |

- Ngưỡng nhận thấp hơn 13 để chịu được sai lệch clock giữa hai thiết bị. Con số 12 không phải quy định chung.
- LINEN, SBK, LBDL, LBD được học ở Bài 18.

## Thực hành từng bước

### Bước 1 – Tính một bit-time ở 19200 baud

```bash
awk "BEGIN {printf \"%.3f us\n\", 1e6/19200}"
```

**Kết quả mong đợi:** khoảng 52,083 µs. Đây là phép đổi đơn vị, không phải phép đo trên chân STM32.

## Ví dụ output thật

```text
52.083 us
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Một byte 8N1 dài 8 bit-time. → **Thực tế:** dài 10 bit-time, gồm start và stop.
- **Hiểu sai:** Gửi 0x00 là tạo BREAK. → **Thực tế:** 0x00 chỉ có 9 bit-time thấp rồi stop bit kéo lên cao.
- **Hiểu sai:** BREAK phải đúng 12 bit 0. → **Thực tế:** phía phát ít nhất 13; phía nhận dùng ngưỡng 10 hoặc 11.
- **Hiểu sai:** UART gửi bit cao trước. → **Thực tế:** UART gửi D0 (bit thấp) trước.
- **Hiểu sai:** 52,083 µs là số đo trên chân. → **Thực tế:** đó chỉ là phép tính danh định.

## Tự kiểm tra

1. **Một byte 8N1 dài bao nhiêu bit-time?** Đáp án: bằng 10 bit-time.
2. **Byte 0x00 giữ mức thấp bao lâu?** Đáp án: 9 bit-time, rồi stop bit lên cao.
3. **BREAK phía phát dài ít nhất bao nhiêu?** Đáp án: 13 bit-time dominant.
4. **Bit nào của STM32F103 chọn ngưỡng nhận BREAK?** Đáp án: LBDL.
5. **Một bit-time ở 19200 baud khoảng bao lâu?** Đáp án: khoảng 52,083 µs.

## Tóm tắt

- 8N1 = 10 bit-time.
- 0x00 vẫn là byte bình thường.
- BREAK dài hơn mọi byte UART.
- Ngưỡng nhận BREAK thấp hơn độ dài phát.

## Đọc tiếp

Chương 03: LIN header gồm những gì.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
