---
status: ai-draft
---
# Chương 14 – Ranh giới sử dụng và tài liệu đối chiếu

> Bạn sẽ học: thư viện làm được gì, chưa làm gì, và tài liệu để đối chiếu · Cần biết trước: Chương 01–13 · Đầu vào → Công cụ → Đầu ra: Lin.h → grep → các giới hạn hằng số

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một lần build thành công không đủ để tuyên bố driver dùng được trên mọi mạch LIN.

## Khái niệm cần nắm

- Có: một USART1, FIFO nhận bằng ngắt, API foreground blocking, tối đa 16 ID, checksum classic và enhanced, signal helper 1–32 bit unsigned, signed, CMD ứng dụng tự quy ước.
- Chưa có: scheduler, diagnostic transport, sleep, wake, autobaud, nhiều UART, event-triggered, chứng nhận conformance.
- Ba câu cần nhớ: **DATA có trong RAM chưa có nghĩa đã phát**; **USART truyền xong chưa có nghĩa slave đã xử lý**; **frame đã nhận byte chưa được dùng trước khi checksum đúng**.
- Tài liệu: ST RM0008 (USART và LIN), LIN Specification Package 2.2A, Microchip LIN data-link layer.

## Thực hành từng bước

### Bước 1 – Các giới hạn trong Lin.h

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "define LIN_MAX_" Lin/Lin.h
```

## Ví dụ output thật

```text
22:#define LIN_MAX_DATA_LENGTH 8u
23:#define LIN_MAX_FRAMES 16u
24:#define LIN_MAX_CMD_PARAMS 7u
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Thư viện tương thích ISO 17987. → **Thực tế:** chưa được xác nhận.
- **Hiểu sai:** Có thể dùng cho ID diagnostic 60, 61. → **Thực tế:** chỉ hỗ trợ ID 0–59.
- **Hiểu sai:** Build thành công là dùng được trên mọi mạch. → **Thực tế:** còn phải đo trên transceiver thật.

## Tự kiểm tra

1. **Thư viện có autobaud không?** Đáp án: Không; hai bên phải cấu hình baud tương thích.
2. **DATA tối đa mỗi frame bao nhiêu byte?** Đáp án: 8 byte (LIN_MAX_DATA_LENGTH).
3. **Tra USART LIN của STM32F103 ở tài liệu nào?** Đáp án: ST RM0008.

## Tóm tắt

- Một USART, 16 ID, polling foreground.
- Không có diagnostic, sleep, scheduler.
- Ba câu phân biệt quan trọng.

## Đọc tiếp

Bài 19: CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh.

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
