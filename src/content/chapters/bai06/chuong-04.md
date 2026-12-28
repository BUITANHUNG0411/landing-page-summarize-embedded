---
status: ai-draft
---
# Chương 04 – Giải thích các thao tác vừa thực hiện

> Bạn sẽ học: MMIO, base cộng offset, read-modify-write, BSRR và cách tính trường PC13 trong CRH · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: base trong register header → grep, shell → địa chỉ và shift của nhiều chân

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn đã ghi thanh ghi bằng tay. Giờ hiểu vì sao các giá trị đó đúng, và cách viết lại bằng C.

## Khái niệm cần nắm

- **MMIO**: thanh ghi ngoại vi nằm trong không gian địa chỉ CPU. Đọc ghi bằng load, store, nhưng phần cứng quyết định tác dụng.
- Tra thanh ghi: base ngoại vi → offset → bit field → quyền truy cập và giá trị reset.

| Thanh ghi | Base | Offset | Địa chỉ |
|---|---|---|---|
| RCC_APB2ENR | 0x40021000 | 0x18 | 0x40021018 |
| GPIOC_CRH | 0x40011000 | 0x04 | 0x40011004 |
| GPIOC_IDR | 0x40011000 | 0x08 | 0x40011008 |
| GPIOC_ODR | 0x40011000 | 0x0C | 0x4001100C |
| GPIOC_BSRR | 0x40011000 | 0x10 | 0x40011010 |

- HSI là nguồn clock hệ thống sau reset. IOPCEN chỉ bật cổng clock cho GPIOC.
- C tương ứng: `volatile uint32_t *Clock = (volatile uint32_t *)0x40021018UL; *Clock = *Clock | (1UL << 4);`
- `volatile` giữ các lần truy cập, nhưng **không** làm đọc-sửa-ghi thành atomic.
- `volatile uint32_t *const P`: const cố định địa chỉ. `const uint32_t *P`: cấm ghi giá trị qua P.
- **Read-modify-write**: đọc, OR hoặc AND mask, ghi lại. BSRR set hoặc reset bằng **một** lần ghi, không cần đọc ODR.
- **CRH**: CRL cho chân 0–7, CRH cho 8–15. Mỗi chân 4 bit (CNF 2 bit cao, MODE 2 bit thấp). shift = (pin % 8) × 4. Push-pull 2 MHz: CNF 00, MODE 10 = 2.

## Thực hành từng bước

### Bước 1 – Xem base trong register header

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
grep -nE "STM32_(RCC|GPIO[ABC])_BASE" include/Stm32f103_Registers.h
```

### Bước 2 – Tính địa chỉ và shift cho chân khác

```bash
printf "GPIOA_BSRR=0x%08X GPIOB_CRH=0x%08X\n" $(( 0x40010800 + 0x10 )) $(( 0x40010C00 + 0x04 )); for p in 7 8 13; do echo "pin $p shift $(( (p % 8) * 4 ))"; done; printf "PA5 SET=0x%X RESET=0x%X\n" $(( 1 << 5 )) $(( 1 << 21 ))
```

Pin 7 nằm trong CRL, pin 8 và 13 nằm trong CRH.

**Kết quả mong đợi:** GPIOA_BSRR 0x40010810, GPIOB_CRH 0x40010C04; shift 28, 0, 20; PA5 SET 0x20, RESET 0x200000.

## Ví dụ output thật

```text
16:    STM32_RCC_BASE   = 0x40021000UL,
17:    STM32_GPIOA_BASE = 0x40010800UL,
18:    STM32_GPIOB_BASE = 0x40010C00UL,
19:    STM32_GPIOC_BASE = 0x40011000UL
```

```text
GPIOA_BSRR=0x40010810 GPIOB_CRH=0x40010C04
pin 7 shift 28
pin 8 shift 0
pin 13 shift 20
PA5 SET=0x20 RESET=0x200000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Địa chỉ ngoại vi là ô SRAM bình thường. → **Thực tế:** phần cứng quyết định tác dụng của phép ghi.
- **Hiểu sai:** volatile làm phép đọc-sửa-ghi atomic. → **Thực tế:** volatile chỉ giữ các lần truy cập.
- **Hiểu sai:** Chọn HSI là bật mọi GPIO. → **Thực tế:** mỗi port cần bit clock riêng.
- **Hiểu sai:** Pin 13 nằm ở CRL. → **Thực tế:** pin 8–15 nằm ở CRH.
- **Hiểu sai:** const ở hai vị trí có cùng nghĩa. → **Thực tế:** một cái cố định địa chỉ, một cái cấm ghi giá trị.

## Tự kiểm tra

1. **GPIOA_BSRR ở địa chỉ nào?** Đáp án: 0x40010810.
2. **Shift của pin 7, 8, 13 là bao nhiêu?** Đáp án: CRL shift 28, CRH shift 0, CRH shift 20.
3. **Vì sao không ghi thẳng APB2ENR = 0x10?** Đáp án: sẽ xóa các bit clock khác.
4. **Push-pull 2 MHz ghép CNF, MODE thành bao nhiêu?** Đáp án: CNF 00, MODE 10, ghép thành 2.
5. **BSRR có cần đọc ODR trước không?** Đáp án: Không; một lần ghi là đủ.

## Tóm tắt

- Địa chỉ = base + offset.
- Read-modify-write cho thanh ghi cấu hình.
- BSRR đổi latch bằng một lần ghi.
- shift = (pin % 8) × 4.

## Đọc tiếp

Chương 05: đặt tên thanh ghi bằng struct.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
