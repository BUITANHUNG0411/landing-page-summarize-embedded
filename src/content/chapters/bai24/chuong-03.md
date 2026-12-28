---
status: ai-draft
---
# Chương 03 – Thiết kế phần cứng và nguyên lý tín hiệu

> Bạn sẽ học: linh kiện của mô hình, mạch chia áp LDR, PWM trên TIM3, hai transceiver và dây CAN, bảng netlist và phép đo ban đầu · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: HardwareConfig đã biên dịch → awk, gdb-multiarch → điện áp và số ADC theo R_LDR, tần số PWM, chân cấu hình

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần cứng và phần mềm phải thiết kế cùng nhau: đổi chỗ LDR với điện trở cố định là thuật toán AUTO ra quyết định ngược. Phải đúng mức điện trước khi bàn giao thức.

## Khái niệm cần nắm

| Thành phần | Số lượng | Vai trò |
|---|---|---|
| STM32F103C8T6 Blue Pill | 2 | ECU A và B |
| SN65HVD230 hoặc transceiver CAN 3,3 V | 2 | CAN_RX/CAN_TX ↔ CAN_H/CAN_L |
| Điện trở kết thúc 120 Ω | 2 trên toàn bus | Một ở mỗi đầu |
| LDR và điện trở 10 kΩ | 1 bộ | Điện áp theo ánh sáng vào ADC |
| LED và điện trở khoảng 330 Ω | 1 bộ | Tải PWM |
| Nút nhấn thường mở | 2 | Chọn mode, đổi duty |
| ST-Link SWD | Ít nhất 1 | Nạp, quan sát lần lượt |
| USB–TTL 3,3 V | Tùy chọn | Đọc log ECU B |

- **LDR**: đầu trên LDR nối 3,3 V; 10 kΩ từ PA0 xuống GND. `V_PA0 = 3,3 × R_fixed / (R_LDR + R_fixed)`; ADC 12-bit gần đúng `4095 × V_PA0 / V_ref`. R_LDR = 10 kΩ → 1,65 V, gần 2048. Trời tối, R_LDR tăng → **V_PA0 giảm** → hợp với `AutoOnThresholdRaw = 1400`, `AutoOffThresholdRaw = 2300`.
- Vùng tin cậy `SensorMinRaw = 32` đến `SensorMaxRaw = 4063`. Mẫu 0 hay 4095 nằm ngoài, nhưng **không đủ** kết luận đứt hay chập dây. ADC1 kênh 0 + DMA1 Channel 1.
- **PWM**: PA6 = TIM3_CH1, `Prescaler = 71`, `Period = 999`. Clock TIM3 72 MHz → 72 MHz / (72 × 1000) = 1 kHz. Duty 80% ứng với compare gần 800 ở PWM mode 1.
- TIM3 nằm trên APB1, nhưng clock timer có thể gấp đôi PCLK1 khi bộ chia APB1 khác 1; không đưa PCLK1 = 36 MHz thẳng vào công thức PWM.
- `CalculatedDutyPercent` → main ghi TIM3 → `BodyControl_ConfirmPwmApplied()` xác nhận `ProgrammedDutyPercent`. Chỉ xác nhận phần mềm đã ghi timer.
- **CAN**: remap PB9 (CAN_TX) → chân D, PB8 (CAN_RX) ← chân R của transceiver; không nối thẳng CAN_H/CAN_L. CAN_H nối CAN_H, CAN_L nối CAN_L, GND chung. Hai điện trở 120 Ω song song → khoảng 60 Ω khi tắt nguồn; phép đo này **không chứng minh** CAN truyền được.
- SN65HVD230: RS kéo xuống GND = tốc độ cao; RS mức cao = standby. Ở standby loopback vẫn có thể qua nhưng hai ECU không trao đổi frame. Không dùng cùng cách đấu cho SN65HVD232.

| Tín hiệu | ECU A | ECU B |
|---|---|---|
| CAN RX / TX | PB8 / PB9 | PB8 / PB9 |
| ADC cảm biến | PA0 / ADC1 CH0 | Không dùng |
| PWM LED | PA6 / TIM3 CH1 | Không dùng |
| Nút mode / duty | Không dùng | PB0 / PB1, pull-up nội, nhấn nối GND |
| UART debug | Tùy chọn | PA9 TX, PA10 RX, 115200 8N1 |
| SWD | PA13, PA14 | PA13, PA14 |

- Không nối chập 3V3 của hai regulator; "GND chung" không phải "3V3 chung". Tụ khoảng 100 nF sát mỗi transceiver. GPIO không gánh tải 12 V.
- Sơ đồ Deployment UML cho biết phần mềm nào chạy trên node nào, không phải bản vẽ đấu dây.

## Thực hành từng bước

### Bước 1 – Điện áp PA0 và số ADC theo R_LDR

```bash
for r in 2000 5000 10000 20000 50000; do awk -v r=$r "BEGIN { v = 3.3 * 10000 / (r + 10000); printf \"R_LDR %5d ohm: V_PA0 %.3f V, ADC ~ %4.0f\n\", r, v, 4095 * v / 3.3 }"; done
```

**Kết quả mong đợi:** 10 kΩ → 1,650 V, gần 2048; tối hơn → ADC nhỏ hơn.

### Bước 2 – Tần số PWM và compare theo duty

```bash
echo "f_PWM = $(( 72000000 / ((71 + 1) * (999 + 1)) )) Hz"; for d in 0 20 80 100; do echo "duty $d% -> CCR1 ~ $(( d * (999 + 1) / 100 ))"; done
```

**Kết quả mong đợi:** 1000 Hz; 80% gần 800.

### Bước 3 – Hai điện trở kết thúc song song

```bash
echo "120 // 120 = $(( 120 * 120 / (120 + 120) )) ohm"
```

### Bước 4 – Chân trong HardwareConfig

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for m in protocol/CanProtocol.c config/NetworkConfig.c config/HardwareConfig.c body_ecu/BodyConfig.c body_ecu/BodyControl.c cluster_ecu/ClusterConfig.c cluster_ecu/ClusterControl.c; do e=body; case $m in cluster*) e=cluster;; esac; make ECU=$e output/$e/Og/${m%.c}.o >/dev/null 2>&1; true; done >/dev/null; for s in Can.RxPin Can.TxPin BodyAdc.Input BodyPwm.Output ClusterModeButton ClusterDutyButton ClusterUart.TxPin; do gdb-multiarch -q -nx -batch -ex "printf \"%s %u %u\\n\", \"$s\", (unsigned)HardwareConfig.$s.Port, HardwareConfig.$s.PinMask" output/body/Og/config/HardwareConfig.o; done | while read n p m; do case $p in $((0x40010800))) port=A;; $((0x40010C00))) port=B;; *) port=?;; esac; i=0; while [ $(( m >> i )) -gt 1 ]; do i=$((i+1)); done; printf "%-18s P%s%d\n" $n $port $i; done
```

**Kết quả mong đợi:** khớp bảng chân: PB8, PB9, PA0, PA6, PB0, PB1, PA9.

## Cần mạch – tạm bỏ qua

- Trước khi cấp nguồn: đo giữa CAN_H và CAN_L. Kết quả mong đợi (course): khoảng 60 Ω với hai termination; 120 Ω gợi ý thiếu một điện trở; thấp bất thường gợi ý thừa điện trở hoặc chập.
- Đối chiếu từng net theo bảng netlist tham chiếu (PA0 ở giao điểm LDR–R1, PA6 → R2 330 Ω → LED → GND, PB9 → D, R → PB8, RS → GND, Vref để hở) và datasheet module thật.
- Sau khi cấp điện: kiểm 3,3 V; PA0 nằm trong 0–3,3 V và đổi khi che LDR; PB0/PB1 đổi từ 1 xuống 0 khi nhấn; UART mức TTL; RS không ở standby.
- Chưa chạy trên board.

## Ví dụ output thật

```text
R_LDR  2000 ohm: V_PA0 2.750 V, ADC ~ 3412
R_LDR  5000 ohm: V_PA0 2.200 V, ADC ~ 2730
R_LDR 10000 ohm: V_PA0 1.650 V, ADC ~ 2048
R_LDR 20000 ohm: V_PA0 1.100 V, ADC ~ 1365
R_LDR 50000 ohm: V_PA0 0.550 V, ADC ~  682
```

```text
f_PWM = 1000 Hz
duty 0% -> CCR1 ~ 0
duty 20% -> CCR1 ~ 200
duty 80% -> CCR1 ~ 800
duty 100% -> CCR1 ~ 1000
```

```text
120 // 120 = 60 ohm
```

```text
Can.RxPin          PB8
Can.TxPin          PB9
BodyAdc.Input      PA0
BodyPwm.Output     PA6
ClusterModeButton  PB0
ClusterDutyButton  PB1
ClusterUart.TxPin  PA9
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Trời tối thì điện áp PA0 tăng. → **Thực tế:** với LDR phía 3V3, tối làm R_LDR tăng nên V_PA0 giảm.
- **Hiểu sai:** ADC bằng 0 chắc chắn là đứt dây. → **Thực tế:** chỉ nằm ngoài vùng tin cậy; phải đo mạch mới kết luận.
- **Hiểu sai:** Đo được 60 Ω giữa CAN_H và CAN_L là CAN đã chạy. → **Thực tế:** chỉ cho thấy termination hợp lý; phải thấy frame ở FIFO receiver.
- **Hiểu sai:** GND chung nghĩa là nối chung cả 3V3. → **Thực tế:** không nối trực tiếp hai đầu ra 3V3 từ regulator độc lập.
- **Hiểu sai:** Lấy PCLK1 = 36 MHz tính PWM. → **Thực tế:** clock timer APB1 có thể gấp đôi PCLK1.

## Tự kiểm tra

1. **R_LDR = 10 kΩ thì ADC trả gần bao nhiêu?** Đáp án: gần 2048 (V_PA0 khoảng 1,65 V).
2. **PSC 71, ARR 999, clock 72 MHz cho PWM tần số nào?** Đáp án: tần số 1 kHz.
3. **PB9 nối vào chân nào của SN65HVD230?** Đáp án: chân 1 (D), hướng MCU → transceiver.
4. **Vì sao RS ở standby làm hai ECU không liên lạc dù loopback vẫn qua?** Đáp án: loopback không dùng bus vật lý, còn driver transceiver đang tắt.

## Tóm tắt

- LDR phía trên, tối thì ADC giảm.
- PWM 1 kHz từ PSC 71, ARR 999.
- Đo điện trước, debug CAN sau.

## Đọc tiếp

Chương 04 – Thiết kế giao tiếp CAN giữa hai ECU

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
