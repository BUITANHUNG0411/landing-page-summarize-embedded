---
status: ai-draft
---
# Chương 03 – `FlexRayFrame_Type`: đưa 2.400 RPM vào cấu trúc C như thế nào?

> Bạn sẽ học: các field của FlexRayFrame_Type, PayloadLength byte và word, và Validate kiểm gì · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: RPM 2400 → grep, shell → Data 60 09 00 00, 2 word

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Struct C là chỗ application gặp codec. Bạn cần biết đơn vị của từng field, nhất là PayloadLength.

## Khái niệm cần nắm

- 2400 = 0x0960; little-endian: `60 09`; thêm `00 00` thành payload 4 byte.

| Field | Miền | Ví dụ |
|---|---|---|
| `FrameId` | 1…2047 | 1 |
| `CycleCount` | 0…63 | 0 |
| `PayloadLength` | **byte**, số chẵn 0…254 | 4 |
| `PayloadPreamble` | 0 hoặc 1 | 0 |
| `NullFrame` | 1: có dữ liệu | 1 |
| `SyncFrame`, `StartupFrame` | 0 hoặc 1 | 0 |
| `Data[254]` | chỉ 0…Length−1 có nghĩa | 60 09 00 00 |

- API dùng **byte**, Header trên đường truyền dùng **word**: encoder đổi 4 / 2 = 2.
- Ghi Length = 2 thì hai byte `00 00` sẽ không được Encode.
- `FlexRayFrame_Validate()`:
    - `FrameId = 0` hoặc `2048`: INVALID_FIELD.
    - `PayloadLength = 3`: INVALID_FIELD (phải chẵn).
    - `SyncFrame = 2`: INVALID_FIELD.
- Validate **không** phát hiện CRC24 sai, vì struct không chứa trailer nhận được. Muốn kiểm CRC phải gọi `Decode()`.

## Thực hành từng bước

### Bước 1 – Xem frame trong example 01

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
grep -n -A10 "static const FlexRayFrame_Type Frame" examples/01_frame_crc/main.c
```

### Bước 2 – Tính byte và word

```bash
printf "%02X %02X\n" $(( 2400 & 0xFF )) $(( 2400 >> 8 )); echo $(( 8 + 4 )) byte, $(( 4 / 2 )) word
```

**Kết quả mong đợi:** `60 09`, 12 byte frame, 2 word.

## Ví dụ output thật

```text
30:static const FlexRayFrame_Type Frame =
31-{
32-    .FrameId = 1U,
33-    .CycleCount = 0U,
34-    .PayloadLength = 4U,
35-    .PayloadPreamble = 0U,
36-    .NullFrame = 1U,
37-    .SyncFrame = 0U,
38-    .StartupFrame = 0U,
39-    .Data = { 0x60U, 0x09U, 0x00U, 0x00U } /* RPM=2400, little-endian. */
40-};
```

```text
60 09
12 byte, 2 word
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PayloadLength trong struct là số word. → **Thực tế:** trong API là byte; Header mới là word.
- **Hiểu sai:** RPM chỉ 2 byte nên Length = 2. → **Thực tế:** application chọn 4 byte; Length = 2 sẽ bỏ mất hai byte.
- **Hiểu sai:** Validate kiểm cả CRC. → **Thực tế:** Validate chỉ kiểm field.
- **Hiểu sai:** Length lẻ vẫn được. → **Thực tế:** phải chẵn.
- **Hiểu sai:** Giá trị frame được hardcode trong thư viện. → **Thực tế:** nằm trong main.c của example.

## Tự kiểm tra

1. **FrameId hợp lệ trong khoảng nào?** Đáp án: từ 1 tới 2047.
2. **PayloadLength = 3 thì Validate trả gì?** Đáp án: INVALID_FIELD, vì độ dài phải chẵn.
3. **4 byte payload là bao nhiêu word trong Header?** Đáp án: là 2 word.
4. **Validate có phát hiện CRC24 sai không?** Đáp án: Không; phải gọi Decode.
5. **Byte thấp của 2400 là gì?** Đáp án: 0x60.

## Tóm tắt

- Payload 60 09 00 00.
- API đếm byte, Header đếm word.
- Validate chỉ kiểm field.
- CRC kiểm bằng Decode.

## Đọc tiếp

Chương 04: Encode ra 12 byte.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
