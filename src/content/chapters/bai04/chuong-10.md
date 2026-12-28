---
status: ai-draft
---
# Chương 10 – Vào main, xem kết quả và kết thúc

> Bạn sẽ học: thấy hai cờ đổi từ 0 sang 1 và Count tăng lần đầu · Cần biết trước: chương 09 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (thbreak main, watch) → DataOk, BssOk, Count

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Startup đã chuẩn bị xong. Giờ bạn xem main dùng kết quả đó: hai câu if đặt cờ, rồi vòng lặp tăng Count.

## Khái niệm cần nắm

- **thbreak main**: dừng ở dòng source đầu của main, sau prologue. Vì vậy PC là main+4, không phải main.
- **thbreak src/main.c:49**: dừng ở câu if trong vòng while, sau hai phép kiểm tra. Nếu sửa source, tìm lại số dòng.
- **watch Count**: dừng khi Count đổi giá trị. Không cần chờ rồi nhấn Ctrl+C.
- **LR = 0x08000185**: địa chỉ ngay sau `bl main` (0x08000184) cộng bit Thumb.
- Count là số lượt vòng lặp, không phải đồng hồ. Kiểu không dấu sẽ quay vòng khi vượt giới hạn.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/vao-main.gdb`:

```text
set pagination off
target remote :3333
thbreak main
continue
print/x Data
print Zero
print DataOk
print BssOk
print Count
info registers pc sp lr
thbreak src/main.c:49
continue
print DataOk
print BssOk
print Count
watch Count
continue
print Count
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/flash/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/vao-main.gdb build/flash/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đối chiếu

| Điểm dừng | Data | Zero | DataOk/BssOk | Count |
|---|---|---|---|---|
| main (dòng 27) | 0x2468ace0 | 0 | 0/0 | 0 |
| src/main.c:49 | | | 1/1 | 0 |
| watch Count | | | | 0 → 1 |

- SP = 0x20004ffc: prologue của main đã đẩy một word lên stack.
- LR = 0x8000185: main trả về sẽ về lệnh `b` tại chỗ sau `bl main`.

**Kết quả mong đợi:** khớp bảng dự đoán của chương 02.

## Cần mạch – tạm bỏ qua

- Lặp lại trên STM32F103 sau khi `load`.
- Kết thúc phiên board: `disable`, `monitor reset run`, `detach`, `quit`, rồi Ctrl+C ở Terminal A để dừng OpenOCD.
- Firmware bài học ở lại trong Flash. Muốn chạy firmware cũ phải nạp lại nó.

## Ví dụ output thật

```text
Temporary breakpoint 1, main () at src/main.c:27
27	    if (Data == DATA_INIT_VALUE)
$1 = 0x2468ace0
$2 = 0
$3 = 0
$4 = 0
$5 = 0
pc             0x80000f0           0x80000f0 <main+4>
sp             0x20004ffc          0x20004ffc
lr             0x8000185           134218117
Hardware assisted breakpoint 2 at 0x800011e: file src/main.c, line 49.

Temporary breakpoint 2, main () at src/main.c:49
49	        if ((DataOk == 1U) && (BssOk == 1U))
$6 = 1
$7 = 1
$8 = 0
Hardware watchpoint 3: Count

Hardware watchpoint 3: Count

Old value = 0
New value = 1
main () at src/main.c:49
49	        if ((DataOk == 1U) && (BssOk == 1U))
$9 = 1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Vừa vào main thì hai cờ phải bằng 1. → **Thực tế:** hai câu if chưa chạy, cờ còn 0.
- **Hiểu sai:** thbreak main dừng đúng địa chỉ main. → **Thực tế:** GDB dừng sau prologue, ở main+4.
- **Hiểu sai:** Count đếm thời gian. → **Thực tế:** Count đếm số lượt vòng lặp.
- **Hiểu sai:** Phải nhấn Ctrl+C để xem Count tăng. → **Thực tế:** watch Count dừng đúng lúc nó đổi.
- **Hiểu sai:** Số dòng 49 luôn đúng. → **Thực tế:** sửa source thì phải tìm lại dòng.

## Tự kiểm tra

1. **Khi dừng ở main, DataOk bằng bao nhiêu?** Đáp án: bằng 0; câu if chưa chạy.
2. **LR khi vào main trỏ tới đâu?** Đáp án: 0x8000185, lệnh ngay sau bl main cộng bit Thumb.
3. **Watchpoint dừng khi nào?** Đáp án: khi Count đổi từ 0 sang 1.
4. **Vì sao PC là main+4?** Đáp án: GDB dừng sau prologue của main.
5. **Kết thúc phiên trên board cần lệnh gì?** Đáp án: disable, monitor reset run, detach, quit.

## Tóm tắt

- Vào main: Data đúng, bốn biến .bss bằng 0.
- Sau hai câu if: DataOk = BssOk = 1.
- watch Count bắt lần tăng đầu tiên.
- Kết quả khớp bảng dự đoán của chương 02.

## Đọc tiếp

Chương 11: xử lý lỗi theo điểm dừng.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
