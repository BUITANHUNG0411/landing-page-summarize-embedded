---
status: ai-draft
---
# Chương 11 – Xử lý lỗi theo điểm dừng

> Bạn sẽ học: nhận ra lỗi thường gặp ở từng điểm dừng và cách làm lại · Cần biết trước: chương 06–10 · Đầu vào → Công cụ → Đầu ra: lỗi build hoặc giá trị lạ → bảng dấu hiệu → bước kiểm tra tiếp theo

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mỗi điểm dừng có giá trị mong đợi riêng. Khi giá trị khác, bạn cần biết kiểm tra gì trước, không đoán mò.

## Khái niệm cần nắm

| Dấu hiệu | Kiểm tra |
|---|---|
| Không tìm thấy source hoặc object | pwd và đường dẫn tính từ project |
| Undefined reference tới main hoặc symbol biên | Đủ hai object, đúng linker script, đúng tên |
| Unknown destination type (ARM/Thumb) | Nhãn toàn cục thiếu .type; xem chương 06 |
| MSP sai hoặc vector không ở đầu Flash | Linker script, section .isr_vector, hai word vector |
| Sau reset PC ở chỗ khác | x/i $pc, disassembly, reset |
| Breakpoint giữa startup vẫn ghi Reset_Handler | Bình thường; đối chiếu PC với nhãn |
| r2 − r1 khác 4 khi bắt đầu copy | Kích thước .data trong ELF và MAP |
| Data đúng trước khi đặt mẫu sai | SRAM còn giá trị cũ; đặt mẫu sai trước LDR |
| Sau LDR Data đã đổi | Có bước quá qua STR không |
| Cờ chưa bằng 1 tại main | Bình thường; đi tới dòng 49 |
| Thiếu breakpoint phần cứng | info breakpoints, disable hoặc delete điểm cũ |
| Count không tăng | Hai cờ, PC, CPU có đang ở Default_Handler không |

## Thực hành từng bước

### Bước 1 – Tạo lỗi thiếu main

Link chỉ với startup.o, không có main.o:

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
arm-none-eabi-ld -T linker/stm32f103c8.ld \
  build/flash/startup.o -o build/flash/thieu-main.elf
```

**Kết quả mong đợi:** `undefined reference to 'main'` và exit khác 0. Kèm theo là lỗi `Unknown destination type` vì main không có trong bất kỳ object nào.

### Bước 2 – Làm lại thí nghiệm từ đầu

- Trên QEMU: chạy lại lệnh khởi động QEMU và tệp lệnh GDB. Mỗi lần QEMU khởi động là một lần reset.
- Nếu source và ELF không đổi, không cần build lại.

## Cần mạch – tạm bỏ qua

- Trên board: `disable`, `monitor reset halt`, xác nhận PC ở đầu startup, đặt `thbreak Startup_Data_Copy` rồi `continue`.
- Không cần `load` lại nếu ELF không đổi và Flash còn đúng.
- Không dùng erase hoặc unlock như bước sửa lỗi mặc định.

## Ví dụ output thật

```text
arm-none-eabi-ld: build/flash/startup.o: in function `Reset_Handler':
~/Github_Project/learning-stm32/Bai_04_Startup/project/build/flash/startup_fix.s:85:(.text.Reset_Handler+0x2c): undefined reference to `main'
arm-none-eabi-ld: (main): Unknown destination type (ARM/Thumb) in build/flash/startup.o
~/Github_Project/learning-stm32/Bai_04_Startup/project/build/flash/startup_fix.s:85:(.text.Reset_Handler+0x2c): dangerous relocation: unsupported relocation
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Undefined reference nghĩa là phải sửa startup. → **Thực tế:** thường là quên đưa main.o vào lệnh link.
- **Hiểu sai:** Data đúng ngay từ đầu là copy đã chạy. → **Thực tế:** SRAM có thể còn giá trị cũ.
- **Hiểu sai:** Cờ bằng 0 ở main là lỗi. → **Thực tế:** hai câu if chưa chạy.
- **Hiểu sai:** Làm lại thì phải load lại. → **Thực tế:** chỉ cần reset nếu ELF không đổi.
- **Hiểu sai:** Erase Flash là cách sửa mặc định. → **Thực tế:** chỉ dùng khi đã hiểu rõ lỗi.

## Tự kiểm tra

1. **Thiếu main.o khi link thì báo lỗi gì?** Đáp án: undefined reference to 'main'.
2. **Data đúng trước khi đặt mẫu sai nghĩa là gì?** Đáp án: SRAM có thể còn giá trị cũ; cần đặt mẫu sai để kiểm chứng.
3. **Count không tăng, kiểm tra gì trước?** Đáp án: hai cờ, PC, và CPU có đang ở Default_Handler không.
4. **Làm lại thí nghiệm có cần load lại không?** Đáp án: Không, nếu ELF không đổi.
5. **Unknown destination type xuất hiện khi nào?** Đáp án: khi lệnh nhảy tới symbol không có kiểu hàm hoặc không tồn tại.

## Tóm tắt

- Mỗi điểm dừng có giá trị mong đợi riêng.
- Lỗi link: kiểm tra object, linker script, tên symbol.
- Giá trị lạ: kiểm tra đã bước đúng lệnh chưa.
- Làm lại bằng reset, không cần load nếu ELF không đổi.

## Đọc tiếp

Chương 12: bài tập và tự kiểm tra.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
