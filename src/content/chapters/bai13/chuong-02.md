---
status: ai-draft
---
# Chương 02 – Cấu hình nào làm USART1 hoạt động?

> Bạn sẽ học: tính BRR từ PCLK2, chọn chân PA9, PA10, frame 8N1 và hai lớp cho phép ngắt · Cần biết trước: Bài 08, Bài 09, Chương 01 · Đầu vào → Công cụ → Đầu ra: PCLK2 72 MHz, baud 115200, P01 → awk, grep, objdump → BRR 0x0271, các lệnh init, vector IRQ37

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Baud sai một chút là nhận rác. Thiếu một lớp cho phép ngắt là handler không bao giờ chạy.

## Khái niệm cần nắm

- USART1 lấy clock từ APB2. HSE khởi động tốt thì SystemInit cho SYSCLK 72 MHz, APB2 /1, nên **PCLK2 = 72 MHz**. HSE lỗi thì phải tính theo clock thật.
- `USART_Init()` đọc clock từ RCC để tính BRR.
- Oversampling 16: USARTDIV = PCLK2 / (16 × baud). BRR[15:4] phần nguyên, BRR[3:0] phần lẻ theo 1/16.
- 72 MHz, 115200: USARTDIV = 39,0625 = 39 + 1/16 → **BRR = 0x0271**; baud tính lại đúng 115200. Đây là tính toán, không phải số đo trên chân TX.
- Không remap: PA9 = TX (alternate function push-pull), PA10 = RX (input floating trong P01). Khi không có nguồn điều khiển RX, mức idle không được bảo đảm.
- `GPIO_Speed_50MHz` là tốc độ mạch ngõ ra, không phải baud.
- `USART_StructInit()` cho 8 bit, 1 stop, không parity, không flow control. Source đổi baud và bật RX, TX (RE, TE). `USART_Cmd()` bật UE.
- P01 chuẩn bị ring, clock, GPIO, USART trước khi bật ngắt. NVIC cho phép IRQ37; `RXNEIE` cho phép nguồn RXNE. Cần cả hai lớp, và CPU không mask IRQ.

## Thực hành từng bước

### Bước 1 – Tính BRR

```bash
awk "BEGIN { d = 72000000 / (16 * 115200); m = int(d); f = int((d - m) * 16 + 0.5); printf \"USARTDIV = %.4f -> mantissa %d (0x%X), fraction %d -> BRR = 0x%04X\\n\", d, m, m, f, m * 16 + f; printf \"baud tinh lai = %d\\n\", 72000000 / (m * 16 + f) }"
```

### Bước 2 – Xem các lệnh init trong P01

```bash
cd ~/Github_Project/learning-stm32/Bai_13_USART_Hardware/project/project01
grep -n "GPIO_Mode_\|USART_Mode\|USART_Cmd\|USART_ITConfig\|NVIC_IRQChannel =" src/main.c
```

### Bước 3 – Build P01 và kiểm tra vector IRQ37

IRQ37 nằm ở offset 0x40 + 37 × 4 = 0xD4 của bảng vector.

```bash
make
arm-none-eabi-nm output/gnu/Og/firmware.elf | grep USART1_IRQHandler; arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000000+0x40+37*4)) --stop-address=$((0x08000000+0x40+37*4+4)) output/gnu/Og/firmware.elf | tail -1
```

**Kết quả mong đợi:** word ở 0x080000D4 (little-endian) là địa chỉ `USART1_IRQHandler` cộng 1.

## Ví dụ output thật

```text
USARTDIV = 39.0625 -> mantissa 39 (0x27), fraction 1 -> BRR = 0x0271
baud tinh lai = 115200
```

```text
70:    GPIO_InitStructure.GPIO_Mode = GPIO_Mode_AF_PP;
75:    GPIO_InitStructure.GPIO_Mode = GPIO_Mode_IN_FLOATING;
80:    USART_InitStructure.USART_Mode = USART_Mode_Rx | USART_Mode_Tx;
84:    NVIC_InitStructure.NVIC_IRQChannel = USART1_IRQn;
90:    USART_Cmd(USART1, ENABLE);
91:    USART_ITConfig(USART1, USART_IT_RXNE, ENABLE);
```

```text
0800024c T USART1_IRQHandler
 80000d4 4d020008                             M...
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** BRR 0x0271 đúng với mọi clock. → **Thực tế:** đổi PCLK2 thì BRR phải tính lại.
- **Hiểu sai:** GPIO_Speed_50MHz đặt baud. → **Thực tế:** baud do clock ngoại vi và BRR quyết định.
- **Hiểu sai:** Bật NVIC là đủ để có ngắt RX. → **Thực tế:** còn phải bật RXNEIE trong USART.

## Tự kiểm tra

1. **PCLK2 72 MHz, 115200 baud cho BRR bao nhiêu?** Đáp án: BRR = 0x0271 (39 và 1/16).
2. **USART1 dùng chân nào khi không remap?** Đáp án: PA9 là TX, PA10 là RX.
3. **Hai lớp nào phải bật để USART1_IRQHandler chạy?** Đáp án: RXNEIE trong USART và IRQ37 trong NVIC.

## Tóm tắt

- BRR = PCLK2 / (16 × baud), tách nguyên và lẻ.
- PA9 TX, PA10 RX.
- Cho phép ngắt ở cả ngoại vi và NVIC.

## Đọc tiếp

Chương 03 – P01 — Nhận bằng IRQ, giữ trong ring, phát từ main.

Dựa trên Bài 13 – USART phần cứng: từ byte nhận đến IRQ, Ring Buffer và DMA TX
