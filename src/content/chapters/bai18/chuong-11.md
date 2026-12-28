---
status: ai-draft
---
# Chương 11 – Khi lỗi: dữ liệu nào giữ lại, dữ liệu nào không được dùng?

> Bạn sẽ học: nhận vào biến tạm, kiểm checksum rồi mới ghi output, và ý nghĩa từng mã lỗi · Cần biết trước: Chương 10 · Đầu vào → Công cụ → Đầu ra: Lin.c → grep, awk → thứ tự kiểm checksum và gán output

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một frame đúng ID nhưng sai checksum không được thành số đo mới.

## Khái niệm cần nắm

- `Lin_ReceiveResponse()` đọc vào `Lin_FrameType Temp`, kiểm checksum **trước khi** `*Frame = Temp`. Sai thì `LIN_CHECKSUM_ERROR`, không ghi output. MasterRequest và nhánh subscribe chỉ cập nhật cache khi hợp lệ.
- Cache có thể giữ frame cũ hợp lệ; phân biệt cũ và mới bằng mã trả về.

| Kết quả | Nguyên nhân | Hành vi phù hợp |
|---|---|---|
| LIN_INVALID_SYNC | Byte sau BREAK không phải 0x55 | Không coi tiếp là PID, DATA |
| LIN_INVALID_PID | Parity sai | Bỏ header, chờ BREAK khác |
| LIN_CHECKSUM_ERROR | DATA, CS không khớp | Giữ output cũ, báo lỗi |
| LIN_TIMEOUT | Một lần đợi hết hạn | Không giả định frame xong |
| LIN_UART_ERROR | FE, NE, ORE, PE | Bỏ dữ liệu lỗi, đồng bộ lại |
| LIN_RX_OVERFLOW | FIFO đầy | Không dùng frame |
| LIN_ECHO_ERROR | Echo thiếu hoặc sai | Kiểm policy, phần cứng |
| LIN_UNEXPECTED_BREAK | BREAK mới giữa response | Giữ PendingBreak |
| LIN_DATA_NOT_READY | PUBLISH chưa có payload | Không phát DATA rỗng |

- `Lin_WaitBreak()`: lỗi FE, NE, ORE trước BREAK trả LIN_UART_ERROR, không thành timeout.
- Lỗi nặng ở slave gọi `Lin_ResetRx()`; có thể bỏ byte đến gần lúc lỗi.

## Thực hành từng bước

### Bước 1 – Thứ tự kiểm checksum và gán output trong Lin_ReceiveResponse

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
awk "/^static Lin_StatusType Lin_ReceiveResponse/,/^}/" Lin/Lin.c | grep -nE "Temp|Lin_Checksum|LIN_CHECKSUM_ERROR|\*Frame = Temp"
```

**Kết quả mong đợi:** LIN_CHECKSUM_ERROR đứng trước `*Frame = Temp`.

### Bước 2 – Lỗi UART trước BREAK

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
awk "/^static Lin_StatusType Lin_WaitBreak/,/^}/" Lin/Lin.c | grep -nE "return LIN_[A-Z_]+"
```

## Ví dụ output thật

```text
4:    Lin_FrameType Temp = { 0 };
5:    Temp.Identifier = Config->Identifier;
6:    Temp.Length = Config->DataLength;
11:        const Lin_StatusType Status = Lin_ReadByte(&Temp.Data[Index]);
25:    if (ReceivedChecksum != Lin_Checksum(Pid, Config->Checksum, Temp.Data, Temp.Length))
27:        return LIN_CHECKSUM_ERROR;
29:    *Frame = Temp;
```

```text
6:        return LIN_OK;
15:            return LIN_RX_OVERFLOW;
25:                return LIN_OK;
33:                return LIN_UART_ERROR;
39:    return LIN_TIMEOUT;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Frame đúng ID là dữ liệu dùng được. → **Thực tế:** phải đúng checksum.
- **Hiểu sai:** Cache còn dữ liệu là có mẫu mới. → **Thực tế:** cache có thể là frame cũ hợp lệ.
- **Hiểu sai:** Lỗi UART trước BREAK chỉ là timeout. → **Thực tế:** Lin_WaitBreak trả LIN_UART_ERROR.

## Tự kiểm tra

1. **Checksum sai thì output của caller thế nào?** Đáp án: không bị ghi đè; Lin_ReceiveResponse trả LIN_CHECKSUM_ERROR trước khi gán.
2. **LIN_DATA_NOT_READY nghĩa là gì?** Đáp án: node PUBLISH chưa nạp payload cho ID đó.
3. **Lỗi FE trước BREAK trả mã nào?** Đáp án: LIN_UART_ERROR.

## Tóm tắt

- Nhận vào Temp, kiểm rồi mới gán.
- Mỗi mã lỗi một hành vi.
- Cache cũ không phải mẫu mới.

## Đọc tiếp

Chương 12 – Build firmware và quan sát bằng GDB

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
