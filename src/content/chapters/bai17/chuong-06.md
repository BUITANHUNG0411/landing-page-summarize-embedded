---
status: ai-draft
---
# Chương 06 – Checksum: làm sao phát hiện response có byte bị sai?

> Bạn sẽ học: tính classic 0x24 và enhanced 0x91 bằng phép cộng có carry quay vòng · Cần biết trước: chương 05 · Đầu vào → Công cụ → Đầu ra: PID 92, DATA 88 FF 53 → vòng lặp shell → hai checksum

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Parity PID không phát hiện lỗi trong DATA. Byte checksum ở cuối response làm việc đó.

## Khái niệm cần nắm

- **Classic**: tổng bắt đầu bằng 0, chỉ cộng DATA.
- **Enhanced**: tổng bắt đầu bằng PID rồi cộng DATA. Hệ thống chọn kiểu nào theo cấu hình, không nhìn PID mà biết.
- **ID 60 và 61** (chẩn đoán) luôn dùng classic.
- **End-around carry**: tổng vượt 0xFF thì giữ 8 bit thấp rồi cộng 1. Cuối cùng đảo tám bit.

| Phép cộng | Classic | Enhanced |
|---|---|---|
| Ban đầu | 00 | 92 |
| Cộng 88 | 88 | 1B |
| Cộng FF | 88 | 1B |
| Cộng 53 | DB | 6E |
| Đảo tám bit | **24** | **91** |

```text
0x92 + 0x88 = 0x11A
0x11A = [carry 1] [8 bit thấp 0x1A]

Cộng carry trở lại:
0x1A + 0x01 = 0x1B
```

- Không được chỉ cắt 8 bit thấp mà bỏ carry. Kết quả đó không phải checksum LIN.
- `LinFrame_ValidateChecksum` tính lại rồi so: 0x91 hợp lệ, 0x90 trả `LIN_FRAME_CHECKSUM_MISMATCH`.
- Checksum phát hiện lỗi dữ liệu. Nó không chống giả mạo, không bắt mọi lỗi, và không cho biết byte nào hỏng.

## Thực hành từng bước

### Bước 1 – Tính hai checksum

```bash
sum=0x92
for d in 0x88 0xFF 0x53; do sum=$(( sum + d )); [ $sum -gt 255 ] && sum=$(( (sum & 0xFF) + 1 )); printf "%02X " $sum; done
printf "=> 0x%02X\n" $(( ~sum & 0xFF ))
sum=0
for d in 0x88 0xFF 0x53; do sum=$(( sum + d )); [ $sum -gt 255 ] && sum=$(( (sum & 0xFF) + 1 )); printf "%02X " $sum; done
printf "=> 0x%02X\n" $(( ~sum & 0xFF ))
```

- Dòng đầu bắt đầu bằng PID 0x92: enhanced.
- Khối sau bắt đầu bằng 0: classic.
- Vòng in tổng sau mỗi byte, khớp từng hàng của bảng.

**Kết quả mong đợi:** enhanced 0x91, classic 0x24.

## Ví dụ output thật

```text
1B 1B 6E => 0x91
88 88 DB => 0x24
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Parity PID đủ bảo vệ DATA. → **Thực tế:** DATA cần checksum riêng.
- **Hiểu sai:** Cộng rồi cắt 8 bit là đủ. → **Thực tế:** phải cộng carry quay lại rồi mới đảo bit.
- **Hiểu sai:** Nhìn PID là biết classic hay enhanced. → **Thực tế:** do cấu hình hệ thống quyết định.
- **Hiểu sai:** Checksum sai cho biết byte nào hỏng. → **Thực tế:** chỉ báo có lỗi.
- **Hiểu sai:** Checksum chống giả mạo. → **Thực tế:** đó chỉ là cơ chế phát hiện lỗi.
- **Hiểu sai:** ID chẩn đoán dùng enhanced như frame thường. → **Thực tế:** ID 60, 61 luôn dùng classic.

## Tự kiểm tra

1. **Enhanced checksum của PID 92, DATA 88 FF 53 là gì?** Đáp án: 0x91.
2. **Classic checksum của cùng DATA là gì?** Đáp án: 0x24.
3. **0x92 + 0x88 sau khi cộng carry bằng bao nhiêu?** Đáp án: 0x1B.
4. **Nhận checksum 0x90 thì ValidateChecksum trả gì?** Đáp án: LIN_FRAME_CHECKSUM_MISMATCH.
5. **ID nào luôn dùng classic?** Đáp án: ID 60 và 61.

## Tóm tắt

- Classic chỉ cộng DATA, enhanced cộng thêm PID.
- Cộng carry quay vòng rồi đảo bit.
- Ví dụ: classic 0x24, enhanced 0x91.
- Checksum chỉ phát hiện lỗi.

## Đọc tiếp

Chương 07: ghép thành một frame hoàn chỉnh.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
