---
status: ai-draft
---
# Chương 17 – Bước 5–8: HSE + PLL 72 MHz

> Bạn sẽ học: thứ tự HSE → Flash → bộ chia → PLL → chọn PLL · Cần biết trước: Chương 16 · Đầu vào → Công cụ → Đầu ra: main.c → grep, gdb-multiarch (không cần board) → thứ tự API từ dòng 171 tới 241

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tăng tốc lên 72 MHz phải chuẩn bị Flash và bộ chia trước. Làm ngược, Flash hoặc APB1 sẽ chạy quá giới hạn.

## Khái niệm cần nắm

- Bật HSE bằng `RCC_HSE_ON` (tinh thể, không bypass). Chờ HSERDY = 1, CPU vẫn chạy HSI.
- Đặt latency 2 và bật prefetch.
- Đặt AHB /1, APB1 /2, APB2 /1, ADC /6 **trước** khi tăng SYSCLK.
- Cấu hình PLL HSE/1 ×9 khi PLL đang tắt.
- Bật PLL, chờ PLLRDY = 1.
- Chọn PLL, chờ SWS = PLL. Lưu `PllClocks`.
- Bỏ vòng chờ PLLRDY hoặc SWS thì chương trình có thể chạy tiếp với giả định sai là đã 72 MHz.

## Thực hành từng bước

### Bước 1 – Liệt kê các API theo thứ tự

Số dòng trong output đếm từ dòng 171 của main.c.

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
sed -n 171,241p src/main.c | grep -n "RCC_\|FLASH_\|ClockStage"
```

### Bước 2 – Kiểm tra ba dòng breakpoint 213, 228, 241

```bash
gdb-multiarch -q -nx -batch -ex "info line src/main.c:213" -ex "info line src/main.c:228" -ex "info line src/main.c:241" output/gnu/Og/firmware.elf
```

## Cần mạch – tạm bỏ qua

- `thbreak src/main.c:241`, `continue`, `p PllClocks`, đọc CR, CFGR, ACR, rồi `p/x (*(unsigned int *)0x40021004) & 3` và `p/x ((*(unsigned int *)0x40021004) >> 2) & 3`.
- **Kết quả mong đợi** (giáo trình, trên board): 72/72/36/72/12 MHz; CR = 0x03039F83; CFGR = 0x001D840A; ACR = 0x32; hai biểu thức cuối đều 0x2.
- Ba trạng thái PLL: dòng 213 (đã cấu hình, chưa bật) CR = 0x00039F83, CFGR = 0x001D8400; dòng 228 (đã khóa, chưa chọn) CR = 0x03039F83, CFGR = 0x001D8400; dòng 241 (đã chọn) CFGR = 0x001D840A. Chưa chạy trên board.

## Ví dụ output thật

```text
5:    RCC_HSEConfig(RCC_HSE_ON);
7:    while (RCC_GetFlagStatus(RCC_FLAG_HSERDY) == RESET)
20:    FLASH_SetLatency(FLASH_Latency_2);
21:    FLASH_PrefetchBufferCmd(FLASH_PrefetchBuffer_Enable);
29:    RCC_HCLKConfig(RCC_SYSCLK_Div1);
30:    RCC_PCLK1Config(RCC_HCLK_Div2);
31:    RCC_PCLK2Config(RCC_HCLK_Div1);
32:    RCC_ADCCLKConfig(RCC_PCLK2_Div6);
36:     * RCC_PLLConfig chỉ ghi PLLSRC/PLLXTPRE/PLLMUL, chưa bật PLL.
38:    RCC_PLLConfig(RCC_PLLSource_HSE_Div1, RCC_PLLMul_9);
43:    RCC_PLLCmd(ENABLE);
45:    while (RCC_GetFlagStatus(RCC_FLAG_PLLRDY) == RESET)
55:     * RCC_GetSYSCLKSource trả về trường SWS ở vị trí bit 3:2,
56:     * không phải giá trị SW mà RCC_SYSCLKConfig nhận vào.
58:    RCC_SYSCLKConfig(RCC_SYSCLKSource_PLLCLK);
60:    while (RCC_GetSYSCLKSource() != RCC_CFGR_SWS_PLL)
70:    RCC_GetClocksFreq(&PllClocks);
71:    ClockStage = CLOCK_STAGE_PLL;
```

```text
Line 213 of "src/main.c" starts at address 0x80002d2 <main+322> and ends at 0x80002d8 <main+328>.
Line 228 of "src/main.c" starts at address 0x80002f0 <main+352> and ends at 0x80002f6 <main+358>.
Line 241 of "src/main.c" starts at address 0x8000318 <main+392> and ends at 0x800031e <main+398>.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Chọn PLL rồi mới đặt latency. → **Thực tế:** latency 2 phải có trước khi SYSCLK lên 72 MHz.
- **Hiểu sai:** Bỏ vòng chờ PLLRDY cho nhanh. → **Thực tế:** có thể chọn PLL khi nó chưa khóa.
- **Hiểu sai:** Cấu hình PLL, bật PLL, chọn PLL là một việc. → **Thực tế:** là ba bước, thấy rõ qua ba mốc 213, 228, 241.

## Tự kiểm tra

1. **Ở dòng 228, CPU đang chạy nguồn nào?** Đáp án: vẫn HSI; PLL đã khóa nhưng chưa được chọn.
2. **Vì sao đặt APB1 /2 trước khi chọn PLL?** Đáp án: để PCLK1 không vượt 36 MHz khi SYSCLK lên 72 MHz.
3. **ADC /6 cho ADCCLK bao nhiêu ở mốc PLL?** Đáp án: 12 MHz.

## Tóm tắt

- HSE → Flash → bộ chia → PLL → chọn PLL.
- Chờ READY và SWS ở mỗi bước.
- Ba mốc GDB tách ba việc.

## Đọc tiếp

Chương 18 – Bước 9–10: chia bus và xử lý lỗi.

Dựa trên Bài 08 – RCC và Clock Tree
