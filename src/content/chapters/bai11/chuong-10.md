---
status: ai-draft
---
# Chương 10 – Thực hành — Bước 6: Đo điện áp với nguồn xác nhận

> Bạn sẽ học: lập bảng đo điện áp thật thay vì điền kết quả giả · Cần biết trước: Chương 09 · Đầu vào → Công cụ → Đầu ra: VIN, VREF+ đo bằng đồng hồ → awk, GDB (cần board) → mã kỳ vọng và bảng so sánh

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mã ADC chỉ có ý nghĩa khi biết điện áp thật ở PA0 và VREF+. Phải đo bằng đồng hồ rồi so.

## Khái niệm cần nắm

- Chỉ làm khi có nguồn analog kiểm soát được, đã đo trước, chung GND với board.
- Mỗi mức (ví dụ khoảng 0,5; 1,0; 1,5; 2,0 V, không vượt giới hạn chân): đo lại VIN, reset, đóng băng như Chương 09, lấy trung bình 16 mã, quy đổi theo VREF+ **đo thật**.
- Ghi bảng: lượt, VIN đo bằng DMM, VREF+ đo, mã trung bình từ GDB, điện áp ước lượng, chênh lệch. Không điền sẵn kết quả.
- Không dùng mã đọc khi PA0 thả nổi làm phép hiệu chuẩn.
- Nguồn trở kháng cao có thể cần sample time dài hơn; điện dung đầu vào ảnh hưởng kết quả.

## Thực hành từng bước

### Bước 1 – Tính mã kỳ vọng cho các mức thử

Giả định VREF+ = 3,300 V; trên board phải thay bằng giá trị đo.

```bash
awk "BEGIN { for (i = 1; i <= 4; i++) { v = i * 0.5; printf \"%.1f V -> ma ky vong %d\\n\", v, int(v * 4095 / 3.3 + 0.5) }; printf \"ma 1950 -> %.3f V (gia dinh VREF+ 3,300 V)\\n\", 1950 * 3.3 / 4095 }"
```

## Cần mạch – tạm bỏ qua

- Đo VIN và VREF+ bằng đồng hồ, reset, đóng băng, `x/16uh &AdcSnapshot`, tính trung bình và chênh lệch.
- Chưa chạy trên board.

## Ví dụ output thật

```text
0.5 V -> ma ky vong 620
1.0 V -> ma ky vong 1241
1.5 V -> ma ky vong 1861
2.0 V -> ma ky vong 2482
ma 1950 -> 1.571 V (gia dinh VREF+ 3,300 V)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Quy đổi bằng 3,300 V là đủ. → **Thực tế:** phải dùng VREF+ đo thật trên board.
- **Hiểu sai:** PA0 thả nổi cho mã dùng làm hiệu chuẩn được. → **Thực tế:** mã khi thả nổi không phải phép đo.
- **Hiểu sai:** Điền bảng bằng số mong đợi. → **Thực tế:** chỉ ghi số đo thật.

## Tự kiểm tra

1. **Cần đo những gì cho mỗi lượt?** Đáp án: VIN bằng DMM, VREF+ đo, mã trung bình 16 mẫu từ GDB.
2. **Mã 1950 với VREF+ 3,300 V tương ứng khoảng bao nhiêu volt?** Đáp án: khoảng 1,571 V, chỉ là quy đổi lý thuyết.
3. **Vì sao không dùng mã khi PA0 thả nổi?** Đáp án: chân không có nguồn xác định nên mã không biểu diễn điện áp nào.

## Tóm tắt

- Đo VIN và VREF+ thật.
- Trung bình 16 mã từ snapshot.
- Không điền kết quả giả.

## Đọc tiếp

Chương 11 – Thực hành — Bước 7: Kết thúc an toàn và rollback.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
