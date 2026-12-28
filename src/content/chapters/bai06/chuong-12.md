---
status: ai-draft
---
# Chương 12 – Phần mở rộng và bài tập

> Bạn sẽ học: union và bit-field trên một bản sao giá trị, đối chiếu với SPL, và làm các bài tập tính tay · Cần biết trước: chương 01–11 · Đầu vào → Công cụ → Đầu ra: CRH 0x44244444 và các base → shell arithmetic → đáp án bài tập

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài tập giúp bạn tự áp dụng công thức cho chân khác. Phần mở rộng cho thấy giới hạn của union và cách SPL làm cùng việc.

## Khái niệm cần nắm

- `Gpio_CrhViewType` là union: xem cùng giá trị dưới dạng `Value` 32 bit hoặc các field 4 bit. Driver **không** dùng nó để ghi MMIO.
- `View.Value = 0x44244444UL; Pin13 = (View.Value >> 20U) & 0xFUL;` cho 2. Bit-field có thể cho cùng kết quả, nhưng thứ tự bit phụ thuộc compiler; không dùng làm giao diện MMIO.

| API bài học | SPL tương ứng |
|---|---|
| Rcc_EnableGpioClock | RCC_APB2PeriphClockCmd |
| Gpio_Init | GPIO_Init |
| Gpio_WritePin HIGH, LOW | GPIO_SetBits, GPIO_ResetBits |
| Gpio_ReadOutput | GPIO_ReadOutputDataBit |

- SPL hỗ trợ nhiều mode, port hơn; project không cần SPL.

## Thực hành từng bước

### Bước 1 – Bài tập tính địa chỉ, shift và mask

```bash
printf "GPIOA_BSRR=0x%08X GPIOB_CRH=0x%08X\n" $(( 0x40010800 + 0x10 )) $(( 0x40010C00 + 0x04 )); for p in 7 8 13; do echo "pin $p shift $(( (p % 8) * 4 ))"; done; printf "PA5 SET=0x%X RESET=0x%X\n" $(( 1 << 5 )) $(( 1 << 21 ))
```

### Bước 2 – Đọc trường PC13 bằng mask và shift

```bash
echo $(( (0x44244444 >> 20) & 0xF )); printf "0x%02X\n" $(( 0x04 | 0x10 ))
```

Dòng hai là bài tập "APB2ENR trước 0x04, bật IOPCEN".

### Bước 3 – Thử đổi layout struct

Làm như chương 05 trên bản sao `../exercise`.

**Kết quả mong đợi:** 0x40010810, 0x40010C04; shift 28, 0, 20; PA5 0x20 và 0x200000; trường PC13 = 2; APB2ENR = 0x14.

## Cần mạch – tạm bỏ qua

- Bài tập đổi LED sang PA5: chỉ áp dụng lên board sau khi kiểm mạch chân (PA5 ở CRL, shift 20).
- Ghi kết quả thực hành (APB2ENR, CRH, ODR13, STR, AppStatus, Count) cần board. Chưa chạy trên board.

## Ví dụ output thật

```text
GPIOA_BSRR=0x40010810 GPIOB_CRH=0x40010C04
pin 7 shift 28
pin 8 shift 0
pin 13 shift 20
PA5 SET=0x20 RESET=0x200000
```

```text
2
0x14
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Union bit-field là cách ghi MMIO portable. → **Thực tế:** thứ tự bit phụ thuộc compiler.
- **Hiểu sai:** sizeof bằng 4 là chứng minh thứ tự bit đúng. → **Thực tế:** chỉ chứng minh kích thước.
- **Hiểu sai:** Phải thêm SPL vào firmware để đối chiếu. → **Thực tế:** chỉ đọc source SPL để so công thức.
- **Hiểu sai:** PA5 dùng CRH. → **Thực tế:** pin 0–7 dùng CRL.
- **Hiểu sai:** Đổi chân trên code là đủ. → **Thực tế:** phải kiểm mạch thật trước khi nạp.

## Tự kiểm tra

1. **GPIOB_CRH ở địa chỉ nào?** Đáp án: 0x40010C04.
2. **APB2ENR trước 0x04, bật IOPCEN được bao nhiêu?** Đáp án: 0x14.
3. **Mask SET và RESET của PA5 là gì?** Đáp án: SET 0x20, RESET 0x200000.
4. **Trường PC13 của 0x44244444 bằng bao nhiêu?** Đáp án: bằng 2.
5. **SPL dùng hàm nào thay Gpio_WritePin mức HIGH?** Đáp án: GPIO_SetBits.

## Tóm tắt

- Union chỉ dùng trên bản sao giá trị.
- SPL làm cùng việc, phạm vi rộng hơn.
- Công thức áp dụng cho mọi chân.
- Phần board để lại khi có mạch.

## Đọc tiếp

Bài 07: Dùng STM32F10x SPL để điều khiển GPIO.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
