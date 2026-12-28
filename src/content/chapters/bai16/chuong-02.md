---
status: ai-draft
---
# Chương 02 – Ba word của record biến thành một giá trị ứng dụng

> Bạn sẽ học: định dạng record 12 byte, little-endian, checksum XOR và vì sao Magic đúng chưa đủ · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: Magic, Value, Salt → shell → byte trong bộ nhớ, checksum, bốn ca giải mã

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đọc được ba word chưa có nghĩa là có cấu hình hợp lệ. Định dạng và checksum quyết định có công bố giá trị hay không.

## Khái niệm cần nắm

- Record gồm ba `uint32_t`: **Magic, Value, Checksum** ở offset +0, +4, +8; tổng 12 byte. `FlashRecord_Decode()` nhận mảng ba word, không ép buffer byte thành struct.
- STM32F103 little-endian: `0xDEADBEEF` nằm trong bộ nhớ là `EF BE AD DE` theo địa chỉ tăng dần.
- `RecordFormat`: Magic `0x43464731`, Salt `0xA55A19F1`. Checksum = Value XOR Magic XOR Salt.
- Salt là hằng công khai, không phải khóa. XOR phát hiện một bit lật, nhưng hai lỗi có thể triệt tiêu; người ghi sửa cả Value lẫn Checksum vẫn qua. Không có CRC, chữ ký.
- Magic nhận dạng kiểu record; không đảm bảo Value đúng, ghi trọn vẹn hay mới nhất. Không có version, sequence, commit marker.

| Ba word trong buffer SRAM | Kết quả Decode | Value của caller |
|---|---|---|
| 43464731 DEADBEEF 38B1E02F | FLASH_RECORD_OK | Đổi thành 0xDEADBEEF |
| 43464730 DEADBEEF 38B1E02F | FLASH_RECORD_INVALID_MAGIC | Không đổi |
| 43464731 DEADBEEE 38B1E02F | FLASH_RECORD_INVALID_CHECKSUM | Không đổi |
| FFFFFFFF FFFFFFFF FFFFFFFF | FLASH_RECORD_INVALID_MAGIC | Không đổi |

- FLASH_OK và FLASH_RECORD_OK là kết quả của hai tầng khác nhau.
- Mất điện giữa lúc ghi: reader có thể loại bản ghi dở, nhưng không có bản dự phòng thì chỉ giữ default. Hệ lưu bền cần nhiều bản, dấu hoàn tất, chọn bản mới nhất: đó là thiết kế writer khác.

## Thực hành từng bước

### Bước 1 – Byte của ba word trong bộ nhớ

```bash
for v in 0x43464731 0xDEADBEEF 0x38B1E02F; do printf "%08X -> %02X %02X %02X %02X\n" $v $(( v & 0xFF )) $(( (v >> 8) & 0xFF )) $(( (v >> 16) & 0xFF )) $(( (v >> 24) & 0xFF )); done
```

**Kết quả mong đợi:** 31 47 46 43, EF BE AD DE, 2F E0 B1 38.

### Bước 2 – Tính checksum từng bước

```bash
v=0xDEADBEEF; m=0x43464731; s=0xA55A19F1; printf "Value XOR Magic = 0x%08X\n" $(( v ^ m )); printf "... XOR Salt   = 0x%08X\n" $(( v ^ m ^ s ))
```

**Kết quả mong đợi:** 0x9DEBF9DE rồi 0x38B1E02F.

### Bước 3 – Lật bit 0 của Value

```bash
v=0xDEADBEEE; m=0x43464731; s=0xA55A19F1; printf "expected 0x%08X, luu 0x38B1E02F\n" $(( v ^ m ^ s ))
```

**Kết quả mong đợi:** expectedChecksum 0x38B1E02E, không khớp: INVALID_CHECKSUM.

## Ví dụ output thật

```text
43464731 -> 31 47 46 43
DEADBEEF -> EF BE AD DE
38B1E02F -> 2F E0 B1 38
```

```text
Value XOR Magic = 0x9DEBF9DE
... XOR Salt   = 0x38B1E02F
```

```text
expected 0x38B1E02E, luu 0x38B1E02F
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** EF BE AD DE và DEADBEEF là hai dữ liệu khác nhau. → **Thực tế:** cùng một word, khác cách viết và thứ tự byte.
- **Hiểu sai:** Salt là khóa bí mật. → **Thực tế:** là hằng công khai trong source.
- **Hiểu sai:** Magic đúng là record hợp lệ. → **Thực tế:** còn phải qua checksum; và vẫn không biết record mới nhất.
- **Hiểu sai:** Đọc Flash OK là dùng được giá trị. → **Thực tế:** phải qua Decode trả FLASH_RECORD_OK.

## Tự kiểm tra

1. **Word 0xDEADBEEF nằm trong bộ nhớ theo thứ tự byte nào?** Đáp án: EF BE AD DE theo địa chỉ tăng dần.
2. **Checksum của record mẫu được tính thế nào?** Đáp án: Value XOR Magic XOR Salt = 0x38B1E02F.
3. **Ba word FFFFFFFF giải mã ra kết quả gì?** Đáp án: FLASH_RECORD_INVALID_MAGIC, Value của caller không đổi.

## Tóm tắt

- Ba word, 12 byte, little-endian.
- Checksum XOR, không phải bảo mật.
- Đọc OK khác record OK.

## Đọc tiếp

Chương 03 – Cây source, kiến trúc thư viện và Config

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
