---
status: ai-draft
---
# Chương 10 – Một pending request, một scheduled snapshot: lợi ích và giới hạn

> Bạn sẽ học: hai buffer pending và scheduled, backpressure, và critical section bằng PRIMASK · Cần biết trước: chương 08, 09 · Đầu vào → Công cụ → Đầu ra: firmware example 02 → nm -S → kích thước hai buffer 262 byte

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Thiết kế hai buffer đơn giản, ít RAM, nhưng có hệ quả cụ thể mà bạn phải biết khi đọc số liệu.

## Khái niệm cần nắm

```text
FlexRayPendingFrame + FlexRayHasPending
FlexRayScheduledFrame + FlexRayHasScheduled
FlexRayPendingDuration
FlexRayBusyUntil
```

- Không dùng hàng đợi vô hạn: SRAM nhỏ, không cấp phát động.

```text
RequestFrame(A)          → OK;   HasPending=1; RequestedFrames=1
RequestFrame(B)          → BUSY; HasPending vẫn 1; RequestedFrames vẫn 1
AdvanceTick tới slot A  → HasPending=0; HasScheduled=1; ScheduledFrames=1
TakeScheduledFrame(&result)   → OK;   HasScheduled=0
TakeScheduledFrame(&result)   → NO_DATA
```

- **BUSY** không làm mất A; chỉ báo B chưa được nhận. **NO_DATA** không phải CRC sai.
- **Backpressure**: snapshot chưa đọc chặn việc cấp slot cho pending mới; cuối cycle `DeferredCycles` tăng.
- `TakeScheduledFrame()` copy snapshot vào buffer của caller rồi đặt `HasScheduled = 0` (**consume**).
- **Critical section**: `oldMask = FlexRay_SaveDisableIrq();` ... `FlexRay_RestoreIrq(oldMask);`. Lưu PRIMASK cũ rồi khôi phục đúng nó; không bật interrupt vô điều kiện. Giữ vùng khóa ngắn.
- `FlexRayFrame_Encode()` không có critical section: codec thuần C, caller lo việc dùng chung buffer.

| Counter | Tăng khi | Không chứng minh |
|---|---|---|
| `RequestedFrames` | RequestFrame nhận frame | Đã cấp slot |
| `ScheduledFrames` | Commit chọn pending vào snapshot | Đã phát qua transceiver |
| `DeferredCycles` | Hết cycle còn pending | CRC sai hay thua arbitration |
| `CompletedCycles` | Tick tới cuối cycle | Cycle giao thức thật |
| `SyncSamples` | RecordSyncOffset thành công | Số sync frame thật |
| `SyncOutOfRange` | Offset vượt ngưỡng | Đã correction |

## Thực hành từng bước

### Bước 1 – Xem kích thước hai buffer

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
arm-none-eabi-nm -S output/02_static_schedule/Og/firmware.elf | grep -E "FlexRay(Pending|Scheduled)Frame"
echo $(( 0x106 ))
```

Cột thứ hai là kích thước (hex). 0x106 = 262 byte mỗi buffer, vì struct chứa `Data[254]`.

## Ví dụ output thật

```text
20000238 00000106 b FlexRayPendingFrame
20000130 00000106 b FlexRayScheduledFrame
```

```text
262
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** BUSY là mất frame A. → **Thực tế:** A vẫn trong pending; B chưa được nhận.
- **Hiểu sai:** NO_DATA là CRC sai. → **Thực tế:** chỉ là chưa có snapshot.
- **Hiểu sai:** Không đọc snapshot cũng không sao. → **Thực tế:** nó chặn cấp slot cho pending mới.
- **Hiểu sai:** Thoát critical section thì bật IRQ. → **Thực tế:** phải khôi phục PRIMASK cũ.
- **Hiểu sai:** Không malloc là không tốn RAM. → **Thực tế:** hai buffer tĩnh đã 262 byte mỗi cái.

## Tự kiểm tra

1. **RequestFrame lần hai khi còn pending trả gì?** Đáp án: BUSY.
2. **Backpressure ở đây là gì?** Đáp án: snapshot chưa đọc chặn cấp slot cho pending mới.
3. **Vì sao lưu PRIMASK cũ?** Đáp án: caller có thể đã khóa IRQ từ trước.
4. **Mỗi buffer frame chiếm bao nhiêu byte?** Đáp án: 262 byte, tức 0x106.
5. **ScheduledFrames tăng có chứng minh đã phát không?** Đáp án: Không.

## Tóm tắt

- Một pending, một snapshot.
- BUSY và NO_DATA có nghĩa riêng.
- Snapshot chưa đọc gây backpressure.
- PRIMASK bảo vệ state giữa main và ISR.

## Đọc tiếp

Chương 11: TIM2 làm nguồn tick.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
