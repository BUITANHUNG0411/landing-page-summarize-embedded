---
status: ai-draft
---
# Chương 08 – Theo dõi từng lần return và phép gán ở hàm gọi

> Bạn sẽ học: phân biệt lúc hàm con trả về và lúc hàm gọi gán kết quả · Cần biết trước: chương 07 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (finish, next) → kết quả 7, 15, 24, 34

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hàm con trả về và hàm gọi nhận kết quả là hai việc khác nhau. Chương này cho bạn thấy giữa chúng còn một lệnh ghi. Bạn cũng theo kết quả đi ngược ra ngoài: 7 → 15 → 24 → 34.

## Khái niệm cần nắm

- **finish**: chạy tới khi hàm hiện tại trả về, in `Value returned`.
- **$r0**: giá trị thanh ghi r0, nơi mang kết quả trả về.
- Ngay sau finish, CPU đã về hàm gọi nhưng lệnh `str r0, [r7, #12]` có thể chưa chạy. Child chưa chắc đã có giá trị.
- **Thu hồi frame**: epilogue khôi phục SP. CPU không ghi 0 vào vùng cũ.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/tra-ve.gdb`:

```text
set pagination off
target remote :3333
thbreak src/main.c:44 if Level == 0
continue
finish
print $r0
next
print Child
print Local
next
print Result
finish
finish
finish
thbreak src/main.c:99
continue
print InitSum
print LoopSum
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/tra-ve.gdb build/flash/firmware.elf
```

### Bước 3 – Từ mức 0 về mức 1

- `finish` trả về 7, `$r0` = 7. GDB đang ở dòng 47 của lời gọi mức 1.
- `next` đầu tiên chạy qua phép gán: Child = 7, Local = 8.
- `next` thứ hai: Result = 15.

**Kết quả mong đợi:** 7, rồi Child 7 và Local 8, rồi Result 15.

### Bước 4 – Từ mức 1 về main

- Ba lần `finish` in lần lượt 15, 24, 34.
- Sau lần cuối, CPU đã về main nhưng phép gán InitSum có thể chưa xong.
- Breakpoint ở dòng 99 chắc chắn InitSum đã được gán: InitSum = 34, LoopSum = 0.

**Kết quả mong đợi:** InitSum 34, LoopSum 0.

## Cần mạch – tạm bỏ qua

- Chạy cùng tệp lệnh trên board qua OpenOCD sau khi `load`.

## Ví dụ output thật

```text
Temporary breakpoint 1, SumRecursive (Level=0) at src/main.c:44
44	    if (Level > 0U)
0x0800010e in SumRecursive (Level=1) at src/main.c:47
47	        Child = SumRecursive(Level - 1U);
Value returned is $1 = 7
$2 = 7
50	        Result = Local + Child;
$3 = 7
$4 = 8
59	    return Result;
$5 = 15
0x0800010e in SumRecursive (Level=2) at src/main.c:47
47	        Child = SumRecursive(Level - 1U);
Value returned is $6 = 15
0x0800010e in SumRecursive (Level=3) at src/main.c:47
47	        Child = SumRecursive(Level - 1U);
Value returned is $7 = 24
0x0800018a in main () at src/main.c:96
96	    InitSum = SumRecursive(3U);
Value returned is $8 = 34
Hardware assisted breakpoint 2 at 0x8000190: file src/main.c, line 99.

Temporary breakpoint 2, main () at src/main.c:99
99	    LoopSum = SumLoop(3U);
$9 = 34
$10 = 0
```

Địa chỉ `0x0800010e` là lệnh `str r0, [r7, #12]` ngay sau `bl` (chương 05).

## Lỗi hiểu thường gặp

- **Hiểu sai:** finish xong là Child đã có giá trị. → **Thực tế:** lệnh ghi vào Child còn ở phía trước; chạy next trước.
- **Hiểu sai:** Kết quả trả về nằm trên stack. → **Thực tế:** kết quả uint32_t đi qua r0.
- **Hiểu sai:** Return xong thì vùng frame cũ bị xóa về 0. → **Thực tế:** chỉ SP được khôi phục; byte cũ còn nhưng không còn là biến.
- **Hiểu sai:** Finish lần cuối là InitSum bằng 34. → **Thực tế:** phép gán ở main có thể chưa chạy; dừng ở dòng 99 để chắc.
- **Hiểu sai:** Mỗi lời gọi cộng toàn bộ tổng. → **Thực tế:** mỗi lời gọi chỉ cộng Local của mình vào kết quả con.

## Tự kiểm tra

1. **Ba lần finish sau mức 1 in ra những số nào?** Đáp án: 15, 24, 34.
2. **Ngay sau finish đầu tiên, Child đã bằng 7 chưa?** Đáp án: Chưa chắc; phải next qua lệnh ghi.
3. **Thanh ghi nào mang kết quả trả về?** Đáp án: r0.
4. **Ở dòng 99, InitSum và LoopSum bằng bao nhiêu?** Đáp án: 34 và 0.
5. **Sau khi một lời gọi trả về, vùng frame của nó ra sao?** Đáp án: được thu hồi bằng cách khôi phục SP, không bị ghi 0.

## Tóm tắt

- Kết quả đi ra theo thứ tự 7, 15, 24, 34.
- Trả về và gán là hai bước khác nhau.
- r0 mang kết quả; lệnh str ghi nó vào biến.
- Dừng ở dòng sau phép gán để đọc kết quả chắc chắn.
- Frame cũ được thu hồi, không bị xóa.

## Đọc tiếp

Chương 09: so với vòng lặp và hoàn tất phiên.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
