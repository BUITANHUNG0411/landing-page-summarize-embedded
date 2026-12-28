---
status: ai-draft
---
# Chương 11 – Project C: A phát một frame, B lấy mẫu rồi mới quyết định ACK

> Bạn sẽ học: các module của project, luồng CanSession_Run và ba mảng Source, Bus, Captured · Cần biết trước: Chương 09, Chương 10 · Đầu vào → Công cụ → Đầu ra: project → find, grep, gdb-multiarch → cây tệp, API, enum

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Source mô phỏng một phiên liên tục: A phát, B đọc theo clock riêng, B kiểm rồi mới ACK.

## Khái niệm cần nắm

| Tệp | Nhiệm vụ |
|---|---|
| src/main.c | Tạo RPM, cấu hình hai clock, gọi hai phiên, giữ biến GDB |
| CanFrame/ | Tạo Standard Data Frame, stuffing, CRC15, giải mã |
| CanTime/ | Hai lịch tăng tq, trễ SOF, lấy mẫu, sửa pha |
| CanSession/ | Điều phối một phiên A phát → B đọc → kiểm CRC → ACK |
| CanBus/ | Tình huống arbitration, độc lập với phiên RPM |
| runtime/Memory.c | Hai hàm bộ nhớ tối thiểu (không link libc) |
| platform/ | CMSIS, startup, linker |

- main.c: 2400 rpm → raw 0x2580 → DATA 80 25, ID 0x180, DLC 2. `CanFrame_Build()` tạo bit A trong `Session.Source`; A luôn để ACK slot = 1.
- `CanSession_Run()` đi từng bit-time. `CanTime_Start()` đặt mốc B tại lúc SOF đến B. `CanTime_ReadNext()` chạy bộ đếm B tới sample point; bit vào `Session.Captured`. B không nhìn `MessageA.Data`.
- Trước ACK: `CanFrame_CheckBeforeAck()` kiểm SOF..CRC delimiter B đã lấy mẫu; hợp lệ thì B kéo ACK 0.
- `AckDriveTime_ps` là lúc B phát 0; `AckAtA_ps` cộng `DelayBA_ps`. Chỉ khi đến kịp sample point của A mới `AAckSeen = 1`.
- Sau đó `CanFrame_Parse()` kiểm frame B đã đọc.

| Mảng | Ý nghĩa |
|---|---|
| Session.Source.Bits[] | Bit A muốn phát |
| Session.Bus.Bits[] | Mức bus, có thể bị B kéo 0 ở ACK |
| Session.Captured.Bits[] | Bit B thật sự lấy mẫu |

- ACK của phiên thành công: Source 1, Bus 0, Captured 0.
- `Demo_Arbitration()`: EPS 0x120 với ABS 0x080, riêng với phiên RPM. Cùng ID: WinnerId = UINT16_MAX.

## Thực hành từng bước

### Bước 1 – Cây tệp nguồn

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
find src CanBus CanFrame CanSession CanTime runtime -type f | sort
```

### Bước 2 – API public

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -hnE "^[A-Za-z_]+ +Can[A-Za-z]+_[A-Za-z]+\(" */*.h | sed "s/(.*//"
```

### Bước 3 – Mã kết quả của frame và phiên

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
make OPT=-Og all >/dev/null 2>&1; gdb-multiarch -q -nx -batch -ex "ptype CanFrame_StatusType" -ex "ptype CanSession_StatusType" output/Og/firmware.elf
```

## Ví dụ output thật

```text
CanBus/CanBus.c
CanBus/CanBus.h
CanFrame/CanFrame.c
CanFrame/CanFrame.h
CanSession/CanSession.c
CanSession/CanSession.h
CanTime/CanTime.c
CanTime/CanTime.h
runtime/Memory.c
src/main.c
```

```text
51:CanBus_StatusType CanBus_Arbitrate
105:CanFrame_StatusType CanFrame_Build
119:CanFrame_StatusType CanFrame_CheckBeforeAck
137:CanFrame_StatusType CanFrame_Parse
81:CanSession_StatusType CanSession_Run
116:CanTime_StatusType CanTime_Validate
124:CanTime_StatusType CanTime_Start
149:CanTime_StatusType CanTime_ReadNext
163:CanTime_StatusType CanTime_TraceCounters
174:void CanTime_TraceBit
```

```text
type = enum {
    CAN_FRAME_OK = 0,
    CAN_FRAME_BAD_ARGUMENT = 1,
    CAN_FRAME_BAD_FORMAT = 2,
    CAN_FRAME_STUFF_ERROR = 3,
    CAN_FRAME_CRC_ERROR = 4
}
type = enum {
    CAN_SESSION_OK = 0,
    CAN_SESSION_INVALID_ARGUMENT = 1,
    CAN_SESSION_RX_ERROR = 2,
    CAN_SESSION_NO_ACK = 3
}
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** B đọc trực tiếp dữ liệu A muốn phát. → **Thực tế:** B chỉ dùng bit đã lấy mẫu trong Captured.
- **Hiểu sai:** B gửi ACK là A đã thấy ACK. → **Thực tế:** ACK còn phải về kịp sample point của A.
- **Hiểu sai:** Tình huống tranh quyền dùng cùng hai ECU của phiên RPM. → **Thực tế:** EPS, ABS là ví dụ riêng.

## Tự kiểm tra

1. **Mảng nào chứa bit B thật sự lấy mẫu?** Đáp án: Session.Captured.Bits[].
2. **Hàm nào kiểm phần trước ACK?** Đáp án: CanFrame_CheckBeforeAck().
3. **AAckSeen = 1 khi nào?** Đáp án: khi ACK của B về tới A kịp sample point của A.

## Tóm tắt

- Mỗi module một trách nhiệm.
- B chỉ dùng bit mình lấy mẫu.
- Gửi ACK khác thấy ACK.

## Đọc tiếp

Chương 12 – Build và kiểm chứng trên STM32F103 bằng GDB

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
