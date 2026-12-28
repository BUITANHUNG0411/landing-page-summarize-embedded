---
status: ai-draft
---
# Chương 02 – Từ thời gian bit sang timer và ngắt STM32F103

> Bạn sẽ học: tính PSC, ARR từ clock timer, vì sao TIM2CLK có thể gấp đôi PCLK1, vì sao dùng ngắt thay delay, và EXTI chỉ bắt START · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: TIMCLK 72 MHz, baud → awk, shell → PSC 0, ARR 3749 và 1874, ngân sách chu kỳ CPU

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

STM32 không hiểu "9600 baud" nếu chỉ cấu hình GPIO. Timer phần cứng đo thời gian, còn ngắt để phần mềm đổi chân đúng lúc.

## Khái niệm cần nắm

- TIM2 cho TX, TIM3 cho RX, độc lập. Upcount: `T_update = (PSC + 1)(ARR + 1) / f_TIM`. PSC, ARR 16 bit.
- `f_TIM` theo clock tree thật: APB1 prescaler = 1 thì TIM2/TIM3CLK = PCLK1; khác 1 thì gấp đôi PCLK1. HCLK 72 MHz, PPRE1 /2 → PCLK1 36 MHz, TIMCLK 72 MHz.
- TX dùng 2 tick mỗi bit: 9600 baud → f_update 19200 Hz, PSC 0, ARR 3749 → 52,083 µs mỗi update.
- RX 1,5 stop: TIM3 chạy **4× baud** (tick ¼ bit): PSC 0, ARR 1874 → 26,042 µs. RX 1 hoặc 2 stop dùng 2×.
- 19200 baud ở 4×: 76.800 update/s trong lúc nhận frame. `ActualBaud` chỉ là số tính, không chứng minh độ trễ ISR.
- Delay bằng `for`, NOP phụ thuộc compiler, clock, các ngắt khác. Timer đặt UIF → NVIC → ISR đổi GPIO. Vẫn có độ trễ từ update tới ISR.
- 9600 baud ở CPU 72 MHz: 7500 chu kỳ mỗi bit. 19200 baud ở 8 MHz: chỉ khoảng 208 chu kỳ mỗi nửa bit.
- `EXTI15_10_IRQHandler()` chỉ bắt cạnh xuống START, kiểm chân LOW, bật TIM3; rồi mask EXTI line. `TIM3_IRQHandler()` đọc từng bit. Trạng thái RX: START, DATA, PARITY, STOP, GUARD, IDLE.
- EXTI chạy muộn 0,1T thì mọi mốc sau muộn theo; không có tự hiệu chỉnh drift.

## Thực hành từng bước

### Bước 1 – PSC, ARR cho TX 2× và RX 4× ở 72 MHz, PSC = 0

```bash
for b in 4800 9600 19200; do t2=$(( 72000000 / (2 * b) )); r=$(( 72000000 % (4 * b) )); t4=$(( 72000000 / (4 * b) )); awk -v b=$b -v a=$t2 -v c=$t4 -v r=$r "BEGIN { printf \"%5d baud: TX ARR %d (%.3f us), \", b, a - 1, a / 72; if (r == 0) printf \"RX 1.5 stop ARR %d (%.3f us)\\n\", c - 1, c / 72; else printf \"RX 1.5 stop: 72 MHz khong chia het, can lam tron\\n\" }"; done
```

**Kết quả mong đợi:** 9600: ARR 3749 (52,083 µs) và 1874 (26,042 µs).

### Bước 2 – TIMCLK theo PPRE1

```bash
for code in 0 4 5; do div=$([ $code -lt 4 ] && echo 1 || echo $(( 1 << (code - 3) ))); pclk1=$(( 72 / div )); tim=$([ $div -eq 1 ] && echo $pclk1 || echo $(( pclk1 * 2 ))); echo "PPRE1 = $(printf %03d $(echo "obase=2; $code" | bc)): PCLK1 $pclk1 MHz, TIMCLK $tim MHz"; done
```

**Kết quả mong đợi:** PPRE1 100 (/2): PCLK1 36 MHz, TIMCLK 72 MHz.

### Bước 3 – Ngân sách chu kỳ CPU

```bash
echo "72 MHz, 9600 baud: $(( 72000000 / 9600 )) chu ky moi bit"; echo "8 MHz, 19200 baud: $(( 8000000 / (2 * 19200) )) chu ky moi nua bit"; echo "19200 baud 4x: $(( 4 * 19200 )) update/s"
```

**Kết quả mong đợi:** 7500, 208, 76.800.

## Ví dụ output thật

```text
 4800 baud: TX ARR 7499 (104.167 us), RX 1.5 stop ARR 3749 (52.083 us)
 9600 baud: TX ARR 3749 (52.083 us), RX 1.5 stop ARR 1874 (26.042 us)
19200 baud: TX ARR 1874 (26.042 us), RX 1.5 stop: 72 MHz khong chia het, can lam tron
```

```text
PPRE1 = 000: PCLK1 72 MHz, TIMCLK 72 MHz
PPRE1 = 100: PCLK1 36 MHz, TIMCLK 72 MHz
PPRE1 = 101: PCLK1 18 MHz, TIMCLK 36 MHz
```

```text
72 MHz, 9600 baud: 7500 chu ky moi bit
8 MHz, 19200 baud: 208 chu ky moi nua bit
19200 baud 4x: 76800 update/s
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CPU chạy 72 MHz nghĩa là PCLK1 = 72 MHz. → **Thực tế:** profile HCLK 72 MHz, PPRE1 /2 cho PCLK1 36 MHz và TIMCLK 72 MHz.
- **Hiểu sai:** Timer chính xác nghĩa là thao tác GPIO chính xác tuyệt đối. → **Thực tế:** vẫn có độ trễ từ update tới khi ISR chạy.
- **Hiểu sai:** EXTI đọc từng data bit. → **Thực tế:** EXTI chỉ bắt START; TIM3 đọc các bit.
- **Hiểu sai:** ActualBaud chứng minh bit time điện thực. → **Thực tế:** chỉ là giá trị tính từ clock.

## Tự kiểm tra

1. **TIMCLK 72 MHz, 9600 baud, 2 tick mỗi bit thì ARR bằng bao nhiêu?** Đáp án: ARR = 3749 với PSC = 0.
2. **Vì sao RX 1,5 stop dùng tick ¼ bit?** Đáp án: để lấy mẫu ở tâm nửa stop cuối (10,25T) mà không chạm cạnh START frame sau.
3. **PPRE1 mã 0xx thì TIMCLK so với PCLK1 thế nào?** Đáp án: bằng PCLK1 (chia 1); chỉ 1xx mới làm TIMCLK = 2 × PCLK1.
4. **Ở 19200 baud, CPU 8 MHz, nửa bit có bao nhiêu chu kỳ?** Đáp án: khoảng 208 chu kỳ.

## Tóm tắt

- T_update = (PSC + 1)(ARR + 1) / f_TIM.
- Đọc clock tree thật, không hardcode 72 MHz.
- EXTI bắt START, TIM3 lấy mẫu.

## Đọc tiếp

Chương 03 – Kiến trúc code, Config và API

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
