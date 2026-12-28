---
status: ai-draft
---
# Chương 08 – Thí nghiệm Normal — chứng minh Count tăng

> Bạn sẽ học: chọn Mode = 0 và chứng minh vòng lặp chạy bằng hai lần ghi Count · Cần biết trước: chương 07 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch (watch Count) → Count 0 → 1 → 2

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi tạo lỗi, bạn kiểm tra chương trình và debugger chạy đúng khi không có lỗi. Hai lần ghi liên tiếp chứng minh vòng lặp đang chạy.

## Khái niệm cần nắm

- **thbreak main**: dừng ở main sau startup, trước dòng `Stage = STAGE_RUNNING;` (dòng 187).
- **set variable Mode = 0**: chọn chế độ bình thường.
- **sizeof**: hỏi kích thước thật trong bản build này.
- **watch Count**: dừng mỗi khi Count đổi giá trị.
- Một giá trị Count lớn hơn 0 chưa đủ. Hai lần ghi liên tiếp mới chứng minh vòng lặp tiếp tục chạy.

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Viết tệp lệnh

Tạo `build/normal.gdb`:

```text
set pagination off
set confirm off
target remote :3333
thbreak main
continue
set variable Mode = 0
print /d Mode
print /d Stage
print /d Count
print /d Fault.Done
print sizeof(Mode)
print sizeof(Stage)
print sizeof(Fault)
watch Count
continue
print /d Count
continue
print /d Count
print /d Stage
print /d Fault.Done
kill
```

### Bước 2 – Chạy

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
qemu-system-arm -M netduinoplus2 -nographic -monitor none -serial none \
  -kernel build/firmware.elf -S -gdb tcp::3333 &
QEMU_PID=$!
sleep 1
gdb-multiarch -q -nx -batch -x build/normal.gdb build/firmware.elf
```

`kill` ở cuối tệp lệnh dừng luôn QEMU. Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

### Bước 3 – Đối chiếu

- Tại main: Mode = 0, Stage = 0, Count = 0, Done = 0. Stage còn 0 vì main dừng trước `Stage = 1`.
- `sizeof(Mode)` = 1, `sizeof(Stage)` = 1, `sizeof(Fault)` = 64. Khớp bản GCC 10.3.1 của giáo trình.
- Watchpoint lần 1: Count 0 → 1. Lần 2: Count 1 → 2. Stage = 1, Done = 0.

**Kết quả mong đợi:** hai lần ghi Count, không có fault.

## Cần mạch – tạm bỏ qua

- Trên board, đầu thí nghiệm thêm `delete` và `monitor reset halt` trước `thbreak main`.

## Ví dụ output thật

```text
Temporary breakpoint 1, main () at src/main.c:187
187	    Stage = STAGE_RUNNING;
$1 = 0
$2 = 0
$3 = 0
$4 = 0
$5 = 1
$6 = 1
$7 = 64
Hardware watchpoint 2: Count

Hardware watchpoint 2: Count

Old value = 0
New value = 1
main () at src/main.c:193
193	        if ((Mode == MODE_HARDFAULT) || (Mode == MODE_USAGEFAULT))
$8 = 1

Hardware watchpoint 2: Count

Old value = 1
New value = 2
main () at src/main.c:193
193	        if ((Mode == MODE_HARDFAULT) || (Mode == MODE_USAGEFAULT))
$9 = 2
$10 = 1
$11 = 0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Stage = 1 ngay khi dừng ở main. → **Thực tế:** main dừng trước dòng gán Stage.
- **Hiểu sai:** Count > 0 là đủ chứng minh vòng lặp chạy. → **Thực tế:** cần thấy hai lần ghi liên tiếp.
- **Hiểu sai:** Enum luôn 4 byte. → **Thực tế:** bản này Mode và Stage mỗi biến 1 byte.
- **Hiểu sai:** Watchpoint dừng trước khi ghi. → **Thực tế:** dừng sau khi giá trị đã đổi.
- **Hiểu sai:** Mode = 0 vẫn gây lỗi khi Count đạt 5. → **Thực tế:** Mode = 0 không bao giờ gọi Fault_Test.

## Tự kiểm tra

1. **sizeof(Fault) bằng bao nhiêu?** Đáp án: bằng 64 byte, 16 trường uint32_t.
2. **Vì sao Stage = 0 khi dừng ở main?** Đáp án: main chưa chạy dòng Stage = STAGE_RUNNING.
3. **Watchpoint thứ hai cho Count bằng bao nhiêu?** Đáp án: bằng 2.
4. **Fault.Done trong chế độ Normal bằng bao nhiêu?** Đáp án: bằng 0; không có fault.
5. **Vì sao cần hai lần ghi Count?** Đáp án: để chứng minh vòng lặp tiếp tục chạy.

## Tóm tắt

- Dừng ở main rồi chọn Mode = 0.
- sizeof khớp giáo trình: 1, 1, 64.
- watch Count thấy 0 → 1 → 2.
- Không có fault: Done = 0.

## Đọc tiếp

Chương 09: thí nghiệm HardFault.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
