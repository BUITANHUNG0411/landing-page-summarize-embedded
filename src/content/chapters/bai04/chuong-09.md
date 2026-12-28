---
status: ai-draft
---
# Chương 09 – Theo dõi clear .bss và giới hạn vùng ghi

> Bạn sẽ học: thấy vòng xóa ghi 0 vào từng word và dừng đúng ở _ebss · Cần biết trước: chương 08 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (set {unsigned int}, stepi) → bốn word .bss về 0

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đọc Zero = 0 sau reset chưa chứng minh gì: SRAM có thể đã bằng 0. Bạn ghi mẫu sai vào cả bốn word .bss, rồi xem vòng xóa đưa từng word về 0 và dừng đúng giới hạn.

## Khái niệm cần nắm

- **set {unsigned int}$r0 = 0xDEADBEEF**: ghi một word 32 bit tại địa chỉ r0. Không đổi thanh ghi r0.
- **x/4wx $r0**: đọc bốn word liền nhau.
- **x/wx ($r0 - 4)**: sau post-index, r0 đã tăng 4; đọc ở r0 − 4 để thấy word vừa ghi.
- Trong vòng xóa, r0 đổi vai trò: từ nguồn copy (Flash) thành đích xóa (SRAM).

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/clear-bss.gdb`:

```text
set pagination off
target remote :3333
thbreak Startup_Bss_Clear
continue
x/i $pc
info registers r0 r1 r2
info address _sbss
info address _ebss
set {unsigned int}$r0 = 0xDEADBEEF
set {unsigned int}($r0 + 4) = 0xDEADBEEF
set {unsigned int}($r0 + 8) = 0xDEADBEEF
set {unsigned int}($r0 + 12) = 0xDEADBEEF
x/4wx $r0
stepi
x/i $pc
stepi
x/i $pc
info registers r0 r1 r2
x/wx $r0
stepi
info registers r0 r1 r2
x/wx ($r0 - 4)
x/4wx &_sbss
thbreak Startup_Bss_Done
continue
x/4wx &_sbss
print Zero
print DataOk
print BssOk
print Count
info registers r0 r1 r2
x/i $pc
kill
```

Chỉ ghi mẫu sai sau khi đã xác nhận .bss dài đúng 16 byte và nằm trong SRAM (r1 − r0 = 16).

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/clear-bss.gdb build/flash/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đọc kết quả

- Tại Startup_Bss_Clear: r0 = 0x20000004 (_sbss), r1 = 0x20000014 (_ebss), r2 = 0.
- Sau khi ghi mẫu: bốn word đều 0xdeadbeef.
- Qua CMP, BCS rồi STR đầu tiên: r0 = 0x20000008. Word đầu thành 0, ba word sau vẫn 0xdeadbeef.
- Tại Startup_Bss_Done: bốn word bằng 0; Zero, DataOk, BssOk, Count đều 0; r0 = r1 = _ebss; lệnh tiếp là `bl main`.

**Kết quả mong đợi:** chỉ word đầu đổi sau STR đầu; cả bốn về 0 trước bl main.

## Cần mạch – tạm bỏ qua

- Lặp lại phép thử trên STM32F103 sau khi `load` qua OpenOCD.

## Ví dụ output thật

```text
Temporary breakpoint 1, Reset_Handler () at build/flash/startup_fix.s:77
77	    cmp r0, r1
=> 0x8000172 <Reset_Handler+30>:	cmp	r0, r1
r0             0x20000004          536870916
r1             0x20000014          536870932
r2             0x0                 0
Symbol "_sbss" is at 0x20000004 in a file compiled without debugging.
Symbol "_ebss" is at 0x20000014 in a file compiled without debugging.
0x20000004 <Zero>:	0xdeadbeef	0xdeadbeef	0xdeadbeef	0xdeadbeef
78	    bcs Startup_Bss_Done
=> 0x8000174 <Reset_Handler+32>:	bcs.w	0x8000180 <Reset_Handler+44>
79	    str r2, [r0], #4
=> 0x8000178 <Reset_Handler+36>:	str.w	r2, [r0], #4
r0             0x20000004          536870916
r1             0x20000014          536870932
r2             0x0                 0
0x20000004 <Zero>:	0xdeadbeef
80	    b Startup_Bss_Clear
r0             0x20000008          536870920
r1             0x20000014          536870932
r2             0x0                 0
0x20000004 <Zero>:	0x00000000
0x20000004 <Zero>:	0x00000000	0xdeadbeef	0xdeadbeef	0xdeadbeef
Hardware assisted breakpoint 2 at 0x8000180: file build/flash/startup_fix.s, line 85.

Temporary breakpoint 2, Reset_Handler () at build/flash/startup_fix.s:85
85	    bl main
0x20000004 <Zero>:	0x00000000	0x00000000	0x00000000	0x00000000
$1 = 0
$2 = 0
$3 = 0
$4 = 0
r0             0x20000014          536870932
r1             0x20000014          536870932
r2             0x0                 0
=> 0x8000180 <Reset_Handler+44>:	bl	0x80000ec <main>
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** set {unsigned int}$r0 đổi giá trị r0. → **Thực tế:** nó ghi vào ô nhớ tại địa chỉ r0.
- **Hiểu sai:** Sau STR, đọc ở r0 là thấy word vừa ghi. → **Thực tế:** r0 đã tăng; word vừa ghi ở r0 − 4.
- **Hiểu sai:** Vòng xóa đọc giá trị 0 từ Flash. → **Thực tế:** nó ghi r2 = 0, không đọc Flash.
- **Hiểu sai:** Vòng xóa ghi cả ô tại _ebss. → **Thực tế:** nó dừng khi r0 bằng _ebss.
- **Hiểu sai:** Hai cờ bằng 0 trước main nghĩa là kiểm tra thất bại. → **Thực tế:** main chưa chạy hai câu if.
- **Hiểu sai:** Zero = 0 sau reset là đủ chứng minh. → **Thực tế:** phải ghi mẫu sai trước rồi thấy nó bị xóa.

## Tự kiểm tra

1. **Tại Startup_Bss_Clear, r1 − r0 bằng bao nhiêu?** Đáp án: bằng 16 byte, bốn word.
2. **Sau STR đầu tiên, word nào đã thành 0?** Đáp án: chỉ word đầu, tại _sbss.
3. **Muốn đọc word vừa ghi sau STR post-index, đọc ở đâu?** Đáp án: tại r0 − 4.
4. **Tại Startup_Bss_Done, r0 bằng bao nhiêu?** Đáp án: 0x20000014, bằng _ebss.
5. **Vì sao DataOk còn 0 tại đây?** Đáp án: main chưa chạy; đó không phải kết quả kiểm tra.

## Tóm tắt

- Ghi mẫu sai vào bốn word .bss trước khi xóa.
- Mỗi STR xóa một word và tăng r0.
- Vòng dừng khi r0 tới _ebss.
- Trước bl main, cả bốn biến .bss bằng 0.

## Đọc tiếp

Chương 10: vào main, xem kết quả và kết thúc.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
