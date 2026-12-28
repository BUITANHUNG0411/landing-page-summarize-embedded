---
status: ai-draft
---
# Chương 03 – Đường bus, địa chỉ thanh ghi và RCC

> Bạn sẽ học: tính địa chỉ bằng base + offset, đọc RCC_APB2PeriphClockCmd và mask IOPCEN, phân biệt APB1 và APB2 · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: stm32f10x.h, stm32f10x_rcc.h/.c → grep, shell → 0x40021018, mask 0x10

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn tự tìm thanh ghi mà SPL sửa, thay vì tin tên hàm.

## Khái niệm cần nắm

| Thanh ghi | Base | Offset | Địa chỉ |
|---|---|---|---|
| RCC_CR | 0x40021000 | 0x00 | 0x40021000 |
| RCC_CFGR | 0x40021000 | 0x04 | 0x40021004 |
| RCC_APB2ENR | 0x40021000 | 0x18 | 0x40021018 |
| GPIOC_CRL | 0x40011000 | 0x00 | 0x40011000 |
| GPIOC_CRH | 0x40011000 | 0x04 | 0x40011004 |
| GPIOC_IDR | 0x40011000 | 0x08 | 0x40011008 |
| GPIOC_ODR | 0x40011000 | 0x0C | 0x4001100C |
| GPIOC_BSRR | 0x40011000 | 0x10 | 0x40011010 |
| GPIOC_BRR | 0x40011000 | 0x14 | 0x40011014 |

- `GPIOC_BASE = APB2PERIPH_BASE + 0x1000`; `RCC_BASE = AHBPERIPH_BASE + 0x1000`.
- `void RCC_APB2PeriphClockCmd(uint32_t RCC_APB2Periph, FunctionalState NewState);` tham số 1 là mask ngoại vi, tham số 2 là `ENABLE` (1) hoặc `DISABLE` (0).
- `RCC_APB2Periph_GPIOC = 0x00000010` = bit 4 IOPCEN. ENABLE: `RCC->APB2ENR |= mask`; DISABLE: `&= ~mask`.
- Makefile định nghĩa `assert_param(expr)` thành `((void)0)`: kiểm tra tham số của SPL không chạy.
- `|=` là read-modify-write, giữ bit khác. Ví dụ 0x01 | 0x10 = 0x11.
- APB1 hay APB2: GPIOA, AFIO, USART1 dùng `RCC_APB2PeriphClockCmd`; USART2 dùng `RCC_APB1PeriphClockCmd`. Truyền mask sai nhóm thì compiler không bắt được.

## Thực hành từng bước

### Bước 1 – Tính địa chỉ từ macro

```bash
cd ~/Github_Project/learning-stm32/Bai_07_GPIO_Thu_Vien_SPL/project
printf "0x%08X 0x%08X 0x%08X\n" $(( 0x40000000 + 0x10000 + 0x1000 )) $(( 0x40000000 + 0x20000 + 0x1000 )) $(( 0x40011000 + 0x14 ))
```

Lần lượt GPIOC_BASE, RCC_BASE, GPIOC_BRR.

### Bước 2 – Xem mask và thân hàm RCC

```bash
grep -n "define RCC_APB2Periph_GPIOC\|define RCC_APB2Periph_AFIO \|define RCC_APB2Periph_GPIOA\|define RCC_APB2Periph_GPIOB" platform/SPL/inc/stm32f10x_rcc.h
grep -n -A11 "^void RCC_APB2PeriphClockCmd" platform/SPL/src/stm32f10x_rcc.c | grep -E "APB2ENR|if|else"
```

**Kết quả mong đợi:** GPIOC mask 0x10; ENABLE dùng `|=`, DISABLE dùng `&= ~`.

## Cần mạch – tạm bỏ qua

Trong GDB dừng ở `src/main.c:67`, `x/wx 0x40021018`, `next`, đọc lại. Mong đợi bit 4 thành 1; giáo trình ghi một lần đo `0x00000000 → 0x00000010`. Chưa đo lại trên board.

## Ví dụ output thật

```text
0x40011000 0x40021000 0x40011014
```

```text
496:#define RCC_APB2Periph_AFIO              ((uint32_t)0x00000001)
497:#define RCC_APB2Periph_GPIOA             ((uint32_t)0x00000004)
498:#define RCC_APB2Periph_GPIOB             ((uint32_t)0x00000008)
499:#define RCC_APB2Periph_GPIOC             ((uint32_t)0x00000010)
```

```text
1100-  if (NewState != DISABLE)
1102-    RCC->APB2ENR |= RCC_APB2Periph;
1104-  else
1106-    RCC->APB2ENR &= ~RCC_APB2Periph;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** APB2ENR là một cờ đúng sai. → **Thực tế:** là thanh ghi 32 bit, mỗi bit một ngoại vi.
- **Hiểu sai:** assert_param bảo vệ tham số trong project này. → **Thực tế:** Makefile tắt nó.
- **Hiểu sai:** Compiler bắt lỗi truyền mask APB1 cho hàm APB2. → **Thực tế:** mask là số nguyên, không bị bắt.
- **Hiểu sai:** Mọi |= đều atomic. → **Thực tế:** là read-modify-write.
- **Hiểu sai:** Có thể lấy API RCC của STM32F4. → **Thực tế:** cấu trúc RCC khác chip.

## Tự kiểm tra

1. **RCC_APB2ENR ở địa chỉ nào?** Đáp án: 0x40021018.
2. **RCC_APB2Periph_GPIOC bằng bao nhiêu?** Đáp án: 0x00000010, bit 4 IOPCEN.
3. **Giá trị trước 0x01, OR 0x10 được gì?** Đáp án: 0x11.
4. **USART2 dùng hàm cấp clock nào?** Đáp án: RCC_APB1PeriphClockCmd.
5. **GPIOC_BRR ở địa chỉ nào?** Đáp án: 0x40011014.

## Tóm tắt

- Địa chỉ = base + offset, base lấy từ macro CMSIS.
- RCC_APB2PeriphClockCmd OR mask vào APB2ENR.
- IOPCEN là bit 4.
- Chọn đúng hàm APB1 hay APB2.

## Đọc tiếp

Chương 04: cấu hình và điều khiển GPIO qua SPL.

Dựa trên Bài 07 – Dùng STM32F10x SPL để điều khiển GPIO
