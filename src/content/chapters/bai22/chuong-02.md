---
status: ai-draft
---
# Chương 02 – Ai thực sự quyết định quyền truyền và đưa bit lên dây?

> Bạn sẽ học: vai trò của application, communication controller và transceiver; channel A và B · Cần biết trước: chương 01 · Đầu vào → Công cụ → Đầu ra: một node FlexRay → tách ba lớp → biết lớp nào làm gì

Môi trường: Linux

Chương này chỉ có khái niệm, không có lệnh để chạy.

## Vì sao cần bước này

Một node FlexRay không chỉ là vi điều khiển với hai GPIO. Bạn cần biết việc nào thuộc lớp nào để không gán nhầm cho phần mềm ứng dụng.

## Khái niệm cần nắm

- **Application**: quyết định ý nghĩa `RPM=2400`, gói byte, yêu cầu gửi.
- **Communication Controller (CC)**: biết slot, cycle; giữ đồng hồ giao thức; tạo và kiểm frame; mã hóa bit; xử lý lỗi giao thức.
- **Transceiver (PHY)**: chuyển tín hiệu logic TX, RX thành tín hiệu điện trên channel.
- **Channel A và B**: hai đường truyền riêng. Có thể gửi dự phòng trên cả hai, hoặc chia lưu lượng. Cắm hai kênh **không** tự làm hệ thống an toàn; cần cấu hình buffer, lịch, đồng bộ và chính sách khi một kênh hỏng.
- Topology có thể là bus, star, active star hoặc kết hợp.
- **Frame ID không phải độ ưu tiên như CAN.** Frame ID gắn với slot ID trong lịch. Static slot 1 thì Frame ID = 1.
- Hai ECU cùng nhận slot 1 trên cùng channel là **lỗi cấu hình**, không được phân xử an toàn như CAN.

## Thực hành từng bước

### Bước 1 – Gán việc cho từng lớp

- "Đặt 2400 vào hai byte": lớp nào? (Application.)
- "Phát frame đúng slot 1": lớp nào? (CC.)
- "Đưa mức điện lên channel A": lớp nào? (Transceiver.)

**Kết quả mong đợi:** gán đúng ba việc cho ba lớp.

## Ví dụ output thật

Chương này không có output.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Application tự đưa bit lên bus bằng GPIO. → **Thực tế:** CC và transceiver làm việc đó.
- **Hiểu sai:** Hai channel là tự động dự phòng an toàn. → **Thực tế:** cần cấu hình và chính sách xử lý lỗi kênh.
- **Hiểu sai:** Frame ID nhỏ thắng như ID CAN. → **Thực tế:** Frame ID là slot ID trong lịch.
- **Hiểu sai:** Hai node cùng slot sẽ tự phân xử. → **Thực tế:** đó là lỗi lịch, không có arbitration bit.
- **Hiểu sai:** FlexRay luôn là bus nối thẳng. → **Thực tế:** có thể là bus, star hoặc kết hợp.

## Tự kiểm tra

1. **Lớp nào biết slot và cycle?** Đáp án: Communication Controller.
2. **Transceiver làm gì?** Đáp án: chuyển tín hiệu logic thành tín hiệu điện trên channel và ngược lại.
3. **Frame ID trong FlexRay gắn với gì?** Đáp án: slot ID trong lịch.
4. **Hai node cùng phát slot 1 trên một channel là gì?** Đáp án: lỗi cấu hình lịch.
5. **Có hai channel có tự an toàn không?** Đáp án: Không; cần cấu hình và chính sách riêng.

## Tóm tắt

- Ba lớp: application, CC, transceiver.
- Hai channel A và B, cần cấu hình mới dự phòng được.
- Frame ID là slot ID.
- Trùng slot là lỗi cấu hình.

## Đọc tiếp

Chương 03: microtick, macrotick và action point.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
