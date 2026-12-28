---
status: ai-draft
---
# Chương 01 – CPU xử lý ngắt như thế nào?

> Bạn sẽ học: polling khác interrupt, exception, IRQ và ISR, exception entry, stack frame tám word, vector table với Thumb bit và trạng thái pending, active · Cần biết trước: Bài 08 · Đầu vào → Công cụ → Đầu ra: ELF Project 01 → objdump, nm, shell → địa chỉ vector EXTI0, SysTick, bố cục stack frame

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Chương trình vừa điều khiển LED vừa chờ nút nhấn sẽ kẹt nếu chỉ dò chân. Interrupt cho phần cứng báo sự kiện; muốn debug ngắt phải biết CPU lưu gì, nhảy tới đâu và quay về thế nào.

## Khái niệm cần nắm

- **Polling**: đọc GPIOA_IDR, nhớ giá trị trước để phát hiện cạnh. Xung ngắn giữa hai lần đọc có thể bị bỏ qua.
- **Interrupt**: EXTI phát hiện cạnh và ghi pending; NVIC quản lý trạng thái, ưu tiên; CPU nhận khi enable, mask, ưu tiên cho phép. Interrupt không tự làm CPU ngủ.
- **Exception**: sự kiện đổi luồng thực thi. Có exception của lõi (SysTick, HardFault) và external IRQ của ngoại vi. **ISR** là hàm CPU chạy khi exception được chấp nhận.
- EXTI0 = IRQ6; exception number = 16 + IRQn = 22, offset vector 0x58. SysTick là exception 15, CMSIS ghi `SysTick_IRQn = -1`, không bật bằng `NVIC_Init`.
- Cột Priority trong bảng vector không phải mức lập trình bằng IPR. Mức lập trình bằng nhau thì exception number nhỏ hơn được chọn.
- NVIC không cấu hình cạnh GPIO, không chọn port, không xóa cờ pending của ngoại vi.
- **Exception entry**: lưu context vào stack đang dùng, đọc địa chỉ handler từ vector table, vào Handler mode. Không phải lệnh BL. LR của handler mang **EXC_RETURN**; nạp EXC_RETURN vào PC là exception return.
- Tail-chaining và late arrival có thể đổi đường đi cơ bản.
- Stack frame cơ bản 8 word = 32 byte: R0, R1, R2, R3, R12, LR cũ, PC trở về, xPSR (có thể thêm word căn chỉnh). R4–R11 không nằm trong frame.
- EXC_RETURN 0xFFFFFFF9: trở về Thread mode, dùng MSP.
- Vector table: word 0 là MSP ban đầu, word 1 là Reset_Handler. VTOR sau SystemInit là 0x08000000. EXTI0 = VTOR + 22 × 4 = 0x08000058; SysTick = VTOR + 15 × 4 = 0x0800003C.
- Entry của hàm Thumb có bit 0 = 1; PC thực thi là địa chỉ đã căn chỉnh.
- Trạng thái: inactive, pending, active, active và pending. Pending chỉ là một bit, không phải hàng đợi đếm số lần.
- Trong ISR EXTI0: ICSR.VECTACTIVE = 22, bit 6 của NVIC_IABR0 = 1; về main: VECTACTIVE = 0.

## Thực hành từng bước

### Bước 1 – Số exception và địa chỉ vector

```bash
for e in "EXTI0 16+6" "SysTick 15"; do set -- $e; n=$(( $2 )); printf "%-8s exception %2d, vector 0x%08X\n" $1 $n $(( 0x08000000 + n * 4 )); done
```

**Kết quả mong đợi:** EXTI0 22 ở 0x08000058; SysTick 15 ở 0x0800003C.

### Bước 2 – Đọc vector table của Project 01

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
vec(){ arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000000+$2*4)) --stop-address=$((0x08000004+$2*4)) $1 | tail -1 | awk "{ print \$2 }"; }; for i in 0 1 15 22; do printf "word %2d: %s\n" $i $(vec project01/output/gnu/Og/firmware.elf $i); done; arm-none-eabi-nm -n project01/output/gnu/Og/firmware.elf | grep -E "Reset_Handler|SysTick_Handler|EXTI0_IRQHandler"
```

**Kết quả mong đợi:** byte little-endian: 55010008 là 0x08000155, bit 0 = 1 so với hàm ở 0x08000154.

### Bước 3 – Bố cục stack frame tám word

```bash
i=0; for r in R0 R1 R2 R3 R12 LR PC xPSR; do printf "SP+0x%02X: %s\n" $(( i * 4 )) $r; i=$(( i + 1 )); done; echo "kich thuoc: $(( i * 4 )) byte"
```

**Kết quả mong đợi:** PC ở SP+0x18, xPSR ở SP+0x1C, 32 byte.

### Bước 4 – Giải mã EXC_RETURN 0xFFFFFFF9

```bash
v=0xFFFFFFF9; printf "4 bit thap = 0b%d%d%d%d -> Thread mode, MSP\n" $(( (v>>3)&1 )) $(( (v>>2)&1 )) $(( (v>>1)&1 )) $(( v&1 ))
```

**Kết quả mong đợi:** 0b1001.

## Cần mạch – tạm bỏ qua

- Dừng tại đầu `EXTI0_IRQHandler` bằng GDB (mục Chương 03) rồi đọc `info registers sp lr pc` và `x/8wx $sp`.
- Kết quả mong đợi (course): SP = 0x20004FB8, LR = 0xFFFFFFF9, PC đã lưu 0x08000222 (trong main), LR đã lưu 0x08000213, xPSR hiện tại IPSR = 22; VTOR đọc được 0x08000000. Địa chỉ đổi theo bản build.
- Chưa chạy trên board.

## Ví dụ output thật

```text
EXTI0    exception 22, vector 0x08000058
SysTick  exception 15, vector 0x0800003C
```

```text
word  0: 00500020
word  1: 0d010008
word 15: 51010008
word 22: 55010008
0800010c W Reset_Handler
08000150 W SysTick_Handler
08000154 T EXTI0_IRQHandler
```

```text
SP+0x00: R0
SP+0x04: R1
SP+0x08: R2
SP+0x0C: R3
SP+0x10: R12
SP+0x14: LR
SP+0x18: PC
SP+0x1C: xPSR
kich thuoc: 32 byte
```

```text
4 bit thap = 0b1001 -> Thread mode, MSP
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CPU vào ISR bằng một lệnh gọi hàm BL từ main. → **Thực tế:** phần cứng làm exception entry; LR mang EXC_RETURN.
- **Hiểu sai:** Interrupt làm CPU tự ngủ. → **Thực tế:** hai project vẫn có vòng lặp main.
- **Hiểu sai:** Bật SysTick bằng NVIC_Init như IRQ6. → **Thực tế:** SysTick là system exception (IRQn = -1).
- **Hiểu sai:** Pending đếm được số lần sự kiện xảy ra. → **Thực tế:** pending chỉ là một bit.
- **Hiểu sai:** Frame phần cứng lưu cả R4–R11. → **Thực tế:** chỉ tám word; R4–R11 do compiler bảo toàn.

## Tự kiểm tra

1. **EXTI0 có exception number bao nhiêu?** Đáp án: 22 (16 + IRQ6), vector ở 0x08000058.
2. **PC trở về nằm ở đâu trong stack frame?** Đáp án: ở SP+0x18.
3. **EXC_RETURN 0xFFFFFFF9 nghĩa là gì?** Đáp án: trở về Thread mode và lấy context từ MSP.
4. **Vì sao vector EXTI0 là 0x08000155 trong khi hàm ở 0x08000154?** Đáp án: bit 0 bằng 1 đánh dấu địa chỉ Thumb.

## Tóm tắt

- Exception entry do phần cứng làm.
- Frame tám word, LR mang EXC_RETURN.
- Pending là một bit, không phải hàng đợi.

## Đọc tiếp

Chương 02 – GPIO, AFIO, EXTI và NVIC

Dựa trên Bài 09 – Ngắt ngoài EXTI, NVIC và SysTick
