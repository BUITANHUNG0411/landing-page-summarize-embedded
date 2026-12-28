---
status: ai-draft
---
# Chương 06 – Terminal A và B — nạp Flash, dừng tại main

> Bạn sẽ học: chạy firmware dưới GDB và đọc trạng thái ban đầu · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: firmware.elf → QEMU và gdb-multiarch → giá trị đầu vào và SP của main

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi theo dõi lời gọi hàm, bạn cần chắc chắn startup đã chuẩn bị dữ liệu đúng. Bạn cũng ghi lại SP của main để so sánh ở chương 10. Trên máy tính, QEMU thay cho board và OpenOCD.

## Khái niệm cần nắm

- **QEMU**: giả lập vi điều khiển trên PC. Máy `netduinoplus2` dùng chip STM32F405, không phải STM32F103.
- **-S -gdb tcp::3333**: dừng CPU tại reset và mở cổng cho GDB.
- **target remote :3333**: GDB kết nối tới cổng đó.
- **thbreak main**: breakpoint tạm, tự xóa sau lần dừng đầu.
- **continue**: cho CPU chạy tới điểm dừng.
- Trên board thật, Terminal A chạy OpenOCD, Terminal B chạy GDB. Với QEMU, cả hai chạy trong một terminal.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh GDB

Tạo tệp `build/dung-main.gdb` với nội dung:

```text
set pagination off
target remote :3333
thbreak main
continue
print Data
print Zero
print InitSum
print LoopSum
print Count
info registers sp lr pc
kill
```

### Bước 2 – Chạy QEMU và GDB

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/dung-main.gdb build/flash/firmware.elf
```

`kill` ở cuối tệp GDB dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

**Kết quả mong đợi:** dừng ở main dòng 96, trước khi tính InitSum. Năm giá trị lần lượt 7, 0, 0, 0, 0.

### Bước 3 – Ghi lại SP của main

- SP = 0x20004ff8. Đã thấp hơn đỉnh 0x20005000 là 8 byte, vì breakpoint nằm sau prologue của main.
- Ghi số này lại để dùng ở chương 10.
- Nếu Data hoặc Zero sai, kiểm tra lại ELF và startup. Không gán lại biến để làm khớp kết quả.

## Cần mạch – tạm bỏ qua

- Mở OpenOCD với ST-Link và `target/stm32f1x.cfg`, tốc độ 100 kHz.
- `monitor reset halt` và `load` để ghi firmware vào Flash của STM32F103.
- Lặp lại bước 3 trên board để so với QEMU.

## Ví dụ output thật

Output của tệp `build/dung-main.gdb`:

```text
Reset_Handler () at platform/startup_stm32f103.S:83
83	 ldr r0,=__data_load__
Hardware assisted breakpoint 1 at 0x8000184: file src/main.c, line 96.

Temporary breakpoint 1, main () at src/main.c:96
96	    InitSum = SumRecursive(3U);
$1 = 7
$2 = 0
$3 = 0
$4 = 0
$5 = 0
sp             0x20004ff8          0x20004ff8
lr             0x80001dd           134218205
pc             0x8000184           0x8000184 <main+4>
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** QEMU netduinoplus2 chính là Blue Pill. → **Thực tế:** đó là STM32F405, Cortex-M4; chỉ phần lõi và bộ nhớ đủ giống cho bài này.
- **Hiểu sai:** SP ở main phải bằng 0x20005000. → **Thực tế:** prologue của main đã dùng 8 byte.
- **Hiểu sai:** thbreak giữ lại sau lần dừng đầu. → **Thực tế:** thbreak tự xóa.
- **Hiểu sai:** Data sai thì gán lại 7 cho đúng. → **Thực tế:** phải tìm lỗi ở ELF hoặc startup.
- **Hiểu sai:** Cần tự đặt SP và PC trước khi chạy. → **Thực tế:** CPU lấy chúng từ bảng vector khi reset.

## Tự kiểm tra

1. **Năm giá trị ban đầu của Data, Zero, InitSum, LoopSum, Count là gì?** Đáp án: 7, 0, 0, 0, 0.
2. **SP của main ở điểm dừng bằng bao nhiêu?** Đáp án: 0x20004ff8.
3. **Vì sao SP thấp hơn đỉnh 8 byte?** Đáp án: prologue của main đã dành 8 byte.
4. **Cờ nào làm QEMU dừng CPU ngay tại reset?** Đáp án: -S.
5. **Trên board thật cần thêm công cụ gì thay cho QEMU?** Đáp án: OpenOCD và ST-Link.

## Tóm tắt

- QEMU chạy firmware, GDB kết nối qua cổng 3333.
- Dừng ở main trước phép tính đầu tiên.
- Startup đã chuẩn bị Data = 7 và các biến .bss = 0.
- SP của main là 0x20004ff8.
- Kết quả trên QEMU cần đối chiếu lại trên board.

## Đọc tiếp

Chương 07: theo lời gọi đầu tiên rồi đi sâu vào đệ quy.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
