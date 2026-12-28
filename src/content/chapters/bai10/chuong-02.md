---
status: ai-draft
---
# Chương 02 – Hiểu TIM2 từ các thanh ghi

> Bạn sẽ học: PSC, CNT, ARR, CCR1 tạo tần số và duty; preload; UG và CEN · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: TIM2CLK 72 MHz và các giá trị thanh ghi → shell → 1 kHz, bảng CCR1, địa chỉ và giải mã thanh ghi

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần GDB đọc trực tiếp PSC, ARR, CCR1, CR1, CCMR1, CCER. Bạn cần tự tính và giải mã được trước khi lên board.

## Khái niệm cần nắm

- Bộ chia thật bằng `PSC + 1`. TIM2CLK 72 MHz, PSC = 71 → CNT đếm 1 MHz, mỗi tick 1 µs.
- Đếm lên: CNT từ 0 tới ARR rồi về 0. ARR = 999 là **1000 tick**, không phải 999.
- `f_CNT = TIM2CLK / (PSC + 1)`; `f_PWM = TIM2CLK / ((PSC + 1) × (ARR + 1))`. Áp dụng khi đếm lên, clock nội, không center-aligned.
- **PWM Mode 1**, active-high: CNT < CCR1 thì PA0 HIGH; CNT ≥ CCR1 thì LOW. Cạnh xuống đúng tại CNT = CCR1.
- `CCR1 = (ARR + 1) × Duty / 100`. CCR1 = 0 luôn LOW; CCR1 = 1000 luôn HIGH (hợp lệ khi ARR = 999). Chương trình từ chối 101%.
- **Preload**: OC1PE = 1 thì CCR1 mới chỉ có hiệu lực ở **update event** (UEV). ARPE làm tương tự cho ARR.
- GDB đọc CCR1 là đọc giá trị đã ghi, không đọc được ngưỡng đang dùng.
- `TIM_GenerateEvent(…Update)` đặt EGR.UG để nạp cấu hình; sau đó xóa UIF. `TIM_Cmd(TIM2, ENABLE)` mới đặt CR1.CEN cho CNT chạy.

## Thực hành từng bước

### Bước 1 – Tính nhịp đếm và tần số PWM

```bash
C=72000000; PSC=71; ARR=999; echo "f_CNT = $(( C / (PSC + 1) )) Hz"; echo "f_PWM = $(( C / ((PSC + 1) * (ARR + 1)) )) Hz"; echo "nham PCLK1: PSC=$(( 36000000 / 1000000 - 1 )) -> f_PWM = $(( C / ((35 + 1) * (ARR + 1)) )) Hz"
```

**Kết quả mong đợi:** 1 MHz và 1000 Hz; nhầm PCLK1 thì ra 2000 Hz.

### Bước 2 – Bảng CCR1 theo duty

```bash
for d in 0 25 50 75 100; do echo "duty $d% -> CCR1 = $(( (999 + 1) * d / 100 ))"; done
```

### Bước 3 – Địa chỉ các thanh ghi TIM2

```bash
b=0x40000000; for r in CR1:0x00 CCMR1:0x18 CCER:0x20 CNT:0x24 PSC:0x28 ARR:0x2C CCR1:0x34; do printf "TIM2_%-6s 0x%08X\n" $(echo $r | cut -d: -f1) $(( b + $(echo $r | cut -d: -f2) )); done
```

### Bước 4 – Giải mã giá trị giáo trình đọc trên board

Các giá trị 0x81, 0x68, 0x01, 0x47, 0x3E7, 0x1F4 lấy từ giáo trình (GDB trên board mẫu).

```bash
c=0x81; echo "CR1: CEN=$(( c & 1 )) DIR=$(( (c >> 4) & 1 )) ARPE=$(( (c >> 7) & 1 ))"; c=0x68; echo "CCMR1: OC1PE=$(( (c >> 3) & 1 )) OC1M=$(( (c >> 4) & 7 ))"; c=0x01; echo "CCER: CC1E=$(( c & 1 )) CC1P=$(( (c >> 1) & 1 ))"; echo "PSC 0x47 = $(( 0x47 )), ARR 0x3E7 = $(( 0x3E7 )), CCR1 0x1F4 = $(( 0x1F4 ))"
```

**Kết quả mong đợi:** CEN = 1, ARPE = 1, DIR = 0; OC1M = 6 (110, PWM1), OC1PE = 1; CC1E = 1, CC1P = 0; PSC 71, ARR 999, CCR1 500.

## Ví dụ output thật

```text
f_CNT = 1000000 Hz
f_PWM = 1000 Hz
nham PCLK1: PSC=35 -> f_PWM = 2000 Hz
```

```text
duty 0% -> CCR1 = 0
duty 25% -> CCR1 = 250
duty 50% -> CCR1 = 500
duty 75% -> CCR1 = 750
duty 100% -> CCR1 = 1000
```

```text
TIM2_CR1    0x40000000
TIM2_CCMR1  0x40000018
TIM2_CCER   0x40000020
TIM2_CNT    0x40000024
TIM2_PSC    0x40000028
TIM2_ARR    0x4000002C
TIM2_CCR1   0x40000034
```

```text
CR1: CEN=1 DIR=0 ARPE=1
CCMR1: OC1PE=1 OC1M=6
CCER: CC1E=1 CC1P=0
PSC 0x47 = 71, ARR 0x3E7 = 999, CCR1 0x1F4 = 500
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** ARR = 999 nghĩa là 999 tick mỗi chu kỳ. → **Thực tế:** CNT đi từ 0 tới 999, tức 1000 tick.
- **Hiểu sai:** PSC = 71 chia 71. → **Thực tế:** bộ chia thật là PSC + 1 = 72.
- **Hiểu sai:** Ghi CCR1 là PA0 đổi duty ngay. → **Thực tế:** với OC1PE = 1, giá trị mới chờ update event.
- **Hiểu sai:** UG làm timer bắt đầu đếm. → **Thực tế:** UG chỉ tạo update event; CEN mới cho CNT chạy.

## Tự kiểm tra

1. **TIM2CLK 72 MHz, PSC = 71, ARR = 999 cho PWM bao nhiêu?** Đáp án: 1 kHz.
2. **CCR1 cho duty 75% với ARR = 999?** Đáp án: CCR1 = 750.
3. **Vì sao CCR1 = 1000 cho 100%?** Đáp án: CNT chỉ tới 999 nên CNT < CCR1 luôn đúng.
4. **CCMR1 = 0x68 nghĩa là gì?** Đáp án: OC1M = 110 (PWM1) và OC1PE = 1.

## Tóm tắt

- PSC + 1 chia clock, ARR + 1 là số tick.
- CCR1 quyết định duty.
- Preload chờ UEV; CEN mới chạy bộ đếm.

## Đọc tiếp

Chương 03 – Đọc toàn bộ source `main.c`.

Dựa trên Bài 10 – Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6
