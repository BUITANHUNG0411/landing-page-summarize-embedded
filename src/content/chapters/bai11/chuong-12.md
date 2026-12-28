---
status: ai-draft
---
# Chương 12 – Bản đồ lỗi thường gặp

> Bạn sẽ học: từ triệu chứng tìm ra chỗ cần kiểm tra đầu tiên · Cần biết trước: Chương 08, Chương 09 · Đầu vào → Công cụ → Đầu ra: firmware.elf, main.c → gdb-multiarch, grep → mã lỗi, ngưỡng clock và calibration

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mỗi lỗi có một chỗ kiểm tra trước. Biết mã lỗi và ngưỡng giúp đọc GDB nhanh hơn.

## Khái niệm cần nắm

| Triệu chứng | Kiểm tra đầu tiên | Hành động |
|---|---|---|
| `AdcError = ADC_ERROR_CLOCK` | RCC CFGR, `AdcClockHz` | Đối chiếu PCLK2 và bộ chia; giữ ADC trong 0,6–14 MHz |
| Timeout reset/calibration | `ADC1_CR2`, nguồn, ADC clock | Kiểm tra cờ RSTCAL, CAL; không bỏ timeout |
| HT/TC không tăng | `ADC1_CR2`, DMA CCR1, CNDTR, CPAR | Kiểm tra ADC start, DMA request, enable, channel |
| Buffer toàn 0 | PA0, tín hiệu, ADC1 DR | Xác nhận pinout, đo điện áp |
| Mảng đổi khi GDB halt | DMA chạy độc lập | Dùng FreezeRequest |
| `DmaErrorCount > 0` | DMA ISR, IFCR, CCR | Dừng lấy mẫu, không công bố dữ liệu lỗi |
| OpenOCD không attach | ST-Link, SWDIO/SWCLK, TAP ID | Kiểm tra dây, tốc độ 100 kHz, ID đã xác nhận |
| Chạy sai firmware sau restart | BOOT0, readback, vector | Kiểm tra BOOT0, 0x08000000, Flash 64 KiB |

## Thực hành từng bước

### Bước 1 – Xem mã lỗi, trạng thái và các ngưỡng

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
gdb-multiarch -q -nx -batch -ex "ptype AdcError" -ex "ptype AdcState" output/gnu/Og/firmware.elf; grep -n "define ADC_CLOCK_MIN_HZ\|define ADC_CLOCK_LIMIT_HZ\|define ADC_CALIBRATION_WAIT_LIMIT" src/main.c
```

## Cần mạch – tạm bỏ qua

- Mọi phép kiểm tra trên chip trong bảng. Chưa chạy trên board.

## Ví dụ output thật

```text
type = volatile enum {
    ADC_ERROR_NONE = 0,
    ADC_ERROR_CLOCK = 1,
    ADC_ERROR_RESET_CALIBRATION_TIMEOUT = 2,
    ADC_ERROR_CALIBRATION_TIMEOUT = 3,
    ADC_ERROR_DMA_TRANSFER = 4
}
type = volatile enum {
    ADC_STATE_STARTUP = 0,
    ADC_STATE_RUNNING = 1,
    ADC_STATE_FROZEN = 2,
    ADC_STATE_ERROR = 3
}
22:#define ADC_CLOCK_MIN_HZ           (600000U)
23:#define ADC_CLOCK_LIMIT_HZ         (14000000U)
25:#define ADC_CALIBRATION_WAIT_LIMIT (100000U)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Buffer toàn 0 là ADC hỏng. → **Thực tế:** kiểm tra pinout và điện áp PA0 trước; không suy đoán từ mã 0.
- **Hiểu sai:** Gặp timeout calibration thì bỏ vòng chờ. → **Thực tế:** kiểm tra nguồn, clock và cờ RSTCAL, CAL.
- **Hiểu sai:** DmaErrorCount > 0 vẫn dùng dữ liệu được. → **Thực tế:** dừng lấy mẫu, không công bố dữ liệu lỗi.

## Tự kiểm tra

1. **ADC_ERROR_CLOCK có mã số bao nhiêu?** Đáp án: mã 1.
2. **Mảng đổi khi GDB halt thì làm gì?** Đáp án: dùng FreezeRequest để lấy snapshot.
3. **OpenOCD không attach thì kiểm tra gì trước?** Đáp án: ST-Link, dây SWDIO và SWCLK, tốc độ 100 kHz, TAP ID đã xác nhận.

## Tóm tắt

- Mỗi triệu chứng một chỗ kiểm tra trước.
- Đọc AdcError, AdcState trước.
- Không công bố dữ liệu khi có lỗi DMA.

## Đọc tiếp

Chương 13 – Tự đánh giá và bài tập.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
