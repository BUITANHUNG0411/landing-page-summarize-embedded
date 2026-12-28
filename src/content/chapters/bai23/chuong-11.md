---
status: ai-draft
---
# Chương 11 – TIM2 ở main.c: một scheduler, hai nguồn tạo tick

> Bạn sẽ học: tách nguồn tick khỏi scheduler, tính PSC và ARR, và kiểm vector TIM2 trong ELF · Cần biết trước: chương 10 · Đầu vào → Công cụ → Đầu ra: example 05 → shell, objdump → PSC 71, ARR 99, vector 0x08000155

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Scheduler chỉ cần `AdvanceTick()` một lần mỗi tick. Nguồn tick có thể là vòng for trong main hoặc ngắt TIM2. Bạn kiểm phép tính timer và vector ngắt.

## Khái niệm cần nắm

| Kịch bản | Nguồn tick | File |
|---|---|---|
| MANUAL | vòng for trong main | 02_static_schedule, 03_dynamic_minislot |
| TIM2 | Update IRQ | 05_timer_irq |

- `RCC_GetClocksFreq` đọc clock thật. Prescaler APB1 > 1 thì TIM2CLK = 2 × PCLK1. Không mặc định 72 MHz.
- Counter 1 MHz, `APP_MACROTICK_US = 100`:
    - PSC = TIM2CLK / 1.000.000 − 1, ARR = 100 − 1.
    - Giả định 72 MHz: PSC 71, ARR 99, 100 µs mỗi update, 500 tick = 50 ms.
- Thứ tự trong example 05: đọc clock, ghi biến GDB (`TimerClockHz`, `TimerPrescaler`, `TimerAutoReload`, `NominalMacrotickNs`), cấu hình TIM2 và NVIC, gọi `Init` và `Start` **trước khi** bật TIM2.
- `TIM2_IRQHandler`: xác nhận Update, đọc CNT, xóa cờ, tăng `TimerInterrupts`, gọi `AdvanceTick()` một lần.
- `TimerInterrupts`, `TimerCounterPastHalf` thuộc application, không thuộc `FlexRay_StatsType`.
- Không gọi `AdvanceTick()` đồng thời từ main và ISR. Khi SYNC_LOST, application phải tự dừng timer.

## Thực hành từng bước

### Bước 1 – Tính PSC và ARR

```bash
H=72000000; PSC=$(( H / 1000000 - 1 )); ARR=$(( 100 - 1 )); echo PSC=$PSC ARR=$ARR; echo $(( (PSC + 1) * (ARR + 1) * 1000000 / H )) us, $(( 500 * 100 / 1000 )) ms/cycle, $(( 100 * 72 )) cycles/tick
```

### Bước 2 – Kiểm vector TIM2 trong ELF

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
make EXAMPLE=05_timer_irq OPT=-Og all
arm-none-eabi-nm output/05_timer_irq/Og/firmware.elf | grep -E " T (TIM2_IRQHandler|main)$"
echo offset=0x$(printf "%X" $(( 0x40 + 28 * 4 ))); arm-none-eabi-objdump -s --start-address=0x080000b0 --stop-address=0x080000b4 output/05_timer_irq/Og/firmware.elf | tail -1
```

- TIM2 là IRQ 28; ô vector nằm ở 0x40 + 28 × 4 = 0xB0.
- 4 byte `55010008` đọc little-endian là 0x08000155 = địa chỉ `TIM2_IRQHandler` cộng bit Thumb.

**Kết quả mong đợi:** PSC 71, ARR 99, 100 µs; ô vector trỏ đúng handler.

## Cần mạch – tạm bỏ qua

- Đọc `TimerInterrupts`, `Stats.CompletedCycles`, `NominalMacrotickNs`, `Finished`, `ErrorStep` bằng GDB cần board. Mong đợi: `TimerInterrupts >= 500`, `CompletedCycles >= 1`, `NominalMacrotickNs = 100000`, `Finished = 1`.
- Giáo trình có số đo trên Blue Pill bằng DWT (khoảng ISR trung bình 7.199,96 cycle ≈ 99,999 µs). Mình chưa đo lại.

## Ví dụ output thật

```text
PSC=71 ARR=99
100 us, 50 ms/cycle, 7200 cycles/tick
```

```text
080001d4 T main
08000154 T TIM2_IRQHandler
```

```text
offset=0xB0
 80000b0 55010008                             U...            
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Mọi Blue Pill có TIM2CLK 72 MHz. → **Thực tế:** phải đọc từ RCC.
- **Hiểu sai:** Scheduler cấu hình TIM2. → **Thực tế:** chỉ application ví dụ 05 làm.
- **Hiểu sai:** Bật TIM2 trước Start cũng được. → **Thực tế:** ISR không được chạy khi scheduler còn IDLE.
- **Hiểu sai:** TimerInterrupts thuộc Stats của scheduler. → **Thực tế:** thuộc application.
- **Hiểu sai:** UIF là FIFO các update. → **Thực tế:** chỉ là một cờ pending.
- **Hiểu sai:** TimerCounterPastHalf đo jitter. → **Thực tế:** chỉ là heuristic.

## Tự kiểm tra

1. **TIM2CLK 72 MHz cho PSC bằng bao nhiêu?** Đáp án: PSC bằng 71.
2. **Một update dài bao lâu?** Đáp án: 100 µs.
3. **500 tick dài bao lâu?** Đáp án: 50 ms.
4. **Vì sao Start trước khi bật TIM2?** Đáp án: để ISR không chạy khi scheduler còn IDLE.
5. **Ô vector TIM2 nằm ở offset nào?** Đáp án: 0xB0, tức 0x40 + 28 × 4.

## Tóm tắt

- Scheduler không biết tick đến từ đâu.
- PSC 71, ARR 99 với 72 MHz.
- Vector TIM2 trỏ đúng handler.
- Chạy ISR thật cần board.

## Đọc tiếp

Chương 12: sync monitor và năm example.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
