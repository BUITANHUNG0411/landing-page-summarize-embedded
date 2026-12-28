---
status: ai-draft
---
# Chương 07 – Quan sát lời gọi đầu tiên rồi đi sâu đệ quy

> Bạn sẽ học: dừng khi bốn lời gọi còn hoạt động, chọn từng frame để đọc Local · Cần biết trước: chương 05 và 06 · Đầu vào → Công cụ → Đầu ra: firmware.elf → QEMU, gdb-multiarch (thbreak, next, backtrace, frame) → bốn cặp Level/Local

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đây là lúc thấy tận mắt mỗi lời gọi có Local riêng. Bạn dừng ở mức sâu nhất, khi cả bốn lời gọi còn đang chạy. Rồi bạn chọn từng frame để đọc biến cùng tên nhưng khác giá trị.

## Khái niệm cần nắm

- **info args**: in tham số của frame đang chọn.
- **next**: chạy tới dòng source tiếp theo, không đi vào lời gọi con.
- **print/x &Local**: in địa chỉ của Local ở dạng hex.
- **x/wx địa_chỉ**: đọc một word 4 byte ở dạng hex.
- **thbreak src/main.c:44 if Level == 0**: dừng ở dòng 44 chỉ khi Level bằng 0.
- **backtrace**: liệt kê các frame đang hoạt động, frame 0 là lời gọi trong cùng.
- **frame N**: đổi frame GDB đang xem. CPU không chạy, SP thật không đổi.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/de-quy.gdb`:

```text
set pagination off
target remote :3333
thbreak SumRecursive
continue
info args
info registers r0 sp lr pc
next
print Level
print Local
print/x &Local
print sizeof(Local)
x/wx &Local
info registers sp
thbreak src/main.c:44 if Level == 0
continue
backtrace
info registers sp lr pc
frame 0
print Level
print Local
print/x &Local
frame 1
print Level
print Local
print/x &Local
frame 2
print Level
print Local
print/x &Local
frame 3
print Level
print Local
print/x &Local
frame 0
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/de-quy.gdb build/flash/firmware.elf
```

### Bước 3 – Đọc lời gọi đầu tiên

- Dừng ở dòng 42, trước `Local = Data + Level;`. Level = 3, r0 = 3.
- Sau `next`: Local = 10, `sizeof(Local)` = 4, địa chỉ 0x20004fe8.
- SP = 0x20004fd8. Local ở SP + 16, đúng bảng layout của chương 05.

**Kết quả mong đợi:** Level 3, Local 10, word tại &Local là 0x0000000a.

### Bước 4 – Dừng ở mức 0

- Dòng 44 nằm **sau** phép gán Local. Điều kiện `if Level == 0` bỏ qua các mức khác.
- Backtrace có bốn frame SumRecursive và một frame main.
- SP = 0x20004f78.

### Bước 5 – Đọc từng frame

| Frame | Level | Local | Địa chỉ Local |
|---|---:|---:|---|
| 0 | 0 | 7 | 0x20004f88 |
| 1 | 1 | 8 | 0x20004fa8 |
| 2 | 2 | 9 | 0x20004fc8 |
| 3 | 3 | 10 | 0x20004fe8 |

Mỗi địa chỉ cách nhau 0x20 = 32 byte, đúng kích thước một frame. Đừng đọc Child lúc này: mức 0 không dùng Child, các mức ngoài chưa nhận kết quả.

**Kết quả mong đợi:** bốn cặp Level/Local như bảng.

## Cần mạch – tạm bỏ qua

- Chạy cùng các lệnh trên board qua OpenOCD sau khi `load`.
- So địa chỉ Local và SP trên STM32F103 với QEMU.

## Ví dụ output thật

```text
Temporary breakpoint 1, SumRecursive (Level=3) at src/main.c:42
42	    Local = Data + Level;
Level = 3
r0             0x3                 3
sp             0x20004fd8          0x20004fd8
lr             0x800018b           134218123
pc             0x80000f4           0x80000f4 <SumRecursive+8>
44	    if (Level > 0U)
$1 = 3
$2 = 10
$3 = 0x20004fe8
$4 = 4
0x20004fe8:	0x0000000a
sp             0x20004fd8          0x20004fd8
Hardware assisted breakpoint 2 at 0x80000fe: file src/main.c, line 44.

Temporary breakpoint 2, SumRecursive (Level=0) at src/main.c:44
44	    if (Level > 0U)
#0  SumRecursive (Level=0) at src/main.c:44
#1  0x0800010e in SumRecursive (Level=1) at src/main.c:47
#2  0x0800010e in SumRecursive (Level=2) at src/main.c:47
#3  0x0800010e in SumRecursive (Level=3) at src/main.c:47
#4  0x0800018a in main () at src/main.c:96
sp             0x20004f78          0x20004f78
lr             0x800010f           134217999
pc             0x80000fe           0x80000fe <SumRecursive+18>
#0  SumRecursive (Level=0) at src/main.c:44
44	    if (Level > 0U)
$5 = 0
$6 = 7
$7 = 0x20004f88
#1  0x0800010e in SumRecursive (Level=1) at src/main.c:47
47	        Child = SumRecursive(Level - 1U);
$8 = 1
$9 = 8
$10 = 0x20004fa8
```

(trích liền từ output, phần frame 2 và 3 lặp lại cùng dạng)

## Lỗi hiểu thường gặp

- **Hiểu sai:** Dừng ở đầu hàm là Local đã có giá trị. → **Thực tế:** phải chạy qua dòng 42 bằng next.
- **Hiểu sai:** Level là biến toàn cục dùng chung. → **Thực tế:** mỗi lời gọi có Level riêng.
- **Hiểu sai:** frame 1 làm CPU quay lại lời gọi trước. → **Thực tế:** chỉ đổi ngữ cảnh GDB đang xem.
- **Hiểu sai:** Frame 0 là lời gọi ngoài cùng. → **Thực tế:** frame 0 là lời gọi trong cùng, đang chạy.
- **Hiểu sai:** Child ở frame ngoài đã có kết quả. → **Thực tế:** các mức ngoài vẫn đang chờ lời gọi con.
- **Hiểu sai:** InitSum đã có giá trị khi đang ở mức 0. → **Thực tế:** main vẫn đang chờ, InitSum còn bằng 0.

## Tự kiểm tra

1. **Ở mức sâu nhất có bao nhiêu frame SumRecursive?** Đáp án: bốn.
2. **Local của frame 2 bằng bao nhiêu?** Đáp án: bằng 9.
3. **Hai địa chỉ Local liền nhau cách nhau bao nhiêu byte?** Đáp án: 32 byte, bằng kích thước một frame.
4. **Vì sao breakpoint đặt ở dòng 44 thay vì dòng 42?** Đáp án: dòng 44 nằm sau phép gán, Local đã có giá trị.
5. **Lệnh frame 3 có làm SP thay đổi không?** Đáp án: Không; chỉ đổi frame GDB đang xem.

## Tóm tắt

- Mỗi lời gọi có Level và Local riêng.
- Breakpoint có điều kiện dừng đúng mức 0.
- Backtrace cho thấy bốn lời gọi còn hoạt động.
- Địa chỉ Local cách nhau đúng một frame, 32 byte.
- frame N chỉ đổi chỗ xem, không chạy CPU.

## Đọc tiếp

Chương 08: theo từng lần trả về và phép gán ở hàm gọi.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
