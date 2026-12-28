---
status: ai-draft
---
# Chương 06 – Thực hành — Bước 2: Admission, backup, Flash và readback

> Bạn sẽ học: xác nhận đúng board, sao lưu 64 KiB, nạp và đọc lại · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: firmware.bin → st-info, st-flash, cmp → backup, firmware đã nạp và kiểm chứng

Môi trường: Linux. Chương này cần board, chưa chạy trên máy.

## Khái niệm cần nắm

- Chỉ tiếp tục khi `st-info --probe` báo đúng một ST-Link, chipid 0x0410, flash 65536, sram 20480 và điện áp board hợp lệ.
- Không dùng option bytes để sửa lỗi nhận diện.
- Backup: `st-flash read backup/pre-adc-64k.bin 0x08000000 0x10000`; `wc -c` phải báo 65536. Không ghi đè backup cũ; đổi tên cho lượt mới.
- Nạp: `st-flash write output/gnu/Og/firmware.bin 0x08000000`.
- Đọc lại 64 KiB và `cmp -n "$(wc -c < output/gnu/Og/firmware.bin)"`. Mã thoát 0, không in lỗi: byte firmware khớp. Điều đó không nói dữ liệu analog đúng.
- Không chạy OpenOCD song song với st-flash. Lỗi nạp hay so sánh thì kiểm tra board, dây, nguồn trước.

## Cần mạch – tạm bỏ qua

- `st-info --probe`, `mkdir -p backup`, `st-flash read backup/pre-adc-64k.bin 0x08000000 0x10000`, `wc -c backup/pre-adc-64k.bin`, `sha256sum backup/pre-adc-64k.bin`.
- `st-flash write output/gnu/Og/firmware.bin 0x08000000`, `st-flash read backup/adc-readback-64k.bin 0x08000000 0x10000`, rồi lệnh `cmp -n` ở trên.
- Chưa chạy trên board.

## Lỗi hiểu thường gặp

- **Hiểu sai:** cmp khớp là ADC đọc đúng. → **Thực tế:** cmp chỉ xác nhận byte firmware đã ghi.
- **Hiểu sai:** Làm lại thì ghi đè backup cũ. → **Thực tế:** giữ bản trước khi nạp; đặt tên khác cho lượt mới.
- **Hiểu sai:** chipid 0x0410 xác định duy nhất một chip. → **Thực tế:** chỉ là loại chip; vẫn giữ nguyên board vật lý.

## Tự kiểm tra

1. **wc -c của file backup phải báo bao nhiêu?** Đáp án: 65536 byte.
2. **cmp không in gì và mã thoát 0 nghĩa là gì?** Đáp án: phần firmware đọc lại khớp với firmware.bin.
3. **Khi nào được chạy OpenOCD?** Đáp án: sau khi mọi lệnh st-flash đã kết thúc.

## Đọc tiếp

Chương 07 – Thực hành — Bước 3: Terminal A chạy OpenOCD.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
