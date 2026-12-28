---
status: ai-draft
---
# Chương 08 – Cấu hình board và ứng dụng

> Bạn sẽ học: Board_Config tách lựa chọn chân khỏi driver, main kiểm ba bước khởi tạo, và const cấu hình nằm trong Flash · Cần biết trước: chương 07 · Đầu vào → Công cụ → Đầu ra: Board_Config.c, main.c, firmware.elf → grep, nm → Board_LedConfig ở 0x0800052c

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Driver không nên biết LED nằm ở chân nào. Đổi board thì chỉ đổi Board_Config.

## Khái niệm cần nắm

- `Board_LedConfig`: Port C, Pin 13, push-pull, 2 MHz, InitialLevel HIGH. `Board_LedClock = RCC_GPIO_CLOCK_C`, `Board_LedOnLevel = LOW`, `Board_LedOffLevel = HIGH`.
- Board_Config.h khai báo `extern const`; Board_Config.c định nghĩa đúng một lần.
- Initializer có tên field (`.Port = ...`) không phụ thuộc thứ tự.
- Biến `const` cấu hình nằm trong Flash, không phải MMIO.
- Đổi sang LED PA5: đổi Port, Pin, clock và mức sáng tắt ở Board_Config, không sửa Gpio.c.
- `main` kiểm ba bước: `System_Init`, `Rcc_EnableGpioClock`, `Gpio_Init`. Lỗi bước nào thì gán `AppStatus` tương ứng và đứng ở `while (1)`.

| AppStatus | Giá trị |
|---|---:|
| APP_STATUS_START | 0 |
| APP_STATUS_CLOCK_ERROR | 1 |
| APP_STATUS_RCC_ERROR | 2 |
| APP_STATUS_GPIO_ERROR | 3 |
| APP_STATUS_RUNNING | 4 |

- Vòng lặp: ghi LOW, chờ, ghi HIGH, chờ, tăng `Count`.
- `App_Delay` dùng `LedDelayIterations = 300000` lượt lặp, không phải mili-giây.
- Trách nhiệm: Rcc (bit clock), System (trình tự clock), Gpio (pin), Board_Config (chân và mức của board), main (điều phối), Stm32f103_Registers.h (địa chỉ và layout).
- `extern`, `const`, `volatile`, `static` có bốn nghĩa khác nhau; không dùng thay nhau.

## Thực hành từng bước

### Bước 1 – Xem trạng thái ứng dụng

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
grep -nE "APP_STATUS_[A-Z_]+ = " src/main.c; grep -n "LedDelayIterations =" src/main.c
```

### Bước 2 – Cấu hình board nằm ở đâu

```bash
grep -E "Board_Led" build/firmware.symbols
```

Địa chỉ 0x0800xxxx là Flash.

**Kết quả mong đợi:** năm giá trị AppStatus; bốn biến Board_Led ở Flash.

## Ví dụ output thật

```text
15:    APP_STATUS_START = 0U,
16:    APP_STATUS_CLOCK_ERROR = 1U,
17:    APP_STATUS_RCC_ERROR = 2U,
18:    APP_STATUS_GPIO_ERROR = 3U,
19:    APP_STATUS_RUNNING = 4U
26:static const uint32_t LedDelayIterations = 300000UL;
```

```text
0800052c T Board_LedConfig
08000531 T Board_LedClock
08000532 T Board_LedOnLevel
08000533 T Board_LedOffLevel
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đổi LED sang PA5 phải sửa Gpio.c. → **Thực tế:** chỉ đổi Board_Config.
- **Hiểu sai:** Biến const cấu hình nằm ở SRAM. → **Thực tế:** nằm trong Flash.
- **Hiểu sai:** App_Delay chờ đúng 300 ms. → **Thực tế:** 300000 lượt lặp, phụ thuộc compiler và clock.
- **Hiểu sai:** Định nghĩa biến trong header cũng được. → **Thực tế:** sẽ bị multiple definition; header chỉ extern.
- **Hiểu sai:** AppStatus = 4 là lỗi. → **Thực tế:** 4 là RUNNING.

## Tự kiểm tra

1. **Board_LedOnLevel là mức nào?** Đáp án: mức LOW, vì LED active-low.
2. **AppStatus khi chạy bình thường bằng bao nhiêu?** Đáp án: bằng 4, tức RUNNING.
3. **Board_LedConfig nằm ở vùng nhớ nào?** Đáp án: Flash, địa chỉ 0x0800052c.
4. **Đổi LED sang chân khác thì sửa file nào?** Đáp án: Board_Config.c và .h.
5. **Count tăng khi nào?** Đáp án: sau mỗi chu kỳ LOW, chờ, HIGH, chờ.

## Tóm tắt

- Board_Config chứa lựa chọn phần cứng.
- main kiểm ba bước khởi tạo.
- Cấu hình const nằm trong Flash.
- Delay là số lượt lặp.

## Đọc tiếp

Chương 09: quan sát API bật tắt LED bằng GDB.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
