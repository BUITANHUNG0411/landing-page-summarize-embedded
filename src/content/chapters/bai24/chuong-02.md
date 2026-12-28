---
status: ai-draft
---
# Chương 02 – Phân tích yêu cầu và những tình huống vận hành

> Bạn sẽ học: viết yêu cầu đo được, các tình huống bình thường và khó, các thông số thời gian trong Config và liên kết yêu cầu với kiểm chứng · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: spec/*.csv, các Config đã biên dịch → cut, grep, gdb-multiarch → số yêu cầu theo mức, chuỗi truy vết SYS-F-011, giá trị Config

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

"Hệ thống phải ổn định" không cho biết cần viết gì, đo bằng gì, khi nào kết luận đạt. Yêu cầu phải nêu điều kiện, kích thích, kết quả quan sát và thời hạn.

## Khái niệm cần nắm

- Ví dụ thử được: "khi ECU A không nhận command hợp lệ quá 150 ms, duty PWM phải về giá trị dự phòng". Heartbeat còn mới không thay được command còn mới.
- `spec/requirements.csv` có 47 mục, ba mức: `STK` (nhu cầu), `SYS` (cấp hai ECU), `SWR` (trách nhiệm một phần mềm, cột Level ghi `SWE`). ID là địa chỉ truy vết, không phải thứ tự làm.

| Mức đặc tả | Nội dung |
|---|---|
| Nhu cầu | Đầu ra không duy trì lệnh không còn đáng tin |
| SYS-F-011 | Command hoặc sensor hết hiệu lực → PWM về fallback |
| SWR-CTL-003 | BodyControl tính fallback; main ECU A ghi duty vào TIM3 |
| TC-SYS-011 | Gây command stale hoặc sensor invalid/stale, xem duty và cờ status |

- Test chỉ kiểm CAN ACK không chứng minh yêu cầu này: ACK thuộc đường truyền, yêu cầu nói về kết quả điều khiển.

| Tình huống | Hành vi mong muốn |
|---|---|
| B chọn OFF | PWM 0% |
| B chọn ON 100% | Duty bị giới hạn MaxOnDutyPercent = 80 |
| B chọn AUTO | Duty theo LDR và hysteresis |
| Mất command nhưng heartbeat còn | Quá 150 ms thì fallback |
| Sensor vượt vùng tin cậy | Fallback và SENSOR_FAULT |
| A reset khi B còn chạy | B không tin status phiên trước |
| B reset khi A còn chạy | A từ chối command phiên cũ |
| Mất ACK hoặc bus-off | Có chẩn đoán transport, không chờ vô hạn |

- Hiển thị ECU B: UART 115200 8N1 hoặc GDB; OLED không bắt buộc.
- Thông số: CAN 500.000 bit/s; COMMAND 50 ms, STATUS 20 ms, HEARTBEAT 100 ms; timeout COMMAND/STATUS 150 ms, HEARTBEAT 350 ms; ADC 20 ms, timeout sensor 100 ms; debounce 30 ms; fallback 0%.
- 150 ms = ba chu kỳ command danh định: mất một frame thì frame sau thường vẫn tới kịp. Đây là **yêu cầu thiết kế**, chưa phải kết quả đo.
- V-Model: `requirements.csv` giữ yêu cầu, `traceability.csv` nối yêu cầu với module, `tests.csv` mô tả kiểm chứng. Không tự nhận chứng nhận Automotive SPICE hay ISO 26262.

## Thực hành từng bước

### Bước 1 – Số yêu cầu theo mức và số test

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
echo "requirements: $(( $(wc -l < spec/requirements.csv) - 1 ))"; cut -d, -f2 spec/requirements.csv | sed 1d | sort | uniq -c; echo "tests: $(( $(wc -l < spec/tests.csv) - 1 )), NOT_RUN: $(grep -c NOT_RUN spec/tests.csv)"
```

**Kết quả mong đợi:** 47 yêu cầu (6 STK, 18 SYS, 23 SWE); 48 test, tất cả NOT_RUN.

### Bước 2 – Chuỗi truy vết của SYS-F-011

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
grep -h "SYS-F-011" spec/requirements.csv spec/traceability.csv spec/tests.csv | cut -d, -f1-3
```

### Bước 3 – Chu kỳ và timeout trong ICD

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
cut -d, -f1,5,6 spec/icd.csv | column -t -s,
```

### Bước 4 – Thông số trong BodyConfig và ClusterConfig

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for m in protocol/CanProtocol.c config/NetworkConfig.c config/HardwareConfig.c body_ecu/BodyConfig.c body_ecu/BodyControl.c cluster_ecu/ClusterConfig.c cluster_ecu/ClusterControl.c; do e=body; case $m in cluster*) e=cluster;; esac; make ECU=$e output/$e/Og/${m%.c}.o >/dev/null 2>&1; true; done >/dev/null; gdb-multiarch -q -nx -batch -ex "print BodyConfig" output/body/Og/body_ecu/BodyConfig.o; gdb-multiarch -q -nx -batch -ex "print ClusterConfig" output/cluster/Og/cluster_ecu/ClusterConfig.o
```

**Kết quả mong đợi:** MaxOnDutyPercent 80, FallbackDutyPercent 0, SensorTimeoutMs 100, ButtonDebounceMs 30.

## Ví dụ output thật

```text
requirements: 47
      6 STK
     23 SWE
     18 SYS
tests: 48, NOT_RUN: 48
```

```text
SYS-F-011,SYS,STK-004
SWR-CTL-003,SWE,SYS-F-011
SYS-F-011,STK-004,project/body_ecu/BodyControl.h;project/body_ecu/main.c
SWR-CTL-003,SYS-F-011,project/body_ecu/BodyControl.h;project/body_ecu/main.c
TC-SYS-011,SYSTEM,SYS-F-011
```

```text
Message            PeriodMs  TimeoutMs
FAULT              0         0
BODY_STATUS        20        150
CLUSTER_COMMAND    50        150
BODY_HEARTBEAT     100       350
CLUSTER_HEARTBEAT  100       350
```

```text
$1 = {SensorMinRaw = 32, SensorMaxRaw = 4063, AutoOnThresholdRaw = 1400, AutoOffThresholdRaw = 2300, MaxOnDutyPercent = 80 'P', AutoDutyPercent = 70 'F', FallbackDutyPercent = 0 '\000', AdcSamplePeriodMs = 20, SensorTimeoutMs = 100}
$1 = {ButtonDebounceMs = 30, DisplayPeriodMs = 200, InitialRequestedDutyPercent = 80 'P', DutyStepPercent = 20 '\024'}
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Heartbeat còn tới thì command vẫn còn hiệu lực. → **Thực tế:** heartbeat có thể mới dù command đã quá hạn; hai loại dữ liệu không thay nhau.
- **Hiểu sai:** Test CAN ACK chứng minh SYS-F-011. → **Thực tế:** ACK thuộc đường truyền, SYS-F-011 nói về kết quả điều khiển.
- **Hiểu sai:** 150 ms là hằng số thần kỳ. → **Thực tế:** là ba chu kỳ command; muốn nhanh hơn phải đổi timeout hoặc chu kỳ và xét tải mạng.
- **Hiểu sai:** Bảng thời gian là kết quả đo. → **Thực tế:** là yêu cầu thiết kế; phải đo bằng timestamp khi đã có firmware.

## Tự kiểm tra

1. **Yêu cầu SYS-F-011 được kiểm bởi test nào?** Đáp án: TC-SYS-011.
2. **Timeout heartbeat là bao lâu?** Đáp án: 350 ms, với chu kỳ phát 100 ms.
3. **Vì sao timeout command chọn 150 ms?** Đáp án: vì bằng ba chu kỳ command 50 ms, chịu được một frame mất.
4. **Có cần OLED để hoàn thành chức năng hai ECU không?** Đáp án: Không; UART 115200 8N1 hoặc GDB là đủ.

## Tóm tắt

- Yêu cầu phải đo được.
- Heartbeat và command là hai điều kiện khác nhau.
- Mỗi yêu cầu có test tương ứng.

## Đọc tiếp

Chương 03 – Thiết kế phần cứng và nguyên lý tín hiệu

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
