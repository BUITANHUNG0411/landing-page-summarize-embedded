---
status: ai-draft
---
# Chương 12 – Bài tập và điều kiện hoàn thành

> Bạn sẽ học: đổi đầu vào và đổi mức trên bản sao, tự kiểm chứng bằng output của mình · Cần biết trước: chương 01–11 · Đầu vào → Công cụ → Đầu ra: firmware.elf, bản sao project → gdb-multiarch, gcc → InitSum, LoopSum mới

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đổi đầu vào rồi dự đoán kết quả là cách kiểm tra bạn hiểu thật. Bài tập dùng GDB để sửa biến trong SRAM và dùng một bản sao project để đổi mức đệ quy.

## Khái niệm cần nắm

- **set variable**: sửa biến khi chương trình đang dừng. Chỉ sửa SRAM, không sửa giá trị đầu trong Flash hay source.
- **Bản sao project**: thí nghiệm trên một bản chép, giữ nguyên bản gốc.
- Reset chạy lại startup: Data về 7, Zero về 0.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Đổi Data = 2, Zero = 5

Tạo `build/doi-dau-vao.gdb`:

```text
set pagination off
target remote :3333
thbreak main
continue
set variable Data = 2
set variable Zero = 5
print Data
print Zero
thbreak src/main.c:104
continue
print InitSum
print LoopSum
kill
```

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/doi-dau-vao.gdb build/flash/firmware.elf
```

Tự tính trước: mức 3 cộng 5 + 4 + 3 + 2 + Zero 5 = 19. Với các mức 0, 1, 2, 3 kết quả lần lượt 7, 10, 14, 19.

**Kết quả mong đợi:** đọc lại 2 và 5 trước khi chạy; InitSum = LoopSum = 19.

### Bước 2 – Đổi mức thành 2 trên bản sao

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
cp -a . ../project-muc2
cd ../project-muc2
sed -i "s/SumRecursive(3U)/SumRecursive(2U)/; s/SumLoop(3U)/SumLoop(2U)/" src/main.c
grep -n "(2U)" src/main.c
```

Build lại bản sao theo chương 04 (cùng ba lệnh gcc, gcc, ld). Rồi tạo `build/muc2.gdb`:

```text
set pagination off
target remote :3333
thbreak src/main.c:44 if Level == 0
continue
backtrace
thbreak src/main.c:104
continue
print InitSum
print LoopSum
kill
```

Chạy QEMU và GDB như bước 1, đổi tên tệp thành `build/muc2.gdb`.

**Kết quả mong đợi:** ở mức 0 chỉ có ba frame SumRecursive; hai tổng bằng 24.

### Bước 3 – Hồ sơ tự kiểm tra

Bạn hoàn thành bài khi giải thích được bằng output của mình:

- Ba bước tạo object, link, tạo BIN và chỗ của từng tệp.
- Data ở .data, bốn biến còn lại ở .bss; stack dùng SRAM nhưng không phải các biến đó.
- Bốn cặp Level/Local ở mức 0; vì sao frame 0 là lời gọi trong cùng.
- Kết quả từng lần trả về và lúc gán Child, InitSum, LoopSum.
- Kích thước frame từ lệnh thật, SP của main và SP sâu nhất.
- Vì sao 96 byte không phải tổng stack.
- Vì sao SumLoop có bốn lượt mà chỉ một frame.

Ghi rõ output nào chạy trên board, trên QEMU hay trên máy tính.

Không tăng độ sâu hoặc dùng đầu vào có tổng vượt uint32_t: code mẫu không kiểm tra tràn.

## Cần mạch – tạm bỏ qua

- Nạp lại ELF của bản sao mức 2 lên board và quan sát.
- Lặp lại bài tập đổi đầu vào trên STM32F103 thật.

## Ví dụ output thật

**1. Đổi đầu vào**

```text
Temporary breakpoint 1, main () at src/main.c:96
96	    InitSum = SumRecursive(3U);
$1 = 2
$2 = 5
Hardware assisted breakpoint 2 at 0x800019c: file src/main.c, line 104.

Temporary breakpoint 2, main () at src/main.c:104
104	        Count = Count + 1U;
$3 = 19
$4 = 19
```

**2. Bản sao mức 2**

```text
96:    InitSum = SumRecursive(2U);
99:    LoopSum = SumLoop(2U);
```

```text
Temporary breakpoint 1, SumRecursive (Level=0) at src/main.c:44
44	    if (Level > 0U)
#0  SumRecursive (Level=0) at src/main.c:44
#1  0x0800010e in SumRecursive (Level=1) at src/main.c:47
#2  0x0800010e in SumRecursive (Level=2) at src/main.c:47
#3  0x0800018a in main () at src/main.c:96
Hardware assisted breakpoint 2 at 0x800019c: file src/main.c, line 104.

Temporary breakpoint 2, main () at src/main.c:104
104	        Count = Count + 1U;
$1 = 24
$2 = 24
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** set variable sửa luôn giá trị đầu trong Flash. → **Thực tế:** chỉ sửa biến trong SRAM; reset đưa Data về 7.
- **Hiểu sai:** Đổi Zero chỉ ảnh hưởng đệ quy. → **Thực tế:** cả hai cách đều cộng Zero, nên cả hai thành 19.
- **Hiểu sai:** Sửa thẳng project gốc để thử cho nhanh. → **Thực tế:** thí nghiệm trên bản sao.
- **Hiểu sai:** Mức 2 vẫn có bốn frame. → **Thực tế:** mức 2 có ba lời gọi đệ quy.
- **Hiểu sai:** Số địa chỉ của mức 3 dùng được cho mức 2. → **Thực tế:** đọc lại output của bản build mới.
- **Hiểu sai:** Tăng độ sâu thoải mái. → **Thực tế:** code mẫu không kiểm tra tràn số hay tràn stack.

## Tự kiểm tra

1. **Data = 2, Zero = 5, mức 3: tổng bằng bao nhiêu?** Đáp án: bằng 19.
2. **Với cùng đầu vào đó, mức 1 cho bao nhiêu?** Đáp án: bằng 10.
3. **Đổi mức thành 2, hai tổng bằng bao nhiêu?** Đáp án: bằng 24.
4. **Mức 2 có bao nhiêu frame SumRecursive ở điểm sâu nhất?** Đáp án: ba.
5. **Sau reset, Data bằng bao nhiêu dù trước đó đã set thành 2?** Đáp án: 7, vì startup copy lại giá trị đầu từ Flash.

## Tóm tắt

- set variable chỉ sửa SRAM.
- Dự đoán trước, rồi so với output.
- Thí nghiệm trên bản sao project.
- Mức 2 có ba frame, tổng 24.
- Ghi rõ output đến từ board, QEMU hay máy tính.

## Đọc tiếp

Bài 04: startup chạy trước main.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
