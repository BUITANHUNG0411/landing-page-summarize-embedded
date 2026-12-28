---
status: ai-draft
---
# Chương 01 – Flash giữ dữ liệu như thế nào, CPU đọc ra sao?

> Bạn sẽ học: vì sao Flash giữ dữ liệu khi mất nguồn, bản đồ bộ nhớ, ba thao tác đọc, program, erase và đọc memory-mapped · Cần biết trước: Bài 15 · Đầu vào → Công cụ → Đầu ra: linker.ld, main.c → shell, grep → địa chỉ trang cuối, vùng nhớ

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một thiết bị có giá trị mặc định 123. Trang Flash cuối có thể chứa cấu hình mới 0xDEADBEEF. Chương trình tìm lại được giá trị đó sau mất điện, nhưng không được dùng ngay khi vừa đọc được một con số. Bài đi qua bốn điều kiện: Flash còn giữ bit → địa chỉ đọc được → byte hiểu đúng thành word → record đúng định dạng.

## Khái niệm cần nắm

- SRAM cần nguồn nuôi; Flash là bộ nhớ không bay hơi.
- `static` quy định thời gian sống và liên kết tên, không ghi bền. `static const` có thể nằm trong `.rodata` ở Flash, nhưng đó là dữ liệu firmware nạp sẵn.
- Flash 64 KiB từ `0x08000000`; byte cuối `0x0800FFFF`; `0x08010000` là địa chỉ ngay sau dải. SRAM 20 KiB từ `0x20000000`.

| Vùng | Địa chỉ | Kích thước | Ý nghĩa |
|---|---|---:|---|
| Flash vật lý | 0x08000000–0x0800FFFF | 64 KiB | Mã, hằng, vùng dành riêng |
| FLASH (linker) | 0x08000000–0x0800FBFF | 63 KiB | Link firmware |
| CONFIG_FLASH (linker) | 0x0800FC00–0x0800FFFF | 1 KiB | Trang cuối, không nhận section |
| SRAM | 0x20000000–0x20004FFF | 20 KiB | .data, .bss, stack, buffer |

- Mỗi trang 1 KiB (medium-density). `0x0800FC00 = 0x08000000 + 63 × 1024`.
- **Đọc** qua không gian nhớ ánh xạ, không cần `FLASH_Unlock()`. **Program** theo halfword 16 bit; **erase** theo trang. Erased = bit 1; program đưa bit về 0; muốn về 1 phải erase cả trang 1 KiB.
- Bản source này chỉ đọc; không có erase, program, save.
- `0x0800FC00` là giá trị địa chỉ, không phải nội dung. Cast thành `const volatile uint32_t *`, rồi `*` mới đọc. `volatile` không làm nhiều lần đọc thành nguyên tử.
- `&FlashConfig` là địa chỉ object cấu hình; `FlashConfig.StartAddress` là số địa chỉ vùng Flash; `flashData[index]` là nội dung CPU đọc.

## Thực hành từng bước

### Bước 1 – Tính địa chỉ trang cuối

```bash
printf "trang cuoi: 0x%08X\nsau Flash: 0x%08X\nhet SRAM: 0x%08X\n" $(( 0x08000000 + 63 * 1024 )) $(( 0x08000000 + 64 * 1024 )) $(( 0x20000000 + 20 * 1024 - 1 ))
```

**Kết quả mong đợi:** 0x0800FC00, 0x08010000, 0x20004FFF.

### Bước 2 – Vùng nhớ trong linker

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -nE "^ +(FLASH|CONFIG_FLASH|RAM) +\(" platform/linker.ld
```

### Bước 3 – Config trong main.c

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -nE "StartAddress =|LengthBytes =" src/main.c
```

## Ví dụ output thật

```text
trang cuoi: 0x0800FC00
sau Flash: 0x08010000
het SRAM: 0x20004FFF
```

```text
15:    FLASH        (rx)  : ORIGIN = 0x08000000, LENGTH = 63K
16:    CONFIG_FLASH (r)   : ORIGIN = 0x0800FC00, LENGTH = 1K
17:    RAM          (rwx) : ORIGIN = 0x20000000, LENGTH = 20K
```

```text
20:    .StartAddress = 0x0800FC00UL,
21:    .LengthBytes = 1024u
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Biến `static` được lưu bền qua mất điện. → **Thực tế:** nó vẫn ở SRAM và bị startup khởi tạo lại.
- **Hiểu sai:** 0x08010000 là byte cuối của Flash. → **Thực tế:** đó là địa chỉ ngay sau dải; byte cuối là 0x0800FFFF.
- **Hiểu sai:** Ghi Flash chỉ là `*pointer = value`. → **Thực tế:** cần trình tự Flash controller, program halfword, erase trang.
- **Hiểu sai:** `volatile` làm ba lần đọc thành một giao dịch nguyên tử. → **Thực tế:** nó chỉ ngăn compiler bỏ hoặc gộp lần đọc.

## Tự kiểm tra

1. **Vì sao trang cuối bắt đầu ở 0x0800FC00?** Đáp án: vì 0x08000000 + 63 × 1024 = 0x0800FC00, đúng ranh giới trang 1 KiB.
2. **Đọc Flash có cần FLASH_Unlock không?** Đáp án: Không; đọc là load memory-mapped, không phải ghi.
3. **Erase trang để sửa record 12 byte ảnh hưởng bao nhiêu byte?** Đáp án: toàn bộ trang 1 KiB.

## Tóm tắt

- Flash giữ bit khi mất nguồn.
- Đọc là load; program và erase là trình tự riêng.
- Địa chỉ khác nội dung.

## Đọc tiếp

Chương 02 – Ba word của record biến thành một giá trị ứng dụng

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
