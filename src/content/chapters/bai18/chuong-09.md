---
status: ai-draft
---
# Chương 09 – Kiến trúc Lin.h, Lin.c và hợp đồng API

> Bạn sẽ học: LinState private, các trường Lin_ConfigType, cách copy cấu hình và bảng API public · Cần biết trước: Chương 05–08 · Đầu vào → Công cụ → Đầu ra: firmware ví dụ 02 → gdb-multiarch, grep → kích thước LinState, enum, giới hạn cấu hình

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết thư viện giữ gì riêng và hứa gì với ứng dụng giúp gọi API đúng và đọc kết quả đúng.

## Khái niệm cần nắm

- `Lin.h` công bố enum, struct, hàm public. `Lin.c` có một `static Lin_ContextType LinState`: bản sao cấu hình, bảng frame, buffer publish và receive, FIFO, cờ IRQ. `USART1_IRQHandler` nằm trong Lin.c.
- `master.c` và `slave.c` build thành hai firmware riêng, mỗi cái có LinState riêng.

| Trường Lin_ConfigType | Chức năng | Ràng buộc |
|---|---|---|
| Role | Ai tạo HEADER | MASTER hoặc SLAVE |
| Uart | Ngoại vi | Chỉ LIN_UART_1 |
| BreakDetection | Ngưỡng nhận BREAK | 10 hoặc 11 bit |
| EchoPolicy | Xử lý echo | NONE hoặc VERIFY_AND_DISCARD |
| BaudRate | Bit-rate | 2.400–20.000 |
| TimeoutUs | Deadline mỗi lần chờ | ≥ 1.000 µs, giới hạn DWT |
| InterFrameGapUs | Nghỉ tối thiểu master | 0 ở slave |
| Frames | Bảng ID | Không NULL; được copy |
| FrameCount | Số frame | 1–16 |

- `Lin_FrameConfigType`: Identifier 0–59, DataLength 1–8, Checksum CLASSIC hoặc ENHANCED, Mode. Không trùng ID. ID 60–63 không hỗ trợ.
- `Lin_Init` copy `LinState.Config = *Config`, copy từng frame, rồi trỏ `LinState.Config.Frames` về bản nội bộ.
- `LinState` là static nhưng không const, vì FIFO và cờ thay đổi.
- `Lin_FrameType`: Identifier, Length, Data[8] chỉ chứa payload. `Lin_EventInfoType`: Type, Status, Frame; kiểm cả mã trả về và Event.Type. `Lin_CommandType` là quy ước của ví dụ 03.
- API: Lin_Init, Lin_DeInit, Lin_MasterPublish, Lin_MasterRequest, Lin_SlaveProcess, Lin_SetPublishedData, Lin_GetReceivedFrame, Lin_EncodeCommand, Lin_DecodeCommand, Lin_SignalWrite, Read Unsigned, Signed, Lin_GetLastBusStatus.
- LIN_OK khi master publish không phải ACK. LIN_OK khi slave process còn phải xem Event.Type.

## Thực hành từng bước

### Bước 1 – Giới hạn trong Lin_ValidateConfig

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
sed -n 133,138p Lin/Lin.c | sed "s/  */ /g"
```

### Bước 2 – Kích thước LinState và hai enum

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
make EXAMPLE=02_slave_transmit ROLE=slave >/dev/null 2>&1; gdb-multiarch -q -nx -batch -ex "p sizeof(LinState)" -ex "ptype Lin_EventType" -ex "ptype Lin_StatusType" output/02_slave_transmit/slave/Og/firmware.elf | head -40
```

## Ví dụ output thật

```text
 ((Config->EchoPolicy != LIN_ECHO_NONE) &&
 (Config->EchoPolicy != LIN_ECHO_VERIFY_AND_DISCARD)) ||
 (Config->BaudRate < 2400u) || (Config->BaudRate > 20000u) || (Config->TimeoutUs < 1000u) ||
 (Config->FrameCount == 0u) || (Config->FrameCount > LIN_MAX_FRAMES) ||
 (Config->Frames == NULL))
 {
```

```text
$1 = 536
type = enum {
    LIN_EVENT_NONE = 0,
    LIN_EVENT_FRAME_RECEIVED = 1,
    LIN_EVENT_FRAME_TRANSMITTED = 2,
    LIN_EVENT_FRAME_IGNORED = 3,
    LIN_EVENT_ERROR = 4
}
type = enum {
    LIN_OK = 0,
    LIN_NOT_INITIALIZED = 1,
    LIN_ALREADY_INITIALIZED = 2,
    LIN_BUSY = 3,
    LIN_INVALID_ARGUMENT = 4,
    LIN_INVALID_CONFIG = 5,
    LIN_INVALID_ROLE = 6,
    LIN_INVALID_ID = 7,
    LIN_INVALID_LENGTH = 8,
    LIN_DUPLICATE_ID = 9,
    LIN_BUFFER_TOO_SMALL = 10,
    LIN_INVALID_COMMAND = 11,
    LIN_DATA_NOT_READY = 12,
    LIN_INVALID_SYNC = 13,
    LIN_INVALID_PID = 14,
    LIN_CHECKSUM_ERROR = 15,
    LIN_TIMEOUT = 16,
    LIN_UART_ERROR = 17,
    LIN_RX_OVERFLOW = 18,
    LIN_ECHO_ERROR = 19,
    LIN_UNEXPECTED_BREAK = 20,
    LIN_CLOCK_ERROR = 21
}
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Master và slave dùng hai bản Lin.c khác nhau. → **Thực tế:** cùng một Lin.c, build vào hai firmware.
- **Hiểu sai:** Sửa bảng Frames của caller sau Init sẽ đổi driver. → **Thực tế:** driver đã copy và trỏ về bản nội bộ.
- **Hiểu sai:** Data[] chứa cả PID và checksum. → **Thực tế:** chỉ chứa payload.
- **Hiểu sai:** LIN_OK từ Lin_SlaveProcess là đã nhận frame. → **Thực tế:** phải xem Event.Type.

## Tự kiểm tra

1. **BaudRate hợp lệ trong khoảng nào?** Đáp án: từ 2.400 đến 20.000 bit/s.
2. **Bảng frame tối đa bao nhiêu ID?** Đáp án: 16 ID (LIN_MAX_FRAMES).
3. **Sau Lin_SlaveProcess trả LIN_OK cần kiểm thêm gì?** Đáp án: Event.Type (nhận, phát hay bỏ qua).

## Tóm tắt

- Một Lin.c, nhiều firmware.
- Cấu hình được copy.
- Kiểm cả status và Event.Type.

## Đọc tiếp

Chương 10 – Bốn ví dụ: theo dõi từng lời gọi và từng byte response

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
