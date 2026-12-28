---
status: ai-draft
---
# Chương 02 – CPU khởi động và hệ thống clock

> Bạn sẽ học: startup ST gọi SystemInit trước main, và đường HSE 8 MHz → PLL ×9 → 72 MHz · Cần biết trước: chương 01, Bài 04 · Đầu vào → Công cụ → Đầu ra: startup_stm32f10x_md.s, firmware.elf → grep, objdump → bl SystemInit, bl main

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

`main.c` không gọi `SystemInit()`. Bạn cần biết clock được cấu hình ở đâu và khi nào.

## Khái niệm cần nắm

- Reset: CPU đọc word 0 của vector (MSP = 0x20005000) và word 1 (Reset_Handler).
- Startup ST (`startup_stm32f10x_md.s`): copy `.data`, xóa `.bss`, `bl SystemInit`, rồi `bl main`.
- **Không** gọi lại `SystemInit()` trong main. `SystemCoreClockUpdate()` chỉ tính lại biến, bài LED không dùng.
- `system_stm32f10x.c` có `#define SYSCLK_FREQ_72MHz 72000000`: chọn nhánh code, không chứng minh chip chạy 72 MHz.
- Nếu HSE 8 MHz chạy: bật HSE, chờ HSERDY, Flash 2 wait state, PLL = HSE × 9, chờ PLLRDY, chọn PLL.

| Tên | HSE 8 MHz + PLL ×9 | Ý nghĩa |
|---|---:|---|
| HSI | 8 MHz | RC nội, nguồn sau reset |
| HSE | 8 MHz | Thạch anh ngoài |
| SYSCLK | 72 MHz | Clock hệ thống |
| HCLK | 72 MHz | AHB /1 |
| PCLK1 | 36 MHz | APB1, AHB /2 |
| PCLK2 | 72 MHz | APB2, AHB /1 |

- Ba tầng dễ nhầm: macro chọn code; `SystemInit()` ghi RCC; bit `SWS`, `HSERDY`, `PLLRDY` mới cho biết trạng thái thật.
- `SystemCoreClock` là biến; gán 72000000 không tạo dao động. Trong ELF này linker có thể bỏ nó vì không ai dùng.

## Thực hành từng bước

### Bước 1 – Tìm hai lệnh gọi trong startup

```bash
cd ~/Github_Project/learning-stm32/Bai_07_GPIO_Thu_Vien_SPL/project
make OPT=-Og all
grep -n "bl.*SystemInit\|bl.*main" platform/CMSIS/DeviceSupport/startup_stm32f10x_md.s
```

### Bước 2 – Thấy chúng trong ELF

```bash
arm-none-eabi-objdump -d output/gnu/Og/firmware.elf | grep -n -A40 "<Reset_Handler>:" | grep -E "bl|blx|bx" | head
arm-none-eabi-objdump -s --start-address=0x08000000 --stop-address=0x08000010 output/gnu/Og/firmware.elf | tail -1
```

### Bước 3 – Macro clock và phép nhân

```bash
grep -n "^#define SYSCLK_FREQ_72MHz" platform/CMSIS/DeviceSupport/system_stm32f10x.c
echo $(( 8 * 9 )) MHz SYSCLK, $(( 72 / 2 )) MHz PCLK1
arm-none-eabi-nm -n output/gnu/Og/firmware.elf | grep -cE " SystemCoreClock$"
```

**Kết quả mong đợi:** `bl SystemInit` rồi `bl main`; vector `00500020 0d010008`; 72 MHz, 36 MHz; SystemCoreClock không có trong ELF (đếm 0).

## Cần mạch – tạm bỏ qua

Đọc `x/wx 0x40021000` (RCC_CR) và `x/wx 0x40021004` (RCC_CFGR) trong GDB để giải mã HSERDY, PLLRDY, SWS. Giáo trình ghi một lần đo `RCC_CFGR = 0x001D040A`. Chưa đo lại trên board.

## Ví dụ output thật

```text
93:  bl  SystemInit 	
95:	bl	main
```

```text
34- 8000132:	f000 f8bd 	bl	80002b0 <SystemInit>
35- 8000136:	f000 f821 	bl	800017c <main>
36- 800013a:	4770      	bx	lr
```

```text
 8000000 00500020 0d010008 51010008 51010008  .P. ....Q...Q...
```

```text
114:#define SYSCLK_FREQ_72MHz  72000000
72 MHz SYSCLK, 36 MHz PCLK1
0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Phải gọi SystemInit trong main. → **Thực tế:** startup đã gọi trước main.
- **Hiểu sai:** Có #define 72MHz là chip chạy 72 MHz. → **Thực tế:** phải đọc HSERDY, PLLRDY, SWS.
- **Hiểu sai:** SystemCoreClock là thanh ghi. → **Thực tế:** là biến C.
- **Hiểu sai:** SystemCoreClockUpdate đo clock. → **Thực tế:** chỉ tính lại từ RCC và hằng số.
- **Hiểu sai:** Thiếu symbol SystemCoreClock là lỗi clock. → **Thực tế:** linker bỏ vì không ai dùng.

## Tự kiểm tra

1. **Ai gọi SystemInit?** Đáp án: Reset_Handler trong startup, trước bl main.
2. **PLL = HSE × 9 với HSE 8 MHz cho SYSCLK bao nhiêu?** Đáp án: 72 MHz.
3. **PCLK1 trong trường hợp đó là bao nhiêu?** Đáp án: 36 MHz, AHB chia 2.
4. **Bit nào cho biết nguồn SYSCLK thật?** Đáp án: SWS[3:2] trong RCC_CFGR.
5. **SystemCoreClock = 72000000 có chứng minh chip chạy 72 MHz không?** Đáp án: Không.

## Tóm tắt

- Startup gọi SystemInit rồi main.
- 8 MHz × 9 = 72 MHz nếu HSE chạy.
- Macro, thanh ghi RCC và biến là ba tầng khác nhau.
- Đọc RCC thật cần board.

## Đọc tiếp

Chương 03: bus, địa chỉ thanh ghi và RCC.

Dựa trên Bài 07 – Dùng STM32F10x SPL để điều khiển GPIO
