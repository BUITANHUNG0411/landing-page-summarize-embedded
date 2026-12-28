---
status: ai-draft
---
# Chương 08 – Thực hành — Bước 4: Terminal B mở GDB và đọc CPU/RAM

> Bạn sẽ học: dừng ở main, đọc biến trạng thái, buffer và thanh ghi ADC, DMA · Cần biết trước: Chương 07 · Đầu vào → Công cụ → Đầu ra: firmware.elf → shell, gdb-multiarch (không cần board), OpenOCD (cần board) → địa chỉ thanh ghi, địa chỉ buffer, các lệnh GDB

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

GDB cho thấy CPU, RAM và thanh ghi ngoại vi cùng lúc. Nhưng DMA vẫn có thể chạy khi CPU dừng, nên phải hiểu mình đang đọc gì.

## Khái niệm cần nắm

- Dừng ở đầu `main`: `AdcClockHz` có thể còn 0 vì `ConfigureAdcClock` chưa chạy.
- `continue`, chờ vài giây, Ctrl+C để tạm dừng CPU (không đóng GDB).
- `x/16uh &AdcSamples`: đọc 16 halfword không dấu. `x/wx`: đọc một word hex.
- Địa chỉ (RM0008): RCC_CFGR 0x40021004, ADC1_CR2 0x40012408, ADC1_DR 0x4001244C, DMA1_CCR1 0x40020008, CNDTR1 0x4002000C, CPAR1 0x40020010, CMAR1 0x40020014.
- CPU dừng không có nghĩa DMA dừng. Mảng đang chạy chưa phải snapshot.

## Thực hành từng bước

### Bước 1 – Tính địa chỉ thanh ghi từ base

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
grep -nE "define (ADC1_BASE|DMA1_BASE|DMA1_Channel1_BASE)" platform/CMSIS/DeviceSupport/stm32f10x.h; printf "ADC1_CR2    0x%08X\nADC1_DR     0x%08X\nDMA1_CCR1   0x%08X\nDMA1_CNDTR1 0x%08X\nDMA1_CPAR1  0x%08X\nDMA1_CMAR1  0x%08X\n" $((0x40012400+0x08)) $((0x40012400+0x4C)) $((0x40020000+0x08)) $((0x40020000+0x0C)) $((0x40020000+0x10)) $((0x40020000+0x14))
```

### Bước 2 – Xem địa chỉ buffer trong ELF

GDB đọc ELF, không cần board. CPAR1 phải trỏ tới ADC1_DR, CMAR1 tới đầu `AdcSamples`.

```bash
gdb-multiarch -q -nx -batch -ex "info address AdcSamples" -ex "p &AdcSamples[15]" -ex "info line main" output/gnu/Og/firmware.elf
```

## Cần mạch – tạm bỏ qua

- Terminal B: `gdb-multiarch output/gnu/Og/firmware.elf`, rồi `set pagination off`, `target extended-remote localhost:3333`, `monitor reset halt`, `thbreak main`, `continue`, `p/x $pc`, `p/x $sp`, `p AdcState`, `p AdcError`, `p AdcClockHz`, `p AdcClockDivider`.
- `continue`, chờ, Ctrl+C, rồi `p AdcState`, `p AdcError`, `p AdcClockHz`, `p DmaHalfCount`, `p DmaFullCount`, `p DmaErrorCount`, `p LastSample`, `x/16uh &AdcSamples`, và `x/wx` cho 0x40021004, 0x40012408, 0x4001244c, 0x40020008, 0x4002000c, 0x40020010, 0x40020014.
- **Kết quả mong đợi:** AdcState = ADC_STATE_RUNNING, AdcError = ADC_ERROR_NONE, AdcClockHz = 12000000 nếu PCLK2 72 MHz; DmaErrorCount = 0. Chưa chạy trên board.

## Ví dụ output thật

```text
1325:#define ADC1_BASE             (APB2PERIPH_BASE + 0x2400)
1341:#define DMA1_BASE             (AHBPERIPH_BASE + 0x0000)
1342:#define DMA1_Channel1_BASE    (AHBPERIPH_BASE + 0x0008)
ADC1_CR2    0x40012408
ADC1_DR     0x4001244C
DMA1_CCR1   0x40020008
DMA1_CNDTR1 0x4002000C
DMA1_CPAR1  0x40020010
DMA1_CMAR1  0x40020014
```

```text
Symbol "AdcSamples" is static storage at address 0x20000044.
$1 = (volatile uint16_t *) 0x20000062 <AdcSamples+30>
Line 249 of "src/main.c" starts at address 0x8000370 <main> and ends at 0x8000374 <main+4>.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** AdcClockHz = 0 ở đầu main là lỗi. → **Thực tế:** ConfigureAdcClock chưa chạy.
- **Hiểu sai:** CPU halt thì AdcSamples đứng yên. → **Thực tế:** DMA có thể vẫn ghi vào mảng.
- **Hiểu sai:** Ctrl+C đóng GDB. → **Thực tế:** Ctrl+C chỉ tạm dừng CPU.

## Tự kiểm tra

1. **x/16uh &AdcSamples đọc gì?** Đáp án: 16 halfword không dấu bắt đầu từ AdcSamples.
2. **Địa chỉ ADC1_DR là bao nhiêu?** Đáp án: 0x4001244C.
3. **Vì sao chưa gọi mảng đang chạy là snapshot?** Đáp án: DMA chạy độc lập, có thể ghi tiếp khi CPU dừng.

## Tóm tắt

- Đọc biến trạng thái trước.
- Tính đúng địa chỉ thanh ghi.
- CPU dừng, DMA chưa chắc dừng.

## Đọc tiếp

Chương 09 – Thực hành — Bước 5: Đóng băng buffer, quan sát và đánh giá.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
