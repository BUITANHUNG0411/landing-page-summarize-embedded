---
status: ai-draft
---
# Chương 04 – Communication Cycle được tổ chức ra sao?

> Bạn sẽ học: bốn vùng của cycle 500 MT và cặp (CycleCount, TickInCycle) · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: 200, 200, 20, 80 MT → shell arithmetic → mốc 200, 400, 420, 500

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi node phải biết lúc nào đang ở vùng nào. Bạn tự tính các mốc rồi đối chiếu với biến trong source ở chương 12.

## Khái niệm cần nắm

| Vùng | MT | Thời gian | Tick |
|---|---:|---:|---|
| Static Segment | 200 | 2,0 ms | 0…199 |
| Dynamic Segment | 200 | 2,0 ms | 200…399 |
| Symbol Window | 20 | 0,2 ms | 400…419 |
| Network Idle Time (NIT) | 80 | 0,8 ms | 420…499 |
| **Tổng** | **500** | **5,0 ms** | 0…499 |

- **Bắt buộc**: Static Segment và NIT. Dynamic Segment và Symbol Window là tùy chọn.
- NIT phục vụ đồng bộ thời gian, không phải slot phát frame.
- Ở tick 400, Dynamic đã hết; không được bắt đầu frame chỉ vì bus trống.
- **CycleCount** 6 bit, 0…63. Sau tick 499, tick về 0 và CycleCount tăng; sau 63 về 0.
- Vị trí đầy đủ là cặp **(CycleCount, TickInCycle)**. Tick 75 ở cycle 7 khác tick 75 ở cycle 8.
- Một cấu hình khác để giải thích đơn vị: 1.000 MT, mỗi MT 5 µs. Khi đó phải tính lại toàn bộ. Bài giữ 500 MT.

## Thực hành từng bước

### Bước 1 – Tính các mốc

```bash
S=$(( 4 * 50 )); D=$(( S + 200 )); Y=$(( D + 20 )); T=$(( Y + 80 )); echo $S $D $Y $T $(( T * 10000 )) ns
echo $(( 0 / 50 + 1 )) $(( (200 - 200) / 10 + 1 ))
echo cycle=$(( (63 + 1) % 64 )) tick=$(( (499 + 1) % 500 ))
```

- Dòng 1: StaticEnd, DynamicEnd, SymbolEnd, tổng cycle và thời gian một cycle.
- Dòng 2: slot static ở tick 0 và minislot ở tick 200 (đánh số từ 1).
- Dòng 3: từ (63, 499) bước thêm một tick.

**Kết quả mong đợi:** `200 400 420 500 5000000 ns`, `1 1`, `cycle=0 tick=0`.

## Ví dụ output thật

```text
200 400 420 500 5000000 ns
1 1
cycle=0 tick=0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bốn vùng đều bắt buộc. → **Thực tế:** chỉ Static và NIT bắt buộc.
- **Hiểu sai:** Bốn vùng là bốn kênh song song. → **Thực tế:** chúng nối tiếp nhau trong thời gian.
- **Hiểu sai:** Tick 75 là đủ để chỉ một thời điểm. → **Thực tế:** cần cả CycleCount.
- **Hiểu sai:** NIT là slot phát frame. → **Thực tế:** NIT phục vụ đồng bộ.
- **Hiểu sai:** CycleCount tăng mãi. → **Thực tế:** 6 bit, sau 63 về 0.

## Tự kiểm tra

1. **Dynamic Segment nằm ở các tick nào?** Đáp án: từ 200 tới 399.
2. **Hai vùng nào bắt buộc?** Đáp án: Static Segment và NIT.
3. **Sau (cycle 63, tick 499) là gì?** Đáp án: cycle 0, tick 0.
4. **Một cycle dài bao nhiêu ns trong mô hình?** Đáp án: 5.000.000 ns = 500 × 10.000.
5. **CycleCount có bao nhiêu bit?** Đáp án: 6 bit, giá trị 0 tới 63.

## Tóm tắt

- 500 MT: 200 static, 200 dynamic, 20 symbol, 80 NIT.
- Static và NIT bắt buộc.
- Vị trí = (CycleCount, TickInCycle).
- CycleCount quay vòng sau 63.

## Đọc tiếp

Chương 05: Static Segment.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
