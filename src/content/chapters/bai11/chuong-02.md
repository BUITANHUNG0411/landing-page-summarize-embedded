---
status: ai-draft
---
# Chương 02 – Mạch thực hành và điều kiện an toàn

> Bạn sẽ học: nối PA0, nguồn analog và ST-Link an toàn trước khi đo · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: Blue Pill, ST-Link, nguồn analog → đồng hồ đo → mạch sẵn sàng đo

Môi trường: Linux. Chương này cần board, chưa chạy trên máy.

## Khái niệm cần nắm

- Thiết bị: Blue Pill STM32F103C8T6, ST-Link V2 hoặc tương thích, cáp SWD, dây GND, nguồn 3,3 V đã xác nhận, đồng hồ đo DC, nguồn analog giới hạn được dải.
- Chân dùng là **PA0 / ADC1_IN0**. Đọc pinout thật của board đang có; hình minh họa không thay pinout vật lý.
- Nối GND nguồn tín hiệu với GND board để có mốc chung. Không cấp điện áp ngoài phạm vi cho phép vào PA0.
- Đo VDD, VDDA và điện áp tín hiệu trước khi nối. Không nối nguồn mạnh hay nguồn âm vào PA0. Không mặc định mọi Blue Pill có VDDA, VREF+ giống nhau.
- PA0 là analog input, không dùng đồng thời làm ngõ ra PWM như Bài 10.
- Mỗi lúc chỉ một ứng dụng giữ ST-Link: đóng st-flash trước khi mở OpenOCD.
- Không ghi option bytes, bảo vệ đọc, cấu hình boot hay debug lock. Giữ backup đủ 64 KiB trước khi nạp.

## Cần mạch – tạm bỏ qua

- Nối dây SWD, GND chung, nguồn analog vào PA0.
- Đo điện áp nguồn và tín hiệu bằng đồng hồ.
- Chưa chạy trên board.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nguồn tín hiệu không cần chung GND với board. → **Thực tế:** phải chung GND để có mốc điện áp.
- **Hiểu sai:** Mọi Blue Pill có VREF+ đúng 3,3 V. → **Thực tế:** phải đo; không mặc định cấu hình VDDA, VREF+.
- **Hiểu sai:** Dùng PA0 vừa làm PWM vừa đọc ADC. → **Thực tế:** bài này PA0 chỉ là analog input.

## Tự kiểm tra

1. **Vì sao phải nối GND nguồn tín hiệu với GND board?** Đáp án: để điện áp PA0 có cùng mốc với ADC.
2. **Có được mở OpenOCD khi st-flash đang chạy không?** Đáp án: Không; mỗi lúc chỉ một công cụ giữ ST-Link.
3. **Trước khi nạp cần giữ gì?** Đáp án: bản backup đủ 64 KiB của Flash.

## Đọc tiếp

Chương 03 – Đọc kiến trúc source trước khi chạy.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
