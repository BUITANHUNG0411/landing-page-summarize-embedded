---
status: ai-draft
---
# Chương 09 – Thí nghiệm HardFault — UsageFault bị chuyển cấp

> Bạn sẽ học: dừng ở lệnh đầu HardFault_Handler, đọc frame, tìm stacked PC và đọc record · Cần biết trước: chương 04, 05, 08 · Đầu vào → Công cụ → Đầu ra: firmware.elf, Mode = 1 → gdb-multiarch (hbreak, x/8wx, watch) → stacked PC trỏ udf, HFSR.FORCED = 1

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đây là kỹ năng chính của bài: từ handler lần ngược về đúng lệnh gây lỗi. Với Mode = 1, UsageFault bị tắt nên lỗi chuyển cấp thành HardFault.

## Khái niệm cần nắm

- **hbreak *HardFault_Handler**: dừng ở địa chỉ lệnh đầu, trước `push {r7, lr}`.
- **$entry_cfsr**: biến tiện lợi của GDB, đọc CFSR ngay ở entry.
- Ba điều kiện trước khi tin frame: LR = 0xFFFFFFF9, SP nằm trong SRAM với đủ 32 byte, SP căn 4 byte. Mask lỗi stacking `0x1010` phải bằng 0.
- `$frame + 24` là stacked PC, `$frame + 20` là LR cũ, `$frame + 28` là xPSR đã lưu.
- Không tự trừ 2 hoặc 4 khỏi stacked PC để ép khớp.
- **watch Fault.Done**: dừng khi C ghi xong record.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/hardfault.gdb`:

```text
set pagination off
set confirm off
target remote :3333
thbreak main
continue
set variable Mode = 1
hbreak *HardFault_Handler
continue
x/i $pc
print /x $pc
print /x ((unsigned int)HardFault_Handler & 0xFFFFFFFE)
info registers sp lr xpsr
disassemble /r HardFault_Handler
set $entry_cfsr = *(unsigned int *)0xE000ED28
print /x $entry_cfsr
print /x ($entry_cfsr & 0x00001010)
print /d ($lr == 0xFFFFFFF9)
print /d ($sp >= 0x20000000 && $sp <= 0x20004FE0)
print /d (((unsigned int)$sp & 3) == 0)
set $frame = (unsigned int)$sp
x/8wx $frame
set $fault_lr = *(unsigned int *)($frame + 20)
set $fault_pc = *(unsigned int *)($frame + 24)
set $fault_xpsr = *(unsigned int *)($frame + 28)
print /x $fault_lr
print /x $fault_pc
print /x $fault_xpsr
print /d (($fault_xpsr >> 9) & 1)
x/i $fault_pc
info symbol $fault_pc
delete
watch Fault.Done
continue
print /d Fault.Done
print /d Fault.Type
print /d Fault.Active
print /d Fault.Mode
print /d Fault.Stage
print /d Fault.Count
print /x Fault.Cfsr
print /x Fault.Hfsr
print /x Fault.Shcsr
print /x (Fault.Cfsr & 0x00010000)
print /x (Fault.Hfsr & 0x40000000)
kill
```

Tệp này thêm `delete` trước `watch Fault.Done` để gỡ breakpoint cũ; giáo trình không có dòng này.

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/hardfault.gdb build/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đọc kết quả

- Entry: PC = 0x080001f4 = địa chỉ HardFault_Handler, lệnh đầu là `push {r7, lr}`. LR = 0xfffffff9. xPSR = 0x21000003: số 3 là HardFault.
- CFSR ở entry = 0x10000, mask stacking = 0. Ba điều kiện đều 1.
- Frame ở 0x20004fd0. Stacked PC = 0x08000270: chính lệnh `udf #255` trong Fault_Test (chương 06).
- Stacked LR = 0x080002bd: trong main, sau lời gọi Fault_Test.
- Bit 9 của xPSR đã lưu = 1: CPU chèn một word căn chỉnh phía trên frame.
- Record: Done = 1, Type = 3, Active = 3, Mode = 1, Stage = 2, Count = 5. CFSR mask = 0x10000, HFSR mask = 0x40000000.

**Kết quả mong đợi:** khớp mọi giá trị giáo trình dự đoán. Chỉ địa chỉ UDF khác (0x08000270 thay vì 0x0800026C) vì compiler khác.

## Cần mạch – tạm bỏ qua

- Trên board, đầu thí nghiệm thêm `delete` và `monitor reset halt` trước `thbreak main`.
- So frame và các thanh ghi SCB trên STM32F103 thật với kết quả QEMU.

## Ví dụ output thật

```text
Breakpoint 2, HardFault_Handler () at src/main.c:136
136	{
=> 0x80001f4 <HardFault_Handler>:	push	{r7, lr}
$1 = 0x80001f4
$2 = 0x80001f4
sp             0x20004fd0          0x20004fd0
lr             0xfffffff9          -7
xpsr           0x21000003          553648131
```

```text
$3 = 0x10000
$4 = 0x0
$5 = 1
$6 = 1
$7 = 1
0x20004fd0:	0x20000048	0xe000ed24	0x00000002	0x20000001
0x20004fe0:	0x00000000	0x080002bd	0x08000270	0x21000200
$8 = 0x80002bd
$9 = 0x8000270
$10 = 0x21000200
$11 = 1
   0x8000270 <Fault_Test+68>:	udf	#255	@ 0xff
Fault_Test + 68 in section .text
```

```text
Old value = 0
New value = 1
Fault_Save (Type=FAULT_HARD) at src/main.c:128
128	    while (1)
$12 = 1
$13 = 3
$14 = 3
$15 = 1
$16 = 2
$17 = 5
$18 = 0x10000
$19 = 0x40000000
$20 = 0x0
$21 = 0x10000
$22 = 0x40000000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PC = 0x080001f4 là chỗ lỗi. → **Thực tế:** đó là handler; chỗ lỗi là stacked PC 0x08000270.
- **Hiểu sai:** Có thể đọc frame mà không kiểm tra gì. → **Thực tế:** kiểm tra LR, SP và cờ stacking trước.
- **Hiểu sai:** Stacked PC lệch thì trừ 2 cho khớp. → **Thực tế:** không chỉnh; nếu không khớp, tìm nguyên nhân.
- **Hiểu sai:** xPSR của handler thay được xPSR đã lưu. → **Thực tế:** đọc xPSR ở frame + 28.
- **Hiểu sai:** Fault.Done = 0 lúc đầu là lỗi. → **Thực tế:** watchpoint chờ Done đổi thành 1.
- **Hiểu sai:** HardFault ở đây là một lỗi khác. → **Thực tế:** cùng UDF, chỉ bị chuyển cấp vì USGFAULTENA = 0.

## Tự kiểm tra

1. **Stacked PC trỏ tới lệnh nào?** Đáp án: udf #255 ở 0x08000270 trong Fault_Test.
2. **Vì sao Active = 3?** Đáp án: HardFault là exception số 3.
3. **HFSR mask bằng bao nhiêu và nghĩa là gì?** Đáp án: 0x40000000, FORCED: lỗi bị chuyển cấp.
4. **Count trong record bằng bao nhiêu?** Đáp án: bằng 5.
5. **Bit 9 của xPSR đã lưu bằng 1 nghĩa là gì?** Đáp án: CPU đã chèn một word căn chỉnh phía trên frame.
6. **Stacked LR 0x080002bd thuộc hàm nào?** Đáp án: main, ngay sau lời gọi Fault_Test.

## Tóm tắt

- Dừng ở lệnh đầu handler bằng hbreak *.
- Kiểm tra LR, SP, cờ stacking trước khi đọc frame.
- Stacked PC chỉ đúng lệnh UDF.
- CFSR.UNDEFINSTR = 1 và HFSR.FORCED = 1.

## Đọc tiếp

Chương 10: thí nghiệm UsageFault trực tiếp.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
