---
status: ai-draft
---
# Chương 05 – Kiểm chứng, chẩn đoán và khôi phục

> Bạn sẽ học: phân biệt cấu hình với tín hiệu thật trên PA0, tìm lỗi theo đường phần cứng, và khôi phục firmware cũ · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: board đã nạp PWM → GDB, máy đo (tùy chọn), flash_lab.sh → bảng kiểm chứng, firmware cũ được phục hồi

Môi trường: Linux. Chương này cần board, chưa chạy trên máy.

## Khái niệm cần nắm

- GDB xác nhận cấu hình timer, không đo điện áp PA0.
- Có oscilloscope hoặc logic analyzer: đầu dò 3,3 V, GND chung; trigger cạnh lên, 200–500 µs/div; logic analyzer từ 1 MS/s. Mong đợi hai cạnh lên cách khoảng 1 ms, HIGH khoảng 250 µs ở duty 25%.
- 0% và 100% là mức ổn định LOW và HIGH; không đòi máy đo báo 1 kHz.
- Giáo trình có firmware chẩn đoán riêng dùng DWT cycle counter: CPU đọc GPIOA_IDR và đánh dấu cạnh. DWT không tự lấy mẫu GPIO.

| Duty yêu cầu | Chu kỳ DWT (chu kỳ CPU) | Mức cao DWT | Duty quan sát |
|---|---:|---:|---:|
| 50% | 71.988 | 35.989 | 49,9% |
| 25% | 72.023 | 17.999 | 24,9% |
| 75% | 72.022 | 54.048 | 75,0% |

- Bảng trên là kết quả giáo trình đo trên board mẫu, không phải số đo trên máy này. Khoảng 72.000 chu kỳ CPU ở 72 MHz là khoảng 1 ms.

| Triệu chứng | Kiểm tra bằng GDB | Hướng xử lý |
|---|---|---|
| Không tới main | PC, SP, LR, backtrace | Kiểm đúng ELF/BIN, BOOT0, reset, kết nối |
| CNT không đếm | RCC_APB1ENR, CR1.CEN | Kiểm clock, PwmError, chế độ freeze timer khi debug |
| CNT đếm nhưng PA0 không có xung | GPIOA_CRL, CCMR1, CCER, dây | PA0 AF_PP; PWM1; CC1E = 1; duty khác 0 và 100 |
| Tần số sai | TIM2CLK, PSC, ARR | Dùng TIM2CLK, không nhầm PCLK1 |
| Duty sai | Hai biến duty, CCR1, OC1PE | CPU cần chạy; preload cần UEV |

- Khi CPU halt, TIM2 vẫn có thể đếm nếu không bật freeze TIM2 trong DBGMCU. Hai lần đọc CNT không phải phép đo thời gian.
- Đường tư duy: mục tiêu → clock → API → thanh ghi → hành vi phần cứng → phép quan sát. Sửa từng tầng, không đổi nhiều thông số một lúc.

## Cần mạch – tạm bỏ qua

- Đo PA0 bằng máy đo ở duty 25%, 50%, 75%, 0%, 100%.
- Chẩn đoán: Ctrl+C, `info registers pc sp lr`, `bt`, `p PwmError`.
- Kết thúc: `monitor reset run`, `disconnect`, `quit`; Ctrl+C ở Terminal A.
- Khôi phục từ thư mục bài: `(cd "$BACKUP_DIR" && sha256sum -c before.sha256)`, rồi `bash project/tools/flash_lab.sh restore "$BACKUP_DIR"`. **Kết quả mong đợi:** `PASS: restore readback 65536 bytes`.
- Chưa chạy trên board.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đọc CCR1 = 750 là PA0 đang phát duty 75%. → **Thực tế:** CCR1 là cấu hình; không xác nhận biên độ hay cạnh xung trên chân.
- **Hiểu sai:** CNT đứng yên khi CPU halt. → **Thực tế:** TIM2 có thể vẫn đếm nếu chưa bật freeze trong DBGMCU.
- **Hiểu sai:** Restore lỗi thì thử nạp một firmware khác. → **Thực tế:** đóng công cụ, giữ backup, nhận diện lại board; vẫn lỗi thì dừng và nhờ kiểm tra SWD, nguồn.

## Tự kiểm tra

1. **Ghi CCR1 = 750 khi CNT chưa tràn, PA0 đã là 75% chưa?** Đáp án: Chưa; preload bật nên phải chờ update event.
2. **ARR = 999, CCR1 = 250, CNT 1 MHz cho HIGH và chu kỳ bao nhiêu?** Đáp án: HIGH 250 µs, chu kỳ 1 ms, duty 25%.
3. **Khi nào được kết luận đã khôi phục firmware cũ?** Đáp án: khi restore báo PASS readback đủ 65536 byte.

## Đọc tiếp

Bài 11: Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM.

Dựa trên Bài 10 – Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6
