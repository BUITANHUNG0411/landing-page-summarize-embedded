---
status: ai-draft
---
# Chương 07 – Master nhận: một byte trước, hai và nhiều byte sau

> Bạn sẽ học: ba nhánh nhận 1, 2, N byte trên STM32F1 và vì sao phải chuẩn bị NACK trước byte cuối · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: Master/main.c → grep → POS, ACK, STOP và các đoạn giữ SCL

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Kết thúc lần đọc trên STM32F1 rất nhạy thứ tự. Sai một bước là nhận thừa byte hoặc mất byte.

## Khái niệm cần nắm

- Master tạo clock và quyết định ACK, NACK. Phải chuẩn bị NACK **trước khi phần cứng quyết định ACK của byte cuối**.
- D1 là byte đầu, D(N) byte cuối (đếm từ 1); mảng C đếm từ 0.
- **Một byte 3C**: POS = Current, ACK bật trước START. Khi ADDR = 1 (SCL đang bị giữ), CPU giữ SCL qua GPIO open-drain, tắt ACK, xóa ADDR, yêu cầu STOP. Trả SCL về AF_OD, chờ RXNE, đọc 3C.
- **Hai byte 3C A5**: POS = Next, ACK bật. ADDR = 1: giữ SCL, xóa ADDR, tắt ACK, nhả SCL. BTF = 1: 3C trong DR, A5 trong thanh ghi dịch. Giữ SCL, yêu cầu STOP, đọc 3C, nhả SCL, đọc A5.
- **Ba byte trở lên**: POS = Current, ACK bật. Còn 3 byte: BTF báo DR có D(N−2), thanh ghi dịch có D(N−1). Tắt ACK, giữ SCL, đọc D(N−2), yêu cầu STOP (sau khi kiểm ARLO và MSL), đọc D(N−1), nhả SCL, chờ RXNE lấy D(N).
- Mỗi nhánh trả SCL về AF_OD trước khi chờ event tiếp.
- Giữ SCL là workaround theo ES096: chỉ khi phần cứng đã stretch LOW, nạp latch LOW trước khi đổi GPIO, không đẩy SCL HIGH. Không phải bit-bang cả bus.

## Thực hành từng bước

### Bước 1 – POS, ACK, STOP và giữ SCL trong Master

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -nE "I2C_NACKPositionConfig|I2C_AcknowledgeConfig\(I2C1, DISABLE\)|I2C_GenerateSTOP\(I2C1, ENABLE\)|GPIO_Mode_(Out|AF)_OD;|GPIO_ResetBits\(GPIOB, GPIO_Pin_6\)" Master/main.c | head -24
```

## Ví dụ output thật

```text
68:    Gpio.GPIO_Mode = GPIO_Mode_AF_OD;  /* Chỉ kéo LOW/nhả, không đẩy HIGH. */
140:                I2C_NACKPositionConfig(I2C1, ((Direction != 0U) && (Length == 2U))
238:                    GPIO_ResetBits(GPIOB, GPIO_Pin_6); /* Preload LOW trước đổi mode. */
239:                    Scl.GPIO_Mode = GPIO_Mode_Out_OD;
244:                        I2C_AcknowledgeConfig(I2C1, DISABLE);
252:                        I2C_AcknowledgeConfig(I2C1, DISABLE);
267:                            I2C_GenerateSTOP(I2C1, ENABLE);
271:                    Scl.GPIO_Mode = GPIO_Mode_AF_OD;
298:                        GPIO_ResetBits(GPIOB, GPIO_Pin_6); /* Preload LOW trước đổi mode. */
299:                        Scl.GPIO_Mode = GPIO_Mode_Out_OD;
312:                            I2C_GenerateSTOP(I2C1, ENABLE);
320:                        Scl.GPIO_Mode = GPIO_Mode_AF_OD;
377:                    I2C_AcknowledgeConfig(I2C1, DISABLE);
378:                    GPIO_ResetBits(GPIOB, GPIO_Pin_6); /* Preload LOW trước đổi mode. */
379:                    Scl.GPIO_Mode = GPIO_Mode_Out_OD;
394:                        I2C_GenerateSTOP(I2C1, ENABLE);
402:                    Scl.GPIO_Mode = GPIO_Mode_AF_OD;
494:                            GPIO_ResetBits(GPIOB, GPIO_Pin_6); /* Preload LOW trước đổi mode. */
495:                            Scl.GPIO_Mode = GPIO_Mode_Out_OD;
498:                            I2C_AcknowledgeConfig(I2C1, DISABLE);
516:                                    I2C_GenerateSTOP(I2C1, ENABLE);
520:                            Scl.GPIO_Mode = GPIO_Mode_AF_OD;
536:                                I2C_GenerateSTOP(I2C1, ENABLE);
602:                I2C_NACKPositionConfig(I2C1, I2C_NACKPosition_Current);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đọc xong byte cuối rồi mới tắt ACK. → **Thực tế:** phải tắt ACK trước khi phần cứng ACK byte cuối.
- **Hiểu sai:** Nhánh hai byte chỉ là đọc DR hai lần. → **Thực tế:** cần đúng thứ tự POS, ACK, STOP, SCL.
- **Hiểu sai:** Giữ SCL bằng GPIO là bit-bang I²C. → **Thực tế:** chỉ giữ LOW trong lúc phần cứng đã stretch.

## Tự kiểm tra

1. **Nhánh hai byte dùng POS nào?** Đáp án: POS = Next.
2. **Khi BTF = 1 trong nhánh hai byte, A5 nằm ở đâu?** Đáp án: trong thanh ghi dịch (3C nằm trong DR).
3. **Trước khi chờ event tiếp, SCL phải ở chế độ nào?** Đáp án: trả về AF_OD.

## Tóm tắt

- Ba nhánh 1, 2, N byte.
- Chuẩn bị NACK trước byte cuối.
- Giữ SCL ngắn, theo errata.

## Đọc tiếp

Chương 08 – Slave: theo cờ ngay trong vòng `while (1)`

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
