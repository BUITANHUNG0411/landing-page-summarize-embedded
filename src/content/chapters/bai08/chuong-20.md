---
status: ai-draft
---
# Chương 20 – Nhận diện board, backup và nạp

> Bạn sẽ học: nhận diện chip, sao lưu Flash, nạp và đọc lại firmware · Cần biết trước: Chương 19 · Đầu vào → Công cụ → Đầu ra: firmware.bin → st-info, st-flash, cmp → backup 64 KiB, firmware đã nạp và kiểm chứng

Môi trường: Linux. Chương này cần board, chưa chạy trên máy.

## Khái niệm cần nắm

- Nối GND chung, SWDIO tới PA13, SWCLK tới PA14. Dùng nguồn 3,3 V phù hợp; không cấp nguồn trùng nếu chưa rõ sơ đồ. BOOT0 = 0 để boot từ Flash.
- Đóng OpenOCD, st-util và GDB trước khi dùng st-flash.
- `st-info --probe`: board mẫu của giáo trình báo Chip ID 0x0410, Flash 65536 byte, SRAM 20480 byte. Khác thì dừng lại.
- `st-flash read backup/before.bin 0x08000000 0x10000`: đọc 0x10000 = 65.536 byte từ đầu Flash.
- `stat -c %s` in kích thước file; backup đủ khi ra 65536.
- `st-flash write` xóa các page cần thiết rồi ghi BIN từ 0x08000000. Không đổi option bytes.
- `cmp -n <kích thước BIN>` so đúng phần firmware; không in gì và trả mã 0 khi khớp.
- Không ghi đè backup gốc; đổi tên nếu đã có.

## Cần mạch – tạm bỏ qua

- `st-info --probe`.
- `mkdir -p backup`, `st-flash read backup/before.bin 0x08000000 0x10000`, `stat -c %s backup/before.bin`, `sha256sum backup/before.bin`.
- `st-flash write output/gnu/Og/firmware.bin 0x08000000`.
- `st-flash read backup/readback.bin 0x08000000 0x10000`, rồi `cmp -n "$(stat -c %s output/gnu/Og/firmware.bin)" output/gnu/Og/firmware.bin backup/readback.bin`.
- **Kết quả mong đợi:** backup 65536 byte; cmp không in gì, mã thoát 0. Chưa chạy trên board.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nạp thẳng không cần backup. → **Thực tế:** sao lưu toàn bộ 64 KiB trước, vì ghi sẽ xóa các page Flash.
- **Hiểu sai:** cmp không in gì nghĩa là lệnh lỗi. → **Thực tế:** cmp im lặng và trả mã 0 khi hai file khớp.
- **Hiểu sai:** Chip ID khác vẫn nạp được bằng cấu hình bài. → **Thực tế:** ID hoặc dung lượng khác thì dừng và đối chiếu board.

## Tự kiểm tra

1. **Trong st-flash read, 0x10000 là gì?** Đáp án: số byte cần đọc, 65.536 byte, tức 64 KiB.
2. **Vì sao cmp dùng -n?** Đáp án: để chỉ so đúng độ dài BIN, vì file đọc lại dài 64 KiB.
3. **Phải làm gì trước khi dùng st-flash?** Đáp án: đóng OpenOCD, st-util và các phiên GDB đang giữ ST-Link.

## Đọc tiếp

Chương 21 – Debug bằng Terminal A và Terminal B.

Dựa trên Bài 08 – RCC và Clock Tree
