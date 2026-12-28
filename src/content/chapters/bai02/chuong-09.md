---
status: ai-draft
---
# Chương 09 – Tổng hợp trước khi sang phần mở rộng

> Bạn sẽ học: theo một biến và một lời gọi hàm qua cả chuỗi build, quan sát startup bằng GDB · Cần biết trước: chương 03–08 · Đầu vào → Công cụ → Đầu ra: firmware.elf → QEMU và gdb-multiarch → giá trị biến trước và sau startup

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Các chương trước mỗi chương xem một bước. Chương này nối chúng lại thành một đường đi. Sau đó bạn chạy firmware thật trên máy giả lập để thấy startup copy .data và xóa .bss trước main.

## Khái niệm cần nắm

- **QEMU**: chương trình giả lập máy tính và vi điều khiển trên PC.
- **netduinoplus2**: một board mà QEMU giả lập, dùng chip STM32F405 (Cortex-M4). Không phải STM32F103.
- **GDB server**: `-gdb tcp::3333` mở cổng để GDB kết nối. `-S` dừng CPU ngay tại reset.
- **thbreak**: breakpoint tạm, tự xóa sau lần dừng đầu.
- **finish**: chạy đến khi hàm hiện tại trả về.
- **watch**: dừng khi giá trị một biến thay đổi.

### Theo một biến: MemorySections_Init

| Nơi quan sát | Biến xuất hiện thế nào (lần build này) |
|---|---|
| Memory.h | Khai báo `extern`, không tạo biến |
| Memory.c | Định nghĩa với `INIT_VALUE` |
| Memory.i | `(0x1234A55AU)` thay cho macro |
| Memory.s | `.data.MemorySections_Init` và `.word 305440090` |
| Memory.o | Symbol `D`, offset 0 |
| MAP và ELF | VMA 0x20000000, LMA 0x080001b0, dài 4 byte |
| BIN | `5a a5 34 12` ở offset 432 |
| Sau startup | Giá trị đã được copy sang SRAM |

### Theo một lời gọi: CheckMemory

```text
main.c gọi CheckMemory()
→ Memory.h cho compiler biết prototype
→ main.o có U CheckMemory và R_ARM_THM_CALL ở offset 4
→ Memory.o có T CheckMemory
→ linker đặt CheckMemory ở 0x0800011c và sửa lệnh bl
```

### Sửa tệp nào thì làm lại bước nào

| Thay đổi | Làm lại |
|---|---|
| main.c | main.i → main.s → main.o → link → BIN |
| Memory.c | Memory.i → Memory.s → Memory.o → link → BIN |
| Memory.h | Cả hai tệp C từ .i, rồi link và BIN |
| startup_stm32f103.S | startup.o → link → BIN |
| Linker script | Chỉ link lại và tạo lại BIN |
| Compiler hoặc cờ CPU | Làm lại toàn bộ chuỗi |

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Kiểm tra công cụ

```bash
qemu-system-arm --version
gdb-multiarch --version
```

Nếu thiếu, cài trên Fedora bằng `sudo dnf install qemu-system-arm`. Trên máy chỉ có `arm-none-eabi-gdb` thì dùng tên đó thay cho `gdb-multiarch`.

**Kết quả mong đợi:** hai lệnh in phiên bản.

### Bước 2 – Viết tệp lệnh GDB để quan sát

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
nano build/quan-sat.gdb
```

Nội dung tệp:

```text
set pagination off
target remote :3333
info registers pc sp
thbreak CheckMemory
continue
p/x MemorySections_Init
p/x MemorySections_Bss
p/u DataOk
p/u BssOk
p/u Count
finish
p/u DataOk
p/u BssOk
p/u Count
watch Count
continue
p/u Count
kill
```

Đặt tệp trong build/ để không làm bẩn source. `kill` ở cuối dừng luôn QEMU.

### Bước 3 – Chạy QEMU và GDB

```bash
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/quan-sat.gdb build/flash/firmware.elf
```

- `&` chạy QEMU ở nền. `sleep 1` chờ QEMU mở cổng.
- `-batch -x` chạy hết các lệnh trong tệp rồi thoát.
- Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

Đọc kết quả theo thứ tự:

- Lúc reset: PC ở Reset_Handler, SP bằng 0x20005000, tức `_estack`.
- Đầu CheckMemory: Init đã là 0x1234a55a, Bss là 0. Startup đã chạy xong. DataOk, BssOk, Count vẫn là 0.
- Sau `finish`: DataOk = 1, BssOk = 1, Count = 0.
- Watchpoint: Count đổi từ 0 sang 1 trong vòng lặp.

**Kết quả mong đợi:** 0x1234a55a, 0, 0, 0, 0; rồi 1, 1, 0; rồi Count = 1.

### Bước 4 – Chứng minh startup đã làm việc

Đọc Bss bằng 0 chưa đủ: có thể SRAM tình cờ đã là 0. Phép thử: ghi giá trị sai vào SRAM **trước** startup, rồi xem startup sửa lại.

Tạo `build/thu-startup.gdb`:

```text
set pagination off
target remote :3333
set variable MemorySections_Init = 0U
set variable MemorySections_Bss = 0xA5A5A5A5U
p/x MemorySections_Init
p/x MemorySections_Bss
thbreak CheckMemory
continue
p/x MemorySections_Init
p/x MemorySections_Bss
set variable MemorySections_Bss = 1U
finish
p/u DataOk
p/u BssOk
p/u MemorySections_Bss
kill
```

Chạy lại như bước 3, chỉ đổi tên tệp:

```bash
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/thu-startup.gdb build/flash/firmware.elf
```

Tệp này làm hai phép thử trong cùng một phiên:

- Trước startup: Init = 0, Bss = 0xa5a5a5a5. Tới CheckMemory: Init = 0x1234a55a, Bss = 0. Startup đã copy .data và xóa .bss.
- Tại đầu CheckMemory, ghi Bss = 1 rồi `finish`: DataOk = 1, BssOk = 0. Hàm phát hiện Bss sai và không tự sửa nó (Bss vẫn là 1).

**Kết quả mong đợi:** 0x0, 0xa5a5a5a5; rồi 0x1234a55a, 0x0; rồi 1, 0, 1.

## Cần mạch – tạm bỏ qua

- Mở OpenOCD với ST-Link và target stm32f1x.
- Đọc CPUID, IDCODE và dung lượng Flash của chip thật bằng GDB.
- `load` để ghi firmware vào Flash, rồi `monitor verify_image` với firmware.bin.
- `monitor reset halt` và `monitor reset run` trên board.
- Lặp lại bước 3 và 4 trên STM32F103 thật để so với QEMU.

## Ví dụ output thật

**1. Phiên quan sát (bước 3)**

```text
Reset_Handler () at platform/startup_stm32f103.S:85
85	 ldr r0,=__data_load__
pc             0x800016c           0x800016c <Reset_Handler>
sp             0x20005000          0x20005000
Hardware assisted breakpoint 1 at 0x8000120: file src/Memory.c, line 41.

Temporary breakpoint 1, CheckMemory () at src/Memory.c:41
41	    if (MemorySections_Init == INIT_VALUE)
$1 = 0x1234a55a
$2 = 0x0
$3 = 0
$4 = 0
$5 = 0
main () at src/main.c:30
30	        if ((DataOk == 1U) && (BssOk == 1U))
$6 = 1
$7 = 1
$8 = 0
Hardware watchpoint 2: Count

Hardware watchpoint 2: Count

Old value = 0
New value = 1
main () at src/main.c:30
30	        if ((DataOk == 1U) && (BssOk == 1U))
$9 = 1
```

**2. Phép thử startup (bước 4, trích phần đầu)**

```text
$1 = 0x0
$2 = 0xa5a5a5a5
Hardware assisted breakpoint 1 at 0x8000120: file src/Memory.c, line 41.

Temporary breakpoint 1, CheckMemory () at src/Memory.c:41
41	    if (MemorySections_Init == INIT_VALUE)
$3 = 0x1234a55a
$4 = 0x0
main () at src/main.c:30
30	        if ((DataOk == 1U) && (BssOk == 1U))
$5 = 1
$6 = 0
$7 = 1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Link xong là firmware đã chạy trên MCU. → **Thực tế:** các tệp build chỉ nằm trên máy tính cho tới khi được nạp.
- **Hiểu sai:** QEMU netduinoplus2 giống hệt Blue Pill. → **Thực tế:** đó là STM32F405, Cortex-M4; chỉ phần lõi và bộ nhớ đủ giống để quan sát bài này.
- **Hiểu sai:** Đọc Bss bằng 0 là đã chứng minh startup xóa .bss. → **Thực tế:** phải ghi giá trị khác 0 trước startup rồi xem nó về 0.
- **Hiểu sai:** CheckMemory tự sửa biến sai về đúng. → **Thực tế:** hàm chỉ ghi kết quả vào DataOk và BssOk.
- **Hiểu sai:** Sửa linker script thì phải compile lại tệp C. → **Thực tế:** chỉ cần link lại và tạo lại BIN.
- **Hiểu sai:** Count tăng ngay sau CheckMemory. → **Thực tế:** Count chỉ tăng trong vòng lặp, khi cả hai cờ bằng 1.

## Tự kiểm tra

1. **Tại đầu CheckMemory, vì sao MemorySections_Init đã bằng 0x1234a55a?** Đáp án: startup đã copy giá trị đầu từ LMA ở Flash sang SRAM.
2. **Lúc reset, SP bằng bao nhiêu và lấy từ đâu?** Đáp án: 0x20005000, word đầu của bảng vector (_estack).
3. **Sửa Memory.h thì làm lại những bước nào?** Đáp án: .i, .s, .o của cả hai tệp C, rồi link và tạo BIN.
4. **Ghi Bss = 1 ở đầu CheckMemory, kết quả hai cờ là gì?** Đáp án: DataOk = 1, BssOk = 0.
5. **Vì sao kết quả trên QEMU chưa đủ để kết luận cho board thật?** Đáp án: QEMU giả lập chip khác; cần lặp lại trên STM32F103.

## Tóm tắt

- Một biến đi qua .h, .c, .i, .s, .o, ELF, BIN rồi tới SRAM.
- Một lời gọi đi từ U và relocation tới địa chỉ thật.
- Sửa tệp nào thì làm lại đúng các bước sau nó.
- GDB trên QEMU cho thấy startup copy .data và xóa .bss.
- Phần nạp board để dành cho phiên có mạch.

## Đọc tiếp

Chương 10: đọc các lỗi thường gặp và cách xử lý.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
