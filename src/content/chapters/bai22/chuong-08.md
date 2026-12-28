---
status: ai-draft
---
# Chương 08 – Từ số RPM trong RAM đến Header, Payload và Trailer

> Bạn sẽ học: ghép 2400 RPM thành payload và năm byte Header 20 01 04 65 40 · Cần biết trước: chương 05 · Đầu vào → Công cụ → Đầu ra: RPM 2400, Frame ID 1, 2 word → shell arithmetic → Header 2001046540

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn cần biết từng bit của Header nằm ở đâu, vì CRC ở chương 10 tính trên chính các bit này.

## Khái niệm cần nắm

- 2400 = 0x0960. Ứng dụng dùng 16 bit little-endian: `60 09`. Thêm hai byte dự phòng `00 00`. Payload 4 byte: `60 09 00 00`. Đây là quy ước ứng dụng.
- Frame logic: **Header 5 byte**, **Payload 0–254 byte**, **Trailer CRC-24 3 byte**.
- **Payload Length đếm word 2 byte**, không đếm byte: 4 byte = 2 word; 127 word = 254 byte.

| Trường | Bit | Ví dụ | Vai trò |
|---|---:|---:|---|
| Reserved | 1 | 0 | Để dành |
| Payload Preamble Indicator | 1 | 0 | Preamble đặc biệt trong payload |
| Null Frame Indicator | 1 | 1 | 1: có dữ liệu; 0: null frame |
| Sync Frame Indicator | 1 | 0 | Sync frame |
| Startup Frame Indicator | 1 | 0 | Startup frame |
| Frame ID | 11 | 1 | Slot ID |
| Payload Length | 7 | 2 | Số word |
| Header CRC | 11 | 0x195 | Bảo vệ 20 bit chọn lọc |
| Cycle Count | 6 | 0 | 0…63 |
| **Tổng** | **40** | 5 byte | |

```text
Byte index     0    1    2    3    4
Header HEX    20   01   04   65   40
Header BIN  00100000 00000001 00000100 01100101 01000000
```

- Ranh giới trường không trùng ranh giới byte. Không ép struct C thành frame.
- Frame đầy đủ (CRC-24 kênh A, chương 10): `20 01 04 65 40 | 60 09 00 00 | 51 D1 DE`, 12 byte.
- Static frame thật phải có payload length khớp cấu hình chung của cluster.

## Thực hành từng bước

### Bước 1 – RPM thành hai byte

```bash
printf "0x%04X -> %02X %02X\n" 2400 $(( 2400 & 0xFF )) $(( 2400 >> 8 ))
```

### Bước 2 – Ghép 40 bit Header

```bash
H=$(( (0x04 << 35) | (1 << 24) | (2 << 17) | (0x195 << 6) | 0 ))
printf "%010X\n" $H
```

- `0x04 << 35`: năm cờ `00100` ở năm bit cao.
- `1 << 24`: Frame ID 11 bit.
- `2 << 17`: Payload Length 7 bit.
- `0x195 << 6`: Header CRC 11 bit.
- `0`: Cycle Count 6 bit.

**Kết quả mong đợi:** `2001046540`, tức năm byte `20 01 04 65 40`.

## Ví dụ output thật

```text
0x0960 -> 60 09
2001046540
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Payload Length đếm byte. → **Thực tế:** đếm word 2 byte.
- **Hiểu sai:** Mỗi trường nằm gọn trong một byte. → **Thực tế:** Frame ID, CRC chia qua nhiều byte.
- **Hiểu sai:** Null Frame Indicator = 1 là null frame. → **Thực tế:** 1 là có dữ liệu, 0 là null frame.
- **Hiểu sai:** FlexRay quy định RPM 4 byte. → **Thực tế:** đó là quy ước của ứng dụng.
- **Hiểu sai:** Ép struct C thành Header là đủ. → **Thực tế:** padding và thứ tự bit có thể khác.

## Tự kiểm tra

1. **2400 viết little-endian 16 bit là gì?** Đáp án: 60 09.
2. **Payload 4 byte thì Payload Length bằng bao nhiêu?** Đáp án: bằng 2 word.
3. **Header dài bao nhiêu bit?** Đáp án: 40 bit, 5 byte.
4. **Năm byte Header của frame mẫu là gì?** Đáp án: 20 01 04 65 40.
5. **Frame logic đầy đủ dài bao nhiêu byte?** Đáp án: 12 byte: 5 + 4 + 3.

## Tóm tắt

- Payload: 60 09 00 00.
- Header 40 bit: cờ, ID, length, CRC11, cycle.
- Length đếm word.
- Frame 12 byte với Trailer CRC-24.

## Đọc tiếp

Chương 09: frame logic chưa phải tín hiệu trên dây.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
