---
status: ai-draft
---
# Chương 07 – Giới hạn thiết kế, chẩn đoán và kết luận

> Bạn sẽ học: đọc triệu chứng từ status, các mức xác nhận khác nhau và bốn lớp của thiết kế · Cần biết trước: Chương 01–06 · Đầu vào → Công cụ → Đầu ra: Flash.h, FlashRecord.h → grep → danh sách status và nơi trả về

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mỗi status chỉ ra một chỗ cần kiểm. Biết mức xác nhận nào đã đạt tránh kết luận quá tay.

## Khái niệm cần nắm

| Triệu chứng | Có thể do | Cần kiểm |
|---|---|---|
| FLASH_INVALID_ARGUMENT ở Init | Config NULL | Ai gọi Init |
| FLASH_INVALID_CONFIG | Địa chỉ dưới Flash, lệch word, Length 0, vượt chip | Giá trị Config |
| FLASH_UNSUPPORTED_TARGET | Flash-size đọc 0 hoặc 0xFFFF | Part, thanh ghi 0x1FFFF7E0 |
| FLASH_NOT_INITIALIZED | Chưa Init hoặc Init sau lỗi | Thứ tự lời gọi |
| FLASH_UNALIGNED_ADDRESS | Address không chia hết 4 | Hai bit thấp |
| FLASH_OUT_OF_RANGE | Đọc vượt Config | Offset, số word còn lại |
| FLASH_RECORD_INVALID_MAGIC | Word đầu sai | x/3wx, trạng thái erase |
| FLASH_RECORD_INVALID_CHECKSUM | Magic đúng, XOR sai | Value, Magic, Salt, Checksum |
| FLASH_RECORD_NOT_CHECKED | Decoder chưa chạy | Init, Read có lỗi không |

- HardFault do pointer output sai là chuyện khác: API không tự xác minh mọi địa chỉ caller truyền. Init không kiểm CRC Flash, RDP hay chip clone.

| Cấp | Được kết luận |
|---|---|
| Kiểm source, header | Hợp đồng C khớp tài liệu |
| Build, ELF | Build, link đúng điều kiện đã kiểm |
| Host test | Logic đúng các ca thử |
| GDB trên chip | Chip cụ thể cho giá trị đã quan sát |
| Test lưu bền | Dữ liệu giữ qua chu kỳ nguồn đó |
| Test writer chống mất điện | Không thuộc source reader này |

- Bốn lớp: Flash vật lý giữ bit → linker dành vùng → reader kiểm miền rồi copy word → decoder kiểm Magic, XOR rồi mới công bố.
- Đọc được 0xFFFFFFFF mà vẫn giữ ActiveValue = 123 là kết quả **đúng**.
- Module không có writer, không an toàn khi mất nguồn lúc ghi, không chống giả mạo, không quản lý tuổi thọ Flash.

## Thực hành từng bước

### Bước 1 – Các status trả về trong Flash.c

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -nE "return FLASH_[A-Z_]+;" Flash/Flash.c
```

### Bước 2 – Các status trả về trong FlashRecord.c

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -nE "return FLASH_RECORD_[A-Z_]+;" FlashRecord/FlashRecord.c
```

## Ví dụ output thật

```text
42:        return FLASH_INVALID_ARGUMENT;
50:        return FLASH_INVALID_CONFIG;
63:        return FLASH_UNSUPPORTED_TARGET;
73:        return FLASH_INVALID_CONFIG;
78:    return FLASH_OK;
93:        return FLASH_NOT_INITIALIZED;
98:        return FLASH_INVALID_ARGUMENT;
103:        return FLASH_UNALIGNED_ADDRESS;
109:        return FLASH_OUT_OF_RANGE;
117:        return FLASH_OUT_OF_RANGE;
132:    return FLASH_OK;
```

```text
21:        return FLASH_RECORD_INVALID_ARGUMENT;
26:        return FLASH_RECORD_INVALID_MAGIC;
34:        return FLASH_RECORD_INVALID_CHECKSUM;
39:    return FLASH_RECORD_OK;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Build thành công là đã đọc đúng Flash trên Blue Pill. → **Thực tế:** đó chỉ là cấp build, ELF.
- **Hiểu sai:** GDB đọc được record hợp lệ là writer an toàn khi mất điện. → **Thực tế:** writer không thuộc source này.
- **Hiểu sai:** Giữ 123 khi Flash trống là lỗi cần sửa bằng lệnh ghi Flash. → **Thực tế:** đó là kết quả đúng của reader có kiểm định dạng.

## Tự kiểm tra

1. **LastRecordResult là NOT_CHECKED thì kiểm gì trước?** Đáp án: Init hoặc ReadWords có trả lỗi không.
2. **FLASH_UNSUPPORTED_TARGET xuất hiện khi nào?** Đáp án: khi thanh ghi Flash-size đọc ra 0 hoặc 0xFFFF.
3. **Bốn lớp của thiết kế là gì?** Đáp án: Flash vật lý, vùng do linker dành, reader kiểm miền, decoder kiểm định dạng.

## Tóm tắt

- Status chỉ chỗ cần kiểm.
- Mỗi cấp xác nhận một điều.
- Flash trống giữ 123 là đúng.

## Đọc tiếp

Bài 17: LIN lý thuyết: cấu trúc frame, PID, DATA và checksum.

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
