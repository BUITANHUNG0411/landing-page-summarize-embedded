---
status: ai-draft
---
# Chương 12 – Bài tập và đối chiếu kết quả

> Bạn sẽ học: điền bảng ba chế độ và quan sát SP thay đổi qua prologue · Cần biết trước: chương 08–10 · Đầu vào → Công cụ → Đầu ra: output đã ghi → bảng kết quả, gdb-multiarch → bảng đối chiếu và mức giảm SP

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài hoàn thành khi mỗi kết luận gắn với một kết quả đã quan sát, không dùng địa chỉ minh họa.

## Khái niệm cần nắm

- Ghi compiler, ELF và nơi chạy (board hay QEMU) cùng bảng kết quả.
- Prologue `push {r7, lr}` làm SP giảm 8 byte. `$frame` đã lưu vẫn trỏ đúng tám word phần cứng.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Bảng kết quả ba chế độ

| Nội dung | Normal | HardFault | UsageFault |
|---|---|---|---|
| Mode / Stage | 0 / 1 | 1 / 2 | 2 / 2 |
| Count | 1 rồi 2 | 5 | 5 |
| Entry PC / EXC_RETURN | Không áp dụng | 0x080001f4 / 0xfffffff9 | 0x08000202 / 0xfffffff9 |
| Frame / stacked PC | Không áp dụng | 0x20004fd0 / 0x08000270 | 0x20004fd0 / 0x08000270 |
| Lệnh tại stacked PC | Không áp dụng | udf #255 | udf #255 |
| Done / Type / Active | 0 / – / – | 1 / 3 / 3 | 1 / 6 / 6 |
| CFSR / HFSR / SHCSR | – | 0x10000 / 0x40000000 / 0x0 | 0x10000 / 0x0 / 0x40008 |

Nguồn: QEMU netduinoplus2, GCC 15.2.0. Phần board: chưa làm.

### Bước 2 – Quan sát SP qua prologue

Tạo `build/prologue.gdb`:

```text
set pagination off
set confirm off
target remote :3333
thbreak main
continue
set variable Mode = 1
hbreak *HardFault_Handler
continue
set $frame = (unsigned int)$sp
set $fault_pc = *(unsigned int *)($frame + 24)
set $entry_sp = (unsigned int)$sp
stepi
print /x $sp
print /d ($entry_sp - (unsigned int)$sp)
x/8wx $frame
x/i $fault_pc
kill
```

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/prologue.gdb build/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

**Kết quả mong đợi:** SP từ 0x20004fd0 giảm còn 0x20004fc8, tức giảm 8 byte. `x/8wx $frame` vẫn ra tám word cũ, stacked PC vẫn trỏ udf.

### Bước 3 – Tự giải thích

- Vì sao PC của handler khác stacked PC? Viết hai lệnh đọc từng giá trị.
- Frame ở 0x20004FC0 thì stacked PC ở đâu? Word nào là LR cũ?
- Cùng một UDF, vì sao Mode 1 và Mode 2 vào hai handler khác nhau?
- CFSR = 0x00010000 nghĩa là gì? Vì sao phải đọc HFSR.FORCED riêng?
- Khi đã vào Fault_Save, vì sao không dùng SP hiện tại với offset 0x18?
- MMFAR = 0 nhưng MMARVALID = 0 cho phép kết luận gì?
- Done = 1 chứng minh điều gì, và chưa chứng minh điều gì về frame?

## Cần mạch – tạm bỏ qua

- Điền cột thứ hai của bảng bằng kết quả từ STM32F103 thật, cùng hash ELF và debugger.

## Ví dụ output thật

```text
Breakpoint 2, HardFault_Handler () at src/main.c:136
136	{
0x080001f6	136	{
$1 = 0x20004fc8
$2 = 8
0x20004fd0:	0x20000048	0xe000ed24	0x00000002	0x20000001
0x20004fe0:	0x00000000	0x080002bd	0x08000270	0x21000200
   0x8000270 <Fault_Test+68>:	udf	#255	@ 0xff
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Sau prologue, frame dời theo SP. → **Thực tế:** frame vẫn ở địa chỉ cũ; chỉ SP giảm.
- **Hiểu sai:** Dùng địa chỉ minh họa của giáo trình thay kết quả. → **Thực tế:** mỗi kết luận phải gắn với output của bạn.
- **Hiểu sai:** Done = 1 chứng minh frame hợp lệ. → **Thực tế:** Done chỉ cho biết C đã ghi xong record.
- **Hiểu sai:** Muốn làm lại thì sửa SP về giá trị cũ. → **Thực tế:** reset rồi làm lại từ đầu.
- **Hiểu sai:** Kết quả QEMU là kết quả board. → **Thực tế:** ghi rõ nguồn; QEMU là STM32F405.

## Tự kiểm tra

1. **Prologue làm SP giảm bao nhiêu?** Đáp án: 8 byte, do push {r7, lr}.
2. **Sau prologue, $frame còn trỏ đúng tám word không?** Đáp án: Có; $frame đã lưu trước prologue.
3. **Frame ở 0x20004FC0 thì LR cũ ở đâu?** Đáp án: tại 0x20004FD4, offset +0x14.
4. **Done = 1 chưa chứng minh điều gì?** Đáp án: chưa chứng minh frame hợp lệ hay không có lỗi stacking.
5. **MMFAR = 0 khi MMARVALID = 0 nghĩa là gì?** Đáp án: không kết luận được gì về địa chỉ lỗi.

## Tóm tắt

- Bảng ba chế độ điền bằng output thật.
- Prologue giảm SP 8 byte, frame không đổi.
- Mỗi kết luận gắn với một output đã ghi.
- Ghi rõ nguồn: QEMU hay board.

## Đọc tiếp

Bài 06: Từ thanh ghi GPIO đến API bằng C.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
