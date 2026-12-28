---
status: ai-draft
---
# Chương 07 – Echo: phân biệt byte mình vừa phát với DATA từ node kia

> Bạn sẽ học: echo cục bộ của transceiver, hai echo policy và thứ tự đặt EchoExpected trước khi phát · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: Lin.h, Lin.c, ví dụ → grep → enum echo, thứ tự lệnh trong Lin_WriteByte

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Nhiều transceiver đưa trạng thái bus về RXD ngay khi chính node đang phát. Không phân biệt echo sẽ tưởng byte mình phát là DATA của slave.

## Khái niệm cần nắm

| Cấu hình | Bản chất |
|---|---|
| LIN_ECHO_NONE | Không yêu cầu echo cho từng byte TX |
| LIN_ECHO_VERIFY_AND_DISCARD | Mỗi byte TX phải nhận echo đúng byte đó; echo được xác nhận và không vào FIFO DATA |

- `Lin_WriteByte(Byte)` gán `EchoExpected = Byte`, `EchoPending = 1` **trước** `USART_SendData(USART1, Byte)`.
- `Lin_CaptureByte(Byte)`: EchoPending = 1 thì so với EchoExpected, sai báo LIN_ECHO_ERROR, đúng thì bỏ; không có echo chờ và CaptureRx = 1 thì đưa vào FIFO.
- Master request: `Lin_SendHeader()` bật nhận response **trước khi gửi PID cuối**, để byte 0x88 đầu tiên của slave không bị xóa nhầm.
- Chọn echo policy theo transceiver và phép đo. Các ví dụ dùng VERIFY_AND_DISCARD; mạch không có echo sẽ báo lỗi dù TX đúng.

## Thực hành từng bước

### Bước 1 – Hai echo policy

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "LIN_ECHO_(NONE|VERIFY_AND_DISCARD)" Lin/Lin.h
```

### Bước 2 – Thứ tự trong Lin_WriteByte

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
awk "/Lin_WriteByte\(uint8_t Byte\)$/,/^}/" Lin/Lin.c | grep -nE "EchoExpected|EchoPending|USART_SendData"
```

**Kết quả mong đợi:** EchoExpected, EchoPending đứng trước USART_SendData.

### Bước 3 – Policy các ví dụ dùng

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -c "LIN_ECHO_VERIFY_AND_DISCARD" examples/*/*.c
```

## Ví dụ output thật

```text
46: * LIN_ECHO_NONE: transceiver không phản hồi TXD về RXD cục bộ.
47: * LIN_ECHO_VERIFY_AND_DISCARD: từng byte TX phải được RX echo đúng.
53:    LIN_ECHO_NONE = 0,
54:    LIN_ECHO_VERIFY_AND_DISCARD
```

```text
11:        LinState.EchoExpected = Byte;
12:        LinState.EchoPending = 1u;
14:    USART_SendData(USART1, Byte);
19:        LinState.EchoPending = 0u;
26:        while ((LinState.EchoPending != 0u) && (Lin_Expired(Start, LinState.TimeoutTicks) == 0u))
34:        if (LinState.EchoPending != 0u)
36:            LinState.EchoPending = 0u;
```

```text
examples/01_master_transmit/master.c:1
examples/01_master_transmit/slave.c:1
examples/02_slave_transmit/master.c:1
examples/02_slave_transmit/slave.c:1
examples/03_command_response/master.c:1
examples/03_command_response/slave.c:1
examples/04_multiple_frames/master.c:1
examples/04_multiple_frames/slave.c:1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Byte 0x55 nhận lại khi master phát SYNC là dữ liệu slave. → **Thực tế:** đó là echo cục bộ.
- **Hiểu sai:** Sửa lỗi echo bằng cách bỏ một byte RX sau mỗi lần phát. → **Thực tế:** phải chọn policy theo transceiver thật.
- **Hiểu sai:** Đọc DR để xóa rác ở ranh giới PID là an toàn. → **Thực tế:** có thể mất byte DATA đầu tiên của slave.

## Tự kiểm tra

1. **Vì sao EchoExpected phải gán trước USART_SendData?** Đáp án: để ISR đã biết giá trị cần đối chiếu khi echo đến ngay sau khi phát.
2. **Echo sai byte thì kết quả là gì?** Đáp án: LIN_ECHO_ERROR.
3. **Mạch không có echo mà dùng VERIFY_AND_DISCARD thì sao?** Đáp án: báo lỗi echo dù byte TX được phát đúng.

## Tóm tắt

- Echo là byte của chính mình.
- Chuẩn bị đối chiếu trước khi phát.
- Policy theo phần cứng thật.

## Đọc tiếp

Chương 08 – DWT: timeout có đơn vị, nhưng không phải scheduler LIN

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
