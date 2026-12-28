---
status: ai-draft
---
# Chương 09 – Gỡ lỗi và kiểm chứng kết quả

> Bạn sẽ học: tìm đúng lớp đang sai, quan sát bằng GDB và UART, từ triệu chứng tới giả thuyết, các cấp độ kiểm chứng, ví dụ kiểm chứng fallback, hồ sơ kiểm thử, GDB từ biến tới thanh ghi · Cần biết trước: Chương 08 · Đầu vào → Công cụ → Đầu ra: HardwareConfig, spec, tools/debug.gdb → gdb-multiarch, shell, grep → địa chỉ thanh ghi TIM3, ADC1, CAN1, test của SYS-F-011/012

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Cùng một triệu chứng "LED không đổi" có thể do nút, encode, controller, FIFO, queue, decoder, BodyControl hay main. Sửa ngẫu nhiên nhiều module làm mất khả năng biết thay đổi nào thật sự giải quyết.

## Khái niệm cần nắm

- Chuỗi quan sát: clock → ADC/PWM hay nút → CAN controller → bus vật lý → RX FIFO → queue → decoder → state machine → PWM/STATUS.
- Lệnh course phục vụ firmware **do người học tự hoàn thiện**: `make ECU=body OPT=-Og`, `make ECU=cluster OPT=-Og`, `arm-none-eabi-size`; OpenOCD `-f interface/stlink.cfg -f target/stm32f1x.cfg`; GDB mở ELF đúng ECU. Tên biến phụ thuộc code người học viết.
- UART ECU B: PA9 TX → RX adapter, GND chung, 115200 8N1.

| Triệu chứng | Quan sát ưu tiên | Nguyên nhân kiểm tiếp |
|---|---|---|
| ADC không đổi | PA0, DMA buffer | Chia áp, ADC pin/clock, DMA |
| Compare TIM3 đổi, LED không | PA6, xung PWM | GPIO AF, timer output, mạch tải |
| Loopback chạy, hai ECU không liên lạc | Transceiver, bus, PCLK1, ACK | RS, nguồn, termination, clock |
| FIFO0 có frame, app không đổi | RX queue, DLC, version, Epoch | ISR/queue/codec/guard |
| Command mới, B vẫn STALE | AppliedSequence, BodyEpoch, flags | Status cũ, chưa ConfirmPwmApplied |
| Sau reset đèn không điều khiển | HB/Command phiên mới | Đồng bộ Epoch, freshness |
| GDB dừng trong ISR quá lâu | RX budget, UART trong ISR | ISR làm quá nhiều |
| TX mailbox hay bận | Lịch phát, ESR | Tải bus, peer, phát lại |

- Cấp độ: unit (CanProtocol bằng payload giả, BodyControl bằng timestamp và ADC xác định) → tích hợp module → hai board → nhu cầu người dùng (phân biệt "đã yêu cầu ON" và "A đã áp PWM").
- Kiểm SYS-F-011: từ trạng thái bình thường, ngừng command quá 150 ms trong khi heartbeat vẫn tới; ghi timestamp command cuối, lúc quyết định fallback, `CalculatedDutyPercent`, TIM3 CCR, status flag. Mong muốn: duty về 0%; CONTROL_UNAVAILABLE giúp nhận nguyên nhân. Test không ACK, mailbox busy, bus-off thuộc SYS-F-012.
- `spec/`: 47 yêu cầu, 48 test case `NOT_RUN`, 47 liên kết truy vết. Bản ghi tốt có firmware/Config version, điều kiện đầu, kích thích, đại lượng, thời điểm, expected/actual, nguồn bằng chứng. Thiếu thiết bị ghi `BLOCKED`, không điền PASS.
- Tài nguyên: dữ liệu tĩnh, không heap; đọc `firmware.map`, `arm-none-eabi-size`, ước lượng stack, xem warning.
- GDB thiếu macro `TIM3` thì đọc địa chỉ: TIM3_PSC 0x40000428, TIM3_ARR 0x4000042C, TIM3_CCR1 0x40000434. Hạn chế đọc `ADC1->DR` trực tiếp.
- `CalculatedDutyPercent` đã 80 mà `TIM3->CCR1` chưa đổi → lỗi ở bước main lập trình PWM, không phải codec.

## Thực hành từng bước

### Bước 1 – Địa chỉ thanh ghi từ base trong HardwareConfig

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for m in protocol/CanProtocol.c config/NetworkConfig.c config/HardwareConfig.c body_ecu/BodyConfig.c body_ecu/BodyControl.c cluster_ecu/ClusterConfig.c cluster_ecu/ClusterControl.c; do e=body; case $m in cluster*) e=cluster;; esac; make ECU=$e output/$e/Og/${m%.c}.o >/dev/null 2>&1; true; done >/dev/null; for s in BodyPwm.Timer BodyAdc.Peripheral Can.Peripheral; do gdb-multiarch -q -nx -batch -ex "printf \"%s 0x%08x\\n\", \"$s\", (unsigned)HardwareConfig.$s" output/body/Og/config/HardwareConfig.o; done; for r in "TIM3_PSC 0x40000400 0x28" "TIM3_ARR 0x40000400 0x2C" "TIM3_CCR1 0x40000400 0x34" "ADC1_SR 0x40012400 0x00" "CAN1_ESR 0x40006400 0x18"; do set -- $r; printf "%-10s 0x%08X\n" $1 $(( $2 + $3 )); done
```

**Kết quả mong đợi:** TIM3_PSC 0x40000428, ARR 0x4000042C, CCR1 0x40000434.

### Bước 2 – Test của SYS-F-011 và SYS-F-012

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
grep -E "^TC-SYS-01[12]," spec/tests.csv | cut -d, -f1-3; python3 -c "import csv, collections; print('Status:', dict(collections.Counter(r['Status'] for r in csv.DictReader(open('spec/tests.csv')))))"
```

### Bước 3 – Tệp GDB gợi ý của course

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
cat tools/debug.gdb
```

**Kết quả mong đợi:** chỉ dùng khi đã tự hoàn thành firmware.

## Cần mạch – tạm bỏ qua

- Cần firmware do người học tự hoàn thiện, đã build ra `output/body/Og/firmware.elf` và `output/cluster/Og/firmware.elf`.
- Mở OpenOCD: `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg`; GDB với ELF đúng ECU; `target extended-remote localhost:3333`, `monitor reset halt`, `break main`.
- Đọc `x/wx 0x40000428` (TIM3_PSC), `x/wx 0x4000042C` (TIM3_ARR), `x/wx 0x40000434` (TIM3_CCR1). Kết quả mong đợi (course): PSC 71, ARR 999, CCR1 gần 800 khi duty 80%.
- Kiểm SYS-F-011 theo TC-SYS-011: ngừng command, giữ heartbeat; Kết quả mong đợi (course): tuổi command ≥ 150 ms thì duty lập trình về 0% và STATUS có CONTROL_UNAVAILABLE.
- UART ECU B 115200 8N1 qua adapter TTL (`/dev/ttyUSB*` hoặc `/dev/ttyACM*`).
- Chưa chạy trên board.

## Ví dụ output thật

```text
BodyPwm.Timer 0x40000400
BodyAdc.Peripheral 0x40012400
Can.Peripheral 0x40006400
TIM3_PSC   0x40000428
TIM3_ARR   0x4000042C
TIM3_CCR1  0x40000434
ADC1_SR    0x40012400
CAN1_ESR   0x40006418
```

```text
TC-SYS-011,SYSTEM,SYS-F-011
TC-SYS-012,SYSTEM,SYS-F-012
Status: {'NOT_RUN': 48}
```

```text
# GDB gợi ý khi học viên đã tự hoàn thành firmware.
# Mở OpenOCD: openocd -f interface/stlink.cfg -f target/stm32f1x.cfg
# GDB: arm-none-eabi-gdb output/body/Og/firmware.elf
# Với ECU B: output/cluster/Og/firmware.elf
target extended-remote localhost:3333
monitor reset halt
# load  (chỉ khi đúng board/firmware)
# break main
# continue
# print các biến học viên tự đặt tên
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** GDB dừng được ở main là đã đạt yêu cầu giao tiếp hai ECU. → **Thực tế:** chỉ chứng minh debug được; phải có bằng chứng từng mốc.
- **Hiểu sai:** Test bus-off chứng minh SYS-F-011. → **Thực tế:** đó là SYS-F-012 (chẩn đoán transport); SYS-F-011 nói về fallback điều khiển.
- **Hiểu sai:** Thiếu board thì ghi PASS theo lý thuyết. → **Thực tế:** ghi BLOCKED và nói rõ thiết bị thiếu.
- **Hiểu sai:** CAN TXOK và BODY_STATUS đều thành công là LED sáng. → **Thực tế:** cả hai chưa đo dòng LED hay quang thông.
- **Hiểu sai:** Một giá trị ví dụ trong tài liệu là log đo. → **Thực tế:** kết luận phải dựa trên dữ liệu đọc được.

## Tự kiểm tra

1. **TIM3_CCR1 nằm ở địa chỉ nào?** Đáp án: ở 0x40000434 (TIM3 base 0x40000400 + 0x34).
2. **CalculatedDuty đã 80 mà CCR1 chưa đổi, lỗi ở đâu?** Đáp án: ở bước main lập trình PWM, không phải codec.
3. **Các test trong tests.csv đang ở trạng thái gì?** Đáp án: cả 48 test đều NOT_RUN.
4. **Vì sao không gọi CanProtocol_DecodeCommand trong CAN RX ISR?** Đáp án: vì decoder kiểm nhiều trường làm ngắt dài, khó đoán; queue tĩnh cho ISR thoát nhanh.

## Tóm tắt

- Tìm đúng lớp sai, đi theo dòng dữ liệu.
- Mỗi test có phạm vi kết luận riêng.
- Không điền PASS khi thiếu bằng chứng.

## Đọc tiếp

Chương 10 – Báo cáo, đánh giá thiết kế và hướng phát triển

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
