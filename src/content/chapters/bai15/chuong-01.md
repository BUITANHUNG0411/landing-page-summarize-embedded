---
status: ai-draft
---
# Chương 01 – SDA, SCL và cách các thiết bị cùng dùng bus

> Bạn sẽ học: vai trò SDA, SCL, open-drain, pull-up và cách nối hai Blue Pill · Cần biết trước: Bài 14 · Đầu vào → Công cụ → Đầu ra: Master/main.c → grep → cấu hình PB6, PB7

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

I²C dùng hai dây chung cho mọi thiết bị. Hiểu open-drain và pull-up giúp biết vì sao bus có thể bị giữ LOW.

## Khái niệm cần nắm

- **SDA** mang dữ liệu và bit xác nhận. **SCL** là clock do master tạo; slave có thể giữ SCL LOW để chờ CPU: **clock stretching**.
- Tài liệu mới gọi master, slave là controller, target; SPL vẫn dùng Master, Slave.
- PB6 = SCL, PB7 = SDA của I2C1 (không remap). Chế độ alternate function **open-drain**: chỉ kéo LOW hoặc nhả, không đẩy HIGH.
- Mọi thiết bị nhả thì pull-up kéo bus lên HIGH; một thiết bị còn kéo thì bus vẫn LOW.
- Pull-up và điện dung dây quyết định cạnh lên. Điện trở quá lớn: chưa kịp HIGH; quá nhỏ: dòng kéo LOW lớn. Chọn Rp theo UM10204.
- `GPIO_Speed_2MHz` là đặc tính chân, không phải SCL 2 MHz. Ví dụ dùng standard mode 100 kHz.

| Đường | Master | Slave | Ghi chú |
|---|---|---|---|
| SCL | PB6 | PB6 | Master cấp clock; slave có thể giữ LOW |
| SDA | PB7 | PB7 | Một dây cho cả hai hướng và ACK |
| GND | GND | GND | Mốc chung |
| Rp1 | SCL lên 3,3 V | Cùng bus | Pull-up SCL |
| Rp2 | SDA lên 3,3 V | Cùng bus | Pull-up SDA |

- SDA nối SDA, SCL nối SCL; không nối chéo như UART.

## Thực hành từng bước

### Bước 1 – Cấu hình chân trong I2C1_Init của Master

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -nE "GPIO_Pin_6 \| GPIO_Pin_7|GPIO_Mode_AF_OD;|GPIO_Speed_2MHz|I2C_ClockSpeed" Master/main.c | head -4
```

**Kết quả mong đợi:** PB6, PB7 AF_OD, GPIO_Speed_2MHz, I2C_ClockSpeed 100000.

## Ví dụ output thật

```text
67:    Gpio.GPIO_Pin = GPIO_Pin_6 | GPIO_Pin_7;
68:    Gpio.GPIO_Mode = GPIO_Mode_AF_OD;  /* Chỉ kéo LOW/nhả, không đẩy HIGH. */
69:    Gpio.GPIO_Speed = GPIO_Speed_2MHz; /* Đặc tính GPIO, không phải SCL=2 MHz. */
72:    I2c.I2C_ClockSpeed = 100000U;        /* Standard mode, timing tính từ PCLK1. */
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** AF_OD tự có pull-up đủ dùng. → **Thực tế:** cần pull-up ngoài chọn theo bus.
- **Hiểu sai:** GPIO_Speed_2MHz đặt SCL bằng 2 MHz. → **Thực tế:** đó là đặc tính chân; SCL là 100 kHz.
- **Hiểu sai:** Nối SDA sang SCL như TX, RX của UART. → **Thực tế:** SDA nối SDA, SCL nối SCL.

## Tự kiểm tra

1. **Clock stretching là gì?** Đáp án: slave giữ SCL LOW để chờ CPU phục vụ.
2. **Vì sao chân I²C dùng open-drain?** Đáp án: để thiết bị chỉ kéo LOW hoặc nhả; pull-up đưa bus lên HIGH.
3. **Pull-up quá lớn gây ra gì?** Đáp án: cạnh lên chậm, tín hiệu có thể chưa kịp HIGH trước lúc lấy mẫu.

## Tóm tắt

- Hai dây chung, open-drain.
- Pull-up chọn theo bus.
- Nối thẳng SDA, SCL và GND.

## Đọc tiếp

Chương 02 – Từ START đến byte địa chỉ và ACK

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
