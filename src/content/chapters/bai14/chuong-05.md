---
status: ai-draft
---
# Chương 05 – Hai example hardware: Master phát, Slave nhận

> Bạn sẽ học: build hai firmware Master, Slave riêng, vai trò từng chân và vì sao NSS Soft khác NSS Hard · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: SPI_Hardware → make EXAMPLE=…, grep → hai firmware, cấu hình chân Slave

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai MCU chạy hai chương trình khác nhau. Phải build đúng từng cái và nối dây đúng.

## Khái niệm cần nắm

- Cùng platform CMSIS, SPL, startup, linker trong SPI_Hardware; mỗi example một main.c, build thành firmware riêng.
- `make EXAMPLE=Master` (mặc định) hoặc `EXAMPLE=Slave`. Output ở `output/Master/<mức>/` và `output/Slave/<mức>/`. `matrix` build cả hai ở O0, Og, Os.

| Tín hiệu | Master | Slave | Bên điều khiển |
|---|---|---|---|
| CS → NSS | PA4 output GPIO | PA4 input pull-up | Master kéo LOW trước byte, nhả sau byte |
| SCK | PA5 AF push-pull | PA5 input pull-down | Master tạo clock, nghỉ LOW |
| MOSI | PA7 AF push-pull | PA7 input | Master phát |
| MISO | PA6 input | PA6 AF push-pull | Slave phát dummy 0x00 |
| Tham chiếu | GND | GND | Nối chung |

- Nối PA7 sang PA7, PA6 sang PA6: không nối chéo như UART.
- Master **NSS_Soft**: NSS nội bộ do phần mềm quản lý, PA4 vẫn là CS GPIO. Slave **NSS_Hard**: mức PA4 thật sự chọn slave. Phải khớp data size, CPOL, CPHA, bit order.
- Prescaler ở struct slave không có tác dụng; clock tới từ PA5 của master.
- Slave phải khởi tạo và nạp dummy trước khi master phát clock.
- MISO = 0x00 là byte chuẩn bị trước, không phải phản hồi cho 0x96. LastRxData của slave luân phiên 0x96, 0x69 nếu phục vụ kịp.
- Dừng slave bằng debugger khi master vẫn phát có thể gây OVR.

## Thực hành từng bước

### Bước 1 – Build hai example

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
make EXAMPLE=Master >/dev/null 2>&1; make EXAMPLE=Slave >/dev/null 2>&1; arm-none-eabi-size output/Master/Og/firmware.elf output/Slave/Og/firmware.elf
```

### Bước 2 – Cấu hình chân và NSS của Slave

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
grep -nE "GPIO_Pin_[4-7];|GPIO_Mode_|SPI_Mode_Slave|SPI_NSS" Slave/main.c
```

**Kết quả mong đợi:** PA4 IPU, PA5 IPD, PA7 IN_FLOATING, PA6 AF_PP; SPI_Mode_Slave, SPI_NSS_Hard.

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
   1676	      0	     20	   1696	    6a0	output/Master/Og/firmware.elf
   1332	      0	     12	   1344	    540	output/Slave/Og/firmware.elf
```

```text
45:    Gpio.GPIO_Pin = GPIO_Pin_4;
46:    Gpio.GPIO_Mode = GPIO_Mode_IPU;
51:    Gpio.GPIO_Pin = GPIO_Pin_5;
52:    Gpio.GPIO_Mode = GPIO_Mode_IPD;
56:    Gpio.GPIO_Pin = GPIO_Pin_7;
57:    Gpio.GPIO_Mode = GPIO_Mode_IN_FLOATING;
62:    Gpio.GPIO_Pin = GPIO_Pin_6;
63:    Gpio.GPIO_Mode = GPIO_Mode_AF_PP;
72:    Spi.SPI_Mode = SPI_Mode_Slave;
81:    Spi.SPI_NSS = SPI_NSS_Hard;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nối MOSI chéo sang MISO như TX, RX của UART. → **Thực tế:** nối PA7 với PA7, PA6 với PA6.
- **Hiểu sai:** Hai bên phải chọn NSS giống nhau. → **Thực tế:** master Soft, slave Hard vì vai trò khác nhau.
- **Hiểu sai:** Prescaler của slave đặt tốc độ. → **Thực tế:** clock đến từ master.
- **Hiểu sai:** MISO 0x00 là phản hồi cho 0x96. → **Thực tế:** đó là dummy nạp trước.

## Tự kiểm tra

1. **Build firmware Slave bằng lệnh nào?** Đáp án: make EXAMPLE=Slave trong SPI_Hardware.
2. **Vì sao slave đặt PA4 input pull-up?** Đáp án: để slave ở trạng thái không được chọn khi master chưa điều khiển.
3. **Trường nào phải khớp giữa master và slave?** Đáp án: data size, CPOL, CPHA và bit order.

## Tóm tắt

- Hai firmware, một platform.
- Nối thẳng PA4..PA7 và GND.
- NSS Soft cho master, Hard cho slave.

## Đọc tiếp

Chương 06 – Từ Init đến clock và chân: đọc source theo trách nhiệm

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
