---
status: ai-draft
---
# Chương 03 – LIN Header gồm những gì và tại sao đúng thứ tự đó?

> Bạn sẽ học: bốn phần của header và độ dài tối thiểu của nó · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: BREAK, delimiter, SYNC, PID → printf, bc, awk → header 34 bit-time

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mỗi phần của header trả lời một câu hỏi: frame bắt đầu ở đâu, nhịp bit là bao nhiêu, đang nói về dữ liệu nào.

## Khái niệm cần nắm

```text
BREAK  |  BREAK DELIMITER  |  SYNC 0x55  |  PID
```

- **BREAK**: dominant dài bất thường, báo frame mới. Không phải byte 0x00 ghi vào thanh ghi dữ liệu.
- **Delimiter**: khoảng recessive tách BREAK khỏi start bit của SYNC.
- **SYNC = 0x55** = `01010101`. UART gửi LSB trước nên dây thấy `1,0,1,0,1,0,1,0`. Nhiều cạnh giúp bên nhận đo nhịp bit.
- **PID**: một byte 8N1 bình thường. Parity nằm **trong** tám bit dữ liệu, không phải bit parity thứ chín của UART.
- Với PID 0x92, D0 đến D7 là `0,1,0,0,1,0,0,1`.

```text
BREAK                = 13 bit-time
BREAK delimiter      =  1 bit-time
SYNC 0x55 (UART 8N1) = 10 bit-time
PID  0x92 (UART 8N1) = 10 bit-time
--------------------------------
HEADER tối thiểu     = 34 bit-time
```

## Thực hành từng bước

### Bước 1 – Xem bit của SYNC và PID

```bash
printf "0x%02X\n" 0x55; echo "obase=2; $((0x55))" | bc; echo "obase=2; $((0x92))" | bc
```

`bc` bỏ số 0 ở đầu: `1010101` là `01010101`.

### Bước 2 – Đổi 34 và 74 bit-time ra mili giây

```bash
awk "BEGIN {printf \"%.3f ms\n\", 34*1000/19200}"
awk "BEGIN {printf \"%.3f ms\n\", 74*1000/19200}"
```

74 bit-time là cả frame tối thiểu, sẽ gặp lại ở chương 07.

**Kết quả mong đợi:** header khoảng 1,771 ms, frame khoảng 3,854 ms ở 19200 bit/s, theo mô hình danh định.

## Ví dụ output thật

```text
0x55
1010101
10010010
```

```text
1.771 ms
3.854 ms
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Header là một byte UART. → **Thực tế:** header gồm BREAK, delimiter và hai byte 8N1.
- **Hiểu sai:** Delimiter không cần thiết. → **Thực tế:** không có nó, bên nhận không thấy cạnh xuống của start bit SYNC.
- **Hiểu sai:** Parity của PID là bit parity UART. → **Thực tế:** parity nằm trong hai bit cao của byte PID.
- **Hiểu sai:** Bật LIN mode là STM32F103 tự autobaud. → **Thực tế:** chức năng nhận cụ thể học ở Bài 18.
- **Hiểu sai:** 1,771 ms là thời gian đo được. → **Thực tế:** đó là mô hình danh định tối thiểu.

## Tự kiểm tra

1. **Bốn phần của header theo thứ tự là gì?** Đáp án: BREAK, delimiter, SYNC, PID.
2. **Vì sao SYNC là 0x55?** Đáp án: các bit xen kẽ 1 và 0 tạo nhiều cạnh để đo nhịp bit.
3. **Header tối thiểu dài bao nhiêu bit-time?** Đáp án: bằng 34 bit-time.
4. **Parity của PID nằm ở đâu?** Đáp án: hai bit cao trong tám bit dữ liệu của byte PID.
5. **34 bit-time ở 19200 bit/s khoảng bao lâu?** Đáp án: khoảng 1,771 ms.

## Tóm tắt

- BREAK tìm đầu frame.
- Delimiter tách BREAK khỏi SYNC.
- SYNC cho nhịp bit, PID cho loại frame.
- Header tối thiểu 34 bit-time.

## Đọc tiếp

Chương 04: từ ID sáu bit đến PID tám bit.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
