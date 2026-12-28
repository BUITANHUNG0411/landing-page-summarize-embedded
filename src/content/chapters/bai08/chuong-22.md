---
status: ai-draft
---
# Chương 22 – Xử lý lỗi

> Bạn sẽ học: đọc triệu chứng lỗi clock và kiểm tra theo thứ tự · Cần biết trước: Chương 21 · Đầu vào → Công cụ → Đầu ra: firmware.elf, stm32f10x.h → grep, objdump → HSE_VALUE, 7 chỗ gọi StopOnClockError, vòng lặp dừng

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Lỗi clock thường biểu hiện ở chỗ khác: UART sai baud, Timer nhanh gấp đôi, ADC đọc sai. Cần biết kiểm tra từ đâu.

## Khái niệm cần nắm

| Triệu chứng | Kiểm tra trước | Cách xử lý |
|---|---|---|
| ST-Link không nhận | USB, GND, nguồn, SWDIO/SWCLK, quyền thiết bị | Đóng server khác, giảm tốc SWD, nối lại, probe |
| Unexpected idcode | Debug Port ID, chip ID và dung lượng | Chỉ chọn CPUTAPID phù hợp board đã xác minh |
| Không dừng tại breakpoint | ELF và BIN cùng build, số dòng, CPU chạy hay halt | Kiểm tra hash, list, reset halt, thbreak |
| ClockError HSE_READY | HSEON/HSERDY, HSEBYP, tinh thể, nguồn | Giữ nguồn đang chạy, kiểm tra mạch dao động, reset |
| HSE ready nhưng tần số tính sai | HSE_VALUE so với tinh thể thật | Sửa hằng cho đúng phần cứng |
| PLLRDY = 0 | PLLON, nguồn PLL, cấu hình trước khi bật | Không chọn PLL khi chưa ready |
| SW khác SWS | READY và trường nguồn | Chờ xác nhận; không tắt nguồn cũ |
| UART sai baud | PCLK1/PCLK2 và BRR | Tính lại USART sau khi đổi clock |
| Timer nhanh gấp đôi | PPRE1/PPRE2, quy tắc ×2 | Tính TIMxCLK trước PSC/ARR |
| ADCCLK 36 MHz | ADCPRE và gate ADC | Chỉnh bộ chia trước khi bật ADC |

- HSE_VALUE chỉ là hằng cho phép tính; nó không làm oscillator khởi động.
- GDB không dừng ở dòng 88: Ctrl+C, rồi `info registers pc`, `bt`, `info line *$pc`, đọc RCC_CR và RCC_CFGR. PC trong vòng chờ PLLRDY hoặc SWS của SystemInit nghĩa là lỗi xảy ra trước main.
- Giáo trình có thử lỗi có kiểm soát: tắt HSEON bằng GDB lúc firmware đang chờ HSERDY, khi CPU chạy HSI và PLL đã tắt. Kết quả `CLOCK_ERROR_HSE_READY`, SYSCLK giữ HSI. Không cần làm để hoàn thành bài; không sửa HSEON khi HSE hay PLL đang cấp SYSCLK.

## Thực hành từng bước

### Bước 1 – Xem HSE_VALUE mà phép tính đang dùng

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define HSE_VALUE" platform/CMSIS/DeviceSupport/stm32f10x.h
```

### Bước 2 – Xem StopOnClockError kết thúc thế nào

```bash
arm-none-eabi-objdump -d output/gnu/Og/firmware.elf | grep -c "<StopOnClockError>$"; arm-none-eabi-objdump -d --start-address=0x08000174 --stop-address=0x08000190 output/gnu/Og/firmware.elf | grep -E "^ 80"
```

**Kết quả mong đợi:** số đầu là số chỗ gọi hàm trong firmware (7 loại lỗi). Hàm ghi mã lỗi vào `ClockError` (0x20000054), gọi `GPIO_ResetBits` cho PC13 (0x2000) để LED sáng, rồi `b.n` nhảy về chính nó: dừng vĩnh viễn.

## Cần mạch – tạm bỏ qua

- Mọi bước chẩn đoán bằng ST-Link, OpenOCD, GDB trên chip và thử lỗi HSE. Chưa chạy trên board.

## Ví dụ output thật

```text
116:  #define HSE_VALUE    ((uint32_t)25000000) /*!< Value of the External oscillator in Hz */
118:  #define HSE_VALUE    ((uint32_t)8000000) /*!< Value of the External oscillator in Hz */
```

```text
7
 8000174:	b508      	push	{r3, lr}
 8000176:	4b04      	ldr	r3, [pc, #16]	@ (8000188 <StopOnClockError+0x14>)
 8000178:	7018      	strb	r0, [r3, #0]
 800017a:	f44f 5100 	mov.w	r1, #8192	@ 0x2000
 800017e:	4803      	ldr	r0, [pc, #12]	@ (800018c <StopOnClockError+0x18>)
 8000180:	f000 fa30 	bl	80005e4 <GPIO_ResetBits>
 8000184:	e7fe      	b.n	8000184 <StopOnClockError+0x10>
 8000186:	bf00      	nop
 8000188:	20000054 	.word	0x20000054
 800018c:	40011000 	.word	0x40011000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Sửa HSE_VALUE giúp HSE khởi động. → **Thực tế:** HSE_VALUE chỉ dùng trong phép tính phần mềm.
- **Hiểu sai:** Không dừng ở dòng 88 là lỗi GDB. → **Thực tế:** CPU có thể kẹt trong vòng chờ của SystemInit.
- **Hiểu sai:** Timer nhanh gấp đôi là do PSC sai. → **Thực tế:** hay gặp nhất là quên quy tắc ×2 khi APB khác /1.

## Tự kiểm tra

1. **HSE ready mà tần số tính ra sai thì kiểm tra gì trước?** Đáp án: HSE_VALUE có khớp tinh thể thật không.
2. **PC nằm trong vòng chờ PLLRDY của SystemInit nói lên điều gì?** Đáp án: lỗi xảy ra trước main, ClockError chưa kịp cập nhật.
3. **StopOnClockError có tự phục hồi không?** Đáp án: Không; nó ghi lỗi, bật LED rồi dừng trong vòng lặp.

## Tóm tắt

- Đọc triệu chứng, rồi đọc RCC_CR, RCC_CFGR.
- HSE_VALUE phải khớp phần cứng.
- Lỗi clock lộ ra ở UART, Timer, ADC.

## Đọc tiếp

Bài 09: Ngắt ngoài EXTI, NVIC và SysTick.

Dựa trên Bài 08 – RCC và Clock Tree
