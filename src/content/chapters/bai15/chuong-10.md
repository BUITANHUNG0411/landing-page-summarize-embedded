---
status: ai-draft
---
# Chương 10 – Source, giới hạn và cách chuyển sang ứng dụng khác

> Bạn sẽ học: build hai example, ma trận tối ưu, và những gì phải đối chiếu khi mang source đi · Cần biết trước: Chương 01–09 · Đầu vào → Công cụ → Đầu ra: I2C_Hardware → make, size → sáu firmware

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ví dụ có giới hạn rõ. Biết giới hạn tránh dùng sai cho cảm biến thật.

## Khái niệm cần nắm

- `Master/main.c`: khởi tạo, hai hướng giao dịch, nhánh nhận 1, 2, N, chính sách lỗi.
- `Slave/main.c`: nhận, phát theo cờ và state ngay trong main.
- SPL `stm32f10x_i2c.c`: cách API tác động thanh ghi, nhất là Send7bitAddress và đọc event, flag.
- Makefile chọn `EXAMPLE=Master` (mặc định) hoặc `EXAMPLE=Slave`; output ở `output/<example>/<O0|Og|Os>`. Startup gọi SystemInit trước main.
- Khi chuyển source: đối chiếu PB6, PB7, remap, PCLK1, pull-up, địa chỉ target và own, quy tắc payload của thiết bị mới.
- Cảm biến cần ghi địa chỉ thanh ghi rồi **repeated START** để đọc là giao dịch kết hợp, khác ví dụ hai STOP này.
- Giới hạn: một master, 7-bit, standard mode, polling, buffer 8 byte. Chưa có register map, DMA, ngắt I2C, SMBus, 10-bit, multi-master, retry.

## Thực hành từng bước

### Bước 1 – Build hai example

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
make EXAMPLE=Master >/dev/null 2>&1; make EXAMPLE=Slave >/dev/null 2>&1; arm-none-eabi-size output/Master/Og/firmware.elf output/Slave/Og/firmware.elf
```

### Bước 2 – Ma trận tối ưu

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
make clean >/dev/null 2>&1; make matrix 2>&1 | grep -A1 "text" | grep -v "^--\|text"
```

## Ví dụ output thật

```text
   text	   data	    bss	    dec	    hex	filename
   3984	      0	     36	   4020	    fb4	output/Master/Og/firmware.elf
   2252	      0	     52	   2304	    900	output/Slave/Og/firmware.elf
```

```text
   5496	      0	     36	   5532	   159c	output/Master/O0/firmware.elf
   3984	      0	     36	   4020	    fb4	output/Master/Og/firmware.elf
   3272	      0	     32	   3304	    ce8	output/Master/Os/firmware.elf
   3336	      0	     52	   3388	    d3c	output/Slave/O0/firmware.elf
   2252	      0	     52	   2304	    900	output/Slave/Og/firmware.elf
   1944	      0	     48	   1992	    7c8	output/Slave/Os/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Địa chỉ I²C cho biết loại chip. → **Thực tế:** địa chỉ chỉ là tên trên bus.
- **Hiểu sai:** Chèn STOP giữa ghi và đọc tương đương repeated START. → **Thực tế:** đó là hai kiểu giao dịch khác nhau.
- **Hiểu sai:** Ví dụ đã xử lý mọi bus stuck. → **Thực tế:** các đoạn giữ SCL không bảo đảm điều đó.

## Tự kiểm tra

1. **Build firmware Slave bằng lệnh nào?** Đáp án: make EXAMPLE=Slave trong I2C_Hardware.
2. **Cảm biến cần repeated START thì dùng nguyên ví dụ được không?** Đáp án: Không; cần giao dịch kết hợp khác hai STOP.
3. **Ví dụ dùng tốc độ nào?** Đáp án: standard mode 100 kHz.

## Tóm tắt

- Hai firmware, một platform.
- Đối chiếu chân, clock, địa chỉ.
- Ví dụ chỉ polling, 7-bit.

## Đọc tiếp

Chương 11 – Tài liệu tham chiếu

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
