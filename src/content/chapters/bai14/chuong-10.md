---
status: ai-draft
---
# Chương 10 – Cấu hình ứng dụng và cách đọc lời gọi

> Bạn sẽ học: đổi mode, tốc độ ở hardware; cấu hình hai example software và đọc main theo thứ tự chạy · Cần biết trước: Chương 07, Chương 08 · Đầu vào → Công cụ → Đầu ra: SPI_Software → grep, make → hai cấu hình, hai firmware software

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Cấu hình đặt ở đâu và main gọi gì theo thứ tự nào là hai câu hỏi đầu tiên khi mang ví dụ sang dự án khác.

## Khái niệm cần nắm

- Hardware: lựa chọn nằm trong SPI1_Init. Mode 3: SPI_CPOL_High và SPI_CPHA_2Edge. Đổi tốc độ: đổi SPI_BaudRatePrescaler. Chỉ đổi khi chưa có giao dịch.
- SPI_APP_WAIT_ITERATIONS giới hạn chờ cờ; SPI_APP_IDLE_LOOPS tạo khoảng nghỉ giữa hai lượt. Không thay prescaler.
- Software: Master TX_ONLY, Slave RX_ONLY; cùng mode 0, MSB-first. Nối PA4, PA5, PA7 và GND; PA6 không cần vì slave RX_ONLY không lái MISO.
- Master: DelayCycles 1000, TimeoutIterations 0, DummyTxData 0xFF. Slave: DelayCycles 0, TimeoutIterations 1000000.
- Khởi tạo và phục vụ slave trước khi master tạo clock.
- Master software gọi Transmit với Length = 1, luân phiên 0x96, 0x69. TransmitCount đếm lời gọi đủ clock, không chứng minh slave đã nhận.
- Slave hardware: ReceiveCount tăng ngay khi đọc được byte MOSI; mã lỗi thuộc example, không phải của SPL.

## Thực hành từng bước

### Bước 1 – Hai cấu hình SpiSoftware

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
grep -nE "\.(Role|Direction|Mode|BitOrder|DelayCycles|TimeoutIterations|DummyTxData) =" Master/main.c Slave/main.c | sed "s#/\*.*##"
```

### Bước 2 – Build hai example software

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
make EXAMPLE=Master >/dev/null 2>&1; make EXAMPLE=Slave >/dev/null 2>&1; arm-none-eabi-size output/Master/Og/firmware.elf output/Slave/Og/firmware.elf
```

## Ví dụ output thật

```text
Master/main.c:10:    .Role = SPI_ROLE_MASTER,            
Master/main.c:11:    .Direction = SPI_DIRECTION_TX_ONLY, 
Master/main.c:12:    .Mode = SPI_MODE_0,                 
Master/main.c:13:    .BitOrder = SPI_BIT_ORDER_MSB,      
Master/main.c:14:    .DelayCycles = 1000U,               
Master/main.c:15:    .TimeoutIterations = 0U,            
Master/main.c:16:    .DummyTxData = 0xFFU                
Slave/main.c:11:    .Role = SPI_ROLE_SLAVE,             
Slave/main.c:12:    .Direction = SPI_DIRECTION_RX_ONLY, 
Slave/main.c:13:    .Mode = SPI_MODE_0,                 
Slave/main.c:14:    .BitOrder = SPI_BIT_ORDER_MSB,      
Slave/main.c:15:    .DelayCycles = 0U,                  
Slave/main.c:16:    .TimeoutIterations = 1000000U,      
Slave/main.c:17:    .DummyTxData = 0xFFU
```

```text
   text	   data	    bss	    dec	    hex	filename
   2296	      4	     24	   2324	    914	output/Master/Og/firmware.elf
   2272	      4	     28	   2304	    900	output/Slave/Og/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đổi SPI_APP_IDLE_LOOPS là đổi tốc độ bit. → **Thực tế:** nó chỉ đổi khoảng nghỉ giữa hai lượt.
- **Hiểu sai:** Example software cần nối PA6. → **Thực tế:** slave RX_ONLY không lái MISO nên PA6 không cần.
- **Hiểu sai:** TransmitCount tăng là slave đã nhận. → **Thực tế:** chỉ là lời gọi đã tạo đủ clock.

## Tự kiểm tra

1. **Muốn mode 3 ở hardware thì đổi gì?** Đáp án: SPI_CPOL_High và SPI_CPHA_2Edge trong SPI1_Init.
2. **Khởi động board nào trước?** Đáp án: slave, trước khi master tạo clock.
3. **Khi dùng FULL_DUPLEX thì cần nối thêm gì?** Đáp án: PA6 với PA6 (MISO), và chuẩn bị buffer trước NSS.

## Tóm tắt

- Hardware: cấu hình trong SPI1_Init.
- Software: cấu hình bằng ConfigType.
- Slave chạy trước master.

## Đọc tiếp

Chương 11 – Nguồn và bản đồ source

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
