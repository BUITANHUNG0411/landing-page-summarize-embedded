---
status: ai-draft
---
# Chương 01 – Kiến thức nền phải hiểu trước khi nạp

> Bạn sẽ học: ADC 12-bit lượng tử hóa thế nào, sampling time, giới hạn clock ADC, và DMA chép mẫu ra sao · Cần biết trước: Bài 08, Bài 10 · Đầu vào → Công cụ → Đầu ra: VREF+, ADCCLK, PCLK2 → awk, shell → 0,806 mV/LSB, 5,667 µs/mẫu, bộ chia ADC

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Nếu CPU tự chờ cờ EOC rồi đọc `ADC1->DR`, nó mất thời gian cho việc lặp lại. DMA chép mẫu sang RAM thay CPU. Trước khi nạp, cần hiểu mã ADC, thời gian một mẫu và đường dữ liệu.

## Khái niệm cần nắm

- Đường dữ liệu: PA0 → ADC1 → DR → DMA1 Channel 1 → SRAM (buffer 16 mẫu).
- ADC 12-bit cho mã 0 đến 4095. Giả định VREF+ = VDDA = 3,300 V: một bước khoảng 0,806 mV.
- Quy đổi gần đúng: V_IN ≈ Code × VREF+ / 4095. Sai số thật còn do offset, gain, nhiễu, nguồn tham chiếu, trở kháng tín hiệu.
- Sample-and-hold cần thời gian lấy mẫu. Project chọn 55,5 chu kỳ ADC; chuyển đổi thêm 12,5 chu kỳ: tổng 68 chu kỳ mỗi mẫu.
- ADCCLK 12 MHz: Tconv ≈ 5,667 µs, khoảng 176.470 mẫu/giây. Đây là tính danh định, không phải đo.
- ADCCLK phải nằm trong 0,6–14 MHz. `ConfigureAdcClock()` chọn /2, /4, /6, /8 theo PCLK2; ngoài dải thì báo `ADC_ERROR_CLOCK`. Hàm không đổi PLL hay SYSCLK.
- DMA1 Channel 1 nối phần cứng với yêu cầu ADC1; kích thước HalfWord; DR cố định, RAM tăng địa chỉ. `CNDTR` bắt đầu 16 và giảm dần.
- **Circular**: đủ 16 phần tử thì nạp lại và ghi từ đầu mảng. Không phải FIFO: mẫu cũ bị ghi đè.
- Ngắt HT (8 phần tử), TC (16 phần tử), TE (lỗi). HT, TC chỉ báo sự kiện DMA, không chứng nhận điện áp đúng. Cờ không xếp hàng nên bộ đếm ISR không suy ra được tổng số mẫu.

## Thực hành từng bước

### Bước 1 – Bước lượng tử và mã ADC lý thuyết

```bash
awk "BEGIN { printf \"1 LSB = %.3f mV\\n\", 3300 / 4096; for (i = 0; i <= 4; i++) { v = i * 0.825; printf \"%.3f V -> ma %d\\n\", v, int(v * 4095 / 3.3) } }"
```

**Kết quả mong đợi:** gần bảng giáo trình (0, 1024, 2048, 3071, 4095); lệnh cắt bỏ phần lẻ nên có mức lệch 1 mã.

### Bước 2 – Thời gian một mẫu ở 12 MHz

```bash
awk "BEGIN { f = 12000000; t = 68 / f; printf \"Tconv = %.3f us\\n\", t * 1e6; printf \"toc do = %d mau/giay\\n\", int(1 / t); printf \"8 mau = %.1f us, 16 mau = %.1f us\\n\", 8 * t * 1e6, 16 * t * 1e6 }"
```

### Bước 3 – Mô phỏng cách chọn bộ chia ADC

Hàm shell dưới đây làm lại đúng các ngưỡng của `ConfigureAdcClock()` (14 MHz × 2, × 4, × 6).

```bash
div() { p=$1; if [ $p -le 28000000 ]; then d=2; elif [ $p -le 56000000 ]; then d=4; elif [ $p -le 84000000 ]; then d=6; else d=8; fi; echo "PCLK2 $p Hz -> /$d -> ADCCLK $(( p / d )) Hz"; }; div 72000000; div 8000000
```

**Kết quả mong đợi:** PCLK2 72 MHz → /6 → 12 MHz; PCLK2 8 MHz → /2 → 4 MHz.

## Ví dụ output thật

```text
1 LSB = 0.806 mV
0.000 V -> ma 0
0.825 V -> ma 1023
1.650 V -> ma 2047
2.475 V -> ma 3071
3.300 V -> ma 4095
```

```text
Tconv = 5.667 us
toc do = 176470 mau/giay
8 mau = 45.3 us, 16 mau = 90.7 us
```

```text
PCLK2 72000000 Hz -> /6 -> ADCCLK 12000000 Hz
PCLK2 8000000 Hz -> /2 -> ADCCLK 4000000 Hz
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** ADC 12-bit chính xác tới 0,806 mV. → **Thực tế:** đó chỉ là độ phân giải; sai số còn do offset, gain, nhiễu và tham chiếu.
- **Hiểu sai:** Circular buffer là FIFO. → **Thực tế:** phần tử cũ bị ghi đè khi DMA quay vòng.
- **Hiểu sai:** Cờ HT, TC chứng minh điện áp đo đúng. → **Thực tế:** chúng chỉ báo DMA đã chép đủ nửa hoặc cả buffer.
- **Hiểu sai:** Đếm số lần ISR là biết tổng số mẫu. → **Thực tế:** nhiều vòng DMA có thể gộp vào một cờ.

## Tự kiểm tra

1. **Một mẫu với 55,5 chu kỳ lấy mẫu cần tổng bao nhiêu chu kỳ ADC?** Đáp án: 68 chu kỳ (55,5 + 12,5).
2. **PCLK2 72 MHz thì chương trình chọn bộ chia nào?** Đáp án: chia 6, ADCCLK 12 MHz.
3. **CNDTR về 0 ở chế độ circular thì sao?** Đáp án: nạp lại 16 và ghi tiếp từ đầu mảng.

## Tóm tắt

- Mã 0–4095, quy đổi theo VREF+.
- 68 chu kỳ ADC mỗi mẫu.
- DMA circular chép mẫu, có thể ghi đè.

## Đọc tiếp

Chương 02 – Mạch thực hành và điều kiện an toàn.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
