---
status: ai-draft
---
# Chương 09 – Dynamic Scheduler: vì sao ID6 phải chờ tới cycle 2?

> Bạn sẽ học: quy đổi ID 6 ra minislot, tính tick 210 và vì sao Repetition 2 bỏ qua cycle 1 · Cần biết trước: chương 08, Bài 22 chương 06 · Đầu vào → Công cụ → Đầu ra: example 03, ID 6, 15 tick → shell arithmetic → 210, 225, cycle 0 và 2

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Example 03 kiểm hai điều dễ nhập làm một: **thời điểm trong Dynamic Segment** và **cycle nào được dùng slot**.

## Khái niệm cần nắm

- Config: Channel B, TxFrameId 6, BaseCycle 0, Repetition 2, 4 static slot × 50, Dynamic 200, minislot 10.
- Static tổng 200 tick. ID 6 > 4 nên đi nhánh dynamic.
- MinislotIndex = 6 − 4 − 1 = 1 (**đếm từ 0**), tức minislot thứ 2.
- StartTick = 200 + 1 × 10 = 210; EndTick = 210 + 15 = 225 ≤ 400: lọt.

| Cycle | cycle % 2 == 0 | Pending | Kết quả |
|---:|---|---|---|
| 0 | Đúng | Request 1 | Cấp ở tick 210 |
| 1 | Sai | Request 2 | Deferred, giữ pending |
| 2 | Đúng | Request 2 | Cấp ở tick 210 |

- Mong đợi: `RequestedFrames = 2`, `ScheduledFrames = 2`, `DeferredCycles = 1`, `CompletedCycles = 3`, `FirstCycleScheduled = 0`, `Scheduled.CycleCount = 2`.
- **Deferred khác unschedulable**: ID 24 bắt đầu ở tick 390, 21 tick, kết thúc 411 > 400: `RequestFrame()` trả `FLEXRAY_RETURN_UNSCHEDULABLE`, không ghi pending, không tăng `RequestedFrames`.
- Mô hình **không** dựng slot counter nhiều node. `BusyUntil` không dịch vị trí của node khác. `NominalSlotId` chỉ là nhãn danh nghĩa.

## Thực hành từng bước

### Bước 1 – Tính vị trí và cycle

```bash
echo idx=$(( 6 - 4 - 1 )) start=$(( 200 + 1 * 10 )) end=$(( 210 + 15 )); for c in 0 1 2; do echo "cycle $c: $(( c % 2 == 0 ))"; done
echo id24 start=$(( 200 + (24 - 4 - 1) * 10 )) end=$(( 200 + (24 - 4 - 1) * 10 + 21 ))
```

**Kết quả mong đợi:** idx 1, start 210, end 225; cycle 0 và 2 cho 1, cycle 1 cho 0; ID 24 kết thúc 411.

## Cần mạch – tạm bỏ qua

Đọc `FirstCycleScheduled`, `Stats.DeferredCycles`, `Scheduled.CycleCount` bằng GDB cần board. Giá trị mong đợi theo giáo trình: 0, 1, 2. Chưa chạy trên board.

## Ví dụ output thật

```text
idx=1 start=210 end=225
cycle 0: 1
cycle 1: 0
cycle 2: 1
id24 start=390 end=411
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đúng minislot là được phát. → **Thực tế:** còn phải đúng cycle theo Repetition.
- **Hiểu sai:** MinislotIndex 1 là minislot đầu tiên. → **Thực tế:** đếm từ 0, nên là minislot thứ 2.
- **Hiểu sai:** Deferred là lỗi. → **Thực tế:** chỉ là chờ cycle phù hợp, pending vẫn giữ.
- **Hiểu sai:** ID 24 dài 21 tick sẽ được deferred. → **Thực tế:** bị từ chối ngay là UNSCHEDULABLE.
- **Hiểu sai:** Mô hình là FTDMA đầy đủ. → **Thực tế:** chỉ một node, không có slot counter nhiều node.

## Tự kiểm tra

1. **MinislotIndex của ID 6 là bao nhiêu?** Đáp án: là 1, đếm từ 0.
2. **ID 6 bắt đầu ở tick nào?** Đáp án: ở tick 210.
3. **Vì sao cycle 1 bị bỏ qua?** Đáp án: 1 % 2 khác BaseCycle 0.
4. **DeferredCycles cuối cùng bằng bao nhiêu?** Đáp án: bằng 1.
5. **ID 24 dài 21 tick trả gì?** Đáp án: FLEXRAY_RETURN_UNSCHEDULABLE.

## Tóm tắt

- ID 6 → minislot index 1 → tick 210.
- Repetition 2: chỉ cycle chẵn.
- Deferred khác unschedulable.
- Chỉ là mô hình một node.

## Đọc tiếp

Chương 10: pending và snapshot.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
