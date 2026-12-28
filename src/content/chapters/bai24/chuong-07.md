---
status: ai-draft
---
# Chương 07 – Kiến trúc phần mềm, Config và hợp đồng API

> Bạn sẽ học: chia module theo trách nhiệm, cây mã nguồn, Config khác runtime state, public API là hợp đồng, ISR tối thiểu, vòng lặp chính hai ECU · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: starter kit → find, grep, make từng module, size → cây tệp, danh sách API, kích thước object

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đặt mọi thứ vào một `main.c` làm vòng lặp dài khó kiểm; chia quá nhiều lớp cũng không giúp. Kiến trúc chỉ tách những trách nhiệm có bản chất khác: ngoại vi, giao thức, thuật toán, cấu hình, trạng thái runtime.

## Khái niệm cần nắm

- Hai `main.c` độc lập: khởi tạo SPL, interrupt, lấy frame từ queue, gọi codec, điều phối thời gian. `CanProtocol.c` chỉ đóng gói/giải mã byte. `BodyControl.c` quyết định state, hysteresis, lỗi, duty nhưng không ghi timer. `ClusterControl.c` xử lý nút, yêu cầu, xác nhận status.
- `SystemTypes.h` giữ kiểu dùng chung; thông số ở `HardwareConfig`, `NetworkConfig`, `BodyConfig`, `ClusterConfig`.
- Mỗi module có `.h` (hợp đồng) và `.c` (hiện thực). Starter kit: header có hợp đồng API, Config tham chiếu; các `.c` nghiệp vụ còn để người học viết; hai `main.c` có `#error` chủ ý.

| Nhóm dữ liệu | Ví dụ | Vị trí |
|---|---|---|
| Phần cứng | PA0, PB8/PB9, PWM prescaler, UART baud | HardwareConfig |
| Giao tiếp | CAN ID, DLC, bit timing, chu kỳ, timeout | NetworkConfig |
| Chính sách đèn | Ngưỡng AUTO, MaxOnDuty, fallback | BodyConfig |
| Chính sách nút/UI | Debounce 30 ms, duty step 20% | ClusterConfig |
| Quy ước payload | Enum OFF/ON/AUTO, version 2 | SystemTypes/ICD |
| Runtime | LastHeartbeatMs, PeerEpoch, CommandSequence, CalculatedDuty | BodyControlStateType, ClusterControlStateType |

- Config là đối tượng `const` định nghĩa một nơi, `extern` ở header; không lưu địa chỉ Config tạm trên stack. Bốn hàm `*_Validate` kiểm logic trước khi ghi ngoại vi.
- `BodyControl_OnCommand()` nhận `LampCommandType` **đã giải mã**; từ chối thì giữ nguyên command và timestamp cũ. `OnHeartbeat()` kiểm Epoch/counter. `OnAdcSample()` ghi mẫu; `Step()` đánh giá; `ConfirmPwmApplied()` sau khi ghi TIM3.
- ECU B: `ClusterControl_OnButtons()`, `OnHeartbeat()`, `OnStatus()`, `Step()`; không biết PB0/PB1 hay baud UART.
- Đọc API: dữ liệu vào, ai sở hữu bộ nhớ, có gọi từ ISR được không, điều kiện trước, kết quả được thay đổi, thất bại có giữ output không.
- ISR CAN RX lấy tối đa `RxIsrBudget = 8` frame vào queue tĩnh 16 slot rồi thoát. ISR là producer, main là consumer. `volatile` **không** làm thao tác phức hợp thành atomic. Ring chỉ head/tail thường dùng được 15 slot; muốn đủ 16 cần count hoặc cờ.
- `SysTick_Handler` chỉ tăng tick 1 ms. `BodyControl_Step`, `ClusterControl_Step`, decoder gọi từ main.
- ECU A: timebase 1 ms → kiểm Config → PWM fallback → GPIO/ADC/DMA/TIM3 → queue, state → rồi mới bật CAN RX interrupt. ECU B cũng chuẩn bị state, queue trước khi bật nhận CAN; hiển thị luôn tách requested và applied.

## Thực hành từng bước

### Bước 1 – Cây mã nguồn (bỏ qua platform)

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
find . -path ./platform -prune -o -path ./output -prune -o -type f -print | sed "s#^\./##" | sort | paste -d" " - - -
```

### Bước 2 – Public API trong các header

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
grep -ohE "^[A-Za-z_]+ +[A-Z][A-Za-z]+_[A-Za-z]+\(" protocol/CanProtocol.h body_ecu/BodyControl.h cluster_ecu/ClusterControl.h config/*.h | sed "s/^[A-Za-z_]* *//; s/($//" | paste -d" " - - - -
```

**Kết quả mong đợi:** 8 hàm codec, 7 BodyControl, 5 ClusterControl, 2 Validate.

### Bước 3 – Biên dịch riêng từng module (không gồm main.c)

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for m in protocol/CanProtocol.c config/NetworkConfig.c config/HardwareConfig.c body_ecu/BodyConfig.c body_ecu/BodyControl.c cluster_ecu/ClusterConfig.c cluster_ecu/ClusterControl.c; do e=body; case $m in cluster*) e=cluster;; esac; make ECU=$e output/$e/Og/${m%.c}.o >/dev/null 2>&1; echo "$m: exit $?"; done; arm-none-eabi-size output/*/Og/{protocol,config,body_ecu,cluster_ecu}/*.o 2>/dev/null | awk "NR > 1 && !seen[\$6]++ { printf \"%-48s text %4s\n\", \$6, \$1 }"
```

**Kết quả mong đợi:** mọi module exit 0; CanProtocol, BodyControl, ClusterControl có text 0 vì còn chưa hiện thực.

## Ví dụ output thật

```text
body_ecu/BodyConfig.c body_ecu/BodyConfig.h body_ecu/BodyControl.c
body_ecu/BodyControl.h body_ecu/main.c cluster_ecu/ClusterConfig.c
cluster_ecu/ClusterConfig.h cluster_ecu/ClusterControl.c cluster_ecu/ClusterControl.h
cluster_ecu/main.c config/HardwareConfig.c config/HardwareConfig.h
config/NetworkConfig.c config/NetworkConfig.h .gitignore
Makefile protocol/CanProtocol.c protocol/CanProtocol.h
protocol/SystemTypes.h spec/control_decisions.csv spec/icd.csv
spec/requirements.csv spec/state_transitions.csv spec/tests.csv
spec/traceability.csv tools/debug.gdb
```

```text
CanProtocol_EncodeCommand CanProtocol_DecodeCommand CanProtocol_EncodeStatus CanProtocol_DecodeStatus
CanProtocol_EncodeHeartbeat CanProtocol_DecodeHeartbeat CanProtocol_EncodeFault CanProtocol_DecodeFault
BodyControl_Init BodyControl_OnHeartbeat BodyControl_OnCommand BodyControl_OnAdcSample
BodyControl_Step BodyControl_ConfirmPwmApplied BodyControl_GetStatus ClusterControl_Init
ClusterControl_OnButtons ClusterControl_OnHeartbeat ClusterControl_OnStatus ClusterControl_Step
HardwareConfig_Validate NetworkConfig_Validate
```

```text
protocol/CanProtocol.c: exit 0
config/NetworkConfig.c: exit 0
config/HardwareConfig.c: exit 0
body_ecu/BodyConfig.c: exit 0
body_ecu/BodyControl.c: exit 0
cluster_ecu/ClusterConfig.c: exit 0
cluster_ecu/ClusterControl.c: exit 0
output/body/Og/protocol/CanProtocol.o            text    0
output/body/Og/config/HardwareConfig.o           text  208
output/body/Og/config/NetworkConfig.o            text   60
output/body/Og/body_ecu/BodyConfig.o             text   16
output/body/Og/body_ecu/BodyControl.o            text    0
output/cluster/Og/cluster_ecu/ClusterConfig.o    text    6
output/cluster/Og/cluster_ecu/ClusterControl.o   text    0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đặt mọi biến, kể cả biến chạy, vào struct "Config". → **Thực tế:** Config là tham số thiết kế; runtime nằm trong StateType.
- **Hiểu sai:** `volatile` làm queue an toàn giữa ISR và main. → **Thực tế:** volatile không làm thao tác phức hợp thành atomic.
- **Hiểu sai:** Gọi decoder và controller trong CAN RX ISR cho nhanh. → **Thực tế:** ISR dài khó đoán, dễ lỡ frame; chỉ enqueue có giới hạn.
- **Hiểu sai:** Module biên dịch được nghĩa là đã hiện thực. → **Thực tế:** CanProtocol.o, BodyControl.o, ClusterControl.o có text 0 byte vì phần thân API còn trống.

## Tự kiểm tra

1. **BodyControl_OnCommand nhận frame CAN thô hay command đã giải mã?** Đáp án: nhận LampCommandType đã được giải mã.
2. **Debounce 30 ms thuộc Config nào?** Đáp án: ClusterConfig (ButtonDebounceMs).
3. **Ring 16 slot chỉ dùng head/tail chứa được bao nhiêu frame?** Đáp án: thường 15 frame; cần count hoặc cờ để dùng đủ 16.
4. **Vì sao bật CAN RX interrupt sau khi chuẩn bị queue và state?** Đáp án: để ISR không ghi vào queue hay state chưa khởi tạo.

## Tóm tắt

- Tách theo trách nhiệm.
- Config const, runtime trong State.
- ISR ngắn, main xử lý nghiệp vụ.

## Đọc tiếp

Chương 08 – Từ một board hoạt động đến hệ thống hoàn chỉnh

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
