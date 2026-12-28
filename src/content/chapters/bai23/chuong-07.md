---
status: ai-draft
---
# Chương 07 – `FlexRay_ConfigType`, trạng thái và vòng đời

> Bạn sẽ học: Config 500 tick, các quy tắc FlexRay_IsConfigValid và năm trạng thái của scheduler · Cần biết trước: chương 02, Bài 22 chương 04 · Đầu vào → Công cụ → Đầu ra: Config của example 02 → grep, shell → tổng 500 tick

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Lịch của Bài 22 giờ là một Config do application sở hữu. Scheduler kiểm Config trước khi đổi bất kỳ trạng thái nào.

## Khái niệm cần nắm

| Trường | Đơn vị | Vai trò |
|---|---|---|
| `StaticSlotTicks`, `DynamicTicks`, `MinislotTicks`, `SymbolWindowTicks`, `NitTicks` | macrotick | Độ dài các segment |
| `TxFrameId` | ID | 1…StaticSlotCount là static; lớn hơn là dynamic |
| `BaseCycle` | cycle | 0…Repetition − 1 |
| `CycleRepetition` | cycle | 1, 2, 4, 8, 16, 32, 64 |
| `MaxSyncOffsetTicks` | macrotick có dấu | Ngưỡng cảnh báo, không phải correction |
| `Callback`, `CallbackContext` | con trỏ | Application lo vòng đời và an toàn ISR |

- `FlexRay_IsConfigValid()`: `BaseCycle < CycleRepetition`; Repetition = 3 bị từ chối; `TxFrameId = 6` với 4 static slot cần ít nhất hai minislot.
- `Init()`: kiểm pointer, state phải UNINIT; kiểm Config; chỉ khi hợp lệ mới giữ con trỏ và vào IDLE. Config sai thì không đổi state, không đụng RCC, TIM2, NVIC.

| Trước | API | Điều kiện | Sau |
|---|---|---|---|
| UNINIT | `Init()` | Config hợp lệ | IDLE |
| IDLE hoặc STOPPED | `Start()` | Config còn sống | RUNNING |
| RUNNING | `Stop()` | gọi từ main | STOPPED |
| RUNNING | `RecordSyncOffset(12)` | ngưỡng ±10 | SYNC_LOST |
| SYNC_LOST | `Stop()` | cho phép dừng sau lỗi | STOPPED |
| IDLE hoặc STOPPED | `DeInit()` | không đang chạy | UNINIT |
| RUNNING hoặc SYNC_LOST | `DeInit()` | không hợp lệ | trả BUSY, giữ state |

- `Start()` đặt cycle 0, tick 0, **bỏ snapshot chưa đọc**, nhưng **giữ pending**.
- Với TIM2: main phải tắt timer, tắt interrupt, NVIC và xóa pending **trước** `Stop()` và `DeInit()`.
- Callback (`FRAME_SCHEDULED`, `CYCLE_ADVANCED`, `REQUEST_DEFERRED`, `SYNC_OUT_OF_RANGE`) chạy trong ngữ cảnh gọi `AdvanceTick()`; với TIM2 là ISR. Chỉ đặt cờ, không printf, không delay.

## Thực hành từng bước

### Bước 1 – Xem Config

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
grep -n -A14 "static const FlexRay_ConfigType Config" examples/02_static_schedule/main.c | head -15
```

### Bước 2 – Tính tổng tick

```bash
echo $(( 4 * 50 + 200 + 20 + 80 ))
```

**Kết quả mong đợi:** 500.

## Ví dụ output thật

```text
25:static const FlexRay_ConfigType Config =
26-{
27-    .Channel = FLEXRAY_CHANNEL_A,
28-    .TxFrameId = 1U,
29-    .BaseCycle = 0U,
30-    .CycleRepetition = 1U,
31-    .StaticSlotTicks = 50U,
32-    .StaticSlotCount = 4U,
33-    .DynamicTicks = 200U,
34-    .MinislotTicks = 10U,
35-    .SymbolWindowTicks = 20U,
36-    .NitTicks = 80U,
37-    .MaxSyncOffsetTicks = 10,
38-    .Callback = 0,
39-    .CallbackContext = 0
```

```text
500
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Init sai Config vẫn đổi một phần state. → **Thực tế:** chỉ commit khi mọi kiểm tra đúng.
- **Hiểu sai:** Repetition nhận mọi số. → **Thực tế:** chỉ lũy thừa 2 từ 1 tới 64.
- **Hiểu sai:** Start giữ snapshot cũ. → **Thực tế:** Start bỏ snapshot, giữ pending.
- **Hiểu sai:** Scheduler tự dừng TIM2 khi Stop. → **Thực tế:** application phải tự dừng timer.
- **Hiểu sai:** Callback trong ISR được printf. → **Thực tế:** chỉ nên đặt cờ hoặc tăng bộ đếm ngắn.
- **Hiểu sai:** MaxSyncOffsetTicks là lượng correction. → **Thực tế:** chỉ là ngưỡng cảnh báo.

## Tự kiểm tra

1. **Tổng tick của Config mẫu là bao nhiêu?** Đáp án: là 500 tick.
2. **CycleRepetition = 3 có hợp lệ không?** Đáp án: Không; phải là lũy thừa 2.
3. **DeInit khi đang RUNNING trả gì?** Đáp án: BUSY và giữ nguyên state.
4. **Start làm gì với pending và snapshot?** Đáp án: giữ pending, bỏ snapshot chưa đọc.
5. **Ai phải tắt TIM2 trước khi DeInit?** Đáp án: application.

## Tóm tắt

- Config do application sở hữu.
- Kiểm hết rồi mới commit state.
- Năm state: UNINIT, IDLE, RUNNING, STOPPED, SYNC_LOST.
- Callback phải ngắn.

## Đọc tiếp

Chương 08: Static Scheduler.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
