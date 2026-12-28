---
status: ai-draft
---
# Chương 05 – Đặt tên thanh ghi bằng struct

> Bạn sẽ học: struct register map, offsetof và _Static_assert bắt lỗi layout khi biên dịch · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: bản sao project với CRH và IDR đổi chỗ → arm-none-eabi-gcc → lỗi static assertion

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Viết địa chỉ số khắp nơi dễ sai. Struct đặt tên cho từng thanh ghi, còn `_Static_assert` bắt lỗi layout ngay khi biên dịch.

## Khái niệm cần nắm

- `Rcc_RegistersType`: CR 0x00, CFGR 0x04, CIR 0x08, APB2RSTR 0x0C, APB1RSTR 0x10, AHBENR 0x14, **APB2ENR 0x18**, APB1ENR 0x1C, BDCR 0x20, CSR 0x24.
- `Gpio_RegistersType`: CRL 0x00, CRH 0x04, IDR 0x08, ODR 0x0C, BSRR 0x10, BRR 0x14, LCKR 0x18.
- Compiler tính offset theo **thứ tự field**, không biết RM0008. Bỏ hay đổi chỗ một field là truy cập sai địa chỉ.
- `offsetof` (từ stddef.h) và `_Static_assert` kiểm offset khi biên dịch.
- `uintptr_t` là kiểu số nguyên giữ được giá trị con trỏ.
- Hai loại struct khác nhau: `Gpio_RegistersType` mô tả layout phần cứng; `Gpio_ConfigType` là lựa chọn phần mềm. Không ép con trỏ cấu hình thành con trỏ thanh ghi.
- `GPIO_PORT_C` là lựa chọn API, không phải địa chỉ 0x40011000. `Gpio_GetRegisters` đổi nó sang base thật.

## Thực hành từng bước

### Bước 1 – Xem các assert

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
grep -n "_Static_assert" include/Stm32f103_Registers.h | head
```

### Bước 2 – Thử đổi chỗ CRH và IDR trên bản sao

```bash
cp -r . ../exercise && cd ../exercise
```

Mở `include/Stm32f103_Registers.h` trong bản sao, đổi chỗ hai dòng `volatile uint32_t CRH;` và `volatile uint32_t IDR;` trong `Gpio_RegistersType`, rồi:

```bash
grep -n -A3 "volatile uint32_t CRL;" include/Stm32f103_Registers.h
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -O0 -g3 -Wall -Wextra -Werror -ffreestanding -fno-builtin -Iinclude -c src/Gpio.c -o /dev/null 2>&1 | grep -E "error" | head -4
```

**Kết quả mong đợi:** hai lỗi static assertion cho CRH và IDR. Không sửa bản gốc.

## Ví dụ output thật

```text
71:_Static_assert(sizeof(uint32_t) == 4U, "Thanh ghi phai la 32 bit");
72:_Static_assert(offsetof(Rcc_RegistersType, CR) == 0x00U, "RCC CR sai offset");
73:_Static_assert(offsetof(Rcc_RegistersType, CFGR) == 0x04U, "RCC CFGR sai offset");
74:_Static_assert(offsetof(Rcc_RegistersType, APB2ENR) == 0x18U,
76:_Static_assert(sizeof(Rcc_RegistersType) == 0x28U, "RCC sai kich thuoc");
77:_Static_assert(offsetof(Gpio_RegistersType, CRL) == 0x00U, "GPIO CRL sai offset");
78:_Static_assert(offsetof(Gpio_RegistersType, CRH) == 0x04U,
80:_Static_assert(offsetof(Gpio_RegistersType, IDR) == 0x08U, "GPIO IDR sai offset");
81:_Static_assert(offsetof(Gpio_RegistersType, ODR) == 0x0CU,
83:_Static_assert(offsetof(Gpio_RegistersType, BSRR) == 0x10U,
```

```text
40:    volatile uint32_t CRL;       /* 0x00: Chân 0..7. */
41-    volatile uint32_t IDR;       /* 0x08: Đọc mức đầu vào. */
42-    volatile uint32_t CRH;       /* 0x04: Chân 8..15. */
43-    volatile uint32_t ODR;       /* 0x0C: Latch đầu ra. */
```

```text
include/Stm32f103_Registers.h:78:1: error: static assertion failed: "GPIO CRH sai offset"
include/Stm32f103_Registers.h:80:1: error: static assertion failed: "GPIO IDR sai offset"
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Compiler biết địa chỉ thật của APB2ENR. → **Thực tế:** chỉ tính offset theo thứ tự field.
- **Hiểu sai:** Bỏ field không dùng cho gọn. → **Thực tế:** field sau sẽ lệch địa chỉ.
- **Hiểu sai:** Assert báo lỗi thì xóa assert đi. → **Thực tế:** sửa layout theo RM0008.
- **Hiểu sai:** GPIO_PORT_C là địa chỉ base. → **Thực tế:** là lựa chọn API, được ánh xạ sang base.
- **Hiểu sai:** Có thể ép Gpio_ConfigType thành con trỏ thanh ghi. → **Thực tế:** đó là hai loại struct khác nhau.

## Tự kiểm tra

1. **APB2ENR ở offset nào trong Rcc_RegistersType?** Đáp án: ở offset 0x18.
2. **Đổi chỗ CRH và IDR thì điều gì xảy ra khi biên dịch?** Đáp án: hai static assertion báo sai offset.
3. **offsetof đến từ header nào?** Đáp án: stddef.h.
4. **Gpio_ConfigType có layout giống thanh ghi không?** Đáp án: Không; đó là lựa chọn phần mềm.
5. **Hàm nào đổi GPIO_PORT_C sang base thật?** Đáp án: Gpio_GetRegisters.

## Tóm tắt

- Struct đặt tên cho thanh ghi.
- Thứ tự field quyết định offset.
- _Static_assert bắt lỗi khi biên dịch.
- Struct phần cứng khác struct cấu hình.

## Đọc tiếp

Chương 06: Rcc và System.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
