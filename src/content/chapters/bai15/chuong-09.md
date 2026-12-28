---
status: ai-draft
---
# Chương 09 – Hiểu đúng kết quả và phần dữ liệu hợp lệ

> Bạn sẽ học: các biến kết quả của master, slave và cách diễn giải mỗi mã lỗi · Cần biết trước: Chương 06–08 · Đầu vào → Công cụ → Đầu ra: Master/main.c, firmware → grep, nm → mã kết quả, giai đoạn, biến RAM

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đọc kết quả sai sẽ đổ lỗi nhầm chỗ. Mỗi biến chỉ trả lời một câu hỏi.

## Khái niệm cần nắm

| Thông tin (master) | Ý nghĩa |
|---|---|
| LastResult | Kết quả giao dịch hoặc kiểm payload |
| LastStage | BUS, START, ADDRESS, DATA, STOP, VERIFY |
| LastTransferred | Ghi: byte đạt BTF; đọc: byte đã lấy vào Rx |
| LastRxBuffer, LastRxLength | Snapshot lần đọc hoàn tất gần nhất |
| WriteCount | Giao dịch ghi hoàn tất |
| ReadCount | Giao dịch đọc hoàn tất và payload khớp |
| CleanupResult | Kết quả STOP, tách khỏi lỗi chính |

- Rx chỉ copy sang LastRxBuffer khi dữ liệu và kết thúc đều đạt. Byte khác mẫu: DATA_MISMATCH, không phải lỗi điện hay NACK.

| Kết quả lỗi | Diễn giải |
|---|---|
| BUS_BUSY | Chưa phát START |
| ADDRESS_NACK | AF ở bước address |
| DATA_NACK | AF ở bước data |
| TIMEOUT | Chờ chưa đạt trong số lượt cho phép |
| BUS_ERROR, OVERRUN | Lỗi ngoại vi |
| ARBITRATION_LOST | Mất quyền master; không phát STOP |

- I2C_WAIT_LIMIT đếm iteration, không phải millisecond. START không tiến triển hoặc BERR lúc START: reset I2C theo ES096, giữ tắt, dừng; PeripheralResetCount ghi lại. Không tự retry.
- Slave: LastRxBuffer chỉ có LastLength byte hợp lệ. BytesReceived đếm mọi lần đọc DR, kể cả frame bị loại. RxFrameCount chỉ tăng khi công bố. TxEndCount đếm AF kết thúc trong TX.

## Thực hành từng bước

### Bước 1 – Mã kết quả và giai đoạn của Master

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
sed -n 20,45p Master/main.c | grep -E "I2C_(APP|STAGE)_"
```

### Bước 2 – Biến kết quả của Master trong RAM

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
make EXAMPLE=Master >/dev/null 2>&1; arm-none-eabi-nm -n -S output/Master/Og/firmware.elf | grep " B [A-Z]"
```

## Ví dụ output thật

```text
    I2C_APP_OK = 0,
    I2C_APP_BUS_BUSY,
    I2C_APP_ADDRESS_NACK,
    I2C_APP_DATA_NACK,
    I2C_APP_TIMEOUT,
    I2C_APP_BUS_ERROR,
    I2C_APP_ARBITRATION_LOST,
    I2C_APP_OVERRUN,
    I2C_APP_DATA_MISMATCH
    I2C_STAGE_IDLE = 0,
    I2C_STAGE_BUS,
    I2C_STAGE_START,
    I2C_STAGE_ADDRESS,
    I2C_STAGE_DATA,
    I2C_STAGE_STOP,
    I2C_STAGE_VERIFY
volatile I2cApp_StatusType LastResult = I2C_APP_OK;
```

```text
20000000 00000004 B PeripheralResetCount
20000004 00000004 B ErrorCount
20000008 00000004 B ReadCount
2000000c 00000004 B WriteCount
20000010 00000002 B LastRxLength
20000014 00000008 B LastRxBuffer
2000001c 00000002 B LastTransferred
2000001e 00000001 B LastStage
2000001f 00000001 B CleanupResult
20000020 00000001 B LastResult
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** DATA_MISMATCH là lỗi điện. → **Thực tế:** truyền đã xong, chỉ là byte khác mẫu.
- **Hiểu sai:** Mọi counter đều đếm frame thành công. → **Thực tế:** BytesReceived, RxFrameCount, TxEndCount đếm những thứ khác nhau.
- **Hiểu sai:** Cờ đã xóa là hệ đã phục hồi. → **Thực tế:** cần đưa hai phía và bus về trạng thái đã biết.

## Tự kiểm tra

1. **ADDRESS_NACK và DATA_NACK khác nhau ở đâu?** Đáp án: AF xảy ra ở bước address hay ở bước data.
2. **Sau ARBITRATION_LOST master có phát STOP không?** Đáp án: Không; nó đã mất quyền master.
3. **ReadCount tăng khi nào?** Đáp án: khi lần đọc hoàn tất và payload khớp mẫu.

## Tóm tắt

- Đọc LastResult cùng LastStage.
- Snapshot chỉ cập nhật khi đạt.
- Không tự retry.

## Đọc tiếp

Chương 10 – Source, giới hạn và cách chuyển sang ứng dụng khác

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
