---
status: ai-draft
---
# Chương 01 – PWM là gì và hoạt động ra sao?

> Bạn sẽ học: PWM là gì, chu kỳ, tần số, duty, và TIM2 nhận clock nào · Cần biết trước: Bài 07, Bài 08 · Đầu vào → Công cụ → Đầu ra: tần số và duty → shell → thời gian HIGH, LOW trong một chu kỳ 1 ms

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tự đảo GPIO bằng phần mềm thì độ rộng xung phụ thuộc CPU có rảnh hay không. Timer phần cứng giữ xung đều kể cả khi `main()` bận việc khác.

## Khái niệm cần nắm

- `GPIO_SetBits`, `GPIO_ResetBits` đổi mức chân bằng phần mềm; CPU phải canh đúng thời điểm.
- **PWM** (Pulse Width Modulation): tín hiệu số lặp theo chu kỳ, thời gian mức cao thay đổi được.
- PWM không phải điện áp analog. Tải và mạch lọc quyết định năng lượng trung bình. Không nối tải lớn thẳng vào PA0.
- Tần số `f_PWM = 1 / T`. Duty (%) = `T_high / T × 100`.
- Đổi duty là đổi thời gian HIGH trong chu kỳ; đổi tần số là đổi độ dài cả chu kỳ.
- TIM2 có bộ đếm `CNT`: clock qua `PSC` tạo nhịp, `ARR` là điểm cuối chu kỳ. Khối so sánh đặt `CNT` cạnh `CCR1`.
- PA0 ở chế độ Alternate Function Push-Pull nhận kết quả PWM của TIM2. Không cần `GPIO_SetBits` trong vòng lặp.
- TIM2 nằm trên APB1. APB1 /1 thì TIM2CLK = PCLK1; APB1 khác /1 thì TIM2CLK = 2 × PCLK1.
- Board mẫu: SYSCLK 72 MHz, PCLK1 36 MHz (APB1 /2), nên **TIM2CLK = 72 MHz**. Chương trình đọc RCC thật, không gán cứng.

## Thực hành từng bước

### Bước 1 – Tính HIGH và LOW cho PWM 1 kHz

```bash
T=1000; for d in 25 50 75; do h=$(( T * d / 100 )); echo "1 kHz, duty $d%: chu ky $T us, HIGH $h us, LOW $(( T - h )) us"; done
```

**Kết quả mong đợi:** chu kỳ luôn 1000 µs; HIGH 250, 500, 750 µs.

## Ví dụ output thật

```text
1 kHz, duty 25%: chu ky 1000 us, HIGH 250 us, LOW 750 us
1 kHz, duty 50%: chu ky 1000 us, HIGH 500 us, LOW 500 us
1 kHz, duty 75%: chu ky 1000 us, HIGH 750 us, LOW 250 us
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PWM tạo ra điện áp analog. → **Thực tế:** PWM vẫn là tín hiệu số; tải và mạch lọc quyết định giá trị trung bình.
- **Hiểu sai:** Đổi duty làm đổi tần số. → **Thực tế:** duty chỉ đổi thời gian HIGH; tần số giữ nguyên.
- **Hiểu sai:** TIM2CLK bằng PCLK1 36 MHz. → **Thực tế:** APB1 /2 nên TIM2CLK = 72 MHz.

## Tự kiểm tra

1. **PWM 1 kHz duty 25% có HIGH bao lâu?** Đáp án: 250 µs, LOW 750 µs.
2. **Vì sao không phát PWM bằng GPIO_SetBits trong vòng lặp?** Đáp án: độ rộng xung sẽ phụ thuộc CPU; timer phần cứng giữ xung đều.
3. **Board mẫu có PCLK1 36 MHz thì TIM2CLK bao nhiêu?** Đáp án: 72 MHz, vì APB1 chia 2.

## Tóm tắt

- PWM: chu kỳ cố định, HIGH thay đổi.
- TIM2 tự đếm và so sánh.
- TIM2CLK = 2 × PCLK1 khi APB1 khác /1.

## Đọc tiếp

Chương 02 – Hiểu TIM2 từ các thanh ghi.

Dựa trên Bài 10 – Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6
