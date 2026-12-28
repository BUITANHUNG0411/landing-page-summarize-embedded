---
status: ai-draft
---
# Chương 11 – Thực hành — Bước 7: Kết thúc an toàn và rollback

> Bạn sẽ học: đóng phiên debug và khôi phục firmware cũ từ backup · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: backup/pre-adc-64k.bin → st-flash, cmp, sha256sum → Flash 64 KiB được khôi phục

Môi trường: Linux. Chương này cần board, chưa chạy trên máy.

## Khái niệm cần nắm

- Terminal B: `detach`, rồi `quit`. Terminal A: Ctrl+C.
- Giữ đúng file `backup/pre-adc-64k.bin`; xác nhận đúng ST-Link; không có OpenOCD.
- Ghi lỗi thì dừng trước bước đọc và so sánh.
- `cmp` không báo khác biệt và hai SHA-256 trùng: Flash 64 KiB đã khôi phục.
- Có lỗi thì dừng và đọc log; không giả định đã khôi phục.

## Cần mạch – tạm bỏ qua

- `st-info --probe`, `st-flash write backup/pre-adc-64k.bin 0x08000000`, `st-flash read backup/restore-readback-64k.bin 0x08000000 0x10000`, `cmp backup/pre-adc-64k.bin backup/restore-readback-64k.bin`, `sha256sum backup/pre-adc-64k.bin backup/restore-readback-64k.bin`.
- Chưa chạy trên board.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Ghi xong là đã khôi phục. → **Thực tế:** phải đọc lại, cmp và so SHA-256.
- **Hiểu sai:** Khôi phục trong khi OpenOCD còn chạy. → **Thực tế:** đóng OpenOCD trước khi dùng st-flash.
- **Hiểu sai:** Ghi lỗi thì vẫn đọc lại để xem. → **Thực tế:** dừng ngay, kiểm tra board và log.

## Tự kiểm tra

1. **Khi nào kết luận đã khôi phục?** Đáp án: khi cmp không báo khác và hai SHA-256 trùng nhau.
2. **detach khác quit thế nào?** Đáp án: detach ngắt khỏi target, quit thoát GDB.
3. **Restore so sánh bao nhiêu byte?** Đáp án: toàn bộ 64 KiB (65536 byte).

## Đọc tiếp

Chương 12 – Bản đồ lỗi thường gặp.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
