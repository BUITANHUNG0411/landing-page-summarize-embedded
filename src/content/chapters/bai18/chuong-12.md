---
status: ai-draft
---
# Chương 12 – Build firmware và quan sát bằng GDB

> Bạn sẽ học: build tám firmware, ma trận tối ưu, inspect, và kiểm trước trên máy những giá trị GDB sẽ đọc trên board · Cần biết trước: Chương 09 · Đầu vào → Công cụ → Đầu ra: project → make, size, shell → firmware, BRR, CR2

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Build trên máy chứng minh source và link đúng. Giá trị BRR, CR2 tính được trước để so khi có board.

## Khái niệm cần nắm

- Dự án: `Lin/`, `examples/` (bốn cặp master.c, slave.c), `Makefile`, `platform/`.
- `make EXAMPLE=<ví dụ> ROLE=<master|slave>` build một firmware ở `output/<ví dụ>/<role>/<mức>/`. `all-examples` build cả tám ở -Og. `matrix` build một ví dụ, role ở O0, Og, Os. `inspect` cho disassembly, symbol.
- Trên board, course đo ở firmware slave ví dụ 02 (HCLK 72 MHz): LinState.Ready 1, Role LIN_ROLE_SLAVE, BaudRate 19200, Frames[0] ID 0x12 length 3, Published[0].Data 88 FF 53, TicksPerUs 72, USART1 BRR 0x0EA6, CR2 0x4060.
- Đó là trạng thái khởi tạo trên một MCU, không chứng minh byte đã qua hai transceiver.
- USARTDIV = 72 MHz / (16 × 19200) = 234,375 → mantissa 234, fraction 6 → BRR 0x0EA6.
- CR2: LINEN (bit 14) = 0x4000, LBDIE (bit 6) = 0x40, LBDL (bit 5) = 0x20 → 0x4060.

## Thực hành từng bước

### Bước 1 – Build tám firmware

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
make clean >/dev/null 2>&1; make all-examples >/dev/null 2>&1; for f in $(find output -name firmware.elf | sort); do arm-none-eabi-size $f | tail -1; done
```

### Bước 2 – Ma trận ví dụ 03 master

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
make EXAMPLE=03_command_response ROLE=master matrix 2>&1 | grep -A1 text | grep elf
```

### Bước 3 – Inspect ví dụ 02 slave

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
make EXAMPLE=02_slave_transmit ROLE=slave inspect 2>&1 | grep -E "^ +[0-9]+ +[0-9]+ +[0-9]+"; ls output/02_slave_transmit/slave/Og | grep firmware
```

### Bước 4 – Tính BRR và CR2 mong đợi

```bash
p=72000000; b=19200; d=$(( p * 100 / (16 * b) )); m=$(( d / 100 )); f=$(( ((d % 100) * 16 + 50) / 100 )); printf "USARTDIV x100 = %d, BRR = 0x%04X\n" $d $(( (m << 4) | f )); printf "CR2 = 0x%04X\n" $(( (1 << 14) | (1 << 6) | (1 << 5) ))
```

**Kết quả mong đợi:** BRR 0x0EA6, CR2 0x4060 như course đo.

## Cần mạch – tạm bỏ qua

- Nạp firmware slave ví dụ 02 lên Blue Pill, nối ST-Link, dùng GDB dừng tại `Lin_SlaveProcess()`.
- Kết quả mong đợi (course đo): `LinState.Ready` 1, `LinState.Config.Role` LIN_ROLE_SLAVE, `LinState.Config.BaudRate` 19200, `LinState.Frames[0].Identifier` 0x12, `DataLength` 3, `LinState.Published[0].Data[0..2]` 88 FF 53, `LinState.TicksPerUs` 72, USART1 BRR 0x0EA6, CR2 0x4060.
- Đo bus cần hai STM32F103, hai transceiver, logic analyzer hoặc oscilloscope.
- Chưa chạy trên board.

## Ví dụ output thật

```text
   3488	      4	    540	   4032	    fc0	output/01_master_transmit/master/Og/firmware.elf
   4184	      4	    552	   4740	   1284	output/01_master_transmit/slave/Og/firmware.elf
   4108	      4	    552	   4664	   1238	output/02_slave_transmit/master/Og/firmware.elf
   4736	      4	    552	   5292	   14ac	output/02_slave_transmit/slave/Og/firmware.elf
   4252	      4	    540	   4796	   12bc	output/03_command_response/master/Og/firmware.elf
   4596	      4	    556	   5156	   1424	output/03_command_response/slave/Og/firmware.elf
   4124	      4	    544	   4672	   1240	output/04_multiple_frames/master/Og/firmware.elf
   4432	      4	    556	   4992	   1380	output/04_multiple_frames/slave/Og/firmware.elf
```

```text
   6724	      4	    540	   7268	   1c64	output/03_command_response/master/O0/firmware.elf
   3612	      4	    540	   4156	   103c	output/03_command_response/master/Os/firmware.elf
```

```text
firmware.bin
firmware.elf
firmware.lst
firmware.map
firmware.symbols
```

```text
USARTDIV x100 = 23437, BRR = 0x0EA6
CR2 = 0x4060
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Build được tám firmware là LIN chạy đúng trên dây. → **Thực tế:** chỉ chứng minh source và link.
- **Hiểu sai:** GDB thấy BRR, CR2 đúng là đã có sóng LIN đúng. → **Thực tế:** cần hai ECU, transceiver và logic analyzer.
- **Hiểu sai:** master.c và slave.c chạy trên cùng một MCU. → **Thực tế:** mỗi file là một firmware cho một ECU.

## Tự kiểm tra

1. **Lệnh nào build cả tám firmware?** Đáp án: make all-examples.
2. **BRR mong đợi ở 72 MHz, 19.200 bit/s là bao nhiêu?** Đáp án: BRR = 0x0EA6.
3. **CR2 = 0x4060 gồm những bit nào?** Đáp án: LINEN, LBDIE và LBDL.

## Tóm tắt

- Tám firmware, bốn ví dụ.
- BRR, CR2 tính được trước.
- GDB đọc khởi tạo, không đo bus.

## Đọc tiếp

Chương 13 – Hai tình huống gỡ lỗi dễ nhầm: timeout và dữ liệu cũ

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
