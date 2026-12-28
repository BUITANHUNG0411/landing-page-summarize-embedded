---
status: ai-draft
---
# Chương 16 – Bước 3–4: chuyển về HSI 8 MHz

> Bạn sẽ học: trình tự an toàn để rời PLL và tắt HSE · Cần biết trước: Chương 15 · Đầu vào → Công cụ → Đầu ra: main.c → grep, gdb-multiarch (không cần board) → thứ tự API từ dòng 101 tới 169

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Không được tắt nguồn đang cấp SYSCLK. Muốn cấu hình lại PLL, trước hết CPU phải chạy bằng HSI.

## Khái niệm cần nắm

- Bật HSI, chờ HSIRDY. Mỗi lần đọc tăng `WaitCount`; chạm `ClockWaitLimit` thì dừng ở `StopOnClockError()`.
- Chọn HSI bằng SW, chờ SWS = HSI.
- Lúc này mới tắt PLL, chờ PLLRDY = 0.
- Tắt CSS, tắt HSE, chờ HSERDY = 0. Không tắt HSE trước khi PLL rời SYSCLK và đã tắt.
- Khi SYSCLK là HSI 8 MHz: HPRE, PPRE1, PPRE2 về /1; ADC /2; latency 0. Lưu `HsiClocks`.
- CFGR có thể vẫn giữ PLLMUL cũ dù PLL tắt. Bit PLLMUL không nói PLL đang chạy.

## Thực hành từng bước

### Bước 1 – Liệt kê các API theo thứ tự

Số dòng trong output đếm từ dòng 101 của main.c.

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
sed -n 101,169p src/main.c | grep -n "RCC_\|FLASH_\|ClockStage" 
```

### Bước 2 – Kiểm tra dòng breakpoint 169

```bash
gdb-multiarch -q -nx -batch -ex "info line src/main.c:169" output/gnu/Og/firmware.elf
```

## Cần mạch – tạm bỏ qua

- `thbreak src/main.c:169`, `continue`, `p HsiClocks`, đọc CR, CFGR, ACR, `p ClockError`.
- **Kết quả mong đợi** (giáo trình, trên board): 8/8/8/8/4 MHz; CR = 0x00009F83; CFGR = 0x001D0000; ACR = 0x30; HSIRDY = 1, PLLRDY = 0, HSERDY = 0, SWS = 0; ClockError = NONE. Chưa chạy trên board.

## Ví dụ output thật

```text
4:    RCC_HSICmd(ENABLE);
6:    while (RCC_GetFlagStatus(RCC_FLAG_HSIRDY) == RESET)
18:    RCC_SYSCLKConfig(RCC_SYSCLKSource_HSI);
20:    while (RCC_GetSYSCLKSource() != RCC_CFGR_SWS_HSI)
33:    RCC_PLLCmd(DISABLE);
35:    while (RCC_GetFlagStatus(RCC_FLAG_PLLRDY) == SET)
45:    RCC_ClockSecuritySystemCmd(DISABLE);
46:    RCC_HSEConfig(RCC_HSE_OFF);
48:    while (RCC_GetFlagStatus(RCC_FLAG_HSERDY) == SET)
61:    RCC_HCLKConfig(RCC_SYSCLK_Div1);
62:    RCC_PCLK1Config(RCC_HCLK_Div1);
63:    RCC_PCLK2Config(RCC_HCLK_Div1);
64:    RCC_ADCCLKConfig(RCC_PCLK2_Div2);
65:    FLASH_SetLatency(FLASH_Latency_0);
68:    RCC_GetClocksFreq(&HsiClocks);
69:    ClockStage = CLOCK_STAGE_HSI;
```

```text
Line 169 of "src/main.c" starts at address 0x8000278 <main+232> and ends at 0x800027e <main+238>.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Tắt HSE trước rồi mới rời PLL. → **Thực tế:** phải rời PLL, tắt PLL, rồi mới tắt HSE.
- **Hiểu sai:** CFGR còn PLLMUL = ×9 nghĩa là PLL đang chạy. → **Thực tế:** PLLON và PLLRDY trong RCC_CR mới cho biết.
- **Hiểu sai:** ClockWaitLimit là thời gian tính bằng ms. → **Thực tế:** là số lần đọc cờ.

## Tự kiểm tra

1. **Bước nào phải xong trước khi tắt PLL?** Đáp án: SWS xác nhận HSI đang cấp SYSCLK.
2. **Ở mốc HSI, latency Flash bao nhiêu?** Đáp án: bằng 0, vì SYSCLK 8 MHz.
3. **CFGR = 0x001D0000 có SWS bằng bao nhiêu?** Đáp án: bằng 0, tức HSI.

## Tóm tắt

- Chuyển về HSI, rồi tắt PLL, rồi tắt HSE.
- Chỉnh bộ chia và latency khi đã ở HSI.
- PLLMUL còn lại không có nghĩa PLL chạy.

## Đọc tiếp

Chương 17 – Bước 5–8: HSE + PLL 72 MHz.

Dựa trên Bài 08 – RCC và Clock Tree
