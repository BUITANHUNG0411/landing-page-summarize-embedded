---
status: ai-draft
---
# Chương 06 – Clock Tree tổng thể

> Bạn sẽ học: SYSCLK đi qua AHB thành HCLK, rồi tách thành PCLK1, PCLK2, Timer và ADC · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: SPL, firmware.elf → grep, nm → hai hàm tính clock có trong firmware

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Clock Tree không phải một con số. Mỗi ngoại vi nằm ở một nhánh khác nhau, nên phải biết nhánh nào lấy từ đâu.

## Khái niệm cần nắm

- **Clock Tree**: mạng phân phối clock trong chip.
- SYSCLK → bộ chia AHB → **HCLK**. HCLK cấp CPU, bus AHB, và là đầu vào của hai bộ chia APB.
- APB1 → **PCLK1**; APB2 → **PCLK2**.
- Timer và ADC có bộ chọn, bộ chia riêng.
- Clock gate bật riêng. Tần số nguồn vẫn tính được dù ngoại vi chưa bật.
- Sơ đồ đầy đủ còn USB, RTC, watchdog, MCO, SysTick. Bài này chỉ xét CPU/AHB, APB, Timer, ADC.
- SysTick chọn AHB hoặc AHB/8; firmware bài không đổi. Bài không bật USB.
- Firmware dùng hai hàm tính: `SystemCoreClockUpdate()` (CMSIS, ra HCLK) và `RCC_GetClocksFreq()` (SPL, ra cả 5 tần số).

## Thực hành từng bước

### Bước 1 – Tìm hai hàm tính clock

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "^void RCC_GetClocksFreq\|^void SystemCoreClockUpdate" platform/SPL/src/stm32f10x_rcc.c platform/CMSIS/DeviceSupport/system_stm32f10x.c; arm-none-eabi-nm -S output/gnu/Og/firmware.elf | grep -E "RCC_GetClocksFreq|SystemCoreClockUpdate"
```

**Kết quả mong đợi:** mỗi hàm có định nghĩa trong source và có ký hiệu trong ELF.

## Ví dụ output thật

```text
platform/SPL/src/stm32f10x_rcc.c:908:void RCC_GetClocksFreq(RCC_ClocksTypeDef* RCC_Clocks)
platform/CMSIS/DeviceSupport/system_stm32f10x.c:305:void SystemCoreClockUpdate (void)
080006c4 000000b8 T RCC_GetClocksFreq
0800049c 00000094 T SystemCoreClockUpdate
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** APB lấy clock trực tiếp từ PLL. → **Thực tế:** APB chia từ HCLK.
- **Hiểu sai:** Ngoại vi chưa bật gate thì không có tần số. → **Thực tế:** tần số nguồn vẫn tính được; gate chỉ cho clock đi qua.
- **Hiểu sai:** Hai hàm tính clock đo tần số thật. → **Thực tế:** chúng tính từ RCC_CFGR và hằng HSI_VALUE, HSE_VALUE.

## Tự kiểm tra

1. **HCLK lấy từ đâu?** Đáp án: SYSCLK qua bộ chia AHB.
2. **PCLK1 và PCLK2 lấy từ đâu?** Đáp án: HCLK qua bộ chia APB1 và APB2.
3. **Hàm nào cho cả ADCCLK?** Đáp án: RCC_GetClocksFreq của SPL.

## Tóm tắt

- SYSCLK → HCLK → PCLK1, PCLK2.
- Timer, ADC có nhánh riêng.
- Gate và tần số là hai chuyện.

## Đọc tiếp

Chương 07 – Prescaler AHB/APB.

Dựa trên Bài 08 – RCC và Clock Tree
