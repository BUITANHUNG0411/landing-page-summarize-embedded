---
status: ai-draft
---
# Chương 11 – Kết thúc phiên và xử lý lỗi

> Bạn sẽ học: đóng GDB và OpenOCD đúng cách và tìm nguyên nhân lỗi theo thanh ghi · Cần biết trước: chương 02–10 · Đầu vào → Công cụ → Đầu ra: một hiện tượng lỗi → bảng kiểm → thanh ghi cần đọc

Môi trường: Linux

Môi trường: Linux. Chương này chỉ có khái niệm và bảng kiểm, phần đóng phiên cần board.

## Vì sao cần bước này

Khi LED không như mong đợi, đọc thanh ghi theo thứ tự sẽ nhanh hơn đoán.

## Khái niệm cần nắm

| Hiện tượng | Kiểm tra |
|---|---|
| Build lỗi | Lỗi đầu tiên, tên file, -Iinclude |
| Link multiple definition | Biến định nghĩa trong header; dùng extern ở .h |
| _Static_assert báo offset sai | Thứ tự và kiểu field theo RM0008; không bỏ assert |
| GDB không tới breakpoint | ELF đang mở, log OpenOCD, PC |
| System_Init timeout | CR.HSIRDY, CFGR.SWS, AppStatus |
| LED luôn tắt | IOPCEN, CRH13, ODR13, mạch active-low |
| CRH đổi cả pin khác | Mask xóa trường; XOR trước, sau ngoài [23:20] |
| Đọc BSRR không thấy mask | Đọc ODR; BSRR không lưu trạng thái |
| Bắt nhầm lần ghi trong Gpio_Init | Chạy xong init rồi mới đặt breakpoint |
| Tham số bị tối ưu mất | Build -O0 -g3, nạp đúng ELF |
| Host test đạt nhưng LED không đổi | RAM giả không có BSRR → ODR, clock, mạch LED |

- Thêm một dòng cho máy này: **link báo relocation ở Startup_** → thiếu `.type` cho label; xem chương 02.

## Thực hành từng bước

### Bước 1 – Dọn file build khi cần

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
ls build
```

Thư mục `build/` chỉ chứa sản phẩm build, có thể build lại bất cứ lúc nào.

## Cần mạch – tạm bỏ qua

- GDB: `delete`, `detach`, `quit`. Terminal A: Ctrl-C để dừng OpenOCD.
- `detach` để chương trình chạy tiếp; firmware còn trong Flash nên sau reset sẽ lại nháy LED.
- Chưa chạy trên board.

## Ví dụ output thật

```text
Board_Config.o
firmware.bin
firmware.elf
firmware.lst
firmware.map
firmware.symbols
Gpio.o
main.o
Rcc.o
startup_fix.s
startup.o
System.o
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Assert báo lỗi thì xóa assert. → **Thực tế:** sửa layout struct.
- **Hiểu sai:** LED tắt là driver sai. → **Thực tế:** kiểm clock, CRH, ODR và mạch theo thứ tự.
- **Hiểu sai:** Đọc BSRR để biết mức chân. → **Thực tế:** BSRR không lưu trạng thái; đọc ODR.
- **Hiểu sai:** Host test đạt là board chạy đúng. → **Thực tế:** RAM giả không có phần cứng thật.
- **Hiểu sai:** detach làm firmware biến mất. → **Thực tế:** firmware vẫn trong Flash.

## Tự kiểm tra

1. **Multiple definition thường do đâu?** Đáp án: biến được định nghĩa trong header.
2. **System_Init timeout thì đọc gì?** Đáp án: CR.HSIRDY, CFGR.SWS và AppStatus.
3. **LED luôn tắt thì kiểm gì?** Đáp án: IOPCEN, trường CRH của PC13, ODR13 và mạch LED.
4. **Lệnh nào thoát GDB mà để chương trình chạy tiếp?** Đáp án: detach rồi quit.
5. **CRH đổi cả chân khác là lỗi gì?** Đáp án: mask xóa trường sai.

## Tóm tắt

- Đọc thanh ghi theo thứ tự.
- Không bỏ assert.
- ODR mới là trạng thái latch.
- detach để firmware chạy tiếp.

## Đọc tiếp

Chương 12: phần mở rộng và bài tập.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
