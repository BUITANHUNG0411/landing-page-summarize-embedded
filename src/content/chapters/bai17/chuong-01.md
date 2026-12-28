---
status: ai-draft
---
# Chương 01 – Từ hai ECU đến câu hỏi: ai được truyền trước?

> Bạn sẽ học: vì sao LIN cần master điều phối và transceiver nằm giữa MCU và bus · Cần biết trước: UART cơ bản · Đầu vào → Công cụ → Đầu ra: hai ECU cần trao đổi nhiệt độ → mô hình master/publisher → hiểu vai trò từng lớp

Môi trường: Linux

Chương này chỉ có khái niệm, không có lệnh để chạy.

## Vì sao cần bước này

ECU A điều khiển, ECU B đo nhiệt độ. Nếu cả hai tự ý phát bất kỳ lúc nào, dữ liệu sẽ chồng lên nhau. Một byte UART không nói được ai được truyền, đang nói về dữ liệu nào, frame bắt đầu ở đâu.

## Khái niệm cần nắm

- **Master (commander)** phát **header** để mở đầu frame.
- **Publisher** của identifier đó phát **response**. Trong ví dụ, ECU A là master, ECU B publish nhiệt độ của ID `0x12`.

Ví dụ dùng suốt bài:

| Nội dung | Giá trị |
|---|---|
| Identifier | `0x12` |
| PID | `0x92` |
| TemperatureRaw | `−120` |
| Status / Counter | `3` / `5` |
| DATA | `88 FF 53` |
| Classic / Enhanced checksum | `24` / `91` |

Ba lớp trên đường đi của dữ liệu:

- **Trong STM32**: TXD, RXD là mức logic 3,3 V của chân MCU.
- **Transceiver**: chuyển mức logic thành trạng thái điện của bus và ngược lại.
- **Dây LIN**: một dây chung, có GND tham chiếu. Bus có hai trạng thái: **dominant** (thấp, gần GND) và **recessive** (cao, gần nguồn bus).

| TXD từ STM32 | Transceiver | Bus LIN |
|---|---|---|
| Logic 0 | Kéo dây xuống thấp | Dominant |
| Logic 1 | Nhả; pull-up kéo bus lên | Recessive |

- Bus kiểu ô tô 12 V có mức recessive gần 12 V. **Không nối PA9, PA10 thẳng vào dây LIN.**
- Bài 17 chỉ tính PID, DATA, checksum trong RAM. Không cấu hình USART, không phát BREAK, không dùng transceiver.

## Thực hành từng bước

### Bước 1 – Vẽ lại mô hình

- Vẽ hai ECU, hai transceiver và một dây LIN chung.
- Ghi ai phát header, ai phát response cho ID `0x12`.

**Kết quả mong đợi:** bạn chỉ ra được ECU A phát header, ECU B phát response.

## Ví dụ output thật

Chương này không có output. Các con số trong bảng ví dụ sẽ được tính lại ở chương 03–06.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nối PA9 của hai MCU là có bus LIN. → **Thực tế:** LIN cần transceiver; mức bus khác 3,3 V.
- **Hiểu sai:** Logic 0 trong MCU nghĩa là bus 0 V. → **Thực tế:** transceiver chuyển logic thành trạng thái điện của bus.
- **Hiểu sai:** Chỉ slave mới phát response. → **Thực tế:** publisher là vai trò theo từng ID; master cũng có thể publish.
- **Hiểu sai:** Bài 17 phát frame thật trên dây. → **Thực tế:** bài chỉ tính các byte trong RAM.
- **Hiểu sai:** Dominant là mức cao. → **Thực tế:** dominant là mức thấp, gần GND.

## Tự kiểm tra

1. **Ai phát header?** Đáp án: master (commander).
2. **Ai phát response của ID 0x12 trong ví dụ?** Đáp án: ECU B, publisher của ID đó.
3. **Dominant ứng với logic nào trên TXD?** Đáp án: logic 0.
4. **Vì sao không nối PA9 thẳng vào dây LIN?** Đáp án: mức điện áp bus có thể gần 12 V, khác 3,3 V của GPIO.
5. **Bài 17 có cấu hình USART không?** Đáp án: Không; chỉ tính byte trong RAM.

## Tóm tắt

- Master phát header, publisher phát response.
- Transceiver nằm giữa MCU và bus.
- Dominant thấp, recessive cao.
- Bài 17 chỉ tính các byte.

## Đọc tiếp

Chương 02: vì sao một byte UART không thay được BREAK.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
