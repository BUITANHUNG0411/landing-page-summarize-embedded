---
status: ai-draft
---
# Chương 05 – Chẩn đoán và kết thúc

> Bạn sẽ học: lần theo vì sao EXTI không xảy ra, CPU chưa tới main hoặc ISR, SysTick chạy nhanh hoặc chậm, và khôi phục board · Cần biết trước: Chương 03, Chương 04 · Đầu vào → Công cụ → Đầu ra: triệu chứng → shell, grep → chu kỳ tick sai, các lệnh ghi của script quan sát

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi ngắt không chạy, đoán bừa sẽ tốn thời gian. Đi theo đường nguồn → cờ → enable → vector → handler để biết yêu cầu dừng ở đâu.

## Khái niệm cần nắm

- **EXTI không xảy ra**: đọc GPIOA_IDR bit 0 trước. IDR0 không đổi → dây, điện trở kéo, cấu hình GPIO.
- IDR0 đổi nhưng PR0 = 0 khi CPU dừng → xem AFIO_EXTICR1, FTSR0, RTSR0. ISR đã chạy và xóa cờ thì PR0 = 0 không chứng minh không có cạnh; dừng trước ISR hoặc tắt IRQ6. SWIER0 tách đường GPIO khỏi EXTI/NVIC.
- PR0 set mà chưa vào ISR → IMR0, NVIC_ISER0, NVIC_ISPR0, PRIMASK, BASEPRI, ưu tiên, VTOR.
- ISR chạy liên tục → nguồn yêu cầu, cách xóa W1C, cạnh mới. Đếm không khớp số lần nhấn → bounce, cạnh bị gộp; không có debounce, không có hàng đợi.
- VECTACTIVE trong ICSR cho biết exception đang chạy; 0 ở Thread mode.
- **CPU chưa tới main hoặc ISR**: Ctrl+C rồi `info registers pc sp lr`, `bt`, `info line *$pc`. Kẹt trong SystemInit → HSE, PLL, SWS (Bài 08). PC trong Default_Handler → đối chiếu vector và tên handler.
- **SysTick nhanh hoặc chậm**: so SystemCoreClock với RCC_CFGR, đọc CLKSOURCE và LOAD, tính (LOAD + 1)/clock. HCLK 72 MHz mà LOAD 7999 (hardcode 8 MHz) → khoảng 0,111 ms.
- TickError = 0 chỉ xác nhận cấu hình phần mềm, không chứng nhận tần số đo thật.
- Tổng kết: Project 01 đi từ cạnh GPIO qua AFIO, EXTI, NVIC tới EXTI0_IRQHandler; Project 02 đi từ HCLK qua SysTick tới exception 15. Cùng cơ chế entry/return.

## Thực hành từng bước

### Bước 1 – Chu kỳ tick khi LOAD hardcode cho 8 MHz

```bash
awk "BEGIN { printf \"HCLK 72 MHz, LOAD 7999: %.3f ms\\nHCLK 72 MHz, LOAD 71999: %.3f ms\\n\", 8000 / 72e6 * 1e3, 72000 / 72e6 * 1e3 }"
```

**Kết quả mong đợi:** 0,111 ms và 1,000 ms.

### Bước 2 – Các phép kiểm trong script quan sát EXTI

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
grep -nE "^ *ck\(" tools/exti_observe.gdb | sed "s/^\([0-9]*:\) */\1 /" | head -14
```

**Kết quả mong đợi:** mỗi dòng ck(tên, giá trị đọc, giá trị mong đợi).

### Bước 3 – Lệnh sao lưu đọc bao nhiêu Flash

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
grep -nE "st-flash read" tools/flash_lab.sh | sed "s/  */ /g"; echo "0x10000 = $(( 0x10000 )) byte"
```

**Kết quả mong đợi:** 65.536 byte, đọc hai lần.

## Cần mạch – tạm bỏ qua

- Khi `continue` không tới điểm dừng: Ctrl+C, `info registers pc sp lr`, `bt`, `info line *$pc`.
- Khôi phục: `bash tools/flash_lab.sh restore "$BACKUP_DIR"`. Kết quả mong đợi: `PASS: restore readback`, so sánh đủ 65.536 byte. Không đổi option bytes.
- Chưa chạy trên board.

## Ví dụ output thật

```text
HCLK 72 MHz, LOAD 7999: 0.111 ms
HCLK 72 MHz, LOAD 71999: 1.000 ms
```

```text
32: ck("ICSR.VECTACTIVE",rd(0xe000ed04)&0x1ff,exc)
41: ck("Thread ICSR.VECTACTIVE",rd(0xe000ed04)&0x1ff,0)
45: ck("APB2 clock gates",rd(0x40021018)&0x15,0x15)
46: ck("PA0 CRL",rd(0x40010800)&15,8)
47: ck("PA0 pull up",rd(0x4001080c)&1,1)
48: ck("PC13 CRH",(rd(0x40011004)>>20)&15,2)
49: ck("LED off",rd(0x4001100c)&0x2000,0x2000)
50: ck("AFIO EXTICR1",rd(0x40010008)&15,0)
51: ck("EXTI IMR",rd(0x40010400)&1,1)
52: ck("EXTI EMR",rd(0x40010404)&1,0)
53: ck("EXTI RTSR",rd(0x40010408)&1,0)
54: ck("EXTI FTSR",rd(0x4001040c)&1,1)
55: ck("PRIGROUP",(rd(0xe000ed0c)>>8)&7,5)
56: ck("IRQ6 enable",rd(0xe000e100)&64,64)
```

```text
23: st-flash read "$d/before.bin" 0x08000000 0x10000 >&2
24: st-flash read "$d/before-check.bin" 0x08000000 0x10000 >&2
48: st-flash read "$tmp/readback.bin" 0x08000000 0x10000
0x10000 = 65536 byte
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PR0 = 0 chứng minh không có cạnh. → **Thực tế:** ISR có thể đã chạy và xóa cờ.
- **Hiểu sai:** LED không sáng thì xem NVIC trước. → **Thực tế:** đọc IDR0 trước để loại lỗi dây và GPIO.
- **Hiểu sai:** TickError = 0 chứng nhận tick đúng 1 ms thật. → **Thực tế:** chỉ xác nhận cấu hình phần mềm thành công.
- **Hiểu sai:** Ghi tất cả bit pending để chắc chắn sạch cờ. → **Thực tế:** không ghi tất cả bit pending hoặc reset ngoại vi tùy ý.

## Tự kiểm tra

1. **Nhấn nút mà LED không đổi, bước kiểm đầu tiên là gì?** Đáp án: đọc GPIOA_IDR bit 0 xem PA0 có đổi mức không.
2. **HCLK 72 MHz mà LOAD 7999 thì tick dài bao nhiêu?** Đáp án: khoảng 0,111 ms.
3. **PC nằm trong Default_Handler gợi ý điều gì?** Đáp án: vector hoặc tên handler không khớp với ELF.
4. **Công cụ khôi phục kiểm gì sau khi ghi lại Flash?** Đáp án: đọc ngược và so sánh đủ 65.536 byte với ảnh gốc.

## Tóm tắt

- Đi theo nguồn → cờ → enable → vector → handler.
- Kiểm clock trước khi nghi SysTick.
- Luôn khôi phục Flash từ bản sao.

## Đọc tiếp

Bài 10: Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6.

Dựa trên Bài 09 – Ngắt ngoài EXTI, NVIC và SysTick
