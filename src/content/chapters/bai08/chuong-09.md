---
status: ai-draft
---
# Chương 09 – ADC clock

> Bạn sẽ học: chọn ADCPRE để ADC không vượt 14 MHz · Cần biết trước: Chương 07 · Đầu vào → Công cụ → Đầu ra: PCLK2 72 MHz → shell, grep → /6 cho 12 MHz, RCC_PCLK2_Div6 = 0x8000

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

ADC có giới hạn riêng. Với PCLK2 72 MHz, chia /2 hay /4 đều quá nhanh cho ADC.

## Khái niệm cần nắm

- ADC lấy clock từ PCLK2 qua **ADCPRE**: /2, /4, /6, /8.
- ADCCLK tối đa 14 MHz (datasheet Rev16, Table 46).
- PCLK2 72 MHz: /2 = 36 MHz, /4 = 18 MHz (vượt); /6 = 12 MHz, /8 = 9 MHz (đạt). Bài chọn /6.
- Đặt ADCPRE không tự bật ADC. Cần ADC1EN hoặc ADC2EN rồi mới cấu hình ADC.
- Firmware Bài 08 không bật hai gate này. Con số 36 MHz sau Startup chỉ là giá trị suy ra.

## Thực hành từng bước

### Bước 1 – Thử bốn hệ số ADCPRE

```bash
for d in 2 4 6 8; do f=$(( 72000 / d )); if [ $f -le 14000 ]; then k=dat; else k="vuot 14 MHz"; fi; echo "PCLK2 72 MHz, ADCPRE /$d: $f kHz ($k)"; done
```

### Bước 2 – Mã SPL cho /6

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define RCC_PCLK2_Div6 " platform/SPL/inc/stm32f10x_rcc.h
```

**Kết quả mong đợi:** 0x8000, tức ADCPRE = 10 ở bit 15:14.

## Ví dụ output thật

```text
PCLK2 72 MHz, ADCPRE /2: 36000 kHz (vuot 14 MHz)
PCLK2 72 MHz, ADCPRE /4: 18000 kHz (vuot 14 MHz)
PCLK2 72 MHz, ADCPRE /6: 12000 kHz (dat)
PCLK2 72 MHz, ADCPRE /8: 9000 kHz (dat)
```

```text
430:#define RCC_PCLK2_Div6                   ((uint32_t)0x00008000)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đặt ADCPRE là ADC đã chạy. → **Thực tế:** còn phải bật ADC1EN hoặc ADC2EN và cấu hình ADC.
- **Hiểu sai:** ADCCLK 36 MHz sau Startup nghĩa là ADC đang chuyển đổi. → **Thực tế:** chỉ là giá trị suy ra từ bộ chia mặc định.
- **Hiểu sai:** /4 đủ an toàn với PCLK2 72 MHz. → **Thực tế:** 18 MHz vẫn vượt 14 MHz.

## Tự kiểm tra

1. **ADCCLK tối đa bao nhiêu?** Đáp án: 14 MHz.
2. **PCLK2 72 MHz cần ADCPRE tối thiểu bao nhiêu?** Đáp án: /6, cho 12 MHz.
3. **Bài 08 có bật ADC không?** Đáp án: Không; ADC1EN và ADC2EN vẫn bằng 0.

## Tóm tắt

- ADC ≤ 14 MHz.
- PCLK2 72 MHz → ADCPRE /6 → 12 MHz.
- Bộ chia không bật ngoại vi.

## Đọc tiếp

Chương 10 – Địa chỉ thanh ghi.

Dựa trên Bài 08 – RCC và Clock Tree
