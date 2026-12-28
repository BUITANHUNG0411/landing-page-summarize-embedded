---
status: ai-draft
---
# Chương 01 – Một frame LIN thực sự xảy ra như thế nào?

> Bạn sẽ học: ai phát HEADER, ai phát RESPONSE và các bước của một frame ID 0x12 · Cần biết trước: Bài 17 · Đầu vào → Công cụ → Đầu ra: ID 0x12, DATA 88 FF 53 → shell → PID 0x92, checksum 0x91

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài 17 tính các trường trong RAM. Bài này đưa chúng ra dây: USART1 tạo tín hiệu, transceiver điều khiển đường LIN, USART1 bên nhận tạo ngắt và phần mềm quyết định dữ liệu nào hợp lệ. Thư viện có đúng hai file `Lin/Lin.h`, `Lin/Lin.c`, dùng cho cả master lẫn slave.

## Khái niệm cần nắm

- Phạm vi: unconditional frame ID 0–59, DATA 1–8 byte, checksum classic, enhanced, USART1 trên PA9 TX, PA10 RX. Chưa có LDF, diagnostic, sleep, wake, autobaud, event-triggered.
- Master **tạo HEADER**; node là publisher của ID mới phát **RESPONSE**.

| Trường | Ai phát | Ý nghĩa |
|---|---|---|
| BREAK | Master | Báo giao dịch mới |
| Break delimiter | Master | Khoảng recessive kết thúc BREAK |
| SYNC 0x55 | Master | Giúp xác định, kiểm thời gian bit |
| PID 0x92 | Master | ID 0x12 cộng hai parity bit |
| DATA 88 FF 53 | Slave publisher | Ba byte payload |
| CHECKSUM 0x91 | Slave publisher | Subscriber kiểm response |

- Header và response là một giao dịch, có thể do hai node gửi. PID không chứa độ dài hay kiểu checksum.

| Lượt | Master A | Slave B |
|---|---|---|
| 1 | Phát BREAK, delimiter | Phát hiện BREAK |
| 2 | Phát SYNC 0x55 | RXNE lấy 0x55 |
| 3 | Phát PID 0x92 | Kiểm parity, ID 0x12 |
| 4 | Đợi response | Tra Frames: ID 0x12 là PUBLISH |
| 5 | Nhận 88 FF 53 91 | Phát DATA và checksum |
| 6 | Kiểm checksum rồi ghi output | Đợi header kế |

- LIN không có ACK bắt buộc cuối response. Cờ truyền xong của USART chỉ chứng minh đường phát cục bộ xong.

## Thực hành từng bước

### Bước 1 – Tính PID và enhanced checksum

```bash
pid(){ i=$(( $1 )); p0=$(( ((i>>0)^(i>>1)^(i>>2)^(i>>4)) & 1 )); p1=$(( (~((i>>1)^(i>>3)^(i>>4)^(i>>5))) & 1 )); printf "0x%02X" $(( i | (p0<<6) | (p1<<7) )); }; cs(){ s=0; for b in "$@"; do s=$(( s + b )); [ $s -gt 255 ] && s=$(( s - 255 )); done; printf "0x%02X" $(( ~s & 0xFF )); }; p=$(pid 0x12); echo "PID $p"; echo "CS $(cs $p 0x88 0xFF 0x53)"
```

**Kết quả mong đợi:** PID 0x92, checksum 0x91.

## Ví dụ output thật

```text
PID 0x92
CS 0x91
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Master gửi lệnh rồi slave tự phát lúc nào cũng được. → **Thực tế:** slave chỉ phát response sau header của master.
- **Hiểu sai:** Master luôn phát DATA. → **Thực tế:** publisher của ID mới phát DATA.
- **Hiểu sai:** USART truyền xong là slave đã nhận. → **Thực tế:** LIN không có ACK; đó chỉ là đường phát cục bộ.

## Tự kiểm tra

1. **Ai luôn phát BREAK?** Đáp án: master.
2. **PID của ID 0x12 là gì?** Đáp án: PID = 0x92.
3. **PID có cho biết độ dài DATA không?** Đáp án: Không; độ dài và kiểu checksum tra theo bảng cấu hình.

## Tóm tắt

- Master phát header.
- Publisher phát response.
- Không có ACK.

## Đọc tiếp

Chương 02 – Kết nối hai STM32 qua transceiver LIN

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
