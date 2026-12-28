---
status: ai-draft
---
# Chương 08 – Theo dõi copy .data qua từng instruction

> Bạn sẽ học: dừng trước LDR, thực hiện từng lệnh, thấy Data đổi đúng lúc STR · Cần biết trước: chương 05 và 07 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (stepi, set variable) → Data sửa từ mẫu sai về 0x2468ACE0

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đây là bằng chứng startup copy .data. Bạn ghi một giá trị sai vào Data trước khi copy, rồi bước từng lệnh. Bạn sẽ thấy LDR chỉ đọc Flash, còn STR mới ghi SRAM.

## Khái niệm cần nắm

- **stepi**: chạy đúng một lệnh CPU.
- **set variable Data = 0xDEADBEEF**: ghi giá trị sai vào Data trong SRAM. Giá trị đầu trong Flash không đổi.
- **x/wx $r0**: đọc word tại địa chỉ r0.
- Breakpoint ở giữa Reset_Handler vẫn hiện tên frame `Reset_Handler`. Dùng `x/i $pc` để biết đang ở lệnh nào.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/copy-data.gdb`:

```text
set pagination off
target remote :3333
thbreak Startup_Data_Copy
continue
x/i $pc
info registers r0 r1 r2 r3
info address _sidata
info address _sdata
info address _edata
print/x &Data
x/wx $r0
set variable Data = 0xDEADBEEF
print/x Data
x/i $pc
stepi
x/i $pc
stepi
x/i $pc
stepi
info registers r0 r1 r2 r3
print/x Data
x/i $pc
stepi
info registers r0 r1 r2 r3
print/x Data
x/i $pc
thbreak Startup_Data_Done
continue
print/x Data
info registers r0 r1 r2
x/i $pc
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/copy-data.gdb build/flash/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đọc kết quả theo từng lệnh

| Thời điểm | r0 | r1 | r3 | Data trong SRAM |
|---|---|---|---|---|
| Trước CMP | 0x080001a0 (_sidata) | 0x20000000 (_sdata) | 0 | đặt thành 0xdeadbeef |
| Sau LDR | 0x080001a4 | 0x20000000 | 0x2468ace0 | vẫn 0xdeadbeef |
| Sau STR | 0x080001a4 | 0x20000004 | 0x2468ace0 | 0x2468ace0 |

- Word tại r0 (Flash) là 0x2468ace0 trước khi copy.
- r2 − r1 = 4: chỉ có một word để copy.
- Sau CMP và BCS, nhánh thoát không được lấy vì r1 < r2.
- Startup_Data_Done: Data đúng, r1 = _edata.

**Kết quả mong đợi:** Data chỉ đổi sau STR.

## Cần mạch – tạm bỏ qua

- Lặp lại phép thử trên STM32F103 sau khi `load` qua OpenOCD.

## Ví dụ output thật

```text
=> 0x800015a <Reset_Handler+6>:	cmp	r1, r2
r0             0x80001a0           134218144
r1             0x20000000          536870912
r2             0x20000004          536870916
r3             0x0                 0
Symbol "_sidata" is at 0x80001a0 in a file compiled without debugging.
Symbol "_sdata" is at 0x20000000 in a file compiled without debugging.
Symbol "_edata" is at 0x20000004 in a file compiled without debugging.
$1 = 0x20000000
0x80001a0:	0x2468ace0
$2 = 0xdeadbeef
=> 0x800015a <Reset_Handler+6>:	cmp	r1, r2
61	    bcs Startup_Data_Done
=> 0x800015c <Reset_Handler+8>:	bcs.w	0x800016c <Reset_Handler+24>
62	    ldr r3, [r0], #4              /* Đọc 32 bit từ Flash, tăng r0. */
=> 0x8000160 <Reset_Handler+12>:	ldr.w	r3, [r0], #4
63	    str r3, [r1], #4              /* Ghi 32 bit vào SRAM, tăng r1. */
r0             0x80001a4           134218148
r1             0x20000000          536870912
r2             0x20000004          536870916
r3             0x2468ace0          610839776
$3 = 0xdeadbeef
=> 0x8000164 <Reset_Handler+16>:	str.w	r3, [r1], #4
64	    b Startup_Data_Copy
r0             0x80001a4           134218148
r1             0x20000004          536870916
r2             0x20000004          536870916
r3             0x2468ace0          610839776
$4 = 0x2468ace0
=> 0x8000168 <Reset_Handler+20>:	b.w	0x800016c <Reset_Handler+24>
```

(trích liền từ output; phần dừng ở Startup_Data_Done cho Data = 0x2468ace0, r1 = 0x20000004)

## Lỗi hiểu thường gặp

- **Hiểu sai:** set variable sửa luôn giá trị đầu trong Flash. → **Thực tế:** chỉ sửa Data trong SRAM.
- **Hiểu sai:** Sau LDR là Data đã đúng. → **Thực tế:** LDR chỉ đọc vào r3; STR mới ghi SRAM.
- **Hiểu sai:** r0 trỏ vào SRAM. → **Thực tế:** trong vòng copy, r0 trỏ vào Flash (nguồn).
- **Hiểu sai:** Tên frame Reset_Handler nghĩa là đang ở đầu hàm. → **Thực tế:** các nhãn Startup_ nằm bên trong Reset_Handler; xem x/i $pc.
- **Hiểu sai:** Data đúng sau reset là đủ chứng minh. → **Thực tế:** phải đặt mẫu sai trước rồi thấy nó được sửa.

## Tự kiểm tra

1. **Sau LDR, r3 bằng bao nhiêu và Data bằng bao nhiêu?** Đáp án: r3 = 0x2468ace0, Data vẫn 0xdeadbeef.
2. **Lệnh nào làm Data đổi?** Đáp án: str r3, [r1], #4.
3. **Sau STR, r1 bằng bao nhiêu?** Đáp án: 0x20000004, tức _edata.
4. **Vì sao vòng copy chỉ chạy một lượt?** Đáp án: .data chỉ dài 4 byte, r2 − r1 = 4.
5. **Word tại _sidata trong Flash có đổi khi set Data không?** Đáp án: Không; set variable chỉ ghi SRAM.

## Tóm tắt

- Đặt mẫu sai vào SRAM trước khi copy.
- LDR đọc Flash vào r3, r0 tăng 4.
- STR ghi r3 vào SRAM, r1 tăng 4.
- Data đúng chỉ sau STR.

## Đọc tiếp

Chương 09: theo dõi việc xóa .bss.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
