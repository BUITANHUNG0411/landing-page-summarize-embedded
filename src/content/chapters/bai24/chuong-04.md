---
status: ai-draft
---
# Chương 04 – Thiết kế giao tiếp CAN giữa hai ECU

> Bạn sẽ học: năm thông điệp và CAN ID, tính bitrate và điểm lấy mẫu, mã hóa COMMAND, STATUS, HEARTBEAT, FAULT, filter, FIFO, mailbox và tải bus · Cần biết trước: Chương 03, Bài 20 · Đầu vào → Công cụ → Đầu ra: ICD, NetworkConfig → awk, printf, gdb-multiarch → 500 kbit/s, payload hex, tải 1,74 %

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trên CAN, mọi ECU thấy chung một bus; payload phải được đặc tả từng byte để encoder và decoder hai bên khớp nhau. Tính trước bitrate và tải bus giúp không đoán khi hai ECU không nói chuyện được.

## Khái niệm cần nắm

- Mọi frame là **Standard Data Frame, ID 11-bit**, payload tối đa 8 byte. Đặc tả ở `spec/icd.csv`; ID, DLC, timing nằm trong `NetworkConfig.c`, không rải số cứng.

| Thông điệp | ID | DLC | Hướng | Chu kỳ |
|---|---|---|---|---|
| FAULT | 0x080 | 4 | A → B | Khi có sự kiện |
| BODY_STATUS | 0x100 | 8 | A → B | 20 ms |
| CLUSTER_COMMAND | 0x110 | 5 | B → A | 50 ms |
| BODY_HEARTBEAT | 0x120 | 3 | A → B | 100 ms |
| CLUSTER_HEARTBEAT | 0x121 | 3 | B → A | 100 ms |

- ID nhỏ hơn thắng arbitration nên FAULT 0x080 ưu tiên cao nhất; vẫn không bảo đảm đến đúng hạn ở mọi tải.
- Bit timing: PCLK1 36 MHz, Prescaler 6, BS1 9 tq, BS2 2 tq → 1 + 9 + 2 = 12 tq. Một bit 2 µs ở 500 kbit/s. PCLK1 24 MHz mà giữ nguyên → khoảng 333,3 kbit/s.
- **COMMAND** (DLC 5): ProtocolVersion 2, Mode (0 OFF, 1 ON, 2 AUTO), RequestedDutyPercent 0–100, CommandSequence 0–255, ClusterEpoch 1–255. AUTO: ECU A bỏ qua RequestedDutyPercent.
- **BODY_STATUS** (DLC 8): version, StatusFlags, AppliedDutyPercent, SensorRaw (little-endian, byte thấp trước), AppliedCommandSequence, AppliedCommandEpoch, BodyEpoch. Cờ: SENSOR_FAULT 0x01, CONTROL_UNAVAILABLE 0x02, CAN_FAULT 0x04.
- ECU B chỉ coi STATUS là xác nhận khi còn mới, BodyEpoch đúng phiên A, AppliedCommandEpoch đúng phiên B, AppliedCommandSequence khớp lệnh vừa yêu cầu; nếu không thì STALE/UNKNOWN.
- **HEARTBEAT** (DLC 3): version, sender_epoch, rolling_counter (quay 255 → 0). **FAULT** (DLC 4): version, fault_code, fault_counter, body_epoch – sự kiện, không thay trạng thái định kỳ.
- Gán từng trường theo đặc tả, không ép `struct` C thành mảng byte (padding, alignment, endianness). Decoder kiểm pointer, capacity, DLC, version, mode, miền giá trị; thất bại thì **giữ nguyên output** của caller. Encoder nhận `Capacity`.
- Filter bank 0, `FilterIdeRtrMask = 0x0006`, `QueueDepth = 16`, `RxIsrBudget = 8`. Lọc theo loại khung (mọi Standard Data Frame) rồi dispatcher kiểm năm ID; exact-match một ID dùng `CAN_FilterIdHigh = StdId << 5`, mask `0xFFE0`.
- ISR `USB_LP_CAN1_RX0_IRQHandler()` chỉ sao chép số frame có giới hạn vào queue tĩnh; ring 16 slot chứa 15 hoặc 16 frame tùy cách phân biệt đầy, rỗng.
- `CAN_Transmit()` chỉ xin mailbox; hết mailbox thì không chờ vô hạn. TXOK khác "A đã nhận" khác "đã áp PWM".
- Tải ước lượng: 47 bit overhead + 8 bit mỗi byte, chưa tính stuffing.

## Thực hành từng bước

### Bước 1 – Bitrate và điểm lấy mẫu

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for m in protocol/CanProtocol.c config/NetworkConfig.c config/HardwareConfig.c body_ecu/BodyConfig.c body_ecu/BodyControl.c cluster_ecu/ClusterConfig.c cluster_ecu/ClusterControl.c; do e=body; case $m in cluster*) e=cluster;; esac; make ECU=$e output/$e/Og/${m%.c}.o >/dev/null 2>&1; true; done >/dev/null; gdb-multiarch -q -nx -batch -ex "print NetworkConfig.Timing" output/body/Og/config/NetworkConfig.o; for p in 36000000 24000000; do awk -v p=$p "BEGIN { printf \"PCLK1 %d Hz: bitrate %.1f bit/s\n\", p, p / (6 * (1 + 9 + 2)) }"; done; awk "BEGIN { printf \"sample point (1 + 9) / 12 = %.1f %%\n\", 100 * 10 / 12 }"
```

**Kết quả mong đợi:** 500000 bit/s; 24 MHz cho khoảng 333.333 bit/s; điểm lấy mẫu 83,3 %.

### Bước 2 – Mã hóa năm payload mẫu

```bash
echo "COMMAND  ON 80 seq 42 epoch 25: $(printf "%02X " 2 1 80 42 25)"; echo "STATUS   adc 1200 pwm 80:      $(printf "%02X " 2 0 80 $(( 1200 & 0xFF )) $(( 1200 >> 8 )) 42 25 53)"; echo "HB B     epoch 25 counter 7:  $(printf "%02X " 2 25 7)"; echo "HB A     epoch 53 counter 10: $(printf "%02X " 2 53 10)"; echo "FAULT    code 1 counter 3:    $(printf "%02X " 2 1 3 53)"
```

**Kết quả mong đợi:** 02 01 50 2A 19 và 02 00 50 B0 04 2A 19 35.

### Bước 3 – Tải bus định kỳ

```bash
printf "BODY_STATUS 8 50\nCLUSTER_COMMAND 5 20\nBODY_HEARTBEAT 3 10\nCLUSTER_HEARTBEAT 3 10\n" | awk "{ b = (47 + 8 * \$2) * \$3; t += b; printf \"%-18s %3d bit/frame x %2d/s = %5d bit/s\n\", \$1, 47 + 8 * \$2, \$3, b } END { printf \"tong %d bit/s = %.2f %% cua 500 kbit/s\n\", t, 100 * t / 500000 }"
```

**Kết quả mong đợi:** 8710 bit/s, khoảng 1,74 %.

### Bước 4 – Giá trị FilterIdHigh để exact-match từng ID

```bash
for id in 0x080 0x100 0x110 0x120 0x121; do printf "StdId 0x%03X -> FilterIdHigh 0x%04X, mask high 0xFFE0\n" $id $(( id << 5 )); done
```

## Ví dụ output thật

```text
$1 = {Bitrate = 500000, Apb1ClockHz = 36000000, Prescaler = 6, Bs1Tq = 9 '\t', Bs2Tq = 2 '\002', SjwTq = 1 '\001'}
PCLK1 36000000 Hz: bitrate 500000.0 bit/s
PCLK1 24000000 Hz: bitrate 333333.3 bit/s
sample point (1 + 9) / 12 = 83.3 %
```

```text
COMMAND  ON 80 seq 42 epoch 25: 02 01 50 2A 19 
STATUS   adc 1200 pwm 80:      02 00 50 B0 04 2A 19 35 
HB B     epoch 25 counter 7:  02 19 07 
HB A     epoch 53 counter 10: 02 35 0A 
FAULT    code 1 counter 3:    02 01 03 35
```

```text
BODY_STATUS        111 bit/frame x 50/s =  5550 bit/s
CLUSTER_COMMAND     87 bit/frame x 20/s =  1740 bit/s
BODY_HEARTBEAT      71 bit/frame x 10/s =   710 bit/s
CLUSTER_HEARTBEAT   71 bit/frame x 10/s =   710 bit/s
tong 8710 bit/s = 1.74 % cua 500 kbit/s
```

```text
StdId 0x080 -> FilterIdHigh 0x1000, mask high 0xFFE0
StdId 0x100 -> FilterIdHigh 0x2000, mask high 0xFFE0
StdId 0x110 -> FilterIdHigh 0x2200, mask high 0xFFE0
StdId 0x120 -> FilterIdHigh 0x2400, mask high 0xFFE0
StdId 0x121 -> FilterIdHigh 0x2420, mask high 0xFFE0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CAN ID là địa chỉ ECU nhận. → **Thực tế:** ID nhận dạng loại thông điệp và tham gia arbitration.
- **Hiểu sai:** Một frame 5 byte chỉ tốn 5 × 8 / 500000 s. → **Thực tế:** còn SOF, arbitration, control, CRC, ACK, EOF, intermission và bit stuffing.
- **Hiểu sai:** Ép thẳng struct C thành payload cho nhanh. → **Thực tế:** padding, alignment, endianness làm sai; gán từng trường theo đặc tả.
- **Hiểu sai:** Decoder gặp DLC 4 thì giải mã bốn byte đầu. → **Thực tế:** phải trả lỗi và giữ nguyên output của caller.
- **Hiểu sai:** Một filter exact-match nhận đủ năm ID. → **Thực tế:** một bank exact-match chỉ khớp một ID; muốn năm ID phải dùng nhiều filter hoặc lọc theo loại khung.

## Tự kiểm tra

1. **COMMAND ON 80 %, seq 42, epoch 25 có payload nào?** Đáp án: payload 02 01 50 2A 19.
2. **Vì sao SensorRaw 1200 được ghi là B0 04?** Đáp án: vì mã hóa little-endian, byte thấp 0xB0 đứng trước byte cao 0x04.
3. **PCLK1 24 MHz mà giữ Prescaler 6, 12 tq thì bitrate thế nào?** Đáp án: khoảng 333,3 kbit/s, không còn 500 kbit/s.
4. **Tải định kỳ danh định là bao nhiêu?** Đáp án: khoảng 8710 bit/s, tức 1,74 % của 500 kbit/s.

## Tóm tắt

- Năm ID, payload gán từng byte.
- 36 MHz / 6 / 12 tq = 500 kbit/s.
- TXOK, RX và Applied là ba mốc khác nhau.

## Đọc tiếp

Chương 05 – Thuật toán điều khiển đèn và xử lý cảm biến

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
