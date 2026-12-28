---
status: ai-draft
---
# Chương 07 – Terminal A và B — kết nối và nạp Flash

> Bạn sẽ học: mở phiên GDB và xác nhận vector, điểm bắt đầu sau reset · Cần biết trước: chương 06 · Đầu vào → Công cụ → Đầu ra: firmware.elf → QEMU, gdb-multiarch → vector và PC, SP sau reset

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi tạo lỗi, bạn phải chắc firmware đang chạy chính là ELF bạn vừa build. Bạn so vector trong bộ nhớ với ELF và xem PC, SP sau reset.

## Khái niệm cần nắm

- **x/7wx 0x08000000**: đọc bảy word đầu của vector, tới index 6 (UsageFault).
- **info address**: hỏi GDB địa chỉ của một symbol.
- **set confirm off**: GDB không hỏi lại khi kill hoặc thoát.
- Trên QEMU, mỗi lần khởi động là một lần reset. Mỗi thí nghiệm ở chương 08–10 chạy một phiên QEMU mới.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/diem-bat-dau.gdb`:

```text
set pagination off
set confirm off
target remote :3333
x/7wx 0x08000000
info address Reset_Handler
info address HardFault_Handler
info address UsageFault_Handler
info registers pc sp
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/diem-bat-dau.gdb build/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đối chiếu

- Vector khớp chương 06: 0x20005000, 0x080002cd, …, 0x080001f5 (index 3), 0x08000203 (index 6).
- PC = 0x080002cc ở Reset_Handler, SP = 0x20005000.

**Kết quả mong đợi:** CPU dừng ở Reset_Handler, trước main.

Đừng tự gán PC rồi coi đó là reset thành công.

## Cần mạch – tạm bỏ qua

- Terminal A: `mkdir -p logs`, rồi mở OpenOCD với `-l logs/openocd.log`, `interface/stlink.cfg`, `target/stm32f1x.cfg`, tốc độ 100 kHz.
- Terminal B: `target extended-remote localhost:3333`, `monitor reset halt`, `load`, `monitor reset halt`, rồi chạy các lệnh đọc vector như trên.
- Mỗi thí nghiệm trên board bắt đầu bằng `delete` và `monitor reset halt` trong cùng phiên GDB.

## Ví dụ output thật

```text
Reset_Handler () at startup/startup_stm32f103.S:83
83	 ldr r0,=__data_load__
0x8000000:	0x20005000	0x080002cd	0x080002f7	0x080001f5
0x8000010:	0x08000211	0x0800021f	0x08000203
Symbol "Reset_Handler" is at 0x80002cc in a file compiled without debugging.
Symbol "HardFault_Handler" is a function at address 0x80001f4.
Symbol "UsageFault_Handler" is a function at address 0x8000202.
pc             0x80002cc           0x80002cc <Reset_Handler>
sp             0x20005000          0x20005000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** load là đủ để chạy chương trình. → **Thực tế:** load chỉ ghi Flash; reset và startup vẫn phải chạy.
- **Hiểu sai:** Tự đặt PC = Reset_Handler cũng như reset. → **Thực tế:** chỉ reset thật mới đọc vector và đặt SP.
- **Hiểu sai:** Vector trên board chắc chắn khớp ELF. → **Thực tế:** phải đọc lại để biết đã nạp đúng ELF.
- **Hiểu sai:** Mỗi khối lệnh cần một GDB mới. → **Thực tế:** trên board dùng tiếp một phiên; trên QEMU mỗi thí nghiệm là một lần khởi động.
- **Hiểu sai:** QEMU là STM32F103. → **Thực tế:** QEMU giả lập STM32F405.

## Tự kiểm tra

1. **Sau reset, PC ở đâu?** Đáp án: 0x080002cc, đầu Reset_Handler.
2. **Word vector index 6 bằng bao nhiêu?** Đáp án: 0x08000203, UsageFault_Handler cộng bit Thumb.
3. **SP sau reset bằng bao nhiêu?** Đáp án: 0x20005000.
4. **Trên board, lệnh nào nạp ELF?** Đáp án: load.
5. **Trên QEMU, làm sao reset cho thí nghiệm mới?** Đáp án: khởi động lại QEMU.

## Tóm tắt

- Vector trong bộ nhớ khớp ELF.
- CPU dừng ở Reset_Handler với SP đúng.
- Trên board dùng OpenOCD và load.
- Trên QEMU, mỗi thí nghiệm một lần khởi động.

## Đọc tiếp

Chương 08: thí nghiệm Normal.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
