---
status: ai-draft
---
# Chương 09 – Lỗi và trạng thái sau giao dịch

> Bạn sẽ học: OVR, MODF, các timeout và LastRxData được cập nhật khi nào · Cần biết trước: Chương 08 · Đầu vào → Công cụ → Đầu ra: Master/main.c, Slave/main.c → grep → nhánh kiểm lỗi, mã kết quả slave

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết khi nào kết quả còn tin được giúp tránh dùng byte cũ như dữ liệu mới.

## Khái niệm cần nắm

- **OVR**: overrun nhận. Main đọc DR rồi SR để xóa OVR (chuỗi của STM32F1) nhưng vẫn báo lỗi, vì byte đã mất không lấy lại được.
- **MODF**: mode fault, có thể làm ngoại vi mất điều kiện master.
- Cả hai được kiểm **trước** giao dịch; có lỗi thì ứng dụng dừng.
- TX timeout xảy ra trước CS LOW. RX, BSY timeout xảy ra sau khi đã bắt đầu; main nhả CS nhưng không kết luận clock cuối đã đúng yêu cầu slave.
- Rx có thể đã có byte trước BSY timeout; LastRxData chỉ cập nhật khi Result = SPI_APP_OK.
- Lỗi mới xuất hiện trong lúc chờ có thể lộ ra thành timeout. Ví dụ không có quy trình phục hồi.
- Cả hai chương trình quản lý CS theo byte. Thiết bị cần nhiều byte dưới một CS phải có luồng giao dịch riêng.
- Slave: ReceiveCount tăng khi đọc được byte MOSI. TXE không sẵn cho dummy kế thì LastResult = SPI_SLAVE_TX_NOT_READY và dừng. OVR được ưu tiên xử lý.

## Thực hành từng bước

### Bước 1 – Nhánh kiểm MODF, OVR ở Master

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
sed -n 132,143p Master/main.c
```

### Bước 2 – Mã kết quả của Slave

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
sed -n 17,23p Slave/main.c
```

## Ví dụ output thật

```text
        if (SPI_I2S_GetFlagStatus(SPI1, SPI_FLAG_MODF) != RESET)
        {
            Result = SPI_APP_MODE_FAULT;
        }
        else if (SPI_I2S_GetFlagStatus(SPI1, SPI_I2S_FLAG_OVR) != RESET)
        {
            /* DR rồi SR: chuỗi xóa OVR; byte đã mất không được phục hồi. */
            volatile uint16_t DiscardedData = (uint16_t)SPI1->DR;
            volatile uint16_t DiscardedStatus = (uint16_t)SPI1->SR;
            (void)DiscardedData;
            (void)DiscardedStatus;
            Result = SPI_APP_OVERRUN;
```

```text
typedef enum
{
    SPI_SLAVE_WAITING = 0,
    SPI_SLAVE_RECEIVED,
    SPI_SLAVE_OVERRUN,
    SPI_SLAVE_TX_NOT_READY
} SpiSlave_StatusType;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Xóa OVR là byte được phục hồi. → **Thực tế:** byte đã mất; main vẫn báo lỗi.
- **Hiểu sai:** Nhả CS sau BSY timeout là giao dịch đã hoàn tất. → **Thực tế:** không suy ra được clock cuối đã đúng.
- **Hiểu sai:** Gọi liên tiếp ví dụ một byte là một frame nhiều byte. → **Thực tế:** mỗi byte là một khoảng CS riêng.

## Tự kiểm tra

1. **OVR và MODF được kiểm lúc nào?** Đáp án: trước khi chọn slave và gửi byte.
2. **Khi nào LastRxData được cập nhật?** Đáp án: chỉ khi Result = SPI_APP_OK.
3. **Slave báo SPI_SLAVE_TX_NOT_READY khi nào?** Đáp án: khi TXE chưa sẵn để nạp dummy cho byte kế.

## Tóm tắt

- Kiểm lỗi trước giao dịch.
- Timeout sau CS LOW không chứng minh hoàn tất.
- Ví dụ dừng khi lỗi, không tự phục hồi.

## Đọc tiếp

Chương 10 – Cấu hình ứng dụng và cách đọc lời gọi

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
