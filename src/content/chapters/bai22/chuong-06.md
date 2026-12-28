---
status: ai-draft
---
# Chương 06 – Dynamic Segment: vì sao không thể coi mọi minislot là slot cố định?

> Bạn sẽ học: minislot, dynamic slot và slot counter; frame nào lọt, frame nào không · Cần biết trước: chương 04 và 05 · Đầu vào → Công cụ → Đầu ra: ID 6 dài 15 MT, frame muộn 21 MT → shell arithmetic → 210, 225, 3, lọt và không lọt

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Dữ liệu theo sự kiện không nên giữ sẵn một static slot dài. Dynamic Segment cho phép linh hoạt hơn, nhưng cách đếm của nó khác static.

## Khái niệm cần nắm

- Dynamic Segment: tick 200…399, minislot dài 10 MT.
- **Minislot**: khoảng thời gian ngắn, cố định khi không có frame.
- **Dynamic slot**: cơ hội phát cho message ứng với giá trị slot counter. Không có yêu cầu thì dài một minislot; có frame thì kéo dài theo frame.
- **Slot counter**: biết message nào tới lượt. Không tăng theo số minislot trôi qua khi frame đang phát.
- Static slot dùng ID 1–4, dynamic slot đầu là ID 5, tiếp theo ID 6.

| Sự kiện | Tick | Offset trong Dynamic |
|---|---:|---:|
| Dynamic bắt đầu, xét ID 5 | 200 | 0 |
| ID 5 không có yêu cầu | 200–209 | 0–9 |
| ID 6 có yêu cầu | 210 | 10 |
| Frame ID 6 dài 15 MT | 210–224 | 10–24 |
| Kết thúc | 225 | 25 |

- 15 MT là độ dài giả định. Controller thật còn có action point, idle, DTS, coding.
- Frame chiếm hai minislot **không** làm slot counter tăng hai lần.
- Frame muộn: bắt đầu ở minislot 20 (tick 390), dài 21 MT, kết thúc 411 > 400: **không lọt**. Không được tràn sang Symbol Window hay NIT.
- Slot counter nhỏ hơn thường có cơ hội trước, nhưng message dynamic không chắc được gửi trong cùng cycle.
- Dữ liệu có deadline cứng hợp với static; dữ liệu theo sự kiện hợp với dynamic.

## Thực hành từng bước

### Bước 1 – Tính frame ID 6 và frame muộn

```bash
ST=$(( 200 + 1 * 10 )); EN=$(( ST + 15 )); echo $ST $EN $(( (EN - 1 - 200) / 10 + 1 )) $(( EN <= 400 ))
LS=$(( 200 + (20 - 1) * 10 )); LE=$(( LS + 21 )); echo $LS $LE $(( LE <= 400 ))
```

- Dòng 1: tick bắt đầu, tick kết thúc (không gồm), minislot cuối bị chiếm (đánh số từ 1), có lọt không (1 = có).
- Dòng 2: frame muộn bắt đầu ở minislot 20.

**Kết quả mong đợi:** `210 225 3 1` và `390 411 0`. Khớp các biến `DynamicFrameStartTick`, `DynamicFrameEndExclusiveTick`, `LastOccupiedMinislot`, `DynamicFrameFits`, `LateFrameFits` của source.

## Ví dụ output thật

```text
210 225 3 1
390 411 0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Mỗi minislot là một slot cố định. → **Thực tế:** dynamic slot kéo dài theo frame.
- **Hiểu sai:** Frame chiếm hai minislot thì counter tăng hai lần. → **Thực tế:** counter đếm cơ hội message, không đếm minislot.
- **Hiểu sai:** Frame không lọt thì tràn sang NIT. → **Thực tế:** không được tràn; phải chờ cơ hội khác.
- **Hiểu sai:** Message dynamic luôn được gửi trong cycle. → **Thực tế:** có thể bị dời nếu hết thời gian.
- **Hiểu sai:** Không lọt là thua ưu tiên như CAN. → **Thực tế:** là hết cửa sổ thời gian của dynamic.
- **Hiểu sai:** LastOccupiedMinislot = 3 là cấp ba slot. → **Thực tế:** chỉ là vùng thời gian bị chiếm.

## Tự kiểm tra

1. **Frame ID 6 bắt đầu và kết thúc ở tick nào?** Đáp án: bắt đầu 210, kết thúc trước 225.
2. **Vì sao frame muộn không lọt?** Đáp án: kết thúc ở 411, vượt mốc 400.
3. **Slot counter đếm gì?** Đáp án: cơ hội message, không đếm minislot.
4. **Minislot dài bao nhiêu trong mô hình?** Đáp án: 10 MT.
5. **Dữ liệu deadline cứng hợp với vùng nào?** Đáp án: Static Segment.

## Tóm tắt

- Minislot, dynamic slot, slot counter là ba thứ khác nhau.
- Frame kéo dài dynamic slot, đẩy cơ hội sau lùi lại.
- Không đủ thời gian thì không được tràn.
- Static cho deadline cứng, dynamic cho sự kiện.

## Đọc tiếp

Chương 07: đồng bộ clock.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
