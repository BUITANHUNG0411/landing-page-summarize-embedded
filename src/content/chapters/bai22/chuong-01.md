---
status: ai-draft
---
# Chương 01 – CAN FD nhanh hơn rồi, còn vấn đề gì chưa giải quyết?

> Bạn sẽ học: vì sao bitrate cao chưa phải deadline dự đoán được và FlexRay đổi điều gì · Cần biết trước: Bài 19–21 · Đầu vào → Công cụ → Đầu ra: Engine, Cluster, ABS trên một bus → so sánh arbitration và lịch TDMA → hiểu lý do có FlexRay

Môi trường: Linux

Chương này chỉ có khái niệm, không có lệnh để chạy.

## Vì sao cần bước này

Engine phải gửi RPM mỗi 5 ms. CAN và CAN FD giải quyết quyền truy cập bằng arbitration: node ưu tiên thấp có thể phải chờ một chuỗi thông điệp ưu tiên cao. Bài này hỏi: làm sao có **cửa sổ truyền dự kiến từ trước**?

## Khái niệm cần nắm

- Ví dụ dùng suốt bài: Engine đo **2.400 vòng/phút**, Cluster hiển thị, ABS có dữ liệu phanh.
- **Bitrate cao** khác **deadline dự đoán được**. CAN FD rút ngắn thời gian frame, nhưng không biến bus thành lịch TDMA.
- **Communication Cycle**: chu kỳ lặp lại. Trong **Static Segment**, thời gian chia thành slot bằng nhau, mỗi node biết slot của mình từ lúc cấu hình.
- Ví dụ: slot 1 cho Engine, slot 2 cho Cluster, slot 3 cho ABS. Tới đúng slot, node phát mà không phải tranh quyền từng bit.
- Dự đoán được không có nghĩa trễ bằng 0. RPM cập nhật ngay sau slot 1 phải chờ gần 5 ms tới slot 1 của cycle sau.
- FlexRay đổi tính linh hoạt lấy tính dự đoán ở vùng static. **Dynamic Segment** giữ lại phần linh hoạt theo sự kiện.
- Mô hình trong source dùng 10 µs mỗi macrotick để dễ tính tay. Đây **không phải** cấu hình cluster thật. Blue Pill không có controller FlexRay.

## Thực hành từng bước

### Bước 1 – So hai cách truy cập bus

- Ghi lại: với CAN FD, độ trễ của RPM phụ thuộc gì? (tải bus, độ dài frame, ưu tiên, thời điểm yêu cầu.)
- Ghi lại: với FlexRay static, độ trễ phụ thuộc gì? (vị trí slot và thời điểm dữ liệu sẵn sàng.)

**Kết quả mong đợi:** phân biệt được "nhanh" và "dự đoán được".

## Ví dụ output thật

Chương này không có output.

## Lỗi hiểu thường gặp

- **Hiểu sai:** CAN FD nhanh hơn nên có deadline chắc chắn. → **Thực tế:** CAN FD vẫn dùng arbitration theo ưu tiên.
- **Hiểu sai:** FlexRay luôn nhanh hơn CAN FD. → **Thực tế:** FlexRay dự đoán được, không phải luôn nhanh hơn.
- **Hiểu sai:** Có lịch thì trễ bằng 0. → **Thực tế:** có thể phải chờ gần một cycle tới slot tiếp theo.
- **Hiểu sai:** Mô hình 10 µs/MT là cấu hình thật. → **Thực tế:** chỉ để tính tay; cluster thật có giới hạn riêng.
- **Hiểu sai:** Blue Pill chạy được FlexRay. → **Thực tế:** STM32F103 không có controller FlexRay.

## Tự kiểm tra

1. **CAN FD giải quyết quyền truy cập bằng gì?** Đáp án: arbitration theo ưu tiên ID.
2. **Static Segment chia thời gian thế nào?** Đáp án: thành các slot bằng nhau, cấp trước cho từng node.
3. **RPM cập nhật ngay sau slot 1 phải chờ bao lâu?** Đáp án: gần một cycle, tới slot 1 của cycle sau.
4. **Dynamic Segment phục vụ loại dữ liệu nào?** Đáp án: dữ liệu theo sự kiện.
5. **Source Bài 22 có phải controller FlexRay không?** Đáp án: Không; đó là mô hình số học.

## Tóm tắt

- Nhanh khác dự đoán được.
- FlexRay có slot cấp trước ở vùng static.
- Trễ vẫn phụ thuộc vị trí slot.
- Source chỉ là mô hình số học.

## Đọc tiếp

Chương 02: ai quyết định quyền truyền và đưa bit lên dây.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
