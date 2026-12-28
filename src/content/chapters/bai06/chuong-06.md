---
status: ai-draft
---
# Chương 06 – Đọc Rcc và System

> Bạn sẽ học: Rcc.c thao tác bit clock, System_Init chọn HSI với giới hạn chờ, và SystemCoreClock chỉ là biến · Cần biết trước: chương 05 · Đầu vào → Công cụ → Đầu ra: Rcc.c, System.c, firmware.elf → grep, nm → vòng chờ, SystemCoreClock ở SRAM

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Rcc chỉ biết bit clock, không biết LED. System điều phối trình tự khởi tạo. Tách như vậy để mỗi module có một việc.

## Khái niệm cần nắm

- `Rcc_GetGpioClockMask` dùng switch đổi `RCC_GPIO_CLOCK_A/B/C` thành mask bit 2, 3, 4. Tham số sai cho mask 0 và trả ERROR **trước khi ghi**.
- `Rcc_EnableGpioClock`: đọc, OR, ghi APB2ENR.
- `Rcc_EnableHsi`, `Rcc_IsHsiReady`, `Rcc_SelectHsi`, `Rcc_IsHsiSelected`: từng thao tác nhỏ để System gọi.
- `System_Init`: bật HSI, chờ HSIRDY; chọn HSI và prescaler /1, chờ SWS xác nhận; gán `SystemCoreClock = 8000000`.
- Mỗi vòng chờ có giới hạn `SystemClockWaitLimit = 100000` **lượt lặp**, không phải 100000 µs.
- `SystemCoreClock` là **biến trong SRAM** mô tả 8 MHz danh định. Gán nó không đổi clock phần cứng. System.h khai báo `extern`; System.c định nghĩa.
- Trình tự này dành cho ngay sau reset; chưa phải bộ chuyển clock lúc đang chạy.

## Thực hành từng bước

### Bước 1 – Xem giới hạn chờ và mask

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
grep -n "SystemClockWaitLimit\|SystemCoreClock =" src/System.c
grep -n "RCC_APB2_IOP[ABC]EN = " src/Rcc.c
```

### Bước 2 – SystemCoreClock nằm ở đâu

```bash
grep -E "SystemCoreClock|AppStatus|Count" build/firmware.symbols
```

`D` là .data ở SRAM (có giá trị khởi tạo), `B` là .bss.

**Kết quả mong đợi:** SystemCoreClock ở 0x20000000, kiểu D.

## Cần mạch – tạm bỏ qua

- Trong GDB: `delete`, `monitor reset halt`, `thbreak System_Init`, `continue`, `finish`, rồi đọc `*(unsigned int *)0x40021000 & 3` (mong đợi 3), `*(unsigned int *)0x40021004 & 0xF` (mong đợi 0), `SystemCoreClock` (mong đợi 8000000).
- `thbreak Rcc_EnableGpioClock`, lưu APB2ENR trước và sau `finish`. Mong đợi `$clock_after & 0x10 = 0x10` và `($clock_after ^ $clock_before) & 0xFFFFFFEF = 0`.
- Chưa chạy trên board.

## Ví dụ output thật

```text
9:uint32_t SystemCoreClock = 8000000UL;
11:static const uint32_t SystemClockWaitLimit = 100000UL;
22:        if (waitCount >= SystemClockWaitLimit)
35:        if (waitCount >= SystemClockWaitLimit)
43:    SystemCoreClock = 8000000UL;
```

```text
21:    RCC_APB2_IOPAEN = (1UL << 2),
22:    RCC_APB2_IOPBEN = (1UL << 3),
23:    RCC_APB2_IOPCEN = (1UL << 4)
```

```text
20000000 D SystemCoreClock
20000004 B AppStatus
20000008 B Count
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** 100000 lượt chờ là 100 ms. → **Thực tế:** chỉ là số lượt lặp, chưa có timer hiệu chuẩn.
- **Hiểu sai:** Gán SystemCoreClock đổi tần số CPU. → **Thực tế:** chỉ là biến mô tả.
- **Hiểu sai:** RCC_GPIO_CLOCK_C là mask IOPCEN. → **Thực tế:** helper đổi enum sang mask.
- **Hiểu sai:** Rcc biết LED ở chân nào. → **Thực tế:** Rcc chỉ thao tác bit clock.
- **Hiểu sai:** Phải thấy HSI từ 0 lên 1 mới đúng. → **Thực tế:** HSI có thể đã bật từ reset; chỉ cần trạng thái cuối đúng.

## Tự kiểm tra

1. **IOPCEN là bit mấy của APB2ENR?** Đáp án: bit 4, mask 0x10.
2. **SystemClockWaitLimit đo bằng gì?** Đáp án: số lượt lặp, không phải thời gian.
3. **SystemCoreClock nằm ở đâu?** Đáp án: trong SRAM, section .data.
4. **Tham số clock sai thì Rcc làm gì?** Đáp án: mask 0, trả ERROR trước khi ghi.
5. **CR & 3 sau System_Init mong đợi bằng bao nhiêu?** Đáp án: bằng 3, tức HSION và HSIRDY.

## Tóm tắt

- Rcc: bit clock.
- System: trình tự HSI có giới hạn chờ.
- SystemCoreClock là biến, không phải thanh ghi.
- Kiểm bằng GDB cần board.

## Đọc tiếp

Chương 07: Gpio.h và Gpio.c.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
