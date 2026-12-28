---
status: ai-draft
---
# Chương 07 – Terminal A và B — nạp Flash, xác nhận điểm bắt đầu

> Bạn sẽ học: xác nhận CPU bắt đầu ở Reset_Handler với MSP đúng · Cần biết trước: chương 03 và 06 · Đầu vào → Công cụ → Đầu ra: firmware.elf → QEMU, gdb-multiarch → PC, SP và hai word vector

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi bước qua startup, bạn phải chắc CPU đang dừng đúng ở lệnh đầu tiên của Reset_Handler. Bạn đọc lại hai word vector từ bộ nhớ và so với ELF.

## Khái niệm cần nắm

- **x/2wx 0x08000000**: đọc hai word ở đầu Flash, dạng hex.
- **info address Reset_Handler**: hỏi GDB địa chỉ của symbol.
- **x/i $pc**: in lệnh CPU sắp chạy.
- QEMU với `-S` dừng CPU ngay sau reset, giống `monitor reset halt` trên board.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/diem-bat-dau.gdb`:

```text
set pagination off
target remote :3333
x/2wx 0x08000000
info address Reset_Handler
info registers pc sp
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
gdb-multiarch -q -nx -batch -x build/diem-bat-dau.gdb build/flash/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đối chiếu

- Hai word vector: 0x20005000 và 0x08000155, đúng như chương 03.
- PC = 0x08000154, SP = 0x20005000. CPU đã tự nạp hai giá trị này từ vector.
- Lệnh sắp chạy là `ldr r0, ...`: chuẩn bị cho vòng copy, chưa copy gì.

**Kết quả mong đợi:** PC ở đầu Reset_Handler, SP bằng _estack.

Đừng tự gán PC rồi coi đó là bằng chứng reset. Nếu PC nằm chỗ khác, kiểm tra lại ELF trước.

## Cần mạch – tạm bỏ qua

- Mở OpenOCD với ST-Link (`interface/stlink.cfg`, `target/stm32f1x.cfg`, 100 kHz).
- `monitor reset halt`, `load` rồi `monitor reset halt` để nạp và dừng trên STM32F103.
- Đọc lại vector từ Flash thật và so với ELF.

## Ví dụ output thật

```text
Reset_Handler () at build/flash/startup_fix.s:53
53	    ldr r0, =_sidata
0x8000000 <__isr_vector>:	0x20005000	0x08000155
Symbol "Reset_Handler" is a function at address 0x8000154.
pc             0x8000154           0x8000154 <Reset_Handler>
sp             0x20005000          0x20005000
=> 0x8000154 <Reset_Handler>:	ldr	r0, [pc, #48]	@ (0x8000188 <Reset_Handler+52>)
```

GDB hiện tên tệp `startup_fix.s` vì startup.o được tạo từ bản vá ở chương 06.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Phải tự đặt SP trước khi chạy. → **Thực tế:** CPU nạp SP từ word 0 khi reset.
- **Hiểu sai:** PC = 0x08000155 mới đúng. → **Thực tế:** PC là 0x08000154; bit Thumb chỉ nằm trong word vector.
- **Hiểu sai:** Dừng ở Reset_Handler là Data đã đúng. → **Thực tế:** vòng copy chưa chạy.
- **Hiểu sai:** Đổi PC bằng tay cũng là reset. → **Thực tế:** chỉ reset thật mới đọc vector.
- **Hiểu sai:** QEMU giống hệt board. → **Thực tế:** QEMU giả lập STM32F405; cần so lại trên board.

## Tự kiểm tra

1. **Sau reset, PC bằng bao nhiêu?** Đáp án: 0x08000154, lệnh đầu của Reset_Handler.
2. **SP lấy từ đâu?** Đáp án: word 0 của bảng vector, 0x20005000.
3. **Lệnh x/i $pc dùng để làm gì?** Đáp án: in lệnh CPU sắp chạy.
4. **Tại điểm này Data đã được copy chưa?** Đáp án: Chưa; vòng copy chưa chạy.
5. **Trên board, lệnh nào dừng CPU ngay sau reset?** Đáp án: monitor reset halt.

## Tóm tắt

- CPU dừng ở 0x08000154 với SP = 0x20005000.
- Hai word vector khớp ELF.
- Chưa có lệnh startup nào chạy.
- QEMU thay cho board khi học trên máy tính.

## Đọc tiếp

Chương 08: theo dõi copy .data qua từng lệnh.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
