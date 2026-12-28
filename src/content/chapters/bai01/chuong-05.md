---
status: ai-draft
---
# Chương 05 – Đọc hiểu thông tin chip và bộ nhớ

> Bạn sẽ học: đọc một dòng kết quả mdw, mdh, tách CPUID, IDCODE, Flash size, UID, và vùng Flash, SRAM của STM32F103C8 · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: giá trị ví dụ của course → printf, phép toán bit → PartNo 0xC23, DEV_ID 0x410, 64 KiB, phạm vi 32 byte

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một dòng như `0xe0042000: 20036410` chỉ có ích khi biết tách trường. Tự làm phép tách giúp đối chiếu kết quả board thật với datasheet.

## Khái niệm cần nắm

- `mdw địa_chỉ số_word` đọc 32 bit; `mdh địa_chỉ số_halfword` đọc 16 bit. Bên trái dấu hai chấm là **địa chỉ**, bên phải là **giá trị** (hex, không có `0x`). Không cộng địa chỉ vào dữ liệu.

| Phép đọc | Ý nghĩa |
|---|---|
| `mdw 0xE000ED00 1` | CPUID; Cortex-M3 có PartNo `0xC23`, Implementer Arm `0x41` |
| `mdw 0xE0042000 1` | DBGMCU_IDCODE: DEV_ID và REV_ID; STM32F103 dung lượng trung bình có DEV_ID `0x410` |
| `mdh 0x1FFFF7E0 1` | Dung lượng Flash, đơn vị KiB; `0x0040` = 64 KiB, `0x0080` = 128 KiB |
| `mdw 0x1FFFF7E8 3` | UID ba word, 12 byte = 96 bit |

- `DEV_ID = IDCODE & 0xFFF`, `REV_ID = (IDCODE >> 16) & 0xFFFF`.
- CPUID không cho biết trực tiếp mã C8T6; DEV_ID và UID không đủ xác thực nguồn gốc chip. Đối chiếu mã in trên MCU và datasheet. Không đọc vượt vùng công bố để kết luận dung lượng.

| Vùng nhớ STM32F103C8 | Địa chỉ đầu | Byte cuối |
|---|---|---|
| Flash 64 KiB | `0x08000000` | `0x0800FFFF` |
| SRAM 20 KiB | `0x20000000` | `0x20004FFF` |

- Đọc tám word = 8 × 4 = 32 byte: Flash từ `0x08000000` đến `0x0800001F`, word cuối ở `0x0800001C`.
- `0xFFFFFFFF` đọc thành công có thể là Flash đã xóa, khác lỗi truy cập; 32 byte chưa chứng minh toàn bộ Flash trống.
- SRAM chứa biến, bộ đệm, ngăn xếp; không mặc định bằng 0. CPU dừng vẫn có thể có DMA hay ngoại vi cập nhật dữ liệu.

## Thực hành từng bước

### Bước 1 – Tách CPUID ví dụ 0x411FC231

```bash
c=0x411FC231; printf "Implementer 0x%02X, PartNo 0x%03X\n" $(( (c >> 24) & 0xFF )) $(( (c >> 4) & 0xFFF ))
```

**Kết quả mong đợi:** 0x41 (Arm), 0xC23 (Cortex-M3).

### Bước 2 – Tách IDCODE ví dụ 0x20036410

```bash
i=0x20036410; printf "DEV_ID 0x%03X, REV_ID 0x%04X\n" $(( i & 0xFFF )) $(( (i >> 16) & 0xFFFF ))
```

**Kết quả mong đợi:** DEV_ID 0x410, REV_ID 0x2003.

### Bước 3 – Flash size và UID

```bash
for f in 0x0040 0x0080; do echo "$f -> $(( f )) KiB = $(( f * 1024 )) byte"; done; for k in 0 1 2; do printf "UID word %d tai 0x%08X\n" $k $(( 0x1FFFF7E8 + 4 * k )); done; echo "UID: 3 x 4 = $(( 3 * 4 )) byte = $(( 3 * 32 )) bit"
```

**Kết quả mong đợi:** 64 KiB = 65.536 byte; UID 96 bit.

### Bước 4 – Phạm vi tám word và byte cuối mỗi vùng

```bash
for b in 0x08000000 0x20000000; do printf "tu 0x%08X: word cuoi 0x%08X, byte cuoi 0x%08X\n" $b $(( b + 7 * 4 )) $(( b + 8 * 4 - 1 )); done; printf "Flash 64 KiB: byte cuoi 0x%08X\nSRAM 20 KiB: byte cuoi 0x%08X\n" $(( 0x08000000 + 64 * 1024 - 1 )) $(( 0x20000000 + 20 * 1024 - 1 ))
```

**Kết quả mong đợi:** 0x0800001C, 0x0800001F; 0x0800FFFF, 0x20004FFF.

## Ví dụ output thật

```text
Implementer 0x41, PartNo 0xC23
```

```text
DEV_ID 0x410, REV_ID 0x2003
```

```text
0x0040 -> 64 KiB = 65536 byte
0x0080 -> 128 KiB = 131072 byte
UID word 0 tai 0x1FFFF7E8
UID word 1 tai 0x1FFFF7EC
UID word 2 tai 0x1FFFF7F0
UID: 3 x 4 = 12 byte = 96 bit
```

```text
tu 0x08000000: word cuoi 0x0800001C, byte cuoi 0x0800001F
tu 0x20000000: word cuoi 0x2000001C, byte cuoi 0x2000001F
Flash 64 KiB: byte cuoi 0x0800FFFF
SRAM 20 KiB: byte cuoi 0x20004FFF
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Cộng địa chỉ vào giá trị khi tính. → **Thực tế:** bên trái dấu hai chấm là địa chỉ, bên phải là giá trị.
- **Hiểu sai:** Đọc được `0xFFFFFFFF` là lỗi SWD. → **Thực tế:** có thể là Flash đã xóa; khác thông báo lỗi truy cập.
- **Hiểu sai:** DEV_ID 0x410 xác thực chip là C8T6 chính hãng. → **Thực tế:** CPUID, DEV_ID, UID không đủ xác thực nguồn gốc; đối chiếu mã in và datasheet.
- **Hiểu sai:** SRAM lúc dừng luôn bằng 0 hoặc word đầu là một biến cụ thể. → **Thực tế:** chưa có ELF thì không gán nghĩa biến; DMA vẫn có thể đổi dữ liệu.

## Tự kiểm tra

1. **`mdw 0x08000000 8` đọc bao nhiêu byte? Word cuối bắt đầu ở đâu?** Đáp án: 32 byte; word cuối bắt đầu tại `0x0800001C`, byte cuối là `0x0800001F`.
2. **Flash size bằng `0x0040` tương ứng bao nhiêu KiB và byte?** Đáp án: 64 KiB, tương đương 65.536 byte.
3. **IDCODE 0x20036410 có DEV_ID nào?** Đáp án: DEV_ID 0x410, REV_ID 0x2003.
4. **SRAM 20 KiB kết thúc ở byte nào?** Đáp án: ở byte 0x20004FFF.

## Tóm tắt

- Địa chỉ : giá trị.
- Tách trường bằng dịch và mặt nạ.
- Flash 64 KiB, SRAM 20 KiB.

## Đọc tiếp

Chương 06 – Thanh ghi CPU và điều khiển LED

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
