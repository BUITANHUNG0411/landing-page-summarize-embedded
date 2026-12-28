---
status: ai-draft
---
# Chương 04 – SysTick và Project 02

> Bạn sẽ học: SysTick 24 bit của Cortex-M3, CTRL, LOAD, VAL, tính reload từ HCLK, SysTick_Config của CMSIS, TickCount và LED 500 tick, phép trừ unsigned khi tràn · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: HCLK 72, 36, 8 MHz → make, shell, gdb-multiarch → LOAD 71999, 35999, 7999, hiệu tràn 500

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Nhiều chương trình cần một nhịp thời gian đều. SysTick có sẵn trong lõi; tính sai reload là tick nhanh hoặc chậm gấp nhiều lần.

## Khái niệm cần nắm

- SysTick: bộ đếm giảm 24 bit trong lõi, không phải TIM2/TIM3. CLKSOURCE = 1 chọn HCLK, 0 chọn HCLK/8.
- Đếm 1 → 0: set COUNTFLAG; nếu TICKINT = 1 thì tạo exception 15; nạp lại LOAD. LOAD = 3 → chu kỳ 4 clock. LOAD = 0 không tạo chuỗi định kỳ.
- CTRL 0xE000E010 (ENABLE bit 0, TICKINT bit 1, CLKSOURCE bit 2, COUNTFLAG bit 16), LOAD 0xE000E014, VAL 0xE000E018, CALIB 0xE000E01C. Đọc CTRL xóa COUNTFLAG; ghi VAL xóa bộ đếm và COUNTFLAG.
- Tick = HCLK / (LOAD + 1). Chương trình dùng HCLK và SystemCoreClock, không dùng TENMS.

| HCLK | Cycles | LOAD | Tick |
|---|---:|---:|---:|
| 8 MHz | 8.000 | 7.999 | 1 ms |
| 36 MHz | 36.000 | 35.999 | 1 ms |
| 72 MHz | 72.000 | 71.999 | 1 ms |

- `SysTick_Config(ticks)`: nhận số clock, ghi LOAD = ticks − 1, ưu tiên thấp nhất (15 → byte 0xE000ED23 = 0xF0), VAL = 0, CTRL = 7. Comment "Cortex-M0" trong thư viện là lỗi chú thích.
- CMSIS này không chặn ticks = 0 (trừ dưới) và ticks = 1 (LOAD 0). Project chặn: miền hợp lệ 2..0xFFFFFF.
- Main Project 02: khởi tạo LED → `SystemCoreClockUpdate()`, kiểm chia hết cho 1000 → kiểm reload → `SysTick_Config()` → đọc snapshot TickCount → đổi LED khi đủ 500 tick.
- `SystemCoreClock` là biến RAM tính từ SWS, PLL, HPRE; không phải thanh ghi đo tần số.

| TickError | Điều kiện | Trạng thái |
|---|---|---|
| TICK_ERROR_NONE | Chưa ghi lỗi | Kiểm thêm đã qua SysTick_Config chưa |
| TICK_ERROR_CLOCK | HCLK = 0 hoặc không chia hết 1000 | Dừng trước khi bật SysTick |
| TICK_ERROR_RELOAD | Cycles < 2 hoặc > 0xFFFFFF | Dừng trước API |
| TICK_ERROR_CONFIG | SysTick_Config trả khác 0 | Dừng ở nhánh lỗi |

- `SysTick_Handler` chỉ `TickCount++`. Main so `CurrentTick − LastLedTick ≥ 500`, lưu `LastLedTick = CurrentTick`, đổi LED, tăng `LedToggleCount`. Không chạy bù kỳ đã lỡ; chu kỳ bật/tắt đầy đủ 1000 tick.
- Phép trừ unsigned 32 bit là modulo 2³²: LastLedTick 0xFFFFFF00, CurrentTick 0x000000F4 → 256 + 244 = 500.
- TickCount không phải đồng hồ thời gian thực; halt hoặc mask lâu có thể gộp nhiều lần đếm.
- Script `tools/systick_clock_profiles.gdb` đổi clock trước `SystemCoreClockUpdate()` (biến môi trường `B09_CLOCK` 72, 36, 8); dùng mốc dòng 85, 122, 138.

## Thực hành từng bước

### Bước 1 – Build Project 02 bản Og

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
make -C project02 clean >/dev/null; make -C project02 OPT=-Og all >/dev/null 2>&1; echo "exit $?"; arm-none-eabi-size project02/output/gnu/Og/firmware.elf; ls -l project02/output/gnu/Og/firmware.bin | awk "{ print \$5, \"byte BIN\" }"; arm-none-eabi-nm -n project02/output/gnu/Og/firmware.elf | grep -E "SysTick_Handler|Tick|Led|SystemCoreClock$"
```

**Kết quả mong đợi:** BIN 1280 byte.

### Bước 2 – Vector SysTick trỏ tới handler

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
vec(){ arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000000+$2*4)) --stop-address=$((0x08000004+$2*4)) $1 | tail -1 | awk "{ print \$2 }"; }; echo "word 15: $(vec project02/output/gnu/Og/firmware.elf 15)"
```

**Kết quả mong đợi:** 55010008 là 0x08000155 = SysTick_Handler + 1.

### Bước 3 – LOAD theo HCLK

```bash
for h in 8 36 72; do c=$(( h * 1000 )); printf "HCLK %2d MHz: cycles %d, LOAD %d (0x%X)\n" $h $c $(( c - 1 )) $(( c - 1 )); done; printf "CTRL = %d, uu tien SysTick = 0x%02X\n" $(( 1 | 1<<1 | 1<<2 )) $(( 15 << 4 ))
```

**Kết quả mong đợi:** 72 MHz: LOAD 71999 = 0x1193F; CTRL 7; 0xF0.

### Bước 4 – Phép trừ unsigned khi TickCount tràn

```bash
last=0xFFFFFF00; cur=0x000000F4; d=$(( (cur - last) & 0xFFFFFFFF )); printf "hieu = 0x%X = %d tick\n" $d $d; awk "BEGIN { printf \"tran sau %.1f ngay o 1000 tick/s\\n\", 4294967296 / 1000 / 86400 }"
```

**Kết quả mong đợi:** 0x1F4 = 500; khoảng 49,7 ngày.

### Bước 5 – Ba mốc dòng của script đổi clock

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
cd project02 && gdb-multiarch -q -nx -batch -ex "info line src/main.c:85" -ex "info line src/main.c:122" -ex "info line src/main.c:138" output/gnu/Og/firmware.elf
```

## Cần mạch – tạm bỏ qua

- Nạp `bash tools/flash_lab.sh flash "$BACKUP_DIR" project02`; GDB `thbreak src/main.c:122`, `continue`.
- Kết quả mong đợi (course): SystemCoreClock = 72000000, SysTickCycles = 72000, LOAD = 71999 (0x1193F), CTRL & 7 = 7, byte 0xE000ED23 = 0xF0.
- `thbreak *SysTick_Handler`: VECTACTIVE = 15, LR = 0xFFFFFFF9; TickCount tăng từ 0 lên 1 khi về main.
- `thbreak src/main.c:138`: LastLedTick ít nhất 500, ODR13 = 0; hai lần cập nhật liên tiếp cách nhau 500 tick.
- `B09_CLOCK=36` và `B09_CLOCK=8` với `tools/systick_clock_profiles.gdb`: LOAD 35999 và 7999. `B09_CLOCK=72` có bước đặt TickCount và LastLedTick = 0xFFFFFF00: sau tràn cả hai đọc 0xF4, hiệu 0x1F4 = 500.
- Chưa chạy trên board.

## Ví dụ output thật

```text
exit 0
   text	   data	    bss	    dec	    hex	filename
   1276	      4	     20	   1300	    514	project02/output/gnu/Og/firmware.elf
1280 byte BIN
08000154 T SysTick_Handler
20000000 D SystemCoreClock
20000004 B TickError
20000008 B SysTickCycles
2000000c B LedToggleCount
20000010 B LastLedTick
20000014 B TickCount
```

```text
word 15: 55010008
```

```text
HCLK  8 MHz: cycles 8000, LOAD 7999 (0x1F3F)
HCLK 36 MHz: cycles 36000, LOAD 35999 (0x8C9F)
HCLK 72 MHz: cycles 72000, LOAD 71999 (0x1193F)
CTRL = 7, uu tien SysTick = 0xF0
```

```text
hieu = 0x1F4 = 500 tick
tran sau 49.7 ngay o 1000 tick/s
```

```text
Line 85 of "src/main.c" starts at address 0x8000198 <main+52> and ends at 0x800019c <main+56>.
Line 122 of "src/main.c" starts at address 0x800021c <main+184> and ends at 0x8000220 <main+188>.
Line 138 of "src/main.c" starts at address 0x8000214 <main+176> and ends at 0x800021c <main+184>.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** SysTick là một timer ngoại vi APB. → **Thực tế:** là bộ đếm 24 bit trong lõi Cortex-M3.
- **Hiểu sai:** SysTick_Config nhận giá trị ghi thẳng vào LOAD. → **Thực tế:** nhận số clock; LOAD = ticks − 1.
- **Hiểu sai:** Ghi một số vào VAL để bắt đầu đếm từ số đó. → **Thực tế:** ghi bất kỳ giá trị nào cũng xóa VAL và COUNTFLAG.
- **Hiểu sai:** TickCount là đồng hồ thời gian thực tuyệt đối. → **Thực tế:** halt hoặc mask lâu có thể gộp tick.
- **Hiểu sai:** So toàn bộ CTRL với 7. → **Thực tế:** đọc CTRL có thể xóa COUNTFLAG; chỉ so CTRL & 7.

## Tự kiểm tra

1. **HCLK 72 MHz, tick 1 ms thì LOAD bằng bao nhiêu?** Đáp án: LOAD = 71999 (0x1193F).
2. **Byte ưu tiên SysTick sau SysTick_Config là gì?** Đáp án: 0xF0 tại 0xE000ED23.
3. **LastLedTick 0xFFFFFF00, CurrentTick 0x000000F4: hiệu unsigned bằng bao nhiêu?** Đáp án: 0x1F4, tức 500 tick.
4. **TICK_ERROR_CLOCK xảy ra khi nào?** Đáp án: khi HCLK bằng 0 hoặc không chia hết cho 1000.

## Tóm tắt

- Tick = HCLK / (LOAD + 1).
- SysTick_Config ghi LOAD, ưu tiên, VAL, CTRL.
- Phép trừ unsigned vẫn đúng khi tràn.

## Đọc tiếp

Chương 05 – Chẩn đoán và kết thúc

Dựa trên Bài 09 – Ngắt ngoài EXTI, NVIC và SysTick
