---
status: ai-draft
---
# Chương 09 – GDB — quan sát API bật rồi tắt LED

> Bạn sẽ học: dùng breakpoint ở Gpio_WritePin và watchpoint ở Count để thấy API đổi ODR13 · Cần biết trước: chương 08 · Đầu vào → Công cụ → Đầu ra: firmware trên board → GDB, OpenOCD → ODR13 0 rồi 1, Count 1

Môi trường: Linux

Môi trường: Linux. Chương này cần board, chưa có output thật trên máy.

## Vì sao cần bước này

Bạn thấy chính API, không phải debugger, đổi latch PC13.

## Khái niệm cần nắm

- Breakpoint `Gpio_WritePin` chỉ đặt **sau** khi Gpio_Init xong, để không bắt nhầm lần ghi bên trong Gpio_Init.
- `finish` chạy tới khi hàm trả về và dừng ở caller.
- Watchpoint `Count` dừng khi Count đổi giá trị.
- Một chu kỳ = hai lần ghi và hai lần chờ.

## Thực hành từng bước

### Bước 1 – Chuẩn bị

Build như chương 02 và có board kết nối như chương 03.

## Cần mạch – tạm bỏ qua

- Lần ghi LOW: `hbreak Gpio_WritePin`, `continue`, `print Port`, `print Pin`, `print Level`, `finish`, rồi đọc ODR13. Mong đợi Port = C, Pin = 13, Level = LOW; sau finish ODR13 = 0, LED sáng.
- Lần ghi HIGH: `continue`, `print Level`, `finish`, đọc ODR13 và `AppStatus`. Mong đợi Level = HIGH, ODR13 = 1, AppStatus = RUNNING.
- Một chu kỳ: `delete`, `watch Count`, `continue`, `print /d Count`, `print /d AppStatus`. Mong đợi Count từ 0 lên 1, AppStatus = 4.
- Delay có thể làm GDB đợi một lúc. Chạy lại: `delete`, `monitor reset halt`, rồi bắt System_Init như chương 06.
- Chưa chạy trên board.

## Ví dụ output thật

Chương này cần board, chưa có output thật.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đặt breakpoint Gpio_WritePin từ đầu. → **Thực tế:** sẽ bắt nhầm lần ghi trong Gpio_Init.
- **Hiểu sai:** finish dừng trong hàm. → **Thực tế:** finish dừng ở caller sau khi hàm trả về.
- **Hiểu sai:** Nhấn continue để xem LED sáng. → **Thực tế:** continue sẽ chạy tiếp và LED đổi mức.
- **Hiểu sai:** Count tăng sau mỗi lần ghi. → **Thực tế:** tăng sau một chu kỳ hai lần ghi.
- **Hiểu sai:** Chạy lại phải load lại. → **Thực tế:** không cần nếu source không đổi.

## Tự kiểm tra

1. **Lần gọi đầu trong vòng lặp ghi mức nào?** Đáp án: mức LOW.
2. **ODR13 sau lần ghi LOW bằng bao nhiêu?** Đáp án: bằng 0.
3. **Lệnh nào dừng khi Count đổi?** Đáp án: watch Count.
4. **AppStatus khi đang chạy bằng bao nhiêu?** Đáp án: bằng 4.
5. **Vì sao đặt breakpoint sau Gpio_Init?** Đáp án: để không bắt nhầm lần ghi bên trong Gpio_Init.

## Tóm tắt

- Breakpoint sau init.
- finish để xem hiệu ứng.
- watch Count để thấy một chu kỳ.
- Toàn bộ chương cần board.

## Đọc tiếp

Chương 10: từ API tới lệnh STR.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
