---
status: ai-draft
---
# Chương 11 – Mạng FlexRay biết bắt đầu từ đâu và xử lý lỗi thế nào?

> Bạn sẽ học: wakeup, startup, coldstart và cách phân loại lỗi theo nơi xuất hiện · Cần biết trước: chương 07 và 10 · Đầu vào → Công cụ → Đầu ra: cluster vừa cấp nguồn, Cluster không cập nhật RPM → bảng chẩn đoán → biết nghi ngờ chỗ nào

Môi trường: Linux

Chương này chỉ có khái niệm, không có lệnh để chạy.

## Vì sao cần bước này

Khi ECU vừa có điện, chưa ai biết cycle đầu tiên ở đâu. Và khi Cluster không cập nhật RPM, nguyên nhân có thể nằm ở rất nhiều nơi, không chỉ CRC.

## Khái niệm cần nắm

- **Wakeup**: đánh thức cluster khỏi trạng thái ngủ.
- **Startup**: tạo cơ sở thời gian chung. Một số node có vai trò **coldstart**.
- Có thể gặp **Wakeup Symbol**, **Collision Avoidance Symbol (CAS)**, **startup frame**, **sync frame**.
- Khởi tạo cluster không chỉ là CPU đặt `CycleCount = 0` và bật timer.
- Source Bài 22 **không** tạo wakeup, không phát CAS, không làm coldstart.

| Quan sát | Nghi ngờ | Vì sao không chỉ xem CRC |
|---|---|---|
| CRC11 sai | Header hoặc trường điều khiển lỗi | Chưa tin được Frame ID, Length |
| CRC11 đúng, CRC24 sai | Header, Payload, Trailer lỗi trên đường | Header riêng chưa bảo vệ payload |
| Hai CRC đúng, Frame ID sai slot | Sai lịch | CRC không chứa quyền phát |
| Frame đúng, Cycle Count sai | Lệch chu kỳ, đồng bộ | CRC có thể đúng trên cycle sai |
| Một channel mất frame | PHY, đường dây, channel | CRC không tạo dự phòng |
| Không vào normal | Startup, coldstart, sync chưa xong | Chưa tới giai đoạn truyền data |

- Cluster yêu cầu chịu lỗi cao còn có **Bus Guardian** và chính sách hai channel.
- Ba mức chứng cứ:
    - Toán học, host test: công thức đúng với input.
    - Firmware ARM trên MCU, đọc bằng GDB: chương trình chạy đúng trên Blue Pill.
    - Đo protocol, PHY: frame hợp lệ trên mạng FlexRay thật.
- Bài 22 cho mức thứ nhất, hướng dẫn mức thứ hai nếu có board. Mức thứ ba ngoài khả năng của STM32F103.

## Thực hành từng bước

### Bước 1 – Chẩn đoán theo bảng

- Cluster không cập nhật RPM. CRC11 và CRC24 đều đúng, nhưng Frame ID nhận được là 2. Nghi ngờ gì? (Sai lịch.)
- Frame đúng hết, nhưng Cycle Count là 5 trong khi chờ 4. Nghi ngờ gì? (Lệch chu kỳ hoặc đồng bộ.)

**Kết quả mong đợi:** chỉ ra đúng hàng của bảng cho mỗi tình huống.

## Ví dụ output thật

Chương này không có output.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Startup chỉ là đặt CycleCount = 0. → **Thực tế:** các node phải trao đổi startup và sync frame.
- **Hiểu sai:** Mọi lỗi đều là CRC sai. → **Thực tế:** có lỗi lịch, lỗi cycle, lỗi channel, lỗi startup.
- **Hiểu sai:** Hai CRC đúng là frame dùng được. → **Thực tế:** vẫn có thể sai slot hoặc sai cycle.
- **Hiểu sai:** +500 ns đúng trong GDB là đồng bộ thật. → **Thực tế:** chỉ chứng minh mô hình số học.
- **Hiểu sai:** Blue Pill đo được frame FlexRay. → **Thực tế:** cần controller, transceiver và thiết bị đo.

## Tự kiểm tra

1. **Wakeup và startup khác nhau thế nào?** Đáp án: wakeup đánh thức cluster; startup tạo cơ sở thời gian chung.
2. **Hai CRC đúng nhưng sai slot là lỗi gì?** Đáp án: lỗi lịch.
3. **Source Bài 22 có làm coldstart không?** Đáp án: Không.
4. **Bài 22 cung cấp mức chứng cứ nào?** Đáp án: mức toán học, và hướng dẫn mức firmware nếu có board.
5. **Bus Guardian dùng để làm gì?** Đáp án: giới hạn node phát ngoài slot của nó.

## Tóm tắt

- Wakeup, startup, coldstart là các giai đoạn riêng.
- Phân loại lỗi theo nơi xuất hiện.
- CRC đúng chưa đủ.
- Ba mức chứng cứ: toán, firmware, đo bus.

## Đọc tiếp

Chương 12: quay về source và GDB.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
