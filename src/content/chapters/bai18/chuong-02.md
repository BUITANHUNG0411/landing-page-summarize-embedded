---
status: ai-draft
---
# Chương 02 – Kết nối hai STM32 qua transceiver LIN

> Bạn sẽ học: vì sao cần transceiver, dominant, recessive, và Lin_HardwareInit cấu hình chân, ngắt ra sao · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: Lin.c → grep → cấu hình PA9, PA10, LIN mode, NVIC

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đường LIN dùng mức điện áp khác 3,3 V của MCU. Nối thẳng chân MCU vào dây LIN có thể hỏng board.

## Khái niệm cần nắm

- **Tuyệt đối không nối PA9 hoặc PA10 thẳng vào dây LIN.**
- Mỗi ECU: PA9 (USART1_TX) → TXD transceiver; RXD transceiver → PA10 (USART1_RX). Chân LIN của hai transceiver nối chung bus.
- **Recessive**: bus được kéo lên phía nguồn bus. **Dominant**: node kéo bus xuống thấp. Đây là khái niệm trên dây LIN.
- Chọn transceiver hợp mức logic STM32F103, rồi theo datasheet xác định VSUP, VIO, GND, EN hoặc NSLP, pull-up, termination, bảo vệ, nguồn bus, GND chung.
- `Lin.c` không bật GPIO enable transceiver; phải tự bảo đảm transceiver đang hoạt động.
- `Lin_HardwareInit()`: bật clock GPIOA, USART1; PA9 `GPIO_Mode_AF_PP`, PA10 `GPIO_Mode_IN_FLOATING`; `USART_Init`; `USART_LINCmd(USART1, ENABLE)`; `USART_LINBreakDetectLengthConfig`; bật RXNEIE, LBDIE, EIE; `NVIC_EnableIRQ(USART1_IRQn)`.
- GPIO cấu hình đúng khác transceiver được cấp nguồn và chạy đúng. Quan sát thanh ghi chưa chứng minh dạng sóng trên dây.

## Thực hành từng bước

### Bước 1 – Cấu hình phần cứng trong Lin.c

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "RCC_APB2PeriphClockCmd|GPIO_Pin_(9|10);|GPIO_Mode_|USART_LIN|NVIC_EnableIRQ" Lin/Lin.c | awk -F: "\$1 >= 488 && \$1 <= 522" | sed "s/  */ /g"
```

## Cần mạch – tạm bỏ qua

- Hai Blue Pill, hai transceiver LIN đúng điện áp, nguồn bus, GND chung giữa hai ECU.
- Nối PA9 → TXD, RXD → PA10 ở mỗi ECU; chân LIN hai transceiver nối chung.
- Cấu hình chân EN hoặc NSLP và pull-up theo datasheet transceiver đã chọn.
- Chưa chạy trên board.

## Ví dụ output thật

```text
490: RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOA | RCC_APB2Periph_USART1, ENABLE);
494: Gpio.GPIO_Pin = GPIO_Pin_9;
495: Gpio.GPIO_Mode = GPIO_Mode_AF_PP;
499: Gpio.GPIO_Pin = GPIO_Pin_10;
500: Gpio.GPIO_Mode = GPIO_Mode_IN_FLOATING;
509: USART_LINBreakDetectLengthConfig(USART1, Config->BreakDetection == LIN_BREAK_DETECT_11_BITS
510: ? USART_LINBreakDetectLength_11b
511: : USART_LINBreakDetectLength_10b);
512: USART_LINCmd(USART1, ENABLE);
520: NVIC_EnableIRQ(USART1_IRQn);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nối PA9 thẳng vào dây LIN cho nhanh. → **Thực tế:** phải qua transceiver đúng điện áp.
- **Hiểu sai:** Lin.c tự bật chân EN của transceiver. → **Thực tế:** thư viện không làm; chân đó phụ thuộc linh kiện.
- **Hiểu sai:** Thanh ghi USART đúng là bus đã có sóng đúng. → **Thực tế:** cần hai ECU, transceiver và thiết bị đo.

## Tự kiểm tra

1. **PA9 nối vào chân nào của transceiver?** Đáp án: TXD của transceiver.
2. **Dominant là trạng thái gì?** Đáp án: node kéo đường bus LIN xuống thấp.
3. **Hàm nào bật LIN mode của USART1?** Đáp án: USART_LINCmd(USART1, ENABLE) trong Lin_HardwareInit.

## Tóm tắt

- Luôn qua transceiver.
- PA9 AF_PP, PA10 input.
- Ngắt RXNE, LBD, lỗi đều bật.

## Đọc tiếp

Chương 03 – USART tạo BREAK, SYNC, PID ở mức bit

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
