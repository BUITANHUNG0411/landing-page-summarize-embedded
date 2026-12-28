---
status: ai-draft
---
# Chương 12 – Sync monitor và cách tự chứng minh năm example

> Bạn sẽ học: RecordSyncOffset, bảng biến GDB của năm example và cách chẩn đoán theo lớp hẹp nhất · Cần biết trước: chương 01–11 · Đầu vào → Công cụ → Đầu ra: năm example → make, size, nm → kích thước và địa chỉ biến kiểm

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn gom lại: mỗi example chứng minh một hành vi, có biến để đọc. Biết rõ cái gì đã kiểm được trên máy, cái gì cần board.

## Khái niệm cần nắm

- `FlexRaySoftware_RecordSyncOffset(int16_t OffsetTicks)`: application tự đưa mẫu lệch. Không tính offset từ sync frame, không có FTM.

```text
Start()                  → state RUNNING
RecordSyncOffset(+5)     → trong khoảng ±10; vẫn RUNNING
RecordSyncOffset(+12)    → vượt +10; state SYNC_LOST
GetStats()               → SyncSamples=2, SyncOutOfRange=1
Stop()                   → state STOPPED
DeInit()                 → UNINIT
```

- Lần +12 vẫn trả **OK** (đã ghi nhận mẫu) nhưng state thành SYNC_LOST. Sau đó `RequestFrame()` trả `INVALID_STATE`.

| Example | Điều kiện | Biến cần thấy |
|---|---|---|
| 01_frame_crc | ID 1, RPM 2400, kênh A, TSS 5 | HeaderCrc = 0x195, EncodedBytes = 12, WireBits = 128, ReadRpm = 2400 |
| 02_static_schedule | ID 1, 500 bước, Repetition 1 | Stats.ScheduledFrames = 1, Scheduled.CycleCount = 0, Position.CycleCount = 1 |
| 03_dynamic_minislot | ID 6, 15 tick, Repetition 2 | FirstCycleScheduled = 0, Stats.DeferredCycles = 1, Scheduled.CycleCount = 2 |
| 04_clock_sync_monitor | +5 rồi +12, ngưỡng 10 | StateAfterFault = FLEXRAY_STATE_SYNC_LOST, Stats.SyncSamples = 2 |
| 05_timer_irq | TIM2 100 µs | TimerInterrupts >= 500, NominalMacrotickNs = 100000 |

- `ErrorStep = 0` và `Finished = 1` chỉ nói các tự kiểm của **example đó** đã qua.

| Triệu chứng | Kiểm đầu tiên |
|---|---|
| Encode trả NO_SPACE | CapacityBytes so với 8 + PayloadLength |
| HEADER_CRC_ERROR | Frame ID, Length, cờ và CRC Header |
| TRAILER_CRC_ERROR | Payload, trailer, kênh A hay B |
| RequestFrame trả BUSY | HasPending |
| TakeScheduledFrame trả NO_DATA | HasScheduled, đã tới slot chưa |
| DeferredCycles tăng | Repetition, Duration, snapshot chưa đọc |
| SYNC_LOST sau +12 | Ngưỡng ±10 và state |
| TIM2 đứng yên | RCC, NVIC, vector, UIE, UIF, Start |

- Chưa có: hai ECU truyền nhau, PHY, RX FIFO, FTM, coldstart, Bus Guardian, DTS, slot counter chuẩn.

## Thực hành từng bước

### Bước 1 – Build và xem kích thước năm example

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
make all-examples
for e in 01_frame_crc 02_static_schedule 03_dynamic_minislot 04_clock_sync_monitor 05_timer_irq; do arm-none-eabi-size output/$e/Og/firmware.elf | tail -1; done
```

### Bước 2 – Tìm biến kiểm của example 01 và 03

```bash
arm-none-eabi-nm -n output/01_frame_crc/Og/firmware.elf | grep -E " [BbDd] " | grep -vE " _|Flex"
arm-none-eabi-nm -n output/03_dynamic_minislot/Og/firmware.elf | grep -E " [BbDd] " | grep -vE " _|Flex"
```

**Kết quả mong đợi:** các biến trong bảng có địa chỉ 0x2000xxxx.

## Cần mạch – tạm bỏ qua

- Terminal A: `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg`.
- Terminal B: `gdb-multiarch output/01_frame_crc/Og/firmware.elf`, rồi `target extended-remote localhost:3333`, `monitor reset halt`, `load`, `monitor reset halt`, `tbreak main`, `continue`.
- `continue`, Ctrl+C, rồi `print Finished`, `print ErrorStep`, `print HeaderCrc`, `print EncodedBytes`, `print WireBits`, `print ReadRpm`, `x/12xb Encoded`.
- Mong đợi: `Finished = 1`, `ErrorStep = FRAME_ERROR_NONE`, 12 byte `20 01 04 65 40 60 09 00 00 51 D1 DE`.
- Đổi example: build đúng ELF, `quit` GDB cũ, mở GDB mới với ELF đó rồi `load` lại.
- `load` ghi đè Flash. Chưa chạy trên board.

## Ví dụ output thật

```text
   3076	      0	    880	   3956	    f74	output/01_frame_crc/Og/firmware.elf
   3152	      0	    884	   4036	    fc4	output/02_static_schedule/Og/firmware.elf
   3088	      0	    872	   3960	    f78	output/03_dynamic_minislot/Og/firmware.elf
   1776	      0	     80	   1856	    740	output/04_clock_sync_monitor/Og/firmware.elf
   3696	      0	    628	   4324	   10e4	output/05_timer_irq/Og/firmware.elf
```

```text
20000000 b Finished
20000001 b ErrorStep
20000002 b ReadRpm
20000004 b WireBits
20000006 b EncodedBytes
20000008 b ChannelBCrc
2000000c b ChannelACrc
20000010 b HeaderCrc
20000012 b LastResult
20000014 b Wire
20000160 b Encoded
20000268 b Received
```

```text
20000000 b Finished
20000001 b FirstCycleScheduled
20000002 b ErrorStep
20000003 b LastResult
20000004 b Stats
2000001c b Scheduled
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** RecordSyncOffset trả OK là clock đã đúng. → **Thực tế:** OK chỉ là đã ghi mẫu; state có thể là SYNC_LOST.
- **Hiểu sai:** Scheduler tự dừng TIM2 khi SYNC_LOST. → **Thực tế:** application phải dừng timer.
- **Hiểu sai:** Finished = 1 là đúng với mọi input. → **Thực tế:** chỉ là các tự kiểm của example đó qua.
- **Hiểu sai:** Đổi example mà vẫn dùng GDB cũ được. → **Thực tế:** phải mở GDB với đúng ELF mới.
- **Hiểu sai:** Bài 23 là ECU FlexRay hoàn chỉnh. → **Thực tế:** chỉ là software model.

## Tự kiểm tra

1. **RecordSyncOffset(+12) với ngưỡng 10 đưa state về đâu?** Đáp án: SYNC_LOST.
2. **Sau đó RequestFrame trả gì?** Đáp án: INVALID_STATE.
3. **Example nào kiểm WireBits = 128?** Đáp án: 01_frame_crc.
4. **Scheduled.CycleCount của example 03 phải bằng bao nhiêu?** Đáp án: bằng 2.
5. **Encode trả NO_SPACE thì kiểm gì trước?** Đáp án: CapacityBytes so với 8 + PayloadLength.

## Tóm tắt

- Sync monitor chỉ phát hiện vượt ngưỡng.
- Năm example, mỗi cái một hành vi.
- Build và địa chỉ biến kiểm được trên máy.
- Đọc giá trị thật cần board.

## Đọc tiếp

Bài 24: Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
