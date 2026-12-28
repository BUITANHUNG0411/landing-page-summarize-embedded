---
status: ai-draft
---
# Chương 01 – Một clock cho hai hướng dữ liệu

> Bạn sẽ học: MOSI, MISO, SCK, CS làm gì, và thứ tự bit MSB-first, LSB-first · Cần biết trước: Bài 13 · Đầu vào → Công cụ → Đầu ra: byte 0x96 → shell → thứ tự bit trên dây

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

SPI dùng clock của master để biết lúc nào dịch và lúc nào đọc bit. Trước khi đọc code, cần biết mỗi dây làm gì.

## Khái niệm cần nắm

- **Master** tạo clock; **slave** trao đổi dữ liệu theo clock đó.
- MOSI: master → slave. MISO: slave → master. Cùng một chu kỳ SCK dịch một bit mỗi hướng: **full duplex**.
- CS kéo LOW để chọn thiết bị; nó không mang dữ liệu và không thay clock.
- Source cố định PA4 = CS, PA5 = SCK, PA6 = MISO, PA7 = MOSI. Software: PA5, PA7 output push-pull. Hardware: alternate function push-pull. PA6 input floating.
- Không có thiết bị lái MISO thì byte đọc về vô nghĩa. SPI không có ACK chung như I²C.
- Status (kết quả trả về của hàm) và output (byte nhận) là hai thứ phải đọc riêng.
- 0x96 = 10010110: MSB-first phát 1,0,0,1,0,1,1,0; LSB-first phát 0,1,1,0,1,0,0,1. Giá trị biến C không đổi.

## Thực hành từng bước

### Bước 1 – Thứ tự bit của 0x96

```bash
b=0x96; m=""; l=""; for i in 7 6 5 4 3 2 1 0; do m="$m$(( (b >> i) & 1 ))"; done; for i in 0 1 2 3 4 5 6 7; do l="$l$(( (b >> i) & 1 ))"; done; echo "MSB-first: $m"; echo "LSB-first: $l"
```

**Kết quả mong đợi:** MSB-first 10010110, LSB-first 01101001.

### Bước 2 – Các chân trong SPI hardware master

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
grep -nE "GPIO_Pin_[4-7]|GPIO_Mode_" Master/main.c | head -8
```

## Ví dụ output thật

```text
MSB-first: 10010110
LSB-first: 01101001
```

```text
52:    GPIO_SetBits(GPIOA, GPIO_Pin_4);
53:    Gpio.GPIO_Pin = GPIO_Pin_4;
54:    Gpio.GPIO_Mode = GPIO_Mode_Out_PP;
59:    Gpio.GPIO_Pin = GPIO_Pin_5 | GPIO_Pin_7;
60:    Gpio.GPIO_Mode = GPIO_Mode_AF_PP;
65:    Gpio.GPIO_Pin = GPIO_Pin_6;
66:    Gpio.GPIO_Mode = GPIO_Mode_IN_FLOATING;
153:            GPIO_ResetBits(GPIOA, GPIO_Pin_4);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CS mang dữ liệu. → **Thực tế:** CS chỉ chọn thiết bị; dữ liệu đi trên MOSI và MISO.
- **Hiểu sai:** Hàm trao đổi trả OK là slave đã hiểu. → **Thực tế:** SPI không có ACK chung.
- **Hiểu sai:** LSB-first làm đổi giá trị byte. → **Thực tế:** chỉ đổi thứ tự bit trên dây.

## Tự kiểm tra

1. **MOSI mang dữ liệu theo hướng nào?** Đáp án: từ master tới slave.
2. **0x96 phát LSB-first ra thứ tự bit nào?** Đáp án: theo thứ tự 0,1,1,0,1,0,0,1.
3. **Không có thiết bị lái MISO thì byte nhận có ý nghĩa không?** Đáp án: Không; nó không phải phản hồi hợp lệ.

## Tóm tắt

- Một clock, hai hướng.
- CS chọn, không mang dữ liệu.
- Bit order chỉ đổi thứ tự trên dây.

## Đọc tiếp

Chương 02 – CPOL và CPHA xác định cạnh nào?

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
