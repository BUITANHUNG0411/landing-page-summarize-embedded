---
status: ai-draft
---
# Chương 05 – Thuật toán điều khiển đèn và xử lý cảm biến

> Bạn sẽ học: ai quyết định duty, hysteresis hai ngưỡng, cảm biến hợp lệ khác cảm biến còn mới, tách duty tính và duty đã lập trình, bảng quyết định của ECU A · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: BodyConfig → shell, gdb-multiarch → chuỗi hysteresis, duty bị giới hạn, kết quả kiểm vùng ADC

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

ECU A là nơi quan sát sensor, biết lệnh còn mới hay không và sở hữu timer, nên phải là nơi quyết định duty cuối cùng. Thuật toán phải tránh nhấp nháy và không dùng dữ liệu đã cũ.

## Khái niệm cần nắm

- `BodyConfig`: MaxOnDutyPercent 80, AutoDutyPercent 70, FallbackDutyPercent 0, ngưỡng AUTO 1400/2300, vùng sensor 32/4063.

| Chế độ | Duty ECU A |
|---|---|
| OFF | 0% |
| ON | `min(RequestedDutyPercent, MaxOnDutyPercent)` |
| AUTO | 0% hoặc `AutoDutyPercent = 70%` theo ánh sáng và trạng thái trước |
| Dữ liệu mất hiệu lực | `FallbackDutyPercent = 0%` |

- B gửi ON 100% → A giới hạn 80%; STATUS phản hồi duty thật đã lập trình.
- Một ngưỡng (ví dụ 1800) với chuỗi nhiễu 1797, 1802, 1799, 1804 làm LED nhấp nháy. **Hysteresis**: bật khi ADC ≤ 1400, tắt khi ADC ≥ 2300, giữa hai ngưỡng **giữ quyết định trước**. `AutoLampOn` là một phần state; phải khởi tạo rõ ràng.
- **Plausible** (32–4063) khác **còn mới**: chu kỳ mẫu 20 ms, timeout 100 ms. Sai miền và quá tuổi đều có thể dẫn tới fallback nhưng nguyên nhân khác nhau. `BodySensorStateType` (UNKNOWN/VALID/INVALID) độc lập `BodyCommStateType`.
- Tách ba bước: `BodyControl_Step()` tính `CalculatedDutyPercent` → main dùng SPL ghi compare TIM3 → `BodyControl_ConfirmPwmApplied()` cập nhật `ProgrammedDutyPercent`; `BodyControl_GetStatus()` mới tạo dữ liệu gửi.
- "Applied" = đã lập trình ngoại vi PWM; LED tháo ra STATUS vẫn có thể báo 80%.
- Command stale hoặc sensor invalid/stale → `FallbackDutyPercent` (SYS-F-011). `CONTROL_UNAVAILABLE` là bit trong STATUS; `COMM_LOST` là trạng thái mạng khi cả hai nguồn dữ liệu peer cùng quá hạn.

| Heartbeat B | Command B | Sensor | Mode | CalculatedDuty |
|---|---|---|---|---|
| Mới, cùng Epoch | Mới | Hợp lệ | OFF | 0% |
| Mới | Mới | Hợp lệ | ON, Requested 100% | 80% |
| Mới | Mới | ADC 1300 | AUTO, trước OFF | 70% |
| Mới | Mới | ADC 1800 | AUTO, trước ON | 70% |
| Mới | Mới | ADC 1800 | AUTO, trước OFF | 0% |
| Mới | Stale ≥ 150 ms | Hợp lệ | ON | 0% |
| Stale ≥ 350 ms | Mới | Hợp lệ | ON | 0% |
| Mới | Mới | Ngoài 32–4063 | AUTO | 0% |
| Mới | Mới | Stale ≥ 100 ms | ON/AUTO | 0% |
| Stale | Stale | Không rõ | ON | 0% |

- Bảng là điều kiện cần kiểm chứng, không phải kết quả đo. Bốn mức dữ liệu: Requested (B) → Calculated (BodyControl) → Programmed (sau khi ghi TIM3) → Physical (cần cảm biến dòng hoặc ánh sáng, **không có** trong đồ án).

## Thực hành từng bước

### Bước 1 – Chuỗi hysteresis 2400 → 2000 → 1300 → 1800 → 2350

```bash
on=0; for a in 2400 2000 1300 1800 2350; do if [ $a -le 1400 ]; then on=1; elif [ $a -ge 2300 ]; then on=0; fi; echo "ADC $a -> $([ $on = 1 ] && echo "ON, duty 70%" || echo "OFF, duty 0%")"; done
```

**Kết quả mong đợi:** OFF, OFF, ON, ON, OFF.

### Bước 2 – Duty ON bị giới hạn bởi MaxOnDutyPercent

```bash
for r in 50 80 100; do echo "Requested $r% -> Calculated $(( r < 80 ? r : 80 ))%"; done
```

**Kết quả mong đợi:** 100 % thành 80 %.

### Bước 3 – Vùng ADC tin cậy 32–4063

```bash
for raw in 0 31 32 2048 4063 4064 4095; do [ $raw -ge 32 ] && [ $raw -le 4063 ] && s=plausible || s="ngoai vung -> SENSOR_FAULT, fallback"; echo "raw $raw: $s"; done
```

### Bước 4 – Chính sách trong BodyConfig

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for m in protocol/CanProtocol.c config/NetworkConfig.c config/HardwareConfig.c body_ecu/BodyConfig.c body_ecu/BodyControl.c cluster_ecu/ClusterConfig.c cluster_ecu/ClusterControl.c; do e=body; case $m in cluster*) e=cluster;; esac; make ECU=$e output/$e/Og/${m%.c}.o >/dev/null 2>&1; true; done >/dev/null; gdb-multiarch -q -nx -batch -ex "print BodyConfig" output/body/Og/body_ecu/BodyConfig.o
```

## Ví dụ output thật

```text
ADC 2400 -> OFF, duty 0%
ADC 2000 -> OFF, duty 0%
ADC 1300 -> ON, duty 70%
ADC 1800 -> ON, duty 70%
ADC 2350 -> OFF, duty 0%
```

```text
Requested 50% -> Calculated 50%
Requested 80% -> Calculated 80%
Requested 100% -> Calculated 80%
```

```text
raw 0: ngoai vung -> SENSOR_FAULT, fallback
raw 31: ngoai vung -> SENSOR_FAULT, fallback
raw 32: plausible
raw 2048: plausible
raw 4063: plausible
raw 4064: ngoai vung -> SENSOR_FAULT, fallback
raw 4095: ngoai vung -> SENSOR_FAULT, fallback
```

```text
$1 = {SensorMinRaw = 32, SensorMaxRaw = 4063, AutoOnThresholdRaw = 1400, AutoOffThresholdRaw = 2300, MaxOnDutyPercent = 80 'P', AutoDutyPercent = 70 'F', FallbackDutyPercent = 0 '\000', AdcSamplePeriodMs = 20, SensorTimeoutMs = 100}
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** ADC 1800 luôn dẫn tới bật (hoặc luôn tắt). → **Thực tế:** trong dải giữa, kết quả phụ thuộc trạng thái trước.
- **Hiểu sai:** Mẫu ADC trong 32–4063 là còn tin được. → **Thực tế:** còn phải mới hơn 100 ms.
- **Hiểu sai:** BodyControl_Step vừa tính duty vừa ghi TIM3 cho gọn. → **Thực tế:** tách ra để logic kiểm riêng được và không xác nhận quá sớm.
- **Hiểu sai:** STATUS báo 80% là LED sáng 80%. → **Thực tế:** chỉ là duty đã lập trình; không có phép đo dòng LED.
- **Hiểu sai:** CONTROL_UNAVAILABLE và COMM_LOST là một. → **Thực tế:** một là bit trong STATUS, một là trạng thái mạng.

## Tự kiểm tra

1. **AUTO đang tắt, ADC 1800 thì duty thế nào?** Đáp án: giữ tắt, duty 0%.
2. **ON với Requested 100% cho CalculatedDuty bao nhiêu?** Đáp án: CalculatedDuty = 80%, bị giới hạn MaxOnDutyPercent.
3. **Khi nào gọi BodyControl_ConfirmPwmApplied?** Đáp án: sau khi main đã lập trình compare TIM3.
4. **Heartbeat mới nhưng command stale thì duty ra sao?** Đáp án: về fallback 0% và STATUS có CONTROL_UNAVAILABLE.

## Tóm tắt

- ECU A quyết định duty cuối.
- Hysteresis cần nhớ trạng thái.
- Calculated, Programmed, Physical là ba mức khác nhau.

## Đọc tiếp

Chương 06 – Thời gian, trạng thái mạng và khả năng phục hồi

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
