---
status: ai-draft
---
# Chương 04 – Đọc source C theo đúng thứ tự chương trình chạy

> Bạn sẽ học: trạng thái đầu main, các kiểm tra trong Flash_Init, Flash_ReadWords, FlashRecord_Decode và ba đường đi khi khởi động · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: firmware.elf, source → gdb-multiarch, shell → enum, phép kiểm miền

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Theo source đúng thứ tự giúp biết vì sao mỗi status chỉ có thể xuất hiện ở một chỗ.

## Khái niệm cần nắm

- Đầu main: `LastFlashResult = FLASH_NOT_INITIALIZED`, `LastRecordResult = FLASH_RECORD_NOT_CHECKED`, `ActiveValue = 123` (trong .data); `ValueFromFlash` = 0 (trong .bss).
- NOT_CHECKED khác INVALID_MAGIC, INVALID_CHECKSUM: Init lỗi thì decoder chưa từng chạy.
- **Flash_Init**: xóa trạng thái cũ → Config NULL trả INVALID_ARGUMENT → LengthBytes 0, StartAddress hoặc LengthBytes lệch 4, hoặc dưới 0x08000000 trả INVALID_CONFIG → đọc Flash-size `0x1FFFF7E0` (KiB; 0 hoặc 0xFFFF trả UNSUPPORTED_TARGET) → kiểm `StartAddress < flashEnd` rồi **trừ** `LengthBytes > flashEnd − StartAddress` để tránh tràn → copy, IsInitialized = 1.
- **Flash_ReadWords**: chưa Init → NOT_INITIALIZED; Data NULL hoặc WordCount 0 → INVALID_ARGUMENT; Address lệch 4 → UNALIGNED_ADDRESS; dưới StartAddress hoặc vượt `(LengthBytes − offset) / 4` → OUT_OF_RANGE. Chỉ sau đó mới đọc từng word vào Data.

| Yêu cầu | Trạng thái |
|---|---|
| ReadWords(0x0800FC00, buf, 3) | FLASH_OK |
| ReadWords(0x0800FFFC, buf, 1) | FLASH_OK |
| ReadWords(0x0800FFFC, buf, 3) | FLASH_OUT_OF_RANGE |
| ReadWords(0x0800FC02, buf, 3) | FLASH_UNALIGNED_ADDRESS |
| ReadWords(0x0800FBFC, buf, 1) | FLASH_OUT_OF_RANGE |
| ReadWords(0x0800FC00, buf, 0) | FLASH_INVALID_ARGUMENT |

- `recordWords` trong RAM; gán không ghi vào Flash. Flash trống cho 0xFFFFFFFF và ReadWords vẫn FLASH_OK.
- **FlashRecord_Decode**: kiểm ba pointer → Magic → `candidate ^ Magic ^ Salt` so với Words[2] → chỉ cuối cùng mới `*Value = candidate`. Lỗi giữ nguyên output.

| Trường hợp | LastFlashResult | LastRecordResult | ActiveValue | ValueFromFlash |
|---|---|---|---:|---:|
| Record hợp lệ | FLASH_OK | FLASH_RECORD_OK | 0xDEADBEEF | 1 |
| Magic sai | FLASH_OK | FLASH_RECORD_INVALID_MAGIC | 123 | 0 |
| Flash_Init lỗi | lỗi Init | FLASH_RECORD_NOT_CHECKED | 123 | 0 |

- Cuối main là `while (1) { __NOP(); }`: chỉ giữ CPU chạy để đọc trạng thái.

## Thực hành từng bước

### Bước 1 – Build và xem hai enum

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
make clean >/dev/null; make OPT=-Og all >/dev/null 2>&1; gdb-multiarch -q -nx -batch -ex "ptype Flash_StatusType" -ex "ptype FlashRecord_StatusType" output/gnu/Og/firmware.elf
```

### Bước 2 – Phép kiểm miền của Init cho Config mẫu

```bash
s=0x0800FC00; l=1024; e=$(( 0x08000000 + 64 * 1024 )); printf "flashEnd 0x%08X, con lai %d byte, LengthBytes %d\n" $e $(( e - s )) $l
```

**Kết quả mong đợi:** còn đúng 1024 byte nên Init thành công (giả sử thanh ghi Flash-size đọc 64).

### Bước 3 – Phép kiểm của ReadWords ở biên

```bash
s=$(( 0x0800FC00 )); l=1024; for r in "0x0800FC00 3" "0x0800FFFC 1" "0x0800FFFC 3" "0x0800FBFC 1"; do set -- $r; a=$(( $1 )); o=$(( a - s )); if [ $a -lt $s ] || [ $o -ge $l ] || [ $2 -gt $(( (l - o) / 4 )) ]; then st=OUT_OF_RANGE; else st=OK; fi; echo "$1 x$2: $st"; done
```

**Kết quả mong đợi:** OK, OK, OUT_OF_RANGE, OUT_OF_RANGE như bảng.

## Ví dụ output thật

```text
type = enum {
    FLASH_OK = 0,
    FLASH_INVALID_ARGUMENT = 1,
    FLASH_INVALID_CONFIG = 2,
    FLASH_UNSUPPORTED_TARGET = 3,
    FLASH_NOT_INITIALIZED = 4,
    FLASH_UNALIGNED_ADDRESS = 5,
    FLASH_OUT_OF_RANGE = 6
}
type = enum {
    FLASH_RECORD_NOT_CHECKED = 0,
    FLASH_RECORD_OK = 1,
    FLASH_RECORD_INVALID_ARGUMENT = 2,
    FLASH_RECORD_INVALID_MAGIC = 3,
    FLASH_RECORD_INVALID_CHECKSUM = 4
}
```

```text
flashEnd 0x08010000, con lai 1024 byte, LengthBytes 1024
```

```text
0x0800FC00 x3: OK
0x0800FFFC x1: OK
0x0800FFFC x3: OUT_OF_RANGE
0x0800FBFC x1: OUT_OF_RANGE
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** LastRecordResult mặc định là lỗi checksum. → **Thực tế:** mặc định là NOT_CHECKED; decoder có thể chưa chạy.
- **Hiểu sai:** Kiểm `StartAddress + LengthBytes` là đủ. → **Thực tế:** phép cộng có thể tràn; source dùng phép trừ.
- **Hiểu sai:** Đọc được 0xFFFFFFFF là ReadWords lỗi. → **Thực tế:** ReadWords vẫn FLASH_OK; Decode mới loại.
- **Hiểu sai:** Decode ghi Value rồi mới kiểm. → **Thực tế:** chỉ ghi ở bước cuối, khi mọi phép kiểm đã đạt.

## Tự kiểm tra

1. **ReadWords(0x0800FC02, buf, 3) trả gì?** Đáp án: FLASH_UNALIGNED_ADDRESS.
2. **Vì sao source dùng phép trừ khi kiểm vùng?** Đáp án: để tránh tràn số khi cộng StartAddress và LengthBytes.
3. **Flash_Init lỗi thì LastRecordResult là gì?** Đáp án: FLASH_RECORD_NOT_CHECKED.

## Tóm tắt

- Mỗi tầng kiểm rồi mới làm.
- Lỗi không sửa output.
- Fallback 123 khi chưa đạt.

## Đọc tiếp

Chương 05 – Linker, vùng nhớ và bằng chứng từ ELF

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
