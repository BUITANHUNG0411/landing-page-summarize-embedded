---
status: ai-draft
---
# Chương 10 – CRC-11 và CRC-24: hai phép tính bảo vệ hai miền dữ liệu

> Bạn sẽ học: CRC-11 trên 20 bit Header và CRC-24 trên Header + Payload, với seed khác nhau cho hai kênh · Cần biết trước: chương 08, Bài 19 · Đầu vào → Công cụ → Đầu ra: frame RPM 2400 → vòng lặp bash → 0x195, 51D1DE, 378BDB

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

FlexRay có hai CRC với đầu vào, độ dài và vai trò khác nhau. Bạn tự tính cả hai trên đúng frame mẫu.

## Khái niệm cần nắm

- **CRC-11**: 20 bit theo thứ tự: Sync (1), Startup (1), Frame ID (11), Payload Length (7). Thanh ghi 11 bit, khởi tạo **0x01A**, đa thức **0x385**, đưa bit MSB trước.
- Reserved, Preamble, Null, chính CRC11 và Cycle Count **không** vào CRC-11.

```text
Sync  Startup  Frame ID (11 bit)   Length (7 bit)
0     0        00000000001         0000010
```

- Mỗi bước: f = (bit cao của CRC) XOR b; dịch trái, giữ 11 bit; nếu f = 1 thì XOR 0x385.
- Hệ thống thật: Header CRC do host cấu hình, không để controller tự sinh khi phát.
- **CRC-24**: đa thức **0x5D6DCB**, thanh ghi 24 bit, đầu vào Header 5 byte + Payload 4 byte = 72 bit. Gồm cả các bit CRC11 trong Header. Không gồm Trailer.

| Channel | Seed CRC-24 |
|---|---|
| A | 0xFEDCBA |
| B | 0xABCDEF |

- Cùng dữ liệu, khác seed nên CRC khác. Không có nghĩa payload đã đổi.
- Vector kiểm chuẩn ASCII `123456789`: A = 0x7979BD, B = 0x1F23B8.
- CRC đúng **không** chứng minh: node được phép phát slot này, Cycle Count đúng, channel đúng, RPM hợp lý.

## Thực hành từng bước

### Bước 1 – Tính CRC-11

```bash
crc=0x01A; bits="00""00000000001""0000010"
for (( i=0; i<${#bits}; i++ )); do b=${bits:$i:1}; f=$(( ((crc >> 10) & 1) ^ b )); crc=$(( (crc << 1) & 0x7FF )); [ $f -eq 1 ] && crc=$(( crc ^ 0x385 )); done
printf "CRC11=0x%03X\n" $crc
```

**Kết quả mong đợi:** `CRC11=0x195`.

### Bước 2 – Tính CRC-24 cho hai kênh và vector chuẩn

```bash
crc24() { crc=$1; shift; for byte in "$@"; do for (( k=7; k>=0; k-- )); do b=$(( (byte >> k) & 1 )); f=$(( ((crc >> 23) & 1) ^ b )); crc=$(( (crc << 1) & 0xFFFFFF )); [ $f -eq 1 ] && crc=$(( crc ^ 0x5D6DCB )); done; done; printf "%06X\n" $crc; }
crc24 0xFEDCBA 0x20 0x01 0x04 0x65 0x40 0x60 0x09 0x00 0x00
crc24 0xABCDEF 0x20 0x01 0x04 0x65 0x40 0x60 0x09 0x00 0x00
crc24 0xFEDCBA $(printf "123456789" | od -An -tu1)
crc24 0xABCDEF $(printf "123456789" | od -An -tu1)
```

- `crc24 seed byte...`: đưa từng byte, mỗi byte 8 bit từ bit 7 xuống bit 0.
- `od -An -tu1`: đổi chuỗi `123456789` thành các số byte.

**Kết quả mong đợi:** 51D1DE, 378BDB, 7979BD, 1F23B8, khớp giáo trình.

## Ví dụ output thật

```text
CRC11=0x195
```

```text
51D1DE
378BDB
7979BD
1F23B8
```

Frame hai kênh:

```text
Channel A: 20 01 04 65 40 60 09 00 00 51 D1 DE
Channel B: 20 01 04 65 40 60 09 00 00 37 8B DB
```

(ghép từ Header, Payload và CRC-24 vừa tính)

## Lỗi hiểu thường gặp

- **Hiểu sai:** CRC-11 kiểm toàn bộ Header. → **Thực tế:** chỉ 20 bit: Sync, Startup, ID, Length.
- **Hiểu sai:** CRC-24 tính cả Trailer. → **Thực tế:** chỉ Header + Payload.
- **Hiểu sai:** Hai kênh khác CRC là dữ liệu khác. → **Thực tế:** chỉ khác seed.
- **Hiểu sai:** CRC đúng là frame đúng slot. → **Thực tế:** CRC không chứa quyền phát hay thời điểm.
- **Hiểu sai:** Khởi tạo CRC bằng 0. → **Thực tế:** CRC-11 bắt đầu 0x01A, CRC-24 bắt đầu theo seed kênh.
- **Hiểu sai:** Vector 123456789 mô phỏng waveform. → **Thực tế:** chỉ kiểm thuật toán.

## Tự kiểm tra

1. **CRC-11 của frame mẫu là gì?** Đáp án: 0x195.
2. **CRC-24 kênh A là gì?** Đáp án: 0x51D1DE.
3. **Đầu vào CRC-24 dài bao nhiêu bit?** Đáp án: 72 bit, 9 byte.
4. **Seed kênh B là gì?** Đáp án: 0xABCDEF.
5. **CRC đúng có chứng minh RPM hợp lý không?** Đáp án: Không; CRC chỉ kiểm chuỗi bit.

## Tóm tắt

- CRC-11 trên 20 bit, ra 0x195.
- CRC-24 trên 72 bit, A = 51D1DE, B = 378BDB.
- Seed khác nhau cho hai kênh.
- CRC không kiểm lịch hay ý nghĩa dữ liệu.

## Đọc tiếp

Chương 11: startup và xử lý lỗi.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
