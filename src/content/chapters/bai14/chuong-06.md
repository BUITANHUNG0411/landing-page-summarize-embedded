---
status: ai-draft
---
# Chương 06 – Từ Init đến clock và chân: đọc source theo trách nhiệm

> Bạn sẽ học: SpiSoftware_Init chuẩn bị chân thế nào, và SPI1_Init của master điền SPI_InitTypeDef ra sao · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: SpiSoftware.c, Master/main.c → grep → thứ tự kiểm tra, các trường SPL

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Init quyết định trạng thái chân trước khi có giao dịch. Sai thứ tự có thể tạo xung CS hoặc SCK giả.

## Khái niệm cần nắm

- `SpiSoftware_Init`: `ValidateConfig` kiểm enum, timing theo Role trước khi chạm GPIO. Chỉ cho phép từ UNINITIALIZED; đổi cấu hình phải DeInit trước.
- Master: nạp CS HIGH và SCK ở mức nghỉ **trước** khi bật output PA4, PA5, PA7.
- Slave: PA4 input pull-up, PA5 input theo mức nghỉ, PA7 input MOSI. PA6 ban đầu input; chỉ slave có hướng phát và đang được chọn mới bật MISO output.
- Slave mà PA4 đang LOW lúc Init thì vào WAIT_DESELECT.
- Config không có Port, Pin: chân cố định. Đổi remap phải thiết kế Config mới.
- `SPI1_Init` master: bật clock GPIOA và SPI1; nạp CS HIGH rồi đặt PA4 output; PA5, PA7 AF push-pull 50 MHz; PA6 input floating.

| Trường SPL | Giá trị | Ý nghĩa |
|---|---|---|
| SPI_Mode | Master | SPI1 tạo clock |
| SPI_Direction | 2Lines_FullDuplex | Dùng MOSI và MISO |
| SPI_DataSize | 8b | Tám bit mỗi lần |
| SPI_CPOL / SPI_CPHA | Low / 1Edge | Mode 0 |
| SPI_BaudRatePrescaler | 256 | SCK = PCLK2 / 256 |
| SPI_FirstBit | MSB | Bit 7 trước |
| SPI_NSS | Soft | NSS nội bộ; PA4 do main điều khiển |

- `SPI_StructInit` điền mặc định; `SPI_Init` ghi cấu hình; `SPI_Cmd` bật SPE. Clock chỉ chạy khi main ghi DR. Init không xác nhận slave có mặt.

## Thực hành từng bước

### Bước 1 – Thứ tự trong SpiSoftware_Init

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
grep -nE "ValidateConfig\(Config\)|SPI_STATE_UNINITIALIZED\)|WritePin\(GPIO_Pin_[457]|GPIO_Mode_(Out_PP|IPU|IN_FLOATING)|SlaveOutput\(0U\)" SpiSoftware/SpiSoftware.c | head -12
```

### Bước 2 – Các trường SPL trong SPI1_Init

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
grep -nE "Spi\.SPI_[A-Za-z]+ =|SPI_Init\(SPI1|SPI_Cmd\(SPI1" Master/main.c
```

## Ví dụ output thật

```text
78:    Gpio.GPIO_Mode = (Enabled != 0U) ? GPIO_Mode_Out_PP : GPIO_Mode_IN_FLOATING;
108:    if (SpiSoftware_ValidateConfig(Config) != SPI_RESULT_OK)
112:    if (SpiState != SPI_STATE_UNINITIALIZED)
123:        WritePin(GPIO_Pin_4, 1U);
124:        WritePin(GPIO_Pin_5, IdleLevel());
125:        WritePin(GPIO_Pin_7, 0U);
127:        Gpio.GPIO_Mode = GPIO_Mode_Out_PP;
133:        Gpio.GPIO_Mode = GPIO_Mode_IPU; /* NSS mặc định bỏ chọn. */
136:        Gpio.GPIO_Mode = (IdleLevel() != 0U) ? GPIO_Mode_IPU : GPIO_Mode_IPD;
139:        Gpio.GPIO_Mode = GPIO_Mode_IN_FLOATING; /* MOSI do master lái. */
142:    SlaveOutput(0U); /* Master nhận MISO; slave chưa chọn thì nhả MISO. */
154:    if (SpiState == SPI_STATE_UNINITIALIZED)
```

```text
72:    Spi.SPI_Direction = SPI_Direction_2Lines_FullDuplex;
74:    Spi.SPI_Mode = SPI_Mode_Master;
76:    Spi.SPI_DataSize = SPI_DataSize_8b;
78:    Spi.SPI_CPOL = SPI_CPOL_Low;
81:    Spi.SPI_CPHA = SPI_CPHA_1Edge;
85:    Spi.SPI_NSS = SPI_NSS_Soft;
88:    Spi.SPI_BaudRatePrescaler = SPI_BaudRatePrescaler_256;
90:    Spi.SPI_FirstBit = SPI_FirstBit_MSB;
92:    SPI_Init(SPI1, &Spi);
94:    SPI_Cmd(SPI1, ENABLE);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bật output trước rồi mới đặt mức CS. → **Thực tế:** nạp latch CS HIGH trước để không chọn nhầm slave.
- **Hiểu sai:** SPI_Init bắt đầu phát clock. → **Thực tế:** clock chỉ chạy khi main ghi DR.
- **Hiểu sai:** Gọi Init lần hai để đổi mode. → **Thực tế:** phải DeInit trước; Init lại trả INVALID_STATE.

## Tự kiểm tra

1. **ValidateConfig chạy trước hay sau khi chạm GPIO?** Đáp án: trước; cấu hình sai thì không đổi chân nào.
2. **SPI_NSS_Soft ở master nghĩa là gì?** Đáp án: NSS nội bộ do phần mềm quản lý; CS ngoài chân vẫn do GPIO PA4.
3. **SPI_Cmd(SPI1, ENABLE) có phát byte không?** Đáp án: Không; nó chỉ bật ngoại vi, chờ main ghi DR.

## Tóm tắt

- Kiểm cấu hình trước, chạm chân sau.
- Nạp mức nghỉ trước khi bật output.
- SPI_Init ghi cấu hình, DR mới tạo clock.

## Đọc tiếp

Chương 07 – SPI software: API, vai trò và hướng dữ liệu

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
