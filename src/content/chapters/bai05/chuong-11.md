---
status: ai-draft
---
# Chương 11 – Kết thúc phiên và xử lý sai khác

> Bạn sẽ học: kết thúc phiên đúng cách và chẩn đoán khi kết quả khác dự đoán · Cần biết trước: chương 07–10 · Đầu vào → Công cụ → Đầu ra: dấu hiệu lạ → bảng chẩn đoán → bước kiểm tra tiếp theo

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi kết quả khác dự đoán, bạn cần biết kiểm tra gì trước. Mỗi dấu hiệu có một bước kiểm tra riêng.

## Khái niệm cần nắm

| Hiện tượng | Kiểm tra |
|---|---|
| Build lỗi hoặc thiếu firmware.elf | Đọc lỗi đầu tiên, build lại đủ hai khối; không nạp ELF cũ |
| Không có UDF trong Fault_Test | So compiler, phiên bản, cờ build; chưa dùng bảng dự đoán |
| Không kết nối được GDB | Terminal A, cổng 3333, USB, nguồn, SWD |
| Reset không dừng trước main | PC, vector, reset (Bài 04) |
| Dừng ở Default_Handler | Vector fault, symbol; ELF nạp có khớp ELF GDB đang mở |
| SP hoặc frame vô lý | Entry hay prologue, EXC_RETURN, cờ stacking, phạm vi SRAM |
| Không tới UsageFault_Handler | Ngắt ra, đọc PC, SHCSR, CFSR, HFSR |
| Fault.Done chưa thành 1 | Handler chưa xong hoặc gặp lỗi tiếp |
| FORCED vẫn bật ở ca UsageFault | Reset mới chưa, ELF đúng chưa, W1C |
| Hết breakpoint hoặc watchpoint phần cứng | `delete` trước mỗi ca; không giữ watch Count khi theo dõi Fault.Done |

- Handler viết bằng C nên vẫn cần stack hoạt động.
- Bài không phục hồi sau UDF, không xử lý stack overflow hay nested fault.
- Cách đọc frame ở đây chỉ dùng cho Thread mode với MSP, không dùng nguyên xi cho RTOS hay PSP.

## Thực hành từng bước

### Bước 1 – Kiểm tra nhanh có UDF

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
arm-none-eabi-objdump -d --disassemble=Fault_Test build/firmware.elf | grep -c "udf"
```

**Kết quả mong đợi:** `1`. Nếu ra `0`, dừng lại trước khi làm thí nghiệm.

### Bước 2 – Kết thúc phiên QEMU

- Mỗi tệp lệnh GDB kết thúc bằng `kill`, nên QEMU tự dừng.
- Nếu GDB lỗi giữa chừng, dừng QEMU bằng `kill $QEMU_PID`.

## Cần mạch – tạm bỏ qua

- Terminal B: `delete`, `detach`, `quit`. Terminal A: Ctrl-C để dừng OpenOCD.
- Sau `detach`, CPU có thể chạy tiếp và đứng trong vòng dừng của Fault_Save.
- Sau một lần reset mới, startup đặt lại Mode = 0 và firmware chạy Normal.
- Firmware này ở lại trong Flash. Muốn chạy bài khác, nạp firmware của bài đó.

## Ví dụ output thật

```text
1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Detach là CPU dừng. → **Thực tế:** detach có thể để CPU chạy tiếp.
- **Hiểu sai:** Sau reset, Mode giữ giá trị đã đặt bằng GDB. → **Thực tế:** startup xóa .bss nên Mode về 0.
- **Hiểu sai:** Nạp lại ELF cũ khi build lỗi. → **Thực tế:** sửa lỗi build trước, không nạp ELF cũ.
- **Hiểu sai:** Cách đọc frame này dùng được với RTOS. → **Thực tế:** chỉ dùng cho Thread mode, MSP.
- **Hiểu sai:** Hết watchpoint là lỗi của GDB. → **Thực tế:** phần cứng có số lượng giới hạn; delete các điểm cũ.

## Tự kiểm tra

1. **Grep đếm udf ra 0 thì làm gì?** Đáp án: dừng lại, kiểm tra compiler và cờ build.
2. **Sau reset, Mode bằng bao nhiêu?** Đáp án: bằng 0, vì startup xóa .bss.
3. **Dừng ở Default_Handler thì kiểm tra gì?** Đáp án: vector fault, symbol, và ELF nạp có khớp ELF đang mở không.
4. **Vì sao phải delete trước mỗi ca?** Đáp án: số breakpoint và watchpoint phần cứng có hạn.
5. **Cách đọc frame của bài dùng được với PSP không?** Đáp án: Không nguyên xi; chỉ cho Thread mode, MSP.

## Tóm tắt

- Mỗi dấu hiệu lạ có một bước kiểm tra riêng.
- Kiểm tra UDF trước mọi thí nghiệm.
- delete trước mỗi ca.
- Trên QEMU, kill trong tệp lệnh dừng luôn QEMU.

## Đọc tiếp

Chương 12: bài tập và đối chiếu kết quả.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
