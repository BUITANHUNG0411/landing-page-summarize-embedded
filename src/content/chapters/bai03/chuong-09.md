---
status: ai-draft
---
# Chương 09 – Đối chiếu với vòng lặp và hoàn tất phiên

> Bạn sẽ học: bốn lượt lặp chỉ dùng một frame; đọc kết quả cuối và theo dõi Count · Cần biết trước: chương 08 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (backtrace, watch) → LoopSum 34, Count 1

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Vòng lặp và đệ quy cho cùng kết quả, nhưng dùng stack rất khác. Ở đây bạn thấy backtrace của vòng lặp chỉ có một frame. Rồi bạn đọc kết quả cuối và quan sát Count tăng.

## Khái niệm cần nắm

- **Lượt lặp**: chạy lại thân vòng while trong cùng một lời gọi. Không tạo frame mới.
- **watch Count**: dừng khi giá trị Count thay đổi.
- Vòng `while (1)` chỉ có một câu lệnh C. `next` khó dừng đúng chỗ; dùng watch.
- **Kết thúc phiên**: tắt breakpoint, reset cho firmware chạy tiếp, rồi thoát. Với QEMU, `kill` dừng luôn máy giả lập.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/vong-lap.gdb`:

```text
set pagination off
target remote :3333
thbreak SumLoop
continue
info args
backtrace
thbreak src/main.c:78
continue
print Index
print Result
thbreak src/main.c:82 if Index == 3
continue
print Index
print Term
print Result
backtrace
finish
thbreak src/main.c:104
continue
print InitSum
print LoopSum
print Count
info registers sp
watch Count
continue
print Count
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/vong-lap.gdb build/flash/firmware.elf
```

### Bước 3 – Đọc SumLoop

- Vào SumLoop: Level = 3. Backtrace chỉ có SumLoop và main.
- Dòng 78: Index = 0, Result = 0. Hai phép gán khởi tạo đã chạy.
- Dòng 82 với `Index == 3`: Term = 10, Result = 34. Backtrace vẫn chỉ hai frame.

**Kết quả mong đợi:** một frame SumLoop dù có bốn lượt lặp.

### Bước 4 – Kết quả cuối và Count

- `finish` trả về 34.
- Dòng 104: InitSum = 34, LoopSum = 34, Count = 0. SP = 0x20004ff8, đúng SP của main ở chương 06.
- `watch Count` rồi `continue`: Count đổi từ 0 sang 1.

**Kết quả mong đợi:** 34, 34, 0, rồi Count = 1.

## Cần mạch – tạm bỏ qua

- `disable`, `monitor reset run`, `detach`, `quit` trên board; Ctrl+C để dừng OpenOCD.
- Sau reset với BOOT0 = 0, firmware bài học chạy lại từ Flash.
- Xử lý mất kết nối khi đang load hoặc reset.

## Ví dụ output thật

```text
Temporary breakpoint 1, SumLoop (Level=3) at src/main.c:74
74	    Result = Zero;
Level = 3
#0  SumLoop (Level=3) at src/main.c:74
#1  0x08000196 in main () at src/main.c:99
Hardware assisted breakpoint 2 at 0x800014a: file src/main.c, line 78.

Temporary breakpoint 2, SumLoop (Level=3) at src/main.c:78
78	    while (Index <= Level)
$1 = 0
$2 = 0
Hardware assisted breakpoint 3 at 0x800015e: file src/main.c, line 82.

Temporary breakpoint 3, SumLoop (Level=3) at src/main.c:82
82	        Index = Index + 1U;
$3 = 3
$4 = 10
$5 = 34
#0  SumLoop (Level=3) at src/main.c:82
#1  0x08000196 in main () at src/main.c:99
0x08000196 in main () at src/main.c:99
99	    LoopSum = SumLoop(3U);
Value returned is $6 = 34
Hardware assisted breakpoint 4 at 0x800019c: file src/main.c, line 104.

Temporary breakpoint 4, main () at src/main.c:104
104	        Count = Count + 1U;
$7 = 34
$8 = 34
$9 = 0
sp             0x20004ff8          0x20004ff8
Hardware watchpoint 5: Count

Hardware watchpoint 5: Count

Old value = 0
New value = 1
0x080001a6 in main () at src/main.c:104
104	        Count = Count + 1U;
$10 = 1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bốn lượt lặp tạo bốn frame. → **Thực tế:** backtrace chỉ có một SumLoop.
- **Hiểu sai:** next luôn dừng được trong while(1). → **Thực tế:** vòng chỉ có một câu lệnh; dùng watch.
- **Hiểu sai:** Count đếm thời gian. → **Thực tế:** Count chỉ đếm lượt lặp của vòng chính.
- **Hiểu sai:** SP sau hai phép tính thấp hơn lúc đầu. → **Thực tế:** SP trở về 0x20004ff8 như trước.
- **Hiểu sai:** Reset sẽ chạy lại firmware cũ trước khi nạp. → **Thực tế:** board chạy firmware vừa nạp; muốn firmware cũ phải nạp lại nó.

## Tự kiểm tra

1. **Backtrace trong SumLoop có mấy frame?** Đáp án: hai: SumLoop và main.
2. **Ở lượt cuối, Term bằng bao nhiêu?** Đáp án: bằng 10.
3. **SP ở dòng 104 so với SP của main ở chương 06 thế nào?** Đáp án: bằng nhau, 0x20004ff8.
4. **Vì sao dùng watch Count thay cho next?** Đáp án: vòng while chỉ có một câu lệnh, next khó dừng đúng lần cập nhật.
5. **Count bằng bao nhiêu sau watchpoint đầu tiên?** Đáp án: bằng 1.

## Tóm tắt

- Vòng lặp: một lời gọi, một frame, bốn lượt.
- Cả hai cách cho 34.
- SP trở lại giá trị của main.
- Watchpoint bắt đúng lần Count thay đổi.
- Kết thúc phiên trên board để dành cho phiên có mạch.

## Đọc tiếp

Chương 10: tính lượng stack từ các số đã quan sát.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
