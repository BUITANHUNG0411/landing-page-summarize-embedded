---
status: ai-draft
---
# Chương 02 – Một API chuẩn phải hứa đúng điều gì?

> Bạn sẽ học: đọc header như một hợp đồng: input, output, return code và side effect · Cần biết trước: chương 01 · Đầu vào → Công cụ → Đầu ra: FlexRayFrame.h, FlexRaySoftware.h → grep → danh sách return code

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hàm `main` chỉ là một cách dùng. Header mới là hợp đồng: gọi khi nào, trả gì, sửa gì. Hiểu sai hợp đồng thì suy diễn sai kết quả.

## Khái niệm cần nắm

- `FlexRaySoftware_RequestFrame(const FlexRayFrame_Type *FramePtr, uint16_t DurationTicks)`:
    - `const`: caller sở hữu frame, driver chỉ đọc rồi copy vào pending.
    - `DurationTicks` là số **macrotick**, không phải byte hay bitrate.
    - OK thì `RequestedFrames` tăng; `ScheduledFrames` **chưa** tăng.

```text
RequestFrame(...) == OK        : Frame đã được nhận vào pending.
GetStats().ScheduledFrames++   : Scheduler đã cấp slot mô hình.
Frame xuất hiện trên bus thật  : Không có API/bằng chứng trong Bài 23.
```

- `Encode()` khi buffer thiếu trả `FLEXRAY_FRAME_NO_SPACE`, không ghi output.
- `Decode()` chỉ sửa output **sau khi** CRC11 và CRC24 đều đúng.
- `Init()` **không copy** Config, chỉ giữ con trỏ tới `DeInit()`. Vì vậy Config là `static const`.
- Kiểu cố định: `uint8_t` cho byte và cờ, `uint16_t` cho ID, độ dài, `uint32_t` cho tick và CRC24.
- Struct C có **padding**; không copy nguyên struct ra bus.

| Nhóm | Return | Nghĩa |
|---|---|---|
| Codec | `FLEXRAY_FRAME_INVALID_FIELD` | ID, cờ, length hoặc channel sai |
| Codec | `FLEXRAY_FRAME_NO_SPACE` | Buffer đầu ra không đủ |
| Codec | `FLEXRAY_FRAME_HEADER_CRC_ERROR` | CRC11 không khớp |
| Scheduler | `FLEXRAY_RETURN_BUSY` | Đã có pending, không nhận thêm |
| Scheduler | `FLEXRAY_RETURN_NO_DATA` | Chưa có snapshot để đọc |
| Scheduler | `FLEXRAY_RETURN_INVALID_STATE` | Sai trạng thái |
| Scheduler | `FLEXRAY_RETURN_UNSCHEDULABLE` | Duration không lọt slot ở cycle nào |

## Thực hành từng bước

### Bước 1 – Liệt kê return code trong header

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
grep -hoE "^    FLEXRAY_(FRAME|RETURN)_[A-Z_]+" FlexRayFrame/FlexRayFrame.h FlexRaySoftware/FlexRaySoftware.h | sort -u
```

**Kết quả mong đợi:** thấy các tên trong bảng trên.

## Ví dụ output thật

```text
    FLEXRAY_FRAME_FORMAT_ERROR
    FLEXRAY_FRAME_HEADER_CRC_ERROR
    FLEXRAY_FRAME_INVALID_FIELD
    FLEXRAY_FRAME_NO_SPACE
    FLEXRAY_FRAME_NULL_POINTER
    FLEXRAY_FRAME_OK
    FLEXRAY_FRAME_TRAILER_CRC_ERROR
    FLEXRAY_RETURN_ALREADY_INITIALIZED
    FLEXRAY_RETURN_BUSY
    FLEXRAY_RETURN_INVALID_CONFIG
    FLEXRAY_RETURN_INVALID_FRAME
    FLEXRAY_RETURN_INVALID_STATE
    FLEXRAY_RETURN_NO_DATA
    FLEXRAY_RETURN_NOT_INITIALIZED
    FLEXRAY_RETURN_NULL_POINTER
    FLEXRAY_RETURN_OK
    FLEXRAY_RETURN_UNSCHEDULABLE
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** RequestFrame OK là frame đã được gửi. → **Thực tế:** chỉ là đã vào pending.
- **Hiểu sai:** Nhìn buffer là biết thành công. → **Thực tế:** phải đọc return trước.
- **Hiểu sai:** Init copy Config nên đặt trên stack cũng được. → **Thực tế:** driver giữ con trỏ; Config phải sống đủ lâu.
- **Hiểu sai:** DurationTicks là số byte. → **Thực tế:** là số macrotick.
- **Hiểu sai:** Copy struct ra bus là đúng format. → **Thực tế:** struct có padding.

## Tự kiểm tra

1. **Vì sao FramePtr có const?** Đáp án: driver chỉ đọc rồi copy, caller vẫn sở hữu frame.
2. **Encode trả gì khi buffer thiếu?** Đáp án: FLEXRAY_FRAME_NO_SPACE, không ghi output.
3. **Vì sao Config khai báo static const?** Đáp án: driver giữ con trỏ tới DeInit nên Config phải sống đủ lâu.
4. **BUSY nghĩa là gì?** Đáp án: đã có pending, request mới chưa được nhận.
5. **Decode sửa output khi nào?** Đáp án: chỉ sau khi mọi kiểm tra đều đúng.

## Tóm tắt

- Header là hợp đồng.
- OK luôn có phạm vi cụ thể.
- Config được giữ bằng con trỏ.
- Luôn đọc return trước khi dùng output.

## Đọc tiếp

Chương 03: đưa 2.400 RPM vào FlexRayFrame_Type.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
