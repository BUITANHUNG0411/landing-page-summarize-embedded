---
status: ai-draft
---
# Chương 04 – `Encode()`: từ bảy field C ra một frame 12 byte

> Bạn sẽ học: năm bước của FlexRayFrame_Encode và cách byte 3, byte 4 lấy từ CRC11 · Cần biết trước: chương 03, Bài 22 chương 10 · Đầu vào → Công cụ → Đầu ra: frame RPM → shell arithmetic → 65 40 và CRC24 51D1DE

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn tự tính lại từng byte theo đúng phép ghép trong source, để không phải tin mù giá trị Encoder tạo ra.

## Khái niệm cần nắm

- **Bước 1 – kiểm trước khi ghi**: frame cần 8 + N byte. N = 4 cần 12 byte. `CapacityBytes = 11` thì trả `NO_SPACE`, không sửa buffer.
- **Bước 2 – CRC11**: Sync, Startup, ID 11 bit, Length 7 bit; init 0x01A, poly 0x385, kết quả 0x195. `FlexRayFrame_CrcNext()` nhận **một bit mỗi lượt**.
- **Bước 3 – đóng gói năm byte** (không cast struct):

| Byte | Phép ghép | Giá trị |
|---:|---|---:|
| 0 | cờ và 3 bit cao Frame ID | 20 |
| 1 | 8 bit thấp Frame ID | 01 |
| 2 | `LengthWords<<1` cộng bit cao CRC11 | 04 |
| 3 | CRC11 dịch phải 2 bit | 65 |
| 4 | 2 bit thấp CRC11 + CycleCount | 40 |

- **Bước 4 – copy payload** vào byte 5…8, đúng `PayloadLength` byte.
- **Bước 5 – CRC24** trên 9 byte, poly 0x5D6DCB, seed A 0xFEDCBA hoặc B 0xABCDEF; ghi 3 byte, byte cao trước.
- Kênh B có trailer `37 8B DB`. RPM không đổi.
- Mỗi hàng của bảng CRC24 theo byte là **8 lần** `CrcNext()`.
- Vector `123456789`: A 0x7979BD, B 0x1F23B8. Kiểm thuật toán độc lập với frame RPM.

## Thực hành từng bước

### Bước 1 – Tính byte 3 và 4 từ CRC11

```bash
printf "%02X %02X\n" $(( (0x195 >> 2) & 0xFF )) $(( (0x195 & 3) << 6 ))
```

**Kết quả mong đợi:** `65 40`.

### Bước 2 – Tính CRC24 kênh A

```bash
crc24() { crc=$1; shift; for byte in "$@"; do for (( k=7; k>=0; k-- )); do b=$(( (byte >> k) & 1 )); f=$(( ((crc >> 23) & 1) ^ b )); crc=$(( (crc << 1) & 0xFFFFFF )); [ $f -eq 1 ] && crc=$(( crc ^ 0x5D6DCB )); done; done; printf "%06X\n" $crc; }
crc24 0xFEDCBA 0x20 0x01 0x04 0x65 0x40 0x60 0x09 0x00 0x00
```

Hàm `crc24` giống Bài 22, mỗi byte đi qua 8 bước một bit.

**Kết quả mong đợi:** `51D1DE`.

## Ví dụ output thật

```text
65 40
```

```text
51D1DE
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Encode ghi một phần khi buffer thiếu. → **Thực tế:** trả NO_SPACE và không ghi gì.
- **Hiểu sai:** Có thể cast struct thành 5 byte Header. → **Thực tế:** trường không trùng biên byte; phải ghép bit.
- **Hiểu sai:** CRC11 tính cả NullFrame và CycleCount. → **Thực tế:** chỉ Sync, Startup, ID, Length.
- **Hiểu sai:** CRC24 mỗi byte là một phép XOR. → **Thực tế:** mỗi byte là 8 bước một bit.
- **Hiểu sai:** Trailer khác nghĩa là RPM khác. → **Thực tế:** chỉ khác seed kênh.

## Tự kiểm tra

1. **Frame payload 4 byte cần bao nhiêu byte buffer?** Đáp án: cần 12 byte, bằng 8 + 4.
2. **Byte 3 của Header lấy từ đâu?** Đáp án: CRC11 dịch phải 2 bit, giữ 8 bit.
3. **CRC24 kênh A của frame mẫu là gì?** Đáp án: 0x51D1DE.
4. **Trailer kênh B là gì?** Đáp án: 37 8B DB.
5. **Vector chuẩn dùng để làm gì?** Đáp án: kiểm thuật toán CRC độc lập với frame RPM.

## Tóm tắt

- Năm bước: kiểm, CRC11, ghép Header, payload, CRC24.
- 65 và 40 đến từ CRC11 = 0x195.
- CRC24 A = 51D1DE.
- Frame logic 12 byte chưa gồm TSS, BSS, FES.

## Đọc tiếp

Chương 05: Decode và các nhánh lỗi.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
