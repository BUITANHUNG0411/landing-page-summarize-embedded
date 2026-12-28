---
status: ai-draft
---
# Chương 10 – Thí nghiệm UsageFault trực tiếp

> Bạn sẽ học: bật UsageFault và so sánh với ca HardFault · Cần biết trước: chương 09 · Đầu vào → Công cụ → Đầu ra: firmware.elf, Mode = 2 → gdb-multiarch → UsageFault_Handler, HFSR = 0

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Cùng một lệnh UDF, giờ USGFAULTENA = 1. Bạn thấy CPU vào thẳng UsageFault_Handler và cờ FORCED không bật.

## Khái niệm cần nắm

- Đây là một lần reset và một exception mới. Không dùng lại `$frame` hay `$fault_pc` của ca HardFault.
- Exception số 6 là UsageFault.
- SHCSR mask `0x00040000` cho biết USGFAULTENA đã bật.

| Dấu hiệu | HardFault | UsageFault |
|---|---:|---:|
| USGFAULTENA | 0 | 1 |
| Exception active | 3 | 6 |
| UNDEFINSTR | 1 | 1 |
| FORCED | 1 | 0 |
| Stacked PC | lệnh UDF | lệnh UDF |

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/usagefault.gdb`:

```text
set pagination off
set confirm off
target remote :3333
thbreak main
continue
set variable Mode = 2
hbreak *UsageFault_Handler
continue
x/i $pc
print /x $pc
print /x ((unsigned int)UsageFault_Handler & 0xFFFFFFFE)
info registers sp lr xpsr
set $entry_cfsr = *(unsigned int *)0xE000ED28
print /x ($entry_cfsr & 0x00001010)
print /d ($lr == 0xFFFFFFF9)
print /d ($sp >= 0x20000000 && $sp <= 0x20004FE0)
print /d (((unsigned int)$sp & 3) == 0)
set $frame = (unsigned int)$sp
x/8wx $frame
set $fault_pc = *(unsigned int *)($frame + 24)
set $fault_lr = *(unsigned int *)($frame + 20)
set $fault_xpsr = *(unsigned int *)($frame + 28)
print /x $fault_pc
print /x $fault_lr
print /x $fault_xpsr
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
print /x (Fault.Shcsr & 0x00040000)
kill
```

Giống chương 09, tệp thêm `delete` trước `watch Fault.Done`.

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/usagefault.gdb build/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đọc kết quả

- Entry: PC = 0x08000202, LR = 0xfffffff9, xPSR = 0x21000006 (số 6).
- Stacked PC = 0x08000270: cùng lệnh UDF như ca HardFault.
- Record: Done = 1, Type = 6, Active = 6, Mode = 2, Stage = 2, Count = 5.
- CFSR mask = 0x10000, HFSR = 0x0, SHCSR mask = 0x40000.
- Fault.Shcsr đầy đủ là 0x40008: bit 3 (USGFAULTACT) cho biết UsageFault đang active lúc chép. Giáo trình chỉ so mask bit 18.

**Kết quả mong đợi:** khớp bảng so sánh ở trên.

## Cần mạch – tạm bỏ qua

- Trên board, đầu thí nghiệm thêm `delete` và `monitor reset halt` trước `thbreak main`.
- Nếu không vào UsageFault_Handler, nhấn Ctrl-C và đọc PC, SHCSR, CFSR, HFSR.

## Ví dụ output thật

```text
Breakpoint 2, UsageFault_Handler () at src/main.c:142
142	{
=> 0x8000202 <UsageFault_Handler>:	push	{r7, lr}
$1 = 0x8000202
$2 = 0x8000202
sp             0x20004fd0          0x20004fd0
lr             0xfffffff9          -7
xpsr           0x21000006          553648134
```

```text
$3 = 0x0
$4 = 1
$5 = 1
$6 = 1
0x20004fd0:	0x20000048	0x00040000	0x00000002	0x20000001
0x20004fe0:	0x00000000	0x080002bd	0x08000270	0x21000200
$7 = 0x8000270
$8 = 0x80002bd
$9 = 0x21000200
   0x8000270 <Fault_Test+68>:	udf	#255	@ 0xff
Fault_Test + 68 in section .text
```

```text
Old value = 0
New value = 1
Fault_Save (Type=FAULT_USAGE) at src/main.c:128
128	    while (1)
$10 = 1
$11 = 6
$12 = 6
$13 = 2
$14 = 2
$15 = 5
$16 = 0x10000
$17 = 0x0
$18 = 0x40008
$19 = 0x10000
$20 = 0x0
$21 = 0x40000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Dùng lại $frame của ca HardFault. → **Thực tế:** đây là exception mới; đọc frame lại.
- **Hiểu sai:** Hai ca khác nhau vì lệnh lỗi khác nhau. → **Thực tế:** cùng UDF; chỉ USGFAULTENA khác.
- **Hiểu sai:** HFSR = 0 nghĩa là không có lỗi. → **Thực tế:** lỗi được xử lý trực tiếp, không chuyển cấp.
- **Hiểu sai:** GDB chưa dừng nghĩa là chương trình vẫn bình thường. → **Thực tế:** có thể CPU đang ở handler khác; ngắt ra và đọc PC.
- **Hiểu sai:** Fault.Shcsr phải đúng bằng 0x40000. → **Thực tế:** có thể có thêm bit khác; so bằng mask.

## Tự kiểm tra

1. **CPU vào handler nào khi Mode = 2?** Đáp án: UsageFault_Handler.
2. **Active trong record bằng bao nhiêu?** Đáp án: bằng 6.
3. **HFSR trong ca này bằng bao nhiêu?** Đáp án: 0x0; không chuyển cấp.
4. **Stacked PC có khác ca HardFault không?** Đáp án: Không; cả hai trỏ 0x08000270.
5. **Điều gì khác giữa hai ca?** Đáp án: bit USGFAULTENA, handler được gọi và cờ FORCED.

## Tóm tắt

- USGFAULTENA = 1 đưa lỗi vào UsageFault_Handler.
- Active = 6, HFSR = 0.
- Stacked PC vẫn là lệnh UDF.
- Cờ nguyên nhân giống nhau, đường xử lý khác.

## Đọc tiếp

Chương 11: kết thúc phiên và xử lý sai khác.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
