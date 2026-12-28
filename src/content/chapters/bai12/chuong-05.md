---
status: ai-draft
---
# Chương 05 – Đi từ source C đến thanh ghi: vì sao UART thật sự chạy?

> Bạn sẽ học: luồng khởi động từ ứng dụng, đọc TIMxCLK từ RCC, chọn PSC và ARR, Init TX và RX tới GPIO, AFIO, EXTI, TIM, và bảng địa chỉ MMIO để đọc bằng GDB · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: ELF ECU A/B → nm, objdump, shell → vector TIM2, TIM3, EXTI15_10, địa chỉ thanh ghi

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hiểu C thôi chưa đủ: phải thấy API SPL ghi thanh ghi nào và vector nào trỏ tới ISR, thì mới biết đọc gì bằng GDB khi UART không chạy.

## Khái niệm cần nắm

- **Luồng A**: mỗi file example sở hữu `static const Uart_ConfigType UartConfig`. A: TX PA9/TIM2. B: RX PA10/EXTI15_10/TIM3, callback `EcuB_OnRxData`. Cùng một thư viện.
- `EcuA_AcceptedFrames` không phải số frame đã phát xong; `UartCompletedFrames` mới tăng sau STOP.
- **Luồng B**: `Uart_GetTimerClock()` đọc `RCC_GetClocksFreq()` và `RCC->CFGR` (0x40021004). PPRE1 mã 0xx là /1; chỉ 1xx mới làm TIMCLK = 2 × PCLK1.
- **Luồng C**: `Uart_CalculateTiming()` thử prescaler gần tối thiểu, làm tròn ARR, từ chối khi sai số vượt giới hạn. `Prescaler = Divider − 1`, `AutoReload = ArrCount − 1`. `ErrorPpm` là sai số chia clock, không đo jitter.
- **Luồng D**: Init kiểm tra trước, gán con trỏ và cấu hình phần cứng sau. `TIMING_UNSUPPORTED` là lỗi cấu hình timing. Driver single instance.
- **Luồng E** (TX): clock GPIO/TIM2 → latch HIGH trước khi output → push-pull → PSC/ARR → update IRQ, NVIC. Không phát START trong Init.
- **Luồng F** (RX): pull-up, AFIO, EXTI falling, TIM3.
- **Luồng G–K**: SendData kéo START trong vùng găng; TIM2 ISR xử lý tick; EXTI chỉ nhận cạnh xuống rồi bật TIM3; TIM3 ISR xác thực START, đọc DATA, PARITY, STOP/GUARD; FIFO producer ISR, consumer main.
- **Luồng L**: RX phải có preemption thật cao hơn TX khi bật cả hai. PRIMASK chặn ngắt quá lâu thì GPIO có jitter dù PSC/ARR đúng.
- Bằng chứng: host kiểm state machine và drift mô phỏng ±2 %; chưa có DWT, logic analyzer hay hai STM32 RX silicon trong bản phát hành.

| Ý nghĩa | Cách tính | Địa chỉ |
|---|---|---|
| TIM2 PSC | TIM2_BASE + 0x28 | 0x40000028 |
| TIM2 ARR | TIM2_BASE + 0x2C | 0x4000002C |
| TIM2 CNT | TIM2_BASE + 0x24 | 0x40000024 |
| TIM3 PSC | TIM3_BASE + 0x28 | 0x40000428 |
| TIM3 ARR | TIM3_BASE + 0x2C | 0x4000042C |
| GPIOA ODR | GPIOA_BASE + 0x0C | 0x4001080C |
| GPIOA IDR | GPIOA_BASE + 0x08 | 0x40010808 |
| EXTI PR | EXTI_BASE + 0x14 | 0x40010414 |
| RCC CFGR | RCC_BASE + 0x04 | 0x40021004 |

- TX PA9: `(ODR >> 9) & 1`; RX PA10: `(IDR >> 10) & 1`. Là snapshot khi halt, không phải waveform.
- GDB mở ELF chưa nối MCU: `x/wx 0x40000028` báo `Cannot access memory` (khác `No symbol "TIM2"`).

## Thực hành từng bước

### Bước 1 – Địa chỉ MMIO từ base và offset

```bash
for r in "TIM2_PSC 0x40000000 0x28" "TIM2_ARR 0x40000000 0x2C" "TIM2_CNT 0x40000000 0x24" "TIM3_PSC 0x40000400 0x28" "TIM3_ARR 0x40000400 0x2C" "GPIOA_ODR 0x40010800 0x0C" "GPIOA_IDR 0x40010800 0x08" "EXTI_PR 0x40010400 0x14" "RCC_CFGR 0x40021000 0x04"; do set -- $r; printf "%-10s 0x%08X\n" $1 $(( $2 + $3 )); done
```

### Bước 2 – Vector TIM2 (IRQ 28), TIM3 (29), EXTI15_10 (40)

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
make dual-build >/dev/null 2>&1; for n in ecuA ecuB; do E=output/gnu/Og_$n/firmware.elf; echo "== $n"; arm-none-eabi-nm $E | grep -E "TIM[23]_IRQHandler|EXTI15_10_IRQHandler"; for irq in 28 29 40; do printf "IRQ %d @0x%08X: " $irq $((0x08000040+irq*4)); arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000040+irq*4)) --stop-address=$((0x08000044+irq*4)) $E | tail -1 | awk "{ print \$2 }"; done; done
```

**Kết quả mong đợi:** mỗi entry = địa chỉ handler + 1 (byte little-endian).

### Bước 3 – Bit chân TX, RX trong ODR, IDR

```bash
odr=$(( 1 << 9 )); idr=0; echo "ODR = 0x$(printf %04X $odr): PA9 = $(( (odr >> 9) & 1 ))"; echo "IDR = 0x$(printf %04X $idr): PA10 = $(( (idr >> 10) & 1 )) (LOW, vi du dang o START)"
```

**Kết quả mong đợi:** giá trị ODR, IDR tự dựng để luyện cách tách bit.

## Ví dụ output thật

```text
TIM2_PSC   0x40000028
TIM2_ARR   0x4000002C
TIM2_CNT   0x40000024
TIM3_PSC   0x40000428
TIM3_ARR   0x4000042C
GPIOA_ODR  0x4001080C
GPIOA_IDR  0x40010808
EXTI_PR    0x40010414
RCC_CFGR   0x40021004
```

```text
== ecuA
08000aa4 T EXTI15_10_IRQHandler
08000a6c T TIM2_IRQHandler
08000af4 T TIM3_IRQHandler
IRQ 28 @0x080000B0: 6d0a0008
IRQ 29 @0x080000B4: f50a0008
IRQ 40 @0x080000E0: a50a0008
== ecuB
08000ab8 T EXTI15_10_IRQHandler
08000a80 T TIM2_IRQHandler
08000b08 T TIM3_IRQHandler
IRQ 28 @0x080000B0: 810a0008
IRQ 29 @0x080000B4: 090b0008
IRQ 40 @0x080000E0: b90a0008
```

```text
ODR = 0x0200: PA9 = 1
IDR = 0x0000: PA10 = 0 (LOW, vi du dang o START)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** `EcuA_AcceptedFrames` là số frame đã phát xong. → **Thực tế:** chỉ là số lần SendData trả OK; `UartCompletedFrames` mới tăng sau STOP.
- **Hiểu sai:** PPRE1 khác 0 là TIMCLK gấp đôi. → **Thực tế:** mọi mã 0xx đều là /1; chỉ 1xx mới gấp đôi.
- **Hiểu sai:** ErrorPpm đo jitter chân TX. → **Thực tế:** chỉ là sai số chia clock.
- **Hiểu sai:** `Cannot access memory` khi đọc 0x40000028 là lỗi symbol. → **Thực tế:** ELF chưa nối MCU không chứa vùng ngoại vi.

## Tự kiểm tra

1. **TIM3 ARR nằm ở địa chỉ nào?** Đáp án: ở 0x4000042C (TIM3_BASE + 0x2C).
2. **Muốn biết PA10 đang HIGH hay LOW thì tách bit nào?** Đáp án: (IDR >> 10) & 1 tại 0x40010808.
3. **Init TX có phát START không?** Đáp án: Không; chỉ đặt HIGH idle, cấu hình TIM2 và NVIC.
4. **Vì sao TIM2 vector của ECU B vẫn có handler dù B không dùng TX?** Đáp án: vì thư viện chung được link vào cả hai firmware; driver chỉ không chiếm TIM2 khi TX tắt.

## Tóm tắt

- API SPL cuối cùng ghi thanh ghi.
- Vector trỏ tới ISR + 1.
- Đọc MMIO chỉ được khi nối MCU.

## Đọc tiếp

Chương 06 – Hai STM32 giao tiếp và GDB đúng cách

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
