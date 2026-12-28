---
status: ai-draft
---
# Chương 06 – ĐỌC SOURCE SPL, GDB VÀ KIỂM CHỨNG HỆ THỐNG

> Bạn sẽ học: cây 25 firmware, build ma trận 75 ELF, địa chỉ biến và thanh ghi để đọc bằng GDB, bảng chẩn đoán khi ECU không nhận RPM · Cần biết trước: Chương 01–05 · Đầu vào → Công cụ → Đầu ra: project → make, arm-none-eabi-size, gdb-multiarch → 75 ELF, kích thước, địa chỉ CAN1

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một số liệu chỉ có giá trị khi đi kèm firmware nào, chế độ CAN nào, quan sát ở tầng nào. Build trên máy xác nhận source biên dịch được; phép đo bus là việc khác.

## Khái niệm cần nắm

- `examples/` có 25 file firmware độc lập trong 12 nhóm; mỗi file có một `main()` gọi thẳng SPL. Firmware ở `output/<example>/<node>/<O0|Og|Os>/`.
- `make all-matrix` build 25 firmware × O0, Og, Os = 75 ELF; không nạp hay chạy 25 ECU. Kết quả cũ không chứng minh bản mới PASS.
- Thứ tự `main()` của `01_loopback/single.c`: clock RCC, SysTick → clock GPIOB, AFIO, CAN1 → PB8, PB9 → BRP từ PCLK1 → `CAN_Init()` → filter → nạp CanTxMsg → kiểm TXOK → đọc FIFO, giải mã.
- `g_loopback_result`: 0 đang chờ, 1 PASS, 2 TIMEOUT, 3 TX lỗi. Đặt watchpoint sau khi dừng ở `main()`.

| Triệu chứng | Xem trước | Phân biệt |
|---|---|---|
| A chưa có TXOK | CAN1->TSR, ESR, NART, mode | Mailbox, thiếu ACK, lỗi giao thức |
| A TXOK nhưng B FIFO rỗng | Filter bank, RF0R | Bị loại hay sai cấu hình |
| B FIFO đầy, mất frame | FMP0, FOVR0, RFLM | FIFO overrun khác Overload Frame |
| B đọc frame nhưng RPM không cập nhật | IDE, RTR, ID, DLC, DATA, timestamp | Dữ liệu có hợp lệ |
| B nhận nhưng A không thấy phản hồi | 0x280 / AC 01, bộ đếm | ACK khác response ứng dụng |
| RPM còn 2400 nhưng báo không hợp lệ | g_engine_rpm_stale, g_heartbeat_stale | Giá trị trong RAM khác dữ liệu mới |

| Nhóm | Bằng chứng cần có |
|---|---|
| 01 Loopback | Một STM32 internal loopback; không chứng minh transceiver |
| 02 Polling | TXOK A, FIFO B, hai bo normal |
| 03 Exact filter | FR1/FR2, số frame qua filter |
| 04 List/mask | FMI, RF0R/RF1R |
| 05 Interrupt | IRQ thực, không race |
| 06 Bidirectional | Bộ đếm hợp lệ, response, TXOK riêng |
| 07 Arbitration | Analyzer thấy SOF, bit mất arbitration |
| 08 Multi-ECU | List filter, ba bộ đếm |
| 09 Bit timing | BTR qua GDB; trễ cáp là giả định |
| 10 Periodic | Hai timeout độc lập |
| 11 ACK/Bus-Off | LEC, state thật |
| 12 FIFO overrun | FMP0, FOVR0; không suy ra Overload |

| Cấu hình | Tác động |
|---|---|
| CAN_NART | ENABLE là không tự phát lại |
| CAN_ABOM | Tự quản lý phục hồi Bus-Off |
| CAN_AWUM | Tự đánh thức khỏi sleep |
| CAN_RFLM | Khóa FIFO, giữ ba frame cũ |
| CAN_TXFP | Chọn mailbox theo thứ tự yêu cầu thay vì ID |
| CAN_TTCM | Time-Triggered Communication Mode; chưa có test đầy đủ |

- Silent vẫn quan sát frame nhưng không ACK. Loopback không chứng minh transceiver. USB và CAN trên STM32F103 dùng chung SRAM chuyên dụng: đối chiếu RM0008.
- Nối hai ECU thật cần ba kết quả khớp: waveform và ACK trên dây, TXOK của A, CAN_Receive()/RPM của B.

## Thực hành từng bước

### Bước 1 – Số nhóm và số firmware

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
echo "nhom: $(ls -d examples/*/ | wc -l), firmware: $(ls examples/*/*.c | wc -l)"
```

**Kết quả mong đợi:** 12 nhóm, 25 firmware.

### Bước 2 – Build toàn bộ ma trận

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
make clean >/dev/null; make all-matrix >/dev/null 2>&1; echo "exit $?"; echo "ELF: $(find output -name firmware.elf | wc -l)"
```

**Kết quả mong đợi:** exit 0, 75 ELF.

### Bước 3 – Kích thước bản Og của từng firmware

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
for f in $(find output -path "*/Og/firmware.elf" | sort); do arm-none-eabi-size $f | tail -1 | awk -v f=$f "{ split(f, p, \"/\"); printf \"%-22s %-8s text %5d bss %3d\\n\", p[2], p[3], \$1, \$3 }"; done
```

### Bước 4 – Biến và thanh ghi cần đọc trong GDB

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
gdb-multiarch -q -nx -batch -ex "info address g_loopback_result" -ex "info address g_runtime_condition_met" -ex "p/x &((CAN_TypeDef *)0x40006400)->BTR" -ex "p/x &((CAN_TypeDef *)0x40006400)->ESR" output/01_loopback/single/Og/firmware.elf
```

**Kết quả mong đợi:** BTR ở 0x4000641C, ESR ở 0x40006418.

## Cần mạch – tạm bỏ qua

- Mở `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c 'adapter speed 400'`; terminal thứ hai: `gdb-multiarch output/01_loopback/single/Og/firmware.elf`, rồi `target extended-remote localhost:3333`, `monitor reset halt`, `load`, `compare-sections`, `monitor reset halt`, `break main`, `continue`, `delete 1`, `watch g_runtime_condition_met`, `continue`, rồi `p` các biến và `p/x *(volatile unsigned int*)0x4000641C`, `0x40006418`, `detach`, `quit`.
- Kết quả mong đợi (course): `g_loopback_result = 1`, một frame `0x180 / 80 25` giải mã 2400 rpm, prescaler 9, `BTR = 0x411C0008`.
- Sao lưu Flash trước khi nạp nếu cần khôi phục.
- Chưa chạy trên board.

## Ví dụ output thật

```text
nhom: 12, firmware: 25
```

```text
exit 0
ELF: 75
```

```text
01_loopback            single   text  3248 bss  80
02_tx_rx_polling       ecu_a    text  2748 bss  44
02_tx_rx_polling       ecu_b    text  2616 bss  56
03_filter_exact        ecu_a    text  2800 bss  44
03_filter_exact        ecu_b    text  2628 bss  56
04_filter_mask_list    ecu_a    text  2800 bss  44
04_filter_mask_list    ecu_b    text  2912 bss  68
05_tx_rx_interrupt     ecu_a    text  3412 bss  48
05_tx_rx_interrupt     ecu_b    text  3088 bss  60
06_bidirectional       ecu_a    text  3268 bss  80
06_bidirectional       ecu_b    text  3232 bss  84
07_arbitration         ecu_a    text  3236 bss  76
07_arbitration         ecu_b    text  3232 bss  76
08_multi_ecu           abs      text  2740 bss  44
08_multi_ecu           cluster  text  2688 bss  64
08_multi_ecu           engine   text  2748 bss  44
08_multi_ecu           eps      text  2744 bss  44
09_bit_timing          ecu_a    text  2912 bss  80
09_bit_timing          ecu_b    text  2764 bss  92
10_periodic_bus_load   ecu_a    text  2908 bss  56
10_periodic_bus_load   ecu_b    text  2732 bss  60
11_ack_busoff          ecu_a    text  2808 bss  60
11_ack_busoff          ecu_b    text  2656 bss  72
12_fifo_overrun        ecu_a    text  2748 bss  44
12_fifo_overrun        ecu_b    text  2676 bss  64
```

```text
Symbol "g_loopback_result" is static storage at address 0x20000048.
Symbol "g_runtime_condition_met" is static storage at address 0x2000004c.
$1 = 0x4000641c
$2 = 0x40006418
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Build PASS 75/75 là đã kiểm bus. → **Thực tế:** build chỉ xác nhận biên dịch; phép đo bus cần hai bo và analyzer.
- **Hiểu sai:** Kết quả build cũ chứng minh bản mới PASS. → **Thực tế:** sau mỗi lần sửa source phải chạy lại.
- **Hiểu sai:** Internal loopback thay được phép kiểm đường dây. → **Thực tế:** loopback không chứng minh transceiver.
- **Hiểu sai:** Cluster không cập nhật RPM chắc do Overload. → **Thực tế:** kiểm TXOK, filter, FIFO, ứng dụng, stale trước.

## Tự kiểm tra

1. **make all-matrix tạo bao nhiêu ELF?** Đáp án: 75 ELF (25 firmware × 3 mức tối ưu).
2. **g_loopback_result = 1 nghĩa là gì?** Đáp án: PASS (0 đang chờ, 2 TIMEOUT, 3 TX lỗi).
3. **Vì sao đặt watchpoint sau khi dừng ở main()?** Đáp án: để không nhầm lần startup xóa BSS với thay đổi do CAN.
4. **Thanh ghi CAN1->BTR nằm ở địa chỉ nào?** Đáp án: ở 0x4000641C.

## Tóm tắt

- 25 firmware độc lập, 75 ELF build trên máy.
- Mỗi số liệu phải đi kèm firmware, mode, tầng.
- Loopback, build, bus thật là ba loại bằng chứng.

## Đọc tiếp

Bài 21: CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao.

Dựa trên Bài 20 – Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU
