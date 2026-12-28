---
status: ai-draft
---
# Chương 06 – Tự kiểm tra và củng cố

> Bạn sẽ học: trả lời các câu tự kiểm và làm các tình huống tính bit của giáo trình · Cần biết trước: chương 01–05 · Đầu vào → Công cụ → Đầu ra: các giá trị thanh ghi mẫu → shell arithmetic → đáp án B1 tới B5

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đạt bài khi tự tìm được source ST, tính địa chỉ, bit và đọc lại trạng thái chip ở từng bước. Học thuộc giá trị ví dụ chưa đủ.

## Khái niệm cần nắm

- B1: `RCC_APB2ENR = 0x00000018` → `0x10 | 0x08`: bit 4 (IOPCEN, GPIOC) và bit 3 (IOPBEN, GPIOB) đang bật.
- B2: `(0x44244444 >> 20) & 0xF = 0x2`: CNF 00, MODE 10.
- B3: open-drain 2 MHz: CNF 01, MODE 10 → `0110` = 0x6. Mức HIGH do điện trở kéo lên quyết định; chưa nạp lên LED khi chưa kiểm mạch.
- B4: `RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOA | RCC_APB2Periph_AFIO, ENABLE);` OR hai mask để bật hai clock trong một lần ghi.
- B5: `0x40011010 = 0x40011000 + 0x10` là GPIOC_BSRR, trên APB2.
- B6: đặt ODR13 HIGH trước Init **không** bảo đảm LED không lóe lúc cấp điện; trước khi firmware chạy, chân phụ thuộc reset và mạch.

## Thực hành từng bước

### Bước 1 – Tính đáp án nhóm B

```bash
printf "B1: 0x%02X -> bit3=%d bit4=%d\n" 0x18 $(( (0x18 >> 3) & 1 )) $(( (0x18 >> 4) & 1 )); printf "B2: 0x%X\n" $(( (0x44244444 >> 20) & 0xF )); printf "B3: 0x%X\n" $(( 2#0110 )); printf "B4: 0x%08X\n" $(( 0x04 | 0x01 )); printf "B5: 0x%X\n" $(( 0x40011010 - 0x40011000 ))
```

- B4 dùng mask GPIOA 0x04 và AFIO 0x01 tìm được ở chương 03.
- B5 in offset so với GPIOC_BASE.

**Kết quả mong đợi:** bit 3 và bit 4 bằng 1; 0x2; 0x6; 0x00000005; offset 0x10.

## Ví dụ output thật

```text
B1: 0x18 -> bit3=1 bit4=1
B2: 0x2
B3: 0x6
B4: 0x00000005
B5: 0x10
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Học thuộc giá trị hex là đủ. → **Thực tế:** phải giải thích được nguồn gốc từng giá trị.
- **Hiểu sai:** 0x18 chỉ bật GPIOC. → **Thực tế:** bật cả GPIOB và GPIOC.
- **Hiểu sai:** Đọc vị trí ký tự hex để tìm trường. → **Thực tế:** dùng phép dịch và mask.
- **Hiểu sai:** Open-drain tự đưa chân lên HIGH. → **Thực tế:** cần điện trở kéo lên.
- **Hiểu sai:** Preload HIGH bảo đảm không lóe khi cấp nguồn. → **Thực tế:** trước khi firmware chạy, chân phụ thuộc phần cứng.

## Tự kiểm tra

1. **main.c không gọi SystemInit. Vậy clock được cấu hình lúc nào?** Đáp án: Reset_Handler gọi bl SystemInit trước bl main.
2. **RCC_APB2Periph_GPIOC có mask bao nhiêu và sửa bit nào?** Đáp án: 0x00000010, bit IOPCEN số 4 của RCC_APB2ENR.
3. **GPIO_Pin_13 là 13 hay 0x2000?** Đáp án: 0x2000; số 13 = 0x000D đặt bit 0, 2, 3.
4. **PC13 và PC5 đều dùng [23:20], vì sao địa chỉ khác nhau?** Đáp án: PC5 ở CRL 0x40011000, PC13 ở CRH 0x40011004.
5. **GPIO_Speed_2MHz có làm LED nháy 2 MHz không?** Đáp án: Không; nó chọn đặc tính mạch đệm ngõ ra.
6. **Push-pull 2 MHz cho CNF, MODE và nibble bao nhiêu?** Đáp án: CNF 00, MODE 10, nibble 0x2.
7. **Với LED active-low, Bit_RESET và Bit_SET làm gì?** Đáp án: Bit_RESET cho ODR13 = 0 và LED sáng; Bit_SET cho ODR13 = 1 và LED tắt.
8. **Vì sao không đọc BSRR, BRR để biết latch?** Đáp án: chúng chỉ tác động khi ghi; đọc GPIOC_ODR ở 0x4001100C.
9. **SystemCoreClock = 72000000 mà HSE không sẵn sàng thì CPU có chạy 72 MHz không?** Đáp án: Không kết luận được; phải đọc HSERDY, PLLRDY, SWS.
10. **delay_ms(500) không đúng 500 ms cho thấy gì?** Đáp án: vòng chờ bận không hiệu chuẩn theo timer, phụ thuộc clock và mã máy.

## Tóm tắt

- Tính bit bằng dịch và mask.
- Đọc source ST để tìm thanh ghi.
- Phân biệt latch, chân và LED.
- Kiểm chứng trên chip khi có board.

## Đọc tiếp

Bài 08: RCC và Clock Tree.

Dựa trên Bài 07 – Dùng STM32F10x SPL để điều khiển GPIO
