---
status: ai-draft
---
# Chương 07 – Đồng bộ clock: điều gì xảy ra nếu A và B không đếm như nhau?

> Bạn sẽ học: độ lệch 100 ppm, offset correction, rate correction và lỗi làm tròn sớm · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: B nhanh hơn A 100 ppm → shell, awk → 500 ns mỗi cycle, 1 ns sau 100 cycle

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Lịch đẹp trên giấy vô nghĩa nếu Engine nghĩ đã tới slot 2 trong khi Cluster còn ở slot 1. FlexRay có cơ chế đồng bộ đồng hồ phân tán.

## Khái niệm cần nắm

- **ppm**: phần triệu. B nhanh hơn A 100 ppm: lệch 0,0001.
- Một cycle 5 ms: B đi trước 5.000.000 ns × 100 / 1.000.000 = **500 ns**.

| Cycle | Thời gian | B đi trước A |
|---:|---:|---:|
| 1 | 5 ms | 500 ns |
| 2 | 10 ms | 1.000 ns |
| 3 | 15 ms | 1.500 ns |
| 10 | 50 ms | 5.000 ns |
| 100 | 500 ms | 50.000 ns |

- **Offset error**: B đang chỉ nhanh hơn một khoảng. **Rate error**: mỗi cycle B lại nhanh thêm.
- Chỉ sửa offset mỗi cycle: trước sửa luôn +500, sau sửa 0. Tốc độ B chưa đổi.
- Không sửa 3 cycle rồi sửa rate: offset còn +1.500 ns, nhưng không tăng thêm. Muốn về 0 vẫn cần sửa offset.
- `MaxCorrectionNs = 2000`: offset +5.000 ns chỉ được sửa tối đa −2.000 ns mỗi lần.
- **Làm tròn sớm**: 1 ppm × 10 µs = 0,01 ns mỗi cycle. Chia trước khi cộng thì mỗi lần ra 0. `FlexRayClock_Advance()` giữ phần dư `FractionA`, `FractionB`: sau 100 cycle được 1 ns.
- `CorrectRate()` dùng ppm biết trước trong Config. Controller thật phải ước lượng từ nhiều **sync frame**, dùng **Fault Tolerant Midpoint**, và áp dụng ở thời điểm protocol quy định.
- FlexRay **không có một đồng hồ vật lý toàn mạng**.

## Thực hành từng bước

### Bước 1 – Tính độ lệch

```bash
echo $(( 5000000 * 100 / 1000000 )) ns; for c in 1 2 3 10 100; do printf "%d:%d " $c $(( c * 500 )); done; echo
awk "BEGIN {printf \"%.2f ns/cycle, 100 cycle = %.0f ns\n\", 10000*1/1e6, 100*10000*1/1e6}"
```

- Dòng 1: độ lệch mỗi cycle và sau 1, 2, 3, 10, 100 cycle (không sửa).
- Dòng 2: trường hợp 1 ppm với cycle 10 µs, tính bằng số thực.

**Kết quả mong đợi:** 500 ns; 500, 1000, 1500, 5000, 50000; 0,01 ns/cycle và 1 ns sau 100 cycle.

## Ví dụ output thật

```text
500 ns
1:500 2:1000 3:1500 10:5000 100:50000 
0.01 ns/cycle, 100 cycle = 1 ns
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đồng bộ một lần là đủ. → **Thực tế:** rate error làm lệch lại mỗi cycle.
- **Hiểu sai:** Sửa offset cũng sửa tốc độ. → **Thực tế:** offset và rate là hai phép sửa riêng.
- **Hiểu sai:** Sửa rate xóa luôn lệch cũ. → **Thực tế:** +1.500 ns còn lại cần sửa offset.
- **Hiểu sai:** Số nhỏ 0,01 ns có thể bỏ qua. → **Thực tế:** làm tròn sớm làm mất cả 1 ns sau 100 cycle.
- **Hiểu sai:** Controller thật biết trước ppm. → **Thực tế:** phải ước lượng từ sync frame.
- **Hiểu sai:** FlexRay có một đồng hồ chung. → **Thực tế:** mỗi node có đồng hồ riêng, đồng bộ trong giới hạn.

## Tự kiểm tra

1. **100 ppm trên 5 ms là bao nhiêu ns?** Đáp án: 500 ns.
2. **Không sửa, sau 3 cycle B đi trước bao nhiêu?** Đáp án: 1.500 ns.
3. **Sửa rate sau C3 thì C4 lệch bao nhiêu?** Đáp án: vẫn 1.500 ns.
4. **Vì sao phải giữ phần dư FractionA, FractionB?** Đáp án: để 0,01 ns mỗi cycle không bị làm tròn thành 0.
5. **Controller thật biết độ lệch nhờ đâu?** Đáp án: so thời điểm nhận sync frame với thời điểm dự kiến.

## Tóm tắt

- 100 ppm = 500 ns mỗi cycle 5 ms.
- Offset sửa vị trí, rate sửa tốc độ.
- Không làm tròn trước khi cộng dồn.
- Mạng thật dùng sync frame và FTM.

## Đọc tiếp

Chương 08: từ RPM tới Header, Payload và Trailer.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
