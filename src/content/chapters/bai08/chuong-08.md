---
status: ai-draft
---
# Chương 08 – Timer clock không luôn bằng PCLK

> Bạn sẽ học: quy tắc ×2 của clock Timer khi bộ chia APB khác /1 · Cần biết trước: Chương 07 · Đầu vào → Công cụ → Đầu ra: PCLK và hệ số APB → shell → TIM2CLK, TIM1CLK

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

PCLK1 chỉ 36 MHz nhưng TIM2 vẫn nhận 72 MHz. Quên quy tắc này, Timer sẽ chạy nhanh gấp đôi so với tính toán.

## Khái niệm cần nắm

- Bộ chia APB = /1: TIMxCLK = PCLKx.
- Bộ chia APB khác /1: TIMxCLK = 2 × PCLKx.
- TIM2 thuộc APB1; TIM1 thuộc APB2.
- HCLK 72 MHz, APB1 /2: PCLK1 36 MHz nhưng TIM2CLK 72 MHz.
- Sau AHB /2 và cả hai APB /2: TIM1 và TIM2 đều nhận 36 MHz.
- Đây là clock **đầu vào** Timer. Còn phải bật gate, chọn PSC, ARR.
- Đếm tăng đơn giản: clock bộ đếm = TIMxCLK / (PSC + 1); tần số update = clock bộ đếm / (ARR + 1).

## Thực hành từng bước

### Bước 1 – Tính clock Timer trong các cấu hình của bài

```bash
tim() { if [ $2 -eq 1 ]; then echo $1; else echo $(( 2 * $1 )); fi; }; echo "HCLK 72, APB1 /2: PCLK1=36, TIM2CLK=$(tim 36 2)"; echo "HCLK 72, APB2 /1: PCLK2=72, TIM1CLK=$(tim 72 1)"; echo "HCLK 36, APB1 /2: PCLK1=18, TIM2CLK=$(tim 18 2)"; echo "HCLK 36, APB2 /2: PCLK2=18, TIM1CLK=$(tim 18 2)"
```

## Ví dụ output thật

```text
HCLK 72, APB1 /2: PCLK1=36, TIM2CLK=72
HCLK 72, APB2 /1: PCLK2=72, TIM1CLK=72
HCLK 36, APB1 /2: PCLK1=18, TIM2CLK=36
HCLK 36, APB2 /2: PCLK2=18, TIM1CLK=36
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** TIM2CLK luôn bằng PCLK1. → **Thực tế:** khi APB1 khác /1, TIM2CLK = 2 × PCLK1.
- **Hiểu sai:** TIMxCLK là tần số PWM. → **Thực tế:** còn chia qua PSC và ARR.
- **Hiểu sai:** Tính được TIMxCLK là Timer đã chạy. → **Thực tế:** phải bật gate và cấu hình Timer.

## Tự kiểm tra

1. **HCLK 72 MHz, APB1 /2 thì TIM2CLK bao nhiêu?** Đáp án: 72 MHz, gấp đôi PCLK1 36 MHz.
2. **TIM1 thuộc bus nào?** Đáp án: APB2.
3. **Công thức tần số update khi đếm tăng?** Đáp án: TIMxCLK / (PSC + 1) / (ARR + 1).

## Tóm tắt

- APB /1: Timer = PCLK.
- APB khác /1: Timer = 2 × PCLK.
- PSC, ARR quyết định tần số đếm.

## Đọc tiếp

Chương 09 – ADC clock.

Dựa trên Bài 08 – RCC và Clock Tree
