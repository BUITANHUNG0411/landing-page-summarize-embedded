---
status: ai-draft
---
# Chương 13 – Những gì source mô phỏng được và chưa mô phỏng

> Bạn sẽ học: phạm vi của mô hình giảng dạy và những gì chưa có · Cần biết trước: Chương 01–12 · Đầu vào → Công cụ → Đầu ra: CanFrame.h, CanTime.h → grep → các giới hạn hằng số

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết ranh giới của mô hình để không nhầm nó với một CAN controller đủ chuẩn.

## Khái niệm cần nắm

- Mô phỏng được: Standard Classical CAN Data Frame, ID 11 bit, DLC 0–8, chèn và bỏ stuffing, CRC15, ACK, ưu tiên theo ID 11 bit, B lấy mẫu theo clock riêng có trễ.
- Bộ đếm là lịch sự kiện tính bằng C, không phải hai timer vật lý.
- Không cấu hình bxCAN, không nối transceiver, không phát CAN_H, CAN_L.
- Resync chỉ là tác dụng dịch pha có giới hạn SJW; chưa đủ luật segment, cạnh; không có jitter, ringing.
- CRC lỗi hoặc thiếu ACK chỉ báo trạng thái; không có error flag, TEC, REC, bus-off, tự truyền lại.
- Chưa có Extended frame, remote frame, CAN FD.
- Tài liệu: CiA (Classical CAN, high-speed transmission, thiết kế mạng), TI (trạng thái vật lý, datasheet SN65HVD230), Kvaser CAN Protocol Tutorial, ST RM0008.

## Thực hành từng bước

### Bước 1 – Giới hạn trong header

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -nE "define CAN_[A-Z_]+ " CanFrame/CanFrame.h CanTime/CanTime.h
```

**Kết quả mong đợi:** CAN_FRAME_WIRE_MAX 160 là chặn trên cho 111 bit + 25 stuff bit.

## Ví dụ output thật

```text
CanFrame/CanFrame.h:21:#define CAN_FRAME_DATA_MAX 8u
CanFrame/CanFrame.h:22:#define CAN_FRAME_WIRE_MAX 160u /* Chặn trên: 111 + 25 bit stuff < 160. */
CanTime/CanTime.h:23:#define CAN_TIME_TRACE_MAX 64u
CanTime/CanTime.h:24:#define CAN_TIME_COUNTER_MAX 28u
CanTime/CanTime.h:25:#define CAN_TIME_NO_COUNTER 0xFFu
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Project là một CAN controller đủ chuẩn. → **Thực tế:** là mô hình giảng dạy.
- **Hiểu sai:** Mô phỏng có tự truyền lại khi lỗi. → **Thực tế:** chỉ báo trạng thái, không retransmission.
- **Hiểu sai:** Có thể dùng để build Extended frame. → **Thực tế:** CanFrame_Build chỉ nhận Standard Data Frame.

## Tự kiểm tra

1. **Mô phỏng có error flag và TEC, REC không?** Đáp án: Không; chỉ trả trạng thái lỗi.
2. **Bộ đếm A, B là timer phần cứng không?** Đáp án: Không; là lịch sự kiện tính bằng C.
3. **DLC tối đa mô phỏng được là bao nhiêu?** Đáp án: DLC 8 (CAN_FRAME_DATA_MAX).

## Tóm tắt

- Đủ logic một Standard Data Frame.
- Không có lớp vật lý thật.
- Không có quản lý lỗi của controller.

## Đọc tiếp

Bài 20: Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU.

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
