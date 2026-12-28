---
status: ai-draft
---
# Chương 08 – SPI1: ngoại vi tạo clock và dịch bit

> Bạn sẽ học: tính SCK từ PCLK2 và prescaler, và ba cờ TXE, RXNE, BSY trong vòng main · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: PCLK2 72 MHz, Master/main.c → awk, grep → bảng tốc độ, chuỗi lệnh một giao dịch

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tốc độ SPI hardware do prescaler quyết định, không do vòng chờ hay GPIO_Speed. Ba cờ trạng thái mỗi cờ báo một điều khác nhau.

## Khái niệm cần nắm

- SPI1 lấy clock PCLK2. Prescaler 2, 4, 8, 16, 32, 64, 128, 256.
- PCLK2 72 MHz, chia 256: SCK 281,25 kHz; một chu kỳ khoảng 3,56 µs; 8 chu kỳ khoảng 28,44 µs. Lời gọi C còn tốn thêm thời gian CS, thanh ghi, vòng chờ.
- `SPI_APP_WAIT_ITERATIONS` đổi số lần thăm dò cờ, không đổi tốc độ SPI1. GPIO_Speed cũng không đổi prescaler.
- Với software, không dùng 72 MHz / DelayCycles để tính SCK.
- TXE: có chỗ nhận byte phát. RXNE: có byte nhận. BSY = 0: bộ dịch hết bận. Không gộp thành một cờ "xong".
- Một giao dịch trong main: kiểm MODF, OVR tồn dư, chờ TXE → kéo PA4 LOW, `SPI_I2S_SendData` → chờ RXNE, `SPI_I2S_ReceiveData` → chờ BSY về RESET, nhả PA4 → đạt thì công bố LastRxData, tăng TransactionCount; lỗi thì lưu LastResult, tăng ErrorCount, dừng.

## Thực hành từng bước

### Bước 1 – Tốc độ SCK theo prescaler

```bash
awk "BEGIN { for (d = 2; d <= 256; d *= 2) printf \"/%d -> %.2f kHz\\n\", d, 72000 / d; printf \"chia 256: 1 chu ky %.2f us, 8 chu ky %.2f us\\n\", 256 / 72, 8 * 256 / 72 }"
```

**Kết quả mong đợi:** chia 256 cho 281,25 kHz; 3,56 µs và 28,44 µs.

### Bước 2 – Giới hạn chờ và chuỗi lệnh trong main

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
grep -nE "define SPI_APP_|SPI1_Wait\(SPI_I2S_FLAG|SPI_I2S_(SendData|ReceiveData)|GPIO_(Re)?[Ss]etBits\(GPIOA, GPIO_Pin_4\)" Master/main.c
```

## Ví dụ output thật

```text
/2 -> 36000.00 kHz
/4 -> 18000.00 kHz
/8 -> 9000.00 kHz
/16 -> 4500.00 kHz
/32 -> 2250.00 kHz
/64 -> 1125.00 kHz
/128 -> 562.50 kHz
/256 -> 281.25 kHz
chia 256: 1 chu ky 3.56 us, 8 chu ky 28.44 us
```

```text
17:#define SPI_APP_WAIT_ITERATIONS (100000U)
18:#define SPI_APP_IDLE_LOOPS (100000U)
52:    GPIO_SetBits(GPIOA, GPIO_Pin_4);
145:        else if (SPI1_Wait(SPI_I2S_FLAG_TXE, SET) == 0U)
153:            GPIO_ResetBits(GPIOA, GPIO_Pin_4);
155:            SPI_I2S_SendData(SPI1, Tx);
156:            if (SPI1_Wait(SPI_I2S_FLAG_RXNE, SET) == 0U)
164:                Rx = (uint8_t)SPI_I2S_ReceiveData(SPI1);
166:                    (SPI1_Wait(SPI_I2S_FLAG_BSY, RESET) != 0U) ? SPI_APP_OK : SPI_APP_BUSY_TIMEOUT;
169:            GPIO_SetBits(GPIOA, GPIO_Pin_4);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Tăng SPI_APP_WAIT_ITERATIONS làm SPI chậm lại. → **Thực tế:** nó chỉ đổi số lần đọc cờ.
- **Hiểu sai:** TXE = 1 là giao dịch xong. → **Thực tế:** còn phải chờ RXNE và BSY = 0.
- **Hiểu sai:** GPIO_Speed_50MHz đặt tốc độ SCK. → **Thực tế:** SCK = PCLK2 / prescaler.

## Tự kiểm tra

1. **PCLK2 72 MHz, prescaler 256 cho SCK bao nhiêu?** Đáp án: 281,25 kHz.
2. **Vì sao chờ BSY trước khi nhả CS?** Đáp án: để chắc bộ dịch đã phát hết clock của byte.
3. **SPI_APP_WAIT_ITERATIONS có phải micro giây không?** Đáp án: Không; là số lần đọc cờ.

## Tóm tắt

- SCK = PCLK2 / prescaler.
- TXE, RXNE, BSY là ba điều kiện khác nhau.
- Chính sách CS, timeout thuộc main.

## Đọc tiếp

Chương 09 – Lỗi và trạng thái sau giao dịch

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
