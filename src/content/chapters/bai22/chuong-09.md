---
status: ai-draft
---
# Chương 09 – Frame logic chưa phải tín hiệu phát trên dây

> Bạn sẽ học: TSS, FSS, BSS, FES và độ dài 128 bit của mô hình static · Cần biết trước: chương 08 · Đầu vào → Công cụ → Đầu ra: 12 byte logic → shell, awk → 128 bit, 12,8 µs ở 10 Mbit/s

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

12 byte logic gửi liền thành 96 bit thì receiver không nhận ra ranh giới byte. Trên dây còn có các chuỗi mã hóa bổ sung.

## Khái niệm cần nắm

- **TSS** (Transmission Start Sequence): chuỗi LOW trước frame.
- **FSS** (Frame Start Sequence): đánh dấu đầu frame.
- **BSS** (Byte Start Sequence): hai bit `1,0` trước mỗi byte. Không phải bit stuffing kiểu CAN.
- **FES** (Frame End Sequence): đánh dấu kết thúc.
- **Channel Idle Delimiter**: 11 bit recessive, rồi channel idle. Codec static của Bài 23 chưa tạo phần này.

```text
BSS  DATA=0x60
10   01100000
     ^ bit DATA đầu tiên, không phải bit BSS
```

- Mô hình: TSS 5 bit, FSS 1, mỗi byte 2 + 8, FES 2: 5 + 1 + 12 × 10 + 2 = **128 bit**.
- 128 bit là 51,2 µs ở 2,5 Mbit/s; 25,6 µs ở 5 Mbit/s; 12,8 µs ở 10 Mbit/s.
- 12,8 µs **không** phải thời gian chiếm slot: còn idle delimiter, idle, offset, sai số clock.
- **DTS** (Dynamic Trailing Sequence) dùng cho dynamic frame. Bài 23 chưa có DTS.
- CRC **không** tính trên TSS, FSS, BSS, FES.

## Thực hành từng bước

### Bước 1 – Tính độ dài và thời gian

```bash
echo $(( 5 + 1 + 12 * (2 + 8) + 2 )) bit; for r in 2.5 5 10; do awk -v r=$r "BEGIN {printf \"%s Mbit/s: %.1f us\n\", r, 128/r}"; done
echo "obase=2; $((0x60))" | bc
```

`bc` bỏ số 0 đầu: `1100000` là `01100000`.

**Kết quả mong đợi:** 128 bit; 51,2, 25,6, 12,8 µs.

## Ví dụ output thật

```text
128 bit
2.5 Mbit/s: 51.2 us
5 Mbit/s: 25.6 us
10 Mbit/s: 12.8 us
1100000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** BSS là bit stuffing như CAN. → **Thực tế:** BSS đứng trước mọi byte, cố định.
- **Hiểu sai:** 12,8 µs là thời gian chiếm slot. → **Thực tế:** còn idle, offset và sai số clock.
- **Hiểu sai:** CRC tính cả TSS và BSS. → **Thực tế:** CRC chỉ tính trên trường logic.
- **Hiểu sai:** Codec Bài 23 là bộ mã hóa FlexRay hoàn chỉnh. → **Thực tế:** chưa có DTS và lấy mẫu bit thật.
- **Hiểu sai:** 128 bit fit là cấu hình 10 µs/MT hợp lệ. → **Thực tế:** không suy ngược được như vậy.

## Tự kiểm tra

1. **BSS gồm những bit nào?** Đáp án: hai bit 1 rồi 0 trước mỗi byte.
2. **Mô hình static dài bao nhiêu bit?** Đáp án: bằng 128 bit.
3. **128 bit ở 10 Mbit/s là bao lâu?** Đáp án: 12,8 µs.
4. **CRC có tính trên FES không?** Đáp án: Không.
5. **DTS dùng cho loại frame nào?** Đáp án: dynamic frame.

## Tóm tắt

- Frame trên dây có TSS, FSS, BSS, FES.
- Mô hình: 128 bit.
- Thời gian bit chưa phải thời gian slot.
- CRC chỉ trên trường logic.

## Đọc tiếp

Chương 10: CRC-11 và CRC-24.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
