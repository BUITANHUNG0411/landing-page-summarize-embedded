---
status: ai-draft
---
# Chương 08 – Từ một board hoạt động đến hệ thống hoàn chỉnh

> Bạn sẽ học: vì sao triển khai từng ranh giới, quan sát ECU A và ECU B khi chưa bật CAN, codec trước CAN, loopback, RX interrupt, CAN normal, ghép ứng dụng, lịch gửi và thử lỗi · Cần biết trước: Chương 07 · Đầu vào → Công cụ → Đầu ra: starter kit → make ECU=body/cluster, shell → lỗi #error có chủ ý, bảng debounce, clock ADC

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi hai ECU có ADC, DMA, PWM, CAN, queue, UART, debounce và state machine, một chương trình không chạy có thể do rất nhiều nguyên nhân. Chứng minh từng ranh giới trước khi ghép giúp loại bỏ từng nhóm nguyên nhân.

## Khái niệm cần nắm

- Không sửa code để build: `#error` trong hai `main.c` là chủ ý của course, starter kit chưa phải firmware lời giải. Khi đã tự viết đủ phần của một board, người học mới xử lý `#error` của đúng firmware đó.
- Makefile có hai target `ECU=body` và `ECU=cluster`, output `output/body/Og/` và `output/cluster/Og/`.
- **ECU A chưa CAN**: ADC đổi theo ánh sáng, compare TIM3 đổi theo duty thử, khởi động ở fallback. ADC luôn 0 → kiểm PA0, GPIO analog, ADC clock, DMA trước CAN.
- **ECU B chưa CAN**: debounce 30 ms; `ClusterButtonStateType` có `Raw`, `Stable`, `LastChangeMs`. Chỉ cạnh Stable thả → nhấn mới đổi mode/duty và tăng `CommandSequence`; giữ nút không auto-repeat.
- **Clock và tick**: đọc `RCC_GetClocksFreq()`; PCLK1 36 MHz cho CAN 500 kbit/s; `SysTick_Config(SystemCoreClock / HardwareConfig.SysTickHz)`. Tick chạy 10 ms mà hiểu 1 ms thì timeout sai mười lần dù build thành công.
- **TIM3/PWM**: PA6 AF_PP, PSC 71, ARR 999, `TIM_SetCompare1`; bắt đầu ở compare fallback 0%. GDB chỉ chứng minh thanh ghi đổi.
- **ADC1 + DMA1 Channel 1**: PA0 `GPIO_Mode_AIN`, `ADC_Channel_0`, `ADC_SampleTime_239Cycles5`; ADC clock ví dụ PCLK2/6; calibration giới hạn `AdcCalibrationMaxSpins`. Chỉ đánh dấu mẫu mới khi conversion/DMA hoàn tất.
- **Nút, UART ECU B**: PB0/PB1 `GPIO_Mode_IPU`, mức 0 là pressed. USART1 PA9 TX, PA10 RX, 115200 8N1; chờ TXE có giới hạn.
- **Codec trước CAN**: mỗi trường hợp có input, expected, actual, giải thích; lỗi thì output giữ nguyên.
- **CAN1 loopback**: clock AFIO, GPIOB, CAN1; PB9 AF_PP, PB8 pull-up; `GPIO_Remap1_CAN1`; `CAN_Init` SJW 1, BS1 9, BS2 2, Prescaler 6, `CAN_Mode_LoopBack`; filter bank 0; `CAN_TxStatus_NoMailBox` không phải thành công. Loopback FAIL → kiểm clock, mode, filter, mailbox, không thay transceiver.
- **RX interrupt**: chuẩn bị buffer, head/tail, counter trước khi bật NVIC; `CAN_IT_FMP0`; tối đa 8 frame mỗi lượt.
- **CAN normal**: cả hai node `CAN_Mode_Normal`, hai transceiver, H/L, GND, hai termination, RS cho phép truyền. Thử B → A rồi A → B; xem FIFO receiver, không chỉ TXOK.
- **Ghép ứng dụng**: B gửi `02 01 50 2A 19`, A ghi PWM 80% rồi gửi `02 00 50 B0 04 2A 19 35`.
- **Lịch gửi**: STATUS 20 ms, COMMAND 50 ms, HEARTBEAT 100 ms theo `elapsed = (uint32_t)(NowMs - LastSendMs)`, không `delay_ms`.

| Mốc | Nếu chưa đúng | Khu vực cần kiểm |
|---|---|---|
| Tick/clock | Timeout sai | SystemCoreClock, SysTick, RCC |
| PA0/DMA | ADC không đổi | Mạch LDR, PA0, ADC, DMA |
| TIM3 CCR1 / PA6 | LED không có PWM | Clock TIM3, GPIO AF, TIM_SetCompare1 |
| Nút PB0/PB1 | Không tạo seq mới | Pull-up, active-low, debounce |
| CAN loopback | Không thấy frame | Bit timing, filter, mailbox, mode |
| CAN normal | Chỉ loopback chạy | Nguồn transceiver, RS, H/L, GND, termination |
| RX queue | FIFO có frame, main không thấy | ISR, head/tail, overflow |
| Decoder | Có frame, controller không nhận | ID/IDE/RTR, DLC, version, epoch |
| Controller | Mode đúng nhưng fallback | Age, sensor, peer state, flags |
| Application ACK | B vẫn STALE | ConfirmPwmApplied, seq/epoch |

## Thực hành từng bước

### Bước 1 – Build hai firmware: dừng ở #error có chủ ý

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for e in body cluster; do echo "== make ECU=$e"; make ECU=$e 2>&1 | grep -E "error: #error|\*\*\*"; echo "exit ${PIPESTATUS[0]}"; done
```

**Kết quả mong đợi:** cả hai dừng ở #error, exit 2. Không sửa code để build.

### Bước 2 – Bảng debounce 30 ms với tiếp điểm dội

```bash
raw=0; stable=0; last=0; for e in "0 0" "5 1" "8 0" "12 1" "41 1" "42 1" "50 1"; do set -- $e; t=$1; r=$2; [ $r -ne $raw ] && { raw=$r; last=$t; }; edge=""; if [ $raw -ne $stable ] && [ $(( t - last )) -ge 30 ]; then stable=$raw; edge=" <- mot canh nhan"; fi; echo "t = $t ms: raw $raw, stable $stable$edge"; done
```

**Kết quả mong đợi:** cạnh nhấn duy nhất ở 42 ms.

### Bước 3 – Clock ADC ví dụ PCLK2 / 6

```bash
echo "PCLK2 72 MHz / 6 = $(( 72 / 6 )) MHz"
```

## Cần mạch – tạm bỏ qua

- Cần hai Blue Pill, hai transceiver 3,3 V, dây CAN_H/CAN_L/GND, ST-Link, linh kiện Chương 3, **và firmware do người học tự hoàn thiện** (starter kit dừng ở `#error`).
- Clock/tick: đọc `RCC_GetClocksFreq()`, cho MCU chạy một khoảng đo được rồi dừng đọc tick. Kết quả mong đợi (course): PCLK1 36 MHz; tick 1 ms.
- TIM3/PWM: Kết quả mong đợi (course): PSC 71, ARR 999, CCR1 gần 800 với duty 80% ở PWM mode 1; LED ở duty 0% khi fallback.
- ADC/DMA: ghi ít nhất ba tình huống sáng; ADC đổi đúng chiều mạch chia áp.
- ECU B: Kết quả mong đợi (course): nhấn MODE liên tiếp đổi OFF → ON → AUTO → OFF; giữ nút không auto-repeat; UART log có requested mode/duty/sequence, applied = UNKNOWN trước khi nối ECU A.
- CAN loopback từng board, rồi CAN normal B → A và A → B, rồi ghép ứng dụng và các phép thử lỗi (mất command, mất heartbeat, sensor stale, đổi Epoch B).
- Chưa chạy trên board.

## Ví dụ output thật

```text
== make ECU=body
body_ecu/main.c:47:2: error: #error "Bài 24: hoàn thiện firmware ECU A và các API TODO trước khi build"
make: *** [Makefile:64: output/body/Og/body_ecu/main.o] Error 1
exit 2
== make ECU=cluster
cluster_ecu/main.c:35:2: error: #error "Bài 24: hoàn thiện firmware ECU B và các API TODO trước khi build"
make: *** [Makefile:64: output/cluster/Og/cluster_ecu/main.o] Error 1
exit 2
```

```text
t = 0 ms: raw 0, stable 0
t = 5 ms: raw 1, stable 0
t = 8 ms: raw 0, stable 0
t = 12 ms: raw 1, stable 0
t = 41 ms: raw 1, stable 0
t = 42 ms: raw 1, stable 1 <- mot canh nhan
t = 50 ms: raw 1, stable 1
```

```text
PCLK2 72 MHz / 6 = 12 MHz
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bỏ `#error` đi là build được firmware. → **Thực tế:** `#error` ngăn nhầm starter kit với firmware hoàn chỉnh; phải tự viết các API TODO trước.
- **Hiểu sai:** Loopback PASS là CAN_H/CAN_L truyền được. → **Thực tế:** loopback không dùng bus vật lý.
- **Hiểu sai:** Nạp firmware thành công là transceiver đã đấu đúng. → **Thực tế:** dây SWD, USB không phải dây CAN.
- **Hiểu sai:** Dùng `delay_ms(100)` để lập lịch gửi. → **Thực tế:** delay chặn ADC, PWM, CAN, UART; dùng hiệu thời gian unsigned.
- **Hiểu sai:** CCR1 bằng 800 là đèn thật sáng 80%. → **Thực tế:** chỉ chứng minh thanh ghi đã đổi.

## Tự kiểm tra

1. **Vì sao make ECU=body dừng ở body_ecu/main.c dòng 47?** Đáp án: vì course đặt #error chủ ý để starter kit không bị nhầm là lời giải.
2. **Với dội 5, 8, 12 ms, cạnh nhấn hợp lệ xuất hiện lúc nào?** Đáp án: lúc 42 ms, khi raw đã ổn định đủ 30 ms từ 12 ms.
3. **Loopback FAIL thì kiểm gì trước?** Đáp án: clock, mode CAN, filter, mailbox và FIFO; không thay transceiver.
4. **Trước khi bật NVIC cho CAN RX cần chuẩn bị gì?** Đáp án: buffer tĩnh, head/tail hợp lệ, counter overflow đã reset và State đã Init.

## Tóm tắt

- Chứng minh từng ranh giới trước khi ghép.
- Starter kit cố ý không build.
- Loopback, normal, ứng dụng là ba phạm vi khác nhau.

## Đọc tiếp

Chương 09 – Gỡ lỗi và kiểm chứng kết quả

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
