---
status: ai-draft
---
# Chương 11 – Nguồn và bản đồ source

> Bạn sẽ học: mỗi tệp nguồn làm gì và tài liệu nào để đối chiếu · Cần biết trước: Chương 01–10 · Đầu vào → Công cụ → Đầu ra: project → ls, make matrix → cây tệp, kích thước ba mức tối ưu

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết tệp nào chứa gì giúp tìm nhanh khi cần sửa hoặc mang ví dụ đi.

## Khái niệm cần nắm

- `SPI_Software/Master/main.c`, `Slave/main.c`: cấu hình enum và cách gọi API.
- `SpiSoftware.h`, `SpiTypes.h`, `SpiSoftware.c`: hợp đồng, enum, thuật toán GPIO.
- `SPI_Hardware/Master/main.c`: SPI1 master phát byte, đọc dummy, quản lý CS, chờ TXE, RXNE, BSY.
- `SPI_Hardware/Slave/main.c`: SPI1 slave nhận MOSI bằng polling, NSS hardware, nạp dummy cho MISO.
- Mỗi project có `platform/` đầy đủ; Makefile chỉ link module cần. Startup gọi SystemInit trước main.
- Phép tính clock giả định HSE 8 MHz chạy, PCLK2 72 MHz, PCLK1 36 MHz.
- Đối chiếu: RM0008 Rev 21 (ngoại vi, thanh ghi), DS5319 và errata STM32F103 (giới hạn phần cứng).
- Bảng diễn biến và thời gian là theo source và clock danh định, không phải waveform đo trên board.

## Thực hành từng bước

### Bước 1 – Cây tệp nguồn

```bash
find SPI_Software SPI_Hardware -name "*.c" -o -name "*.h" | grep -v platform | sort
```

### Bước 2 – Ma trận tối ưu SPI_Hardware

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Hardware
make clean >/dev/null 2>&1; make matrix 2>&1 | grep -A1 "text" | grep -v "^--\|text"
```

### Bước 3 – Ma trận tối ưu SPI_Software

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
make clean >/dev/null 2>&1; make matrix 2>&1 | grep -A1 "text" | grep -v "^--\|text"
```

## Ví dụ output thật

```text
SPI_Hardware/Master/main.c
SPI_Hardware/Slave/main.c
SPI_Software/Master/main.c
SPI_Software/Slave/main.c
SPI_Software/SpiSoftware/SpiSoftware.c
SPI_Software/SpiSoftware/SpiSoftware.h
SPI_Software/SpiSoftware/SpiTypes.h
```

```text
   2560	      0	     20	   2580	    a14	output/Master/O0/firmware.elf
   1676	      0	     20	   1696	    6a0	output/Master/Og/firmware.elf
   1456	      0	     20	   1476	    5c4	output/Master/Os/firmware.elf
   1904	      0	     12	   1916	    77c	output/Slave/O0/firmware.elf
   1332	      0	     12	   1344	    540	output/Slave/Og/firmware.elf
   1164	      0	     12	   1176	    498	output/Slave/Os/firmware.elf
```

```text
   3172	      4	     28	   3204	    c84	output/Master/O0/firmware.elf
   2296	      4	     24	   2324	    914	output/Master/Og/firmware.elf
   2064	      4	     24	   2092	    82c	output/Master/Os/firmware.elf
   3148	      4	     32	   3184	    c70	output/Slave/O0/firmware.elf
   2272	      4	     28	   2304	    900	output/Slave/Og/firmware.elf
   2044	      4	     28	   2076	    81c	output/Slave/Os/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Hardware có thư viện SpiHardware riêng. → **Thực tế:** chỉ có main.c gọi thẳng SPL.
- **Hiểu sai:** Thời gian trong bảng là đo trên board. → **Thực tế:** tính từ clock danh định.
- **Hiểu sai:** HSE lỗi thì số liệu vẫn đúng. → **Thực tế:** phải tính lại theo clock thật.

## Tự kiểm tra

1. **Thuật toán GPIO của SPI software nằm ở tệp nào?** Đáp án: SpiSoftware.c.
2. **Tra thanh ghi SPI1 ở tài liệu nào?** Đáp án: RM0008 Rev 21.
3. **make matrix trong SPI_Hardware build bao nhiêu firmware?** Đáp án: sáu firmware: Master và Slave ở ba mức O0, Og, Os.

## Tóm tắt

- Software: thư viện riêng.
- Hardware: SPL trong main.c.
- Số liệu thời gian là tính toán.

## Đọc tiếp

Bài 15: I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL.

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
