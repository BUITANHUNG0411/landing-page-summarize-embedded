---
status: ai-draft
---
# Chương 08 – DWT: timeout có đơn vị, nhưng không phải scheduler LIN

> Bạn sẽ học: quy đổi timeout ra chu kỳ DWT, giới hạn 2³¹ chu kỳ và vai trò InterFrameGapUs · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: HCLK 72 MHz, cấu hình ví dụ 03 → shell, grep → TimeoutTicks, GapTicks

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Vòng `while` 100.000 lần không có thời gian cố định. DWT cho timeout có đơn vị micro giây thật.

## Khái niệm cần nắm

- `Lin.c` dùng `DWT.CYCCNT`, đọc HCLK thật từ RCC: TicksPerUs = HCLK / 1.000.000; TimeoutTicks = TimeoutUs × TicksPerUs.
- 72 MHz: 72 chu kỳ mỗi µs; TimeoutUs = 15000 → 1.080.000 chu kỳ.
- So hiệu unsigned với deadline xử lý được CYCCNT quay vòng; từ chối cấu hình ≥ 2³¹ chu kỳ.
- Mỗi lần chờ (TXE, TC, echo, BREAK, RX byte) có deadline riêng. 15 ms không phải giới hạn toàn request.
- `InterFrameGapUs` thuộc master: khoảng tối thiểu từ cuối frame trước đến header kế. Ví dụ 03 master đặt 5000 → 360.000 chu kỳ; slave đặt 0.
- Khoảng nghỉ không bảo đảm slave đã nạp response. Hỏi sớm: slave báo LIN_DATA_NOT_READY, master timeout.
- Driver bật cycle counter, không tắt khi DeInit; đổi clock sau Init thì TicksPerUs không tự cập nhật. API foreground blocking, không reentrant.

## Thực hành từng bước

### Bước 1 – Quy đổi ra chu kỳ

```bash
h=72000000; t=$(( h / 1000000 )); echo "TicksPerUs $t"; echo "Timeout 15000 us = $(( 15000 * t )) chu ky"; echo "Gap 5000 us = $(( 5000 * t )) chu ky"; echo "2^31 chu ky = $(( (1 << 31) / t )) us"
```

**Kết quả mong đợi:** 72; 1.080.000; 360.000.

### Bước 2 – Cấu hình thời gian ví dụ 03

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "TimeoutUs|InterFrameGapUs" examples/03_command_response/*.c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
TicksPerUs 72
Timeout 15000 us = 1080000 chu ky
Gap 5000 us = 360000 chu ky
2^31 chu ky = 29826161 us
```

```text
examples/03_command_response/master.c:21: .TimeoutUs = 15000u,
examples/03_command_response/master.c:22: .InterFrameGapUs = 5000u,
examples/03_command_response/slave.c:23: .TimeoutUs = 15000u,
examples/03_command_response/slave.c:24: .InterFrameGapUs = 0u,
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** TimeoutUs = 15000 là cả request phải xong trong 15 ms. → **Thực tế:** đó là hạn của từng lần chờ.
- **Hiểu sai:** InterFrameGapUs bảo đảm slave đã xử lý xong. → **Thực tế:** chỉ là khoảng nghỉ tối thiểu của master.
- **Hiểu sai:** Đổi clock sau Init thì timeout tự đúng. → **Thực tế:** TicksPerUs không tự cập nhật.

## Tự kiểm tra

1. **TimeoutUs = 15000 ở 72 MHz bằng bao nhiêu chu kỳ?** Đáp án: 1.080.000 chu kỳ.
2. **Slave trong ví dụ 03 đặt InterFrameGapUs bao nhiêu?** Đáp án: 0, vì slave không tạo header.
3. **Master hỏi kết quả quá sớm thì slave báo gì?** Đáp án: LIN_DATA_NOT_READY.

## Tóm tắt

- Timeout theo µs nhờ DWT.
- Mỗi lần chờ một deadline.
- Gap không phải ACK.

## Đọc tiếp

Chương 09 – Kiến trúc Lin.h, Lin.c và hợp đồng API

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
