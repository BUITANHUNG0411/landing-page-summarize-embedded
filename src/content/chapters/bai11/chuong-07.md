---
status: ai-draft
---
# Chương 07 – Thực hành — Bước 3: Terminal A chạy OpenOCD

> Bạn sẽ học: mở OpenOCD làm debug server cho GDB · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: ST-Link đã cắm → openocd → cổng 3333 đang lắng nghe

Môi trường: Linux. Chương này cần board, chưa chạy trên máy.

## Khái niệm cần nắm

- Kết thúc mọi lệnh st-flash trước. Mở Terminal A trong thư mục project.
- Lệnh: `openocd -f interface/stlink.cfg -c "transport select hla_swd" -f target/stm32f1x.cfg -c "adapter speed 100" -c "reset_config none" -c "bindto 127.0.0.1"`.
- Thấy `Listening on port 3333 for gdb connections` thì giữ Terminal A chạy.
- Chỉ khi đã xác minh Debug Port ID là 0x2ba01477 và OpenOCD báo lệch ID: Ctrl+C rồi chạy lại với `-c "set CPUTAPID 0x2ba01477"` đặt trước `-f target/stm32f1x.cfg`.
- TAP ID là định danh debug port, **không phải** chipid 0x0410. Không chép ID thay thế sang board khác khi chưa xác minh.

## Cần mạch – tạm bỏ qua

- Chạy OpenOCD và chờ cổng 3333.
- Chưa chạy trên board.

## Lỗi hiểu thường gặp

- **Hiểu sai:** TAP ID và chipid là một. → **Thực tế:** TAP ID thuộc debug port; chipid 0x0410 là loại MCU.
- **Hiểu sai:** Gặp lệch ID thì luôn đặt CPUTAPID 0x2ba01477. → **Thực tế:** chỉ dùng khi đã xác minh đúng ID của board.
- **Hiểu sai:** OpenOCD chạy được song song với st-flash. → **Thực tế:** chỉ một công cụ giữ ST-Link mỗi lúc.

## Tự kiểm tra

1. **Dòng nào báo OpenOCD sẵn sàng cho GDB?** Đáp án: Listening on port 3333 for gdb connections.
2. **bindto 127.0.0.1 để làm gì?** Đáp án: chỉ cho kết nối từ chính máy đang chạy.
3. **adapter speed 100 nghĩa là gì?** Đáp án: tốc độ SWD 100 kHz.

## Đọc tiếp

Chương 08 – Thực hành — Bước 4: Terminal B mở GDB và đọc CPU/RAM.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
