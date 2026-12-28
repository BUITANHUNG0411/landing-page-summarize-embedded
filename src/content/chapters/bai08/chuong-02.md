---
status: ai-draft
---
# Chương 02 – Từ reset đến main

> Bạn sẽ học: sau reset CPU chạy clock nào, SystemInit đổi clock ở đâu, và chỗ nào có thể treo · Cần biết trước: Chương 01, Bài 07 · Đầu vào → Công cụ → Đầu ra: firmware.elf, system_stm32f10x.c → objdump, grep → bl SystemInit trước bl main, ba vòng chờ

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tần số lúc vào `main()` không phải lúc nào cũng là 72 MHz. Nó phụ thuộc `SystemInit()` và board có HSE chạy được hay không.

## Khái niệm cần nắm

- Sau reset, **HSI** là nguồn SYSCLK mặc định.
- Boot từ Flash: CPU lấy MSP và địa chỉ Reset_Handler từ vector table.
- Startup chép `.data`, xóa `.bss`, gọi `SystemInit()`, rồi gọi `main()`.
- `SystemInit()` của ST nhắm 72 MHz bằng HSE và PLL. HSE không lên kịp thì nhánh PLL bị bỏ, CPU có thể ở lại HSI.
- Trong `SetSysClockTo72()`: vòng chờ HSE có giới hạn (`HSE_STARTUP_TIMEOUT`); hai vòng chờ PLLRDY và SWS **không có giới hạn**. PLL không khóa thì CPU kẹt ngay trong SystemInit.
- `ClockError` và các vòng chờ có giới hạn trong main.c chỉ có tác dụng sau khi đã vào main.
- `SystemCoreClockUpdate()` tính lại HCLK từ cấu hình RCC. `SystemCoreClock` là biến, không phải thanh ghi đo tần số.

## Thực hành từng bước

### Bước 1 – Build project

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
make
```

### Bước 2 – Xem Reset_Handler gọi gì

```bash
arm-none-eabi-objdump -d output/gnu/Og/firmware.elf | grep -A40 "<Reset_Handler>:" | grep -E "bl|bx"
```

**Kết quả mong đợi:** `bl SystemInit` đứng trước `bl main`.

### Bước 3 – Tìm các vòng chờ trong SetSysClockTo72

`SetSysClockTo72()` bắt đầu ở dòng 986 của `system_stm32f10x.c`.

```bash
sed -n 986,1080p platform/CMSIS/DeviceSupport/system_stm32f10x.c | grep -n "while\|HSE_STARTUP_TIMEOUT"
```

**Kết quả mong đợi:** vòng `do … while` đầu có `HSE_STARTUP_TIMEOUT`; hai vòng `while` cho `RCC_CR_PLLRDY` và SWS không có bộ đếm. Vòng `PLL2RDY` thuộc dòng connectivity line, không dùng cho STM32F103C8.

### Bước 4 – Cấu hình đích và giới hạn chờ HSE

```bash
grep -n "SYSCLK_FREQ_72MHz  \|define HSE_STARTUP_TIMEOUT" platform/CMSIS/DeviceSupport/system_stm32f10x.c platform/CMSIS/DeviceSupport/stm32f10x.h
```

## Ví dụ output thật

```text
 8000132:	f000 f98b 	bl	800044c <SystemInit>
 8000136:	f000 f82b 	bl	8000190 <main>
 800013a:	4770      	bx	lr
```

```text
14:  } while((HSEStatus == 0) && (StartUpCounter != HSE_STARTUP_TIMEOUT));
57:    while((RCC->CR & RCC_CR_PLL2RDY) == 0)
77:    while((RCC->CR & RCC_CR_PLLRDY) == 0)
86:    while ((RCC->CFGR & (uint32_t)RCC_CFGR_SWS) != (uint32_t)0x08)
```

```text
platform/CMSIS/DeviceSupport/system_stm32f10x.c:114:#define SYSCLK_FREQ_72MHz  72000000
platform/CMSIS/DeviceSupport/stm32f10x.h:127:  #define HSE_STARTUP_TIMEOUT    ((uint16_t)0x0500)   /*!< Time out for HSE start up */
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Vào main là CPU chắc chắn chạy 72 MHz. → **Thực tế:** HSE không sẵn sàng thì CPU có thể vẫn ở HSI.
- **Hiểu sai:** ClockError trong main bắt được mọi lỗi clock. → **Thực tế:** vòng chờ PLLRDY và SWS trong SystemInit không giới hạn; kẹt ở đó thì chưa tới main.
- **Hiểu sai:** SystemCoreClock là thanh ghi đo tần số. → **Thực tế:** là biến CMSIS, tính từ cấu hình RCC.

## Tự kiểm tra

1. **Sau reset, nguồn SYSCLK mặc định là gì?** Đáp án: HSI.
2. **Ai gọi SystemInit?** Đáp án: Reset_Handler trong startup, trước khi gọi main.
3. **Vòng chờ nào trong SetSysClockTo72 có giới hạn?** Đáp án: chỉ vòng chờ HSE; vòng chờ PLLRDY và SWS không giới hạn.

## Tóm tắt

- Reset → HSI → SystemInit có thể đổi sang PLL → main.
- Tần số lúc vào main phụ thuộc cả code lẫn board.
- Biến SystemCoreClock là kết quả tính, không phải phép đo.

## Đọc tiếp

Chương 03 – Các nguồn oscillator.

Dựa trên Bài 08 – RCC và Clock Tree
