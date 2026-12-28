---
status: ai-draft
---
# Chương 08 – Static Scheduler: một request thành snapshot như thế nào?

> Bạn sẽ học: tám điều kiện cấp slot ở tick 0 và vì sao snapshot mang CycleCount 0 dù request ghi 63 · Cần biết trước: chương 07 · Đầu vào → Công cụ → Đầu ra: example 02, ID 1, 6 tick → đọc source, build → bảng trạng thái từng mốc

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đây là chương quan trọng nhất khi học driver: theo một request từ lúc vào pending tới lúc thành snapshot.

## Khái niệm cần nắm

- Example 02: Frame ID 1, DurationTicks 6, payload `60 09`, Repetition 1, BaseCycle 0. Request gửi **trước** Start.
- Trình tự: `Init`, `RequestFrame(&Frame, 6)`, `Start`, 500 lần `AdvanceTick`, `GetStats`, `GetPosition`, `TakeScheduledFrame`. Mỗi hàm đều được kiểm return; lỗi lưu vào `ErrorStep`.

| Mốc | HasPending | HasScheduled | CurrentCycle |
|---|---:|---:|---:|
| Sau Init | 0 | 0 | 0 |
| Sau RequestFrame | 1 | 0 | 0 |
| Sau Start | 1 | 0 | 0 |
| Sau AdvanceTick lần đầu | 0 | 1 | 0 |
| Sau 500 lần | 0 | 1 | 1 |
| Sau TakeScheduledFrame | 0 | 0 | 1 |

- `FlexRay_ProcessMacrotick()` ở tick 0 kiểm:

```text
State = RUNNING?
HasPending = 1?
HasScheduled = 0?
(CurrentCycle % Repetition) == BaseCycle?   0 % 1 == 0
CurrentTick >= BusyUntil?                   0 >= 0
TxFrameId <= StaticSlotCount?               1 <= 4
CurrentTick == (TxFrameId - 1)*50?          0 == 0
DurationTicks <= 50?                        6 <= 50
```

- Đúng hết thì `FlexRay_CommitScheduledFrame()` copy pending sang snapshot, ghi `CycleCount = 0`, `HasPending = 0`, `HasScheduled = 1`, `BusyUntil = 6`, tăng `ScheduledFrames`.
- Cuối tick 499: tick về 0, **CurrentCycle = 1**. Snapshot vẫn là của **cycle 0**.
- `Frame.CycleCount = 63` ở input bị **ghi đè** bằng cycle được chọn. Hai biến trả lời hai câu hỏi khác nhau.
- Mong đợi: `RequestedFrames = 1`, `ScheduledFrames = 1`, `CompletedCycles = 1`. Lần Take thứ hai trả `NO_DATA`.

## Thực hành từng bước

### Bước 1 – Build example 02

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
make EXAMPLE=02_static_schedule OPT=-Og all
```

### Bước 2 – Kiểm điều kiện slot bằng tay

```bash
for t in 0 50; do echo "tick $t: $(( t == (1 - 1) * 50 ))"; done; echo $(( 0 + 6 ))
```

Tick 0 là slot của ID 1, tick 50 thì không. `BusyUntil = 0 + 6`.

## Cần mạch – tạm bỏ qua

Đọc `Stats`, `Position`, `Scheduled` bằng GDB cần board (xem chương 12). Giá trị mong đợi theo giáo trình: `Stats.ScheduledFrames = 1`, `Scheduled.CycleCount = 0`, `Position.CycleCount = 1`. Chưa chạy trên board.

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
   3152	      0	    884	   4036	    fc4	output/02_static_schedule/Og/firmware.elf
```

(trích cuối output `make`)

```text
tick 0: 1
tick 50: 0
6
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đúng tick là đủ để cấp slot. → **Thực tế:** còn cần pending, snapshot rảnh, cycle đúng, duration lọt.
- **Hiểu sai:** Snapshot mang cycle hiện tại. → **Thực tế:** mang cycle lúc được chọn.
- **Hiểu sai:** CycleCount 63 bị trừ thành 0. → **Thực tế:** bị ghi đè bằng cycle được chọn.
- **Hiểu sai:** Request trước Start bị mất. → **Thực tế:** Start giữ pending.
- **Hiểu sai:** Take hai lần cho hai frame. → **Thực tế:** lần hai trả NO_DATA.

## Tự kiểm tra

1. **Frame ID 1 được cấp slot ở tick nào?** Đáp án: ở tick 0.
2. **BusyUntil sau khi cấp bằng bao nhiêu?** Đáp án: bằng 6, tức 0 + 6.
3. **Sau 500 tick, CurrentCycle là bao nhiêu?** Đáp án: là cycle 1.
4. **Scheduled.CycleCount là bao nhiêu?** Đáp án: là cycle 0.
5. **Take lần thứ hai trả gì?** Đáp án: NO_DATA.

## Tóm tắt

- Tám điều kiện cấp slot.
- Commit copy pending sang snapshot.
- Snapshot nhớ cycle lúc được chọn.
- Take consume snapshot.

## Đọc tiếp

Chương 09: Dynamic Scheduler.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
