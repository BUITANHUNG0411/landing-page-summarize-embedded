---
status: ai-draft
---
# Chương 05 – Bit Timing: làm sao chuyển tốc độ mà vẫn đọc đúng?

> Bạn sẽ học: tính TQ, bit-time, sample point, độ dài BRS, CRC delimiter và SSP · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: f_CAN 80 MHz và hai bộ timing → awk → 125 ns, 2 µs, 1,75 µs, 0,75 µs, 320 ns

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

CAN FD với BRS bật cần **hai bộ timing** và quy tắc chuyển giữa chúng. Đây là phần khó nhất so với Classical CAN.

## Khái niệm cần nắm

Controller CAN FD giả định, `f_CAN = 80 MHz`:

| Bộ timing | Prescaler | TQ | Sync + TSEG1 + TSEG2 | Bit-time | Sample point |
|---|---:|---:|---|---:|---:|
| Nominal | 10 | 125 ns | 1 + 12 + 3 = 16 TQ | 2 µs | 13/16 = 81,25% |
| Data | 5 | 62,5 ns | 1 + 5 + 2 = 8 TQ | 500 ns | 6/8 = 75% |

- Đây là tham số giả định để giải thích. STM32F103 chỉ có bxCAN, không có thanh ghi data timing. Không chép các số này vào bxCAN.
- **BRS**: dùng nominal tới sample point của BRS (13 × 125 ns = 1,625 µs), rồi dùng TSEG2 của data (2 × 62,5 ns = 125 ns). BRS dài 1,75 µs.
- **CRC delimiter**: chiều ngược lại: 375 ns ở data (tới sample point 75%), rồi TSEG2 nominal 3 × 125 ns = 375 ns. Tổng 0,75 µs.
- Độ trễ 120 ns đã bằng 24% của một data bit 500 ns. Mỗi receiver phải lấy mẫu đúng theo đồng hồ của chính nó và còn đủ phase margin.
- SJW, sai số clock, trễ transceiver phải phù hợp. Đúng công thức chưa đủ để mạng chạy.
- **TDC** (Transmitter Delay Compensation) và **SSP** (Secondary Sample Point): transmitter tự giám sát bit của nó sau trễ TXD→RXD. Ví dụ TDCV = 180 ns, TDCO = 140 ns thì SSP = 320 ns.
- SSP chỉ là mốc giám sát của transmitter. Sample point của receiver khác không dịch theo TDC. TDC không cứu được một mạng dây quá dài.

## Thực hành từng bước

### Bước 1 – Tính các thời gian

```bash
awk "BEGIN {
  tqn = 10/80e6; tqd = 5/80e6
  printf \"TQ_N=%.0f ns bit_N=%.0f ns SP_N=%.2f%%\n\", tqn*1e9, 16*tqn*1e9, 13/16*100
  printf \"TQ_D=%.1f ns bit_D=%.0f ns SP_D=%.0f%%\n\", tqd*1e9, 8*tqd*1e9, 6/8*100
  printf \"BRS=%.3f us CRCdel=%.3f us\n\", (13*tqn + 2*tqd)*1e6, (6*tqd + 3*tqn)*1e6
  printf \"120/500=%.0f%% SSP=%d ns\n\", 120/500*100, 180+140
}"
```

- `13*tqn + 2*tqd`: phần nominal tới sample point cộng TSEG2 của data.
- `6*tqd + 3*tqn`: phần data tới sample point cộng TSEG2 của nominal.

**Kết quả mong đợi:** khớp các số trong bảng và đoạn giải thích ở trên.

## Ví dụ output thật

```text
TQ_N=125 ns bit_N=2000 ns SP_N=81.25%
TQ_D=62.5 ns bit_D=500 ns SP_D=75%
BRS=1.750 us CRCdel=0.750 us
120/500=24% SSP=320 ns
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** BRS dài 2 µs hoặc 0,5 µs. → **Thực tế:** BRS là bit chuyển tiếp, dài 1,75 µs với bộ timing này.
- **Hiểu sai:** Sample point luôn ở 50%. → **Thực tế:** tính theo số TQ: 81,25% và 75% ở ví dụ.
- **Hiểu sai:** Có thể cấu hình CAN FD trên bxCAN bằng các số này. → **Thực tế:** bxCAN không có data timing.
- **Hiểu sai:** TDC dịch sample point của mọi receiver. → **Thực tế:** SSP chỉ là mốc giám sát của transmitter.
- **Hiểu sai:** Đúng công thức là mạng chạy được. → **Thực tế:** còn SJW, sai số clock, trễ transceiver và topology.
- **Hiểu sai:** Mọi node lấy mẫu cùng một nano giây. → **Thực tế:** mỗi node lấy mẫu theo đồng hồ của nó.

## Tự kiểm tra

1. **TQ nominal bằng bao nhiêu?** Đáp án: 125 ns = 10 / 80 MHz.
2. **Sample point data ở đâu?** Đáp án: 6/8 = 75%, tức 375 ns.
3. **BRS dài bao lâu với bộ timing này?** Đáp án: 1,75 µs = 1,625 + 0,125.
4. **CRC delimiter dài bao lâu?** Đáp án: 0,75 µs = 0,375 + 0,375.
5. **SSP tính thế nào trong ví dụ?** Đáp án: TDCV + TDCO = 180 + 140 = 320 ns.

## Tóm tắt

- Hai bộ timing: 16 TQ và 8 TQ.
- BRS và CRC delimiter là bit chuyển pha.
- TDC và SSP giúp transmitter tự giám sát.
- Các số là giả định, không dùng cho bxCAN.

## Đọc tiếp

Chương 06: CRC và stuffing mới.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
