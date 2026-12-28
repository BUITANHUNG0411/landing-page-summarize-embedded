---
status: ai-draft
---
# Chương 04 – Cấu hình I2C1: phần cứng làm gì, CPU làm gì?

> Bạn sẽ học: các trường I2C_InitTypeDef, CCR và TRISE tính từ PCLK1, và own address của slave · Cần biết trước: Chương 01, Chương 02 · Đầu vào → Công cụ → Đầu ra: PCLK1 36 MHz, SPL → shell, grep → CCR 180, TRISE 37

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Timing I²C do SPL tính từ PCLK1. Biết công thức giúp kiểm khi đổi clock hệ thống.

## Khái niệm cần nắm

- GPIOB trên APB2, I2C1 trên APB1. Master bật cả hai clock, PB6, PB7 AF_OD, rồi gọi SPL.
- `I2C_Mode_I2C` chọn I²C thay SMBus, không chọn master hay slave. Yêu cầu START mới đưa ngoại vi sang vai trò master. Slave không tự phát START, STOP.

| Trường | Ý nghĩa |
|---|---|
| I2C_ClockSpeed | 100000 Hz cho timing master; ở slave không làm slave phát SCL |
| I2C_DutyCycle | Có nghĩa ở fast mode; standard mode bỏ qua |
| I2C_OwnAddress1 | Địa chỉ cục bộ: master 0, slave 0x50 << 1 |
| I2C_Ack | Cho phép ACK; main đổi ACK đúng lúc nhận byte cuối |
| I2C_AcknowledgedAddress | Định dạng 7-bit |

- PCLK1 36 MHz, standard 100 kHz: CCR = 180, TRISE = 37. Giá trị danh định, không phải đo cạnh lên.
- Slave dùng `0x50 << 1` cho OAR1, gọi `I2C_StretchClockCmd(I2C1, ENABLE)`. Target của master đưa vào `I2C_Send7bitAddress`, không vào own address.

## Thực hành từng bước

### Bước 1 – Công thức trong SPL

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -nE "freqrange = \(uint16_t\)\(pclk1 / 1000000\)|result = \(uint16_t\)\(pclk1 / \(I2C_InitStruct->I2C_ClockSpeed << 1\)\)|TRISE = freqrange \+ 1" platform/SPL/src/stm32f10x_i2c.c
```

### Bước 2 – Tính CCR và TRISE

```bash
p=36000000; s=100000; echo "CCR = $(( p / (s << 1) ))"; echo "TRISE = $(( p / 1000000 + 1 ))"
```

**Kết quả mong đợi:** CCR 180, TRISE 37.

### Bước 3 – Cấu hình I2C1 của Slave

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -nE "I2c\.I2C_[A-Za-z0-9]+ =|I2C_StretchClockCmd" Slave/main.c | sed "s#/\*.*##"
```

## Ví dụ output thật

```text
214:  freqrange = (uint16_t)(pclk1 / 1000000);
230:    result = (uint16_t)(pclk1 / (I2C_InitStruct->I2C_ClockSpeed << 1));
240:    I2Cx->TRISE = freqrange + 1;
```

```text
CCR = 180
TRISE = 37
```

```text
65:    I2c.I2C_ClockSpeed = 100000U;        
66:    I2c.I2C_Mode = I2C_Mode_I2C;         
67:    I2c.I2C_DutyCycle = I2C_DutyCycle_2; 
68:    I2c.I2C_OwnAddress1 = (uint16_t)(OWN_ADDRESS_7BIT << 1U); 
69:    I2c.I2C_Ack = I2C_Ack_Enable; 
70:    I2c.I2C_AcknowledgedAddress = I2C_AcknowledgedAddress_7bit; 
72:    I2C_StretchClockCmd(I2C1, ENABLE);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** I2C_Mode_I2C chọn master. → **Thực tế:** chọn I²C thay SMBus; START mới đưa sang master.
- **Hiểu sai:** Own address của slave gán 0x50. → **Thực tế:** phải dịch đúng vị trí bit: 0x50 << 1.
- **Hiểu sai:** TRISE 37 là thời gian cạnh lên đo được. → **Thực tế:** là cấu hình danh định.

## Tự kiểm tra

1. **I2C1 nằm trên bus nào?** Đáp án: APB1 (GPIOB trên APB2).
2. **PCLK1 36 MHz, 100 kHz cho CCR bao nhiêu?** Đáp án: CCR = 180.
3. **Vì sao slave gọi I2C_StretchClockCmd?** Đáp án: để ngoại vi được giữ SCL LOW chờ CPU phục vụ.

## Tóm tắt

- SPL tính timing từ PCLK1.
- Own address dịch trái một bit.
- START mới làm ngoại vi thành master.

## Đọc tiếp

Chương 05 – Đọc các cờ ngoại vi trước khi theo source

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
