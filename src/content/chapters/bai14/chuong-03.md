---
status: ai-draft
---
# Chương 03 – Vì sao trao đổi đúng byte vẫn chưa đủ để đọc một cảm biến?

> Bạn sẽ học: bit được phân biệt bằng clock, byte truyền khác lệnh thiết bị, và phải đọc status trước byte nhận · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: Master/main.c → grep → mã kết quả SpiApp_StatusType

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trao đổi đúng một byte chưa có nghĩa là đọc đúng một thanh ghi cảm biến. Giao thức của thiết bị và kết quả của hàm cũng phải đúng.

## Khái niệm cần nắm

- MOSI giữ HIGH hai chu kỳ thì slave vẫn nhận hai bit 1. Không đếm cạnh MOSI để suy số bit.
- Mode 0: master đặt MOSI khi SCK LOW; hai bên đọc ở cạnh lên; bit kế chuẩn bị quanh cạnh xuống.
- **Setup time**: dữ liệu ổn định trước điểm lấy mẫu. **Hold time**: còn ổn định sau đó.
- Thiết bị giả định cần 3 byte dưới cùng CS: lệnh, địa chỉ, rồi một byte **dummy** để tạo 8 clock đọc MISO. Quy tắc này thuộc từng thiết bị.
- Thư viện software giữ CS LOW suốt Length byte của một lần gọi. Gọi API ba lần là ba khoảng CS riêng.
- Byte nhận cùng lúc với byte lệnh chưa chắc là kết quả của lệnh đó.

| Nội dung | SPI software | SPI hardware |
|---|---|---|
| Tạo cạnh SCK | CPU gọi hàm GPIO | Bộ phát SPI1 |
| Đưa bit lên MOSI | CPU tách từng bit | Thanh ghi dịch |
| Thu MISO | CPU đọc GPIO | Ngoại vi dịch vào |
| CPU khi trao đổi | Làm từng cạnh, từng bit | Chờ cờ (polling) |
| Tốc độ | Vòng nghỉ và chi phí lệnh | PCLK2 chia prescaler |

- Muốn CPU rảnh khi truyền cần ngắt hoặc DMA; đó là quyết định phần mềm riêng.

| Kết quả hardware | Đã tới đâu | LastRxData |
|---|---|---|
| SPI_APP_TX_TIMEOUT | Chưa kéo CS LOW | Giữ byte thành công trước |
| SPI_APP_RX_TIMEOUT | Đã gửi, chưa có RXNE | Giữ byte trước |
| SPI_APP_BUSY_TIMEOUT | Đã đọc DR, BSY chưa xóa | Giữ byte trước |
| SPI_APP_OK | RXNE đạt, BSY đã xóa | Công bố byte mới |

- Đọc LastResult cùng LastRxData. TransactionCount đếm giao dịch thành công; ErrorCount tăng khi dừng vì lỗi.

## Thực hành từng bước

### Bước 1 – Các mã kết quả của Master hardware

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
sed -n 22,30p Master/main.c
```

**Kết quả mong đợi:** có thêm SPI_APP_READY, SPI_APP_OVERRUN và SPI_APP_MODE_FAULT ngoài bốn mã trong bảng.

### Bước 2 – Biến kết quả trong RAM

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
make EXAMPLE=Master >/dev/null 2>&1; arm-none-eabi-nm -n -S output/Master/Og/firmware.elf | grep " B [A-Z]"
```

## Ví dụ output thật

```text
{
    SPI_APP_READY = 0,
    SPI_APP_OK,
    SPI_APP_TX_TIMEOUT,
    SPI_APP_RX_TIMEOUT,
    SPI_APP_BUSY_TIMEOUT,
    SPI_APP_OVERRUN,
    SPI_APP_MODE_FAULT
} SpiApp_StatusType;
```

```text
20000000 00000004 B ClockHz
20000004 00000001 B LastRxData
20000005 00000001 B LastTxData
20000008 00000004 B ErrorCount
2000000c 00000004 B TransactionCount
20000010 00000001 B LastResult
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đếm cạnh MOSI để biết số bit. → **Thực tế:** bit được tách bằng clock; MOSI có thể giữ nguyên mức.
- **Hiểu sai:** Gọi API ba lần là một giao dịch ba byte. → **Thực tế:** đó là ba khoảng CS riêng.
- **Hiểu sai:** SPI hardware tự giải phóng CPU. → **Thực tế:** bản polling vẫn giữ CPU trong vòng chờ.
- **Hiểu sai:** LastRxData luôn là phản hồi mới. → **Thực tế:** chỉ khi LastResult là SPI_APP_OK.

## Tự kiểm tra

1. **Byte dummy dùng để làm gì?** Đáp án: tạo đủ tám clock để đọc MISO khi master không cần gửi dữ liệu có nghĩa.
2. **RX timeout xảy ra ở giai đoạn nào?** Đáp án: sau khi đã gửi byte nhưng chưa có RXNE.
3. **Muốn CPU làm việc khác khi truyền SPI thì cần gì?** Đáp án: thiết kế dùng ngắt hoặc DMA.

## Tóm tắt

- Clock tách bit.
- Giao thức thiết bị khác byte truyền tải.
- Đọc status trước khi tin byte nhận.

## Đọc tiếp

Chương 04 – Đi hết một ví dụ: vì sao master phát 0x96 nhưng nhận 0x3C?

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
