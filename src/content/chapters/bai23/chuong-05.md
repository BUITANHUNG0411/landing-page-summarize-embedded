---
status: ai-draft
---
# Chương 05 – `Decode()`: kiểm một frame sai ở bước nào?

> Bạn sẽ học: thứ tự kiểm của FlexRayFrame_Decode và ba loại lỗi cho cùng frame RPM · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: frame 12 byte bị sửa một byte → shell CRC → 0x38A khác 0x195, 325DDB khác 51D1DE

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Encoder và một expected do chính Encoder tạo có thể sai giống nhau. Đọc chiều ngược giúp kiểm thật: receiver từ chối ở bước nào và có làm hỏng output của caller không.

## Khái niệm cần nắm

- `FlexRayFrame_Decode(InputPtr, LengthBytes, Channel, FramePtr)` kiểm theo thứ tự:
    - Pointer, channel, độ dài tối thiểu.
    - Bit Header: reserved, Frame ID, length chẵn, độ dài input đúng `8 + PayloadLength`.
    - CRC11 nhận được (byte 2, 3, 4) so với CRC11 tính lại.
    - CRC24 tính lại so với 3 byte trailer.
    - Chỉ khi tất cả đúng mới copy `candidate` vào `FramePtr`.

| Input | Kết quả | Vì sao |
|---|---|---|
| 12 byte nguyên vẹn | `FLEXRAY_FRAME_OK` | Mọi kiểm tra đúng |
| Byte 1 đổi 01 → 02 | `FLEXRAY_FRAME_HEADER_CRC_ERROR` | Frame ID đổi, CRC11 vẫn của ID cũ |
| Byte 5 đổi 60 → 61 | `FLEXRAY_FRAME_TRAILER_CRC_ERROR` | Payload đổi, CRC24 không khớp |
| Cắt còn 11 byte | `FLEXRAY_FRAME_FORMAT_ERROR` | Thiếu byte so với 12 |

- Byte 1 đổi thành 0 làm Frame ID = 0: lỗi FORMAT ngay ở bước kiểm field, không tới CRC11.
- **Output-stability**: đặt `Received.FrameId = 123` trước khi Decode frame sai; sau đó vẫn là 123.
- Ba động từ khác nhau: **kiểm field** (Validate), **tính CRC** (CalculateHeaderCrc, CalculateFrameCrc), **đối chiếu CRC** (Decode).
- `DecodeStaticBits()` kiểm TSS, FSS, BSS, FES trước, rồi mới gọi Decode.

## Thực hành từng bước

### Bước 1 – CRC11 của ID 1 và ID 2

```bash
crc11() { crc=0x01A; bits=$1; for (( i=0; i<${#bits}; i++ )); do b=${bits:$i:1}; f=$(( ((crc >> 10) & 1) ^ b )); crc=$(( (crc << 1) & 0x7FF )); [ $f -eq 1 ] && crc=$(( crc ^ 0x385 )); done; printf "0x%03X\n" $crc; }
crc11 "00""00000000001""0000010"; crc11 "00""00000000010""0000010"
```

ID 2 cho CRC11 khác 0x195, nên Header nhận được (vẫn mang 0x195) bị từ chối.

### Bước 2 – CRC24 khi payload đổi 60 thành 61

```bash
crc24 0xFEDCBA 0x20 0x01 0x04 0x65 0x40 0x60 0x09 0x00 0x00; crc24 0xFEDCBA 0x20 0x01 0x04 0x65 0x40 0x61 0x09 0x00 0x00
```

Dùng hàm `crc24` của chương 04.

**Kết quả mong đợi:** hai CRC24 khác nhau; trailer 51 D1 DE không còn khớp.

## Ví dụ output thật

```text
0x195
0x38A
```

```text
51D1DE
325DDB
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đổi byte 1 thành 0 sẽ ra lỗi CRC11. → **Thực tế:** ID = 0 bị từ chối ngay ở bước kiểm field.
- **Hiểu sai:** Decode lỗi vẫn ghi một phần output. → **Thực tế:** output chỉ được ghi khi mọi kiểm tra đúng.
- **Hiểu sai:** Validate đã kiểm CRC. → **Thực tế:** Validate không có input CRC để so.
- **Hiểu sai:** Payload đổi thì CRC11 sai. → **Thực tế:** CRC11 không chứa payload; CRC24 mới sai.
- **Hiểu sai:** Lỗi marker và lỗi CRC là một. → **Thực tế:** DecodeStaticBits báo lỗi marker trước CRC.

## Tự kiểm tra

1. **Byte 1 đổi 01 thành 02 trả lỗi gì?** Đáp án: FLEXRAY_FRAME_HEADER_CRC_ERROR.
2. **Byte 5 đổi 60 thành 61 trả lỗi gì?** Đáp án: FLEXRAY_FRAME_TRAILER_CRC_ERROR.
3. **Cắt còn 11 byte trả lỗi gì?** Đáp án: FLEXRAY_FRAME_FORMAT_ERROR.
4. **Received.FrameId = 123 trước khi Decode lỗi thì sau đó bằng bao nhiêu?** Đáp án: vẫn bằng 123.
5. **Hàm nào đối chiếu CRC nhận được?** Đáp án: FlexRayFrame_Decode.

## Tóm tắt

- Decode kiểm định dạng, CRC11, rồi CRC24.
- Mỗi kiểu hỏng có một return riêng.
- Output chỉ ghi khi đúng hết.
- Kiểm field, tính CRC, đối chiếu CRC là ba việc khác nhau.

## Đọc tiếp

Chương 06: EncodeStaticBits.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
