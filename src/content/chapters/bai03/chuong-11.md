---
status: ai-draft
---
# Chương 11 – Xử lý lỗi theo điểm dừng

> Bạn sẽ học: tìm nguyên nhân khi build hoặc debug không như mong đợi · Cần biết trước: chương 04–09 · Đầu vào → Công cụ → Đầu ra: dấu hiệu lỗi → pwd, nm, GDB → nguyên nhân và bước tiếp theo

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi debug, giá trị lạ thường do dừng sai chỗ chứ không phải do chương trình sai. Bảng dưới đây ghép từng dấu hiệu với chỗ cần kiểm tra. Chương này cũng thử một lỗi build để thấy thông báo thật.

## Khái niệm cần nắm

| Dấu hiệu | Kiểm tra và bước tiếp |
|---|---|
| Không tìm thấy source hoặc object | pwd và đường dẫn; quay lại chương 01 hoặc 04 |
| undefined reference tới main | Lệnh link có đủ main.o và startup.o chưa |
| GDB không thấy tên hàm hay dòng C | Mở đúng ELF build với -g3; build lại sau khi sửa source |
| Local có giá trị lạ ở đầu hàm | Đã chạy qua dòng 42 chưa; dùng breakpoint dòng 44 |
| Frame ngoài cho Level khác | Đó là tham số của frame đang chọn; `frame 0` để về lời gọi hiện tại |
| Child chưa đúng sau finish | Lệnh ghi Child còn phía trước; chạy next |
| InitSum vẫn 0 ở mức sâu | main chưa nhận kết quả; chạy tới dòng 99 |
| Không dừng ở breakpoint mức 0 | Bắt đầu lại từ reset, đúng dòng 44, đúng ELF -O0 |
| next không dừng trong while(1) | Dùng `watch Count` rồi continue |
| Hết breakpoint phần cứng | `info breakpoints`, rồi `delete` hoặc `disable` |

## Thực hành từng bước

### Bước 1 – Link thiếu main.o

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
arm-none-eabi-ld -T platform/stm32f103c8.ld \
  build/flash/startup.o -o build/flash/thieu-main.elf
```

startup.o gọi main, nhưng không object nào định nghĩa main.

**Kết quả mong đợi:** linker báo `undefined reference to 'main'`. Không dùng đầu ra của lệnh lỗi.

### Bước 2 – Bắt đầu lại một phiên GDB

Với QEMU, chạy lại lệnh khởi động QEMU và GDB của chương 06: CPU luôn bắt đầu từ reset. Không cần build lại nếu source và ELF không đổi.

## Cần mạch – tạm bỏ qua

- Không mở được cổng 3333 vì OpenOCD đã dừng hoặc phiên cũ còn giữ cổng.
- Lỗi khi `load` hoặc verify Flash: đọc lỗi của OpenOCD, kiểm tra nguồn và dây SWD.
- Bắt đầu lại trên board: `disable`, `monitor reset halt`, `thbreak main`, `continue`.

## Ví dụ output thật

```text
arm-none-eabi-ld: build/flash/startup.o: in function `Startup_BSS_Ready':
~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project/platform/startup_stm32f103.S:104:(.text.Reset_Handler+0x24): undefined reference to `main'
arm-none-eabi-ld: (main): Unknown destination type (ARM/Thumb) in build/flash/startup.o
~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project/platform/startup_stm32f103.S:104:(.text.Reset_Handler+0x24): dangerous relocation: unsupported relocation
```

Dòng `dangerous relocation` đi kèm việc thiếu main; thêm main.o vào lệnh link là hết.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Giá trị lạ nghĩa là chương trình tính sai. → **Thực tế:** thường là dừng trước phép gán.
- **Hiểu sai:** undefined reference to main do startup sai. → **Thực tế:** lệnh link thiếu main.o.
- **Hiểu sai:** Frame ngoài cho Level khác là lỗi. → **Thực tế:** mỗi frame có Level riêng.
- **Hiểu sai:** Muốn bắt đầu lại phải build lại. → **Thực tế:** chỉ cần reset nếu ELF không đổi.
- **Hiểu sai:** next luôn đi được trong mọi vòng lặp. → **Thực tế:** vòng một câu lệnh cần watch.

## Tự kiểm tra

1. **Local lạ ở đầu SumRecursive, kiểm tra gì trước?** Đáp án: đã chạy qua dòng 42 chưa.
2. **Link chỉ có startup.o báo lỗi gì?** Đáp án: undefined reference to main.
3. **Đang xem frame 2, muốn về lời gọi hiện tại thì gõ gì?** Đáp án: frame 0.
4. **InitSum bằng 0 khi đang ở mức 0 có phải lỗi không?** Đáp án: Không; main chưa nhận kết quả.
5. **Hết chỗ cho breakpoint phần cứng thì làm gì?** Đáp án: info breakpoints rồi delete hoặc disable các điểm cũ.

## Tóm tắt

- Đọc dấu hiệu, rồi kiểm tra điểm dừng trước.
- Thiếu object thì linker báo undefined reference.
- Mỗi frame có tham số riêng.
- Kết quả chỉ có sau phép gán.
- Bắt đầu lại phiên không cần build lại.

## Đọc tiếp

Chương 12: bài tập và điều kiện hoàn thành.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
