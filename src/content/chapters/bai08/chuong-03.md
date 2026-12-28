---
status: ai-draft
---
# Chương 03 – Các nguồn oscillator

> Bạn sẽ học: bốn nguồn dao động HSI, HSE, LSI, LSE và hằng HSE_VALUE · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: stm32f10x.h → grep → HSI_VALUE 8000000, HSE_VALUE 8000000

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi phép tính tần số bắt đầu từ một oscillator. Nếu hằng số trong code không khớp phần cứng, mọi con số phía sau đều sai.

## Khái niệm cần nắm

| Nguồn | Loại | Tần số danh định | Dùng cho |
|---|---|---|---|
| HSI | RC nội | 8 MHz | SYSCLK trực tiếp, hoặc HSI/2 vào PLL |
| HSE | Tinh thể hoặc clock ngoài | 8 MHz trên board của bài | SYSCLK hoặc PLL |
| LSI | RC nội tốc độ thấp | 40 kHz | IWDG, có thể RTC |
| LSE | Tinh thể ngoài | 32,768 kHz | RTC |

- RTC còn có thể dùng HSE/128. Bài này không dùng LSI, LSE làm SYSCLK.
- Bài dùng tinh thể HSE 8 MHz, **không** dùng bypass.
- HSI, LSI có sai số theo điện áp, nhiệt độ và hiệu chỉnh.
- `HSE_VALUE` phải khớp tinh thể thật. Nó chỉ dùng trong phép tính phần mềm.
- Cờ READY nghĩa là phần cứng báo nguồn đã sẵn sàng, không xác nhận tần số tuyệt đối.

## Thực hành từng bước

### Bước 1 – Đọc các hằng tần số trong CMSIS

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define HSE_VALUE\|define HSI_VALUE\|define HSE_STARTUP_TIMEOUT" platform/CMSIS/DeviceSupport/stm32f10x.h
```

**Kết quả mong đợi:** `HSE_VALUE` có hai dòng: 25 MHz cho dòng connectivity line, 8 MHz cho các dòng khác (gồm STM32F103C8). `HSI_VALUE` là 8 MHz.

## Ví dụ output thật

```text
116:  #define HSE_VALUE    ((uint32_t)25000000) /*!< Value of the External oscillator in Hz */
118:  #define HSE_VALUE    ((uint32_t)8000000) /*!< Value of the External oscillator in Hz */
127:  #define HSE_STARTUP_TIMEOUT    ((uint16_t)0x0500)   /*!< Time out for HSE start up */
131:  #define HSI_VALUE    ((uint32_t)8000000) /*!< Value of the Internal oscillator in Hz*/
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** HSERDY = 1 chứng minh tinh thể đúng 8 MHz. → **Thực tế:** READY chỉ báo nguồn ổn định, không đo tần số.
- **Hiểu sai:** Sửa HSE_VALUE làm oscillator chạy tần số khác. → **Thực tế:** HSE_VALUE chỉ là hằng cho phép tính phần mềm.
- **Hiểu sai:** Mọi board STM32F103 đều có HSE 8 MHz. → **Thực tế:** 8 MHz là cấu hình Blue Pill của bài.

## Tự kiểm tra

1. **HSI và HSE khác nhau thế nào?** Đáp án: HSI là RC nội; HSE dùng tinh thể hoặc clock ngoài chip.
2. **LSI danh định bao nhiêu và dùng cho gì?** Đáp án: khoảng 40 kHz, cho IWDG và có thể cho RTC.
3. **HSE_VALUE sai thì chuyện gì xảy ra?** Đáp án: các tần số phần mềm tính ra sai, dù phần cứng vẫn chạy.

## Tóm tắt

- Bốn nguồn: HSI, HSE, LSI, LSE.
- HSE_VALUE phải khớp phần cứng.
- READY không phải phép đo tần số.

## Đọc tiếp

Chương 04 – PLL — bộ nhân clock.

Dựa trên Bài 08 – RCC và Clock Tree
