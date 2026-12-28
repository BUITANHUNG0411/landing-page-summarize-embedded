---
status: ai-draft
---
# Chương 06 – Hai STM32 giao tiếp và GDB đúng cách

> Bạn sẽ học: sơ đồ dây A → B, trình tự sự kiện hai ECU, build hai firmware, quy trình backup, nạp, readback và GDB không làm méo timing · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: hai file example → make dual-build, gdb-multiarch → ELF ECU A/B, dòng kiểm tra sau Init

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai MCU thật là tầng bằng chứng cuối. Phải build đúng firmware cho từng board, nạp an toàn và biết GDB dừng CPU sẽ làm sai timing.

## Khái niệm cần nắm

- ECU A chạy `examples/ecu_a_main.c`, PA9 TX. ECU B chạy `examples/ecu_b_main.c`, PA10 RX, EXTI + TIM3. Nối A.PA9 → B.PA10 và A.GND ↔ B.GND. Ví dụ một chiều; full-duplex cần thêm B.TX → A.RX.
- Không nối TX/RX với RS-232 ±12 V; không nối tùy tiện hai nguồn 3,3 V. Một ST-Link: nạp, debug lần lượt; hai ST-Link: chọn đúng serial.

| Bước | ECU A / PA9 | Dây | ECU B / PA10 |
|---|---|---|---|
| 1 | Init TX, HIGH | HIGH idle | Init RX, chờ cạnh xuống |
| 2 | SendData(0x55) | LOW start | EXTI bắt cạnh xuống |
| 3 | TIM2 đếm nửa bit | LOW | TIM3 xác thực start |
| 4 | TIM2 xuất D0..D7 | Theo bit | TIM3 đọc tâm bit |
| 5 | Parity nếu có | Parity | TIM3 kiểm parity |
| 6 | Giữ HIGH đủ stop | HIGH | TIM3 kiểm stop/guard |
| 7 | IDLE | HIGH | Uart_RxCommit đưa vào FIFO |
| 8 | Frame kế | START sau | Main gọi ReadData |

- A phát xen kẽ 0x55 và 0xA5. A phát 0x55 mà B đọc 0xA5: phân tích waveform, mốc lấy mẫu, clock; không đoán lỗi C.
- `make OPT=-Og all` (ứng dụng mặc định), `make matrix` (O0, Og, Os), `make dual-build` (A và B). Chỉ biên dịch, không nạp.
- `make dual-build` tương đương `make OPT=-Og APP_MAIN=examples/ecu_a_main.c BUILD_SUFFIX=_ecuA all` và tương tự cho B.
- Host test của course: 45 định dạng, loopback, 6.750 ca hai clock độc lập; bộ test và log thuộc hồ sơ cục bộ, không có trong project.
- Windows: MSYS2 UCRT64, xPack OpenOCD, `arm-none-eabi-gdb`; quy trình Windows chưa chạy thật.
- GDB dừng CPU làm sai timing; không đặt breakpoint từng bit khi đánh giá timing; chỉ một OpenOCD giữ ST-Link.

## Thực hành từng bước

### Bước 1 – Build ứng dụng mặc định, ma trận và hai firmware

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
make clean >/dev/null; for t in "OPT=-Og all" matrix dual-build; do make $t >/dev/null 2>&1; echo "make $t: exit $?"; done; find output -name firmware.elf | sort | xargs arm-none-eabi-size | awk "NR > 1 { printf \"%-34s text %5d bss %3d\\n\", \$6, \$1, \$3 }"
```

**Kết quả mong đợi:** cả ba exit 0.

### Bước 2 – Dòng kiểm tra ngay sau Init của A và B

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
gdb-multiarch -q -nx -batch -ex "info line examples/ecu_a_main.c:45" -ex "list examples/ecu_a_main.c:44,45" output/gnu/Og_ecuA/firmware.elf; gdb-multiarch -q -nx -batch -ex "info line examples/ecu_b_main.c:59" -ex "list examples/ecu_b_main.c:58,59" output/gnu/Og_ecuB/firmware.elf
```

### Bước 3 – Biến quan sát của ECU A và ECU B

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
arm-none-eabi-nm -n output/gnu/Og_ecuA/firmware.elf | grep -E " [BbDd] (EcuA_|UartState|UartCompletedFrames|UartTimerInterruptCount)"; arm-none-eabi-nm -n output/gnu/Og_ecuB/firmware.elf | grep -E " [BbDd] (EcuB_|UartRxState)"
```

## Cần mạch – tạm bỏ qua

- Admission: `st-info --probe` đúng chip; backup mỗi board đúng 65.536 byte với SHA riêng; nạp rồi readback prefix trùng BIN; rollback `cmp original restored` trả 0.
- OpenOCD: `openocd -f interface/stlink.cfg -c "transport select hla_swd" -f target/stm32f1x.cfg -c "adapter speed 100" -c "reset_config none" -c "bindto 127.0.0.1" -c "gdb_port 3333"`.
- ECU A: `gdb-multiarch -q output/gnu/Og_ecuA/firmware.elf`, `thbreak main`, rồi `thbreak examples/ecu_a_main.c:45`. Kết quả mong đợi (course): `EcuA_LastResult` = UART_RETURN_OK, `UartState` = UART_STATE_IDLE; TIMCLK 72 MHz, 9600 baud thì PSC 0 (`x/wx 0x40000028`), ARR 3749 = 0xEA5 (`x/wx 0x4000002C`). Chạy một lúc, Ctrl+C: `EcuA_AcceptedFrames`, `UartCompletedFrames`, `UartTimerInterruptCount` tăng.
- ECU B: `thbreak examples/ecu_b_main.c:59`. Kết quả mong đợi (course): `EcuB_LastResult` OK, TIM3 ARR 3749 (8N1). Chạy rồi Ctrl+C: `EcuB_ReceivedFrames > 0`, `EcuB_CallbackCount > 0`, `EcuB_LastData` là 0x55 hoặc 0xA5, `EcuB_DataErrors = 0`.
- Course ghi rõ: các phiên GDB này chưa được thực hiện end-to-end trên hai STM32; silicon hai board CHƯA NGHIỆM THU.
- Chưa chạy trên board.

## Ví dụ output thật

```text
make OPT=-Og all: exit 0
make matrix: exit 0
make dual-build: exit 0
output/gnu/O0/firmware.elf         text  9932 bss 128
output/gnu/Og_ecuA/firmware.elf    text  6212 bss 128
output/gnu/Og_ecuB/firmware.elf    text  6112 bss 144
output/gnu/Og/firmware.elf         text  6196 bss 128
output/gnu/Os/firmware.elf         text  5256 bss 128
```

```text
Line 45 of "examples/ecu_a_main.c" starts at address 0x8000164 <main+16> and ends at 0x8000168 <main+20>.
44	    EcuA_LastResult = UartSoftware_Init(&UartConfig);
45	    if (EcuA_LastResult != UART_RETURN_OK)
Line 59 of "examples/ecu_b_main.c" starts at address 0x800017e <main+18> and ends at 0x8000182 <main+22>.
58	    EcuB_LastResult = UartSoftware_Init(&UartConfig);
59	    if (EcuB_LastResult != UART_RETURN_OK)
```

```text
20000000 D EcuA_LastResult
20000008 B EcuA_Heartbeat
2000000c B EcuA_AcceptedFrames
20000074 b UartTimerInterruptCount
20000078 b UartCompletedFrames
20000081 b UartState
20000000 D EcuB_LastResult
20000008 B EcuB_Heartbeat
2000000c B EcuB_LastData
20000010 B EcuB_DataErrors
20000014 B EcuB_ReceivedFrames
20000018 B EcuB_CallbackLastData
2000001c B EcuB_CallbackCount
20000072 b UartRxState
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Host PASS là UART đã chạy trên hai board. → **Thực tế:** host chỉ chứng minh state machine trong mô hình.
- **Hiểu sai:** Đo baud bằng số lần bấm `next` trong GDB. → **Thực tế:** chỉ đo thời gian thật bằng logic analyzer hoặc oscilloscope.
- **Hiểu sai:** Snapshot EcuB_LastData phải luôn là 0x55. → **Thực tế:** A phát luân phiên 0x55 và 0xA5; snapshot có thể thấy một trong hai.
- **Hiểu sai:** Debug B thì có thể halt A. → **Thực tế:** A phải có nguồn và chạy độc lập.

## Tự kiểm tra

1. **make dual-build tạo hai ELF ở đâu?** Đáp án: output/gnu/Og_ecuA/firmware.elf và output/gnu/Og_ecuB/firmware.elf.
2. **Vì sao không đặt breakpoint trong ISR từng bit khi đánh giá timing?** Đáp án: vì halt CPU làm méo giao tiếp giữa hai MCU.
3. **Dây nào bắt buộc ngoài A.PA9 → B.PA10?** Đáp án: dây GND chung giữa hai board.
4. **A phát 0x55 mà B đọc 0xA5 thì nên xem gì trước?** Đáp án: waveform, mốc lấy mẫu và format, clock hai bên.

## Tóm tắt

- Build hai firmware riêng từ một thư viện.
- Backup, nạp, readback rồi mới debug.
- GDB snapshot không thay waveform.

## Đọc tiếp

Chương 07 – Kiểm thử, chẩn đoán lỗi và tự đánh giá

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
