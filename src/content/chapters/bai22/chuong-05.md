---
status: ai-draft
---
# Chương 05 – Static Segment: tại sao phải cấp slot từ trước?

> Bạn sẽ học: bốn static slot, ai phát slot nào, và cửa sổ phát đảm bảo được gì · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: 200 MT chia 4 slot → shell arithmetic → slot 50 MT, chờ tối đa 4,49 ms

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Slot cấp trước là lý do FlexRay dự đoán được. Bạn cần biết nó đảm bảo điều gì và không đảm bảo điều gì.

## Khái niệm cần nắm

| Slot | Tick | ECU | Dữ liệu |
|---|---|---|---|
| 1 | 0…49 | Engine | RPM |
| 2 | 50…99 | Cluster | Trạng thái hiển thị |
| 3 | 100…149 | ABS | Trạng thái phanh định kỳ |
| 4 | 150…199 | ECU khác | Thông điệp định kỳ khác |

- Mỗi slot 50 MT = 500 µs.
- Engine không được chiếm slot 2 chỉ vì còn frame chờ.
- Engine không có dữ liệu mới thì slot 1 **không** tự chuyển cho ABS. Null frame và chính sách buffer do cấu hình quyết định.
- Receiver còn phải kiểm CRC, cycle, độ dài trước khi nhận frame ID 1.
- Action point có thể ở tick 3 trong slot 0…49.
- RPM cập nhật ở t = 0,51 ms (ngay sau slot 1) phải chờ khoảng 4,49 ms tới slot 1 cycle sau, cộng action point và thời gian truyền.
- **Độ tuổi dữ liệu** tính từ lúc tạo tới lúc bên nhận xử lý, không chỉ là khoảng cách hai slot.
- Có thể gửi theo cycle: Engine mỗi cycle, ABS một trong hai cycle (base cycle và repetition).

## Thực hành từng bước

### Bước 1 – Kiểm lại thời gian chờ

Dùng lại kết quả chương 03: `5 - 0.51` = 4,49 ms.

### Bước 2 – Tính biên slot

```bash
for s in 1 2 3 4; do echo "slot $s: $(( (s-1)*50 ))..$(( s*50 - 1 ))"; done
```

**Kết quả mong đợi:** 0..49, 50..99, 100..149, 150..199.

## Ví dụ output thật

```text
slot 1: 0..49
slot 2: 50..99
slot 3: 100..149
slot 4: 150..199
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Slot trống thì node khác được dùng. → **Thực tế:** slot thuộc về node đã được cấp; không tự chuyển.
- **Hiểu sai:** Đúng slot là frame chắc chắn được nhận. → **Thực tế:** receiver còn kiểm CRC, cycle, độ dài.
- **Hiểu sai:** Khoảng cách hai slot là độ trễ end-to-end. → **Thực tế:** còn chuẩn bị, truyền, nhận và xử lý.
- **Hiểu sai:** Hai node cùng slot sẽ phân xử như CAN. → **Thực tế:** đó là lỗi lịch.
- **Hiểu sai:** Frame bắt đầu ngay tick 0 của slot. → **Thực tế:** bắt đầu ở action point.

## Tự kiểm tra

1. **Mỗi static slot dài bao nhiêu?** Đáp án: 50 MT, tức 500 µs.
2. **Slot 3 nằm ở các tick nào?** Đáp án: từ 100 tới 149.
3. **RPM cập nhật ở 0,51 ms phải chờ bao lâu?** Đáp án: khoảng 4,49 ms, chưa tính action point và thời gian truyền.
4. **Engine không có dữ liệu thì slot 1 có chuyển cho ABS không?** Đáp án: Không; tùy cấu hình null frame và buffer.
5. **Độ tuổi dữ liệu tính từ đâu tới đâu?** Đáp án: từ lúc dữ liệu được tạo tới lúc bên nhận xử lý.

## Tóm tắt

- Bốn slot 50 MT, mỗi slot một chủ.
- Slot không tự chuyển chủ.
- Dự đoán được, nhưng có thể chờ gần một cycle.
- Deadline phải tính end-to-end.

## Đọc tiếp

Chương 06: Dynamic Segment.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
