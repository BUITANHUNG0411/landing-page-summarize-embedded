---
status: ai-draft
---
# Chương 03 – Microtick, macrotick và action point: ba khái niệm khác nhau

> Bạn sẽ học: phân biệt microtick cục bộ, macrotick chung và action point trong slot · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: cycle 5 ms, MT 10 µs → shell arithmetic → 500 MT, action point 103

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai ECU có oscillator khác nhau. Cùng đếm từ 0 không bảo đảm chúng luôn trùng nhau. FlexRay dùng ba đơn vị thời gian khác nhau để giải quyết việc này.

## Khái niệm cần nắm

- **Microtick (µT)**: đơn vị cục bộ, tạo từ clock của từng controller. Ví dụ microtick A = 10,000 ns, B nhanh hơn 100 ppm nên khoảng 9,999 ns.
- **Macrotick (MT)**: nhịp logic của lịch. Controller biểu diễn MT bằng số microtick cục bộ sao cho các node giữ cùng tiến độ trong giới hạn sai số.
- **Action point**: mốc bên trong slot để bắt đầu phát. Không nhất thiết ở mép trái slot.
- Ví dụ: slot bắt đầu ở MT 100, action point offset 3 MT thì frame bắt đầu ở MT 103.
- Trong bài, **tick** nghĩa là macrotick của mô hình. Không gọi macrotick là bit-time: hai đơn vị khác nhau.
- Trong `main.c`, tick 0 cho slot 1 chỉ là phân loại vị trí. Nó không phát bit, không cấp quyền, không mô hình action point.

## Thực hành từng bước

### Bước 1 – Đếm MT và tính action point

```bash
echo $(( 5000 / 10 )) MT; echo $(( 100 + 3 )); awk "BEGIN {printf \"%.2f ms\n\", 5 - 0.51}"
```

- 5000 µs / 10 µs = 500 MT mỗi cycle.
- 100 + 3: action point của slot bắt đầu ở MT 100.
- 5 − 0,51: thời gian chờ nếu RPM cập nhật ngay sau slot 1 (dùng ở chương 05).

**Kết quả mong đợi:** 500 MT, 103, 4,49 ms.

## Ví dụ output thật

```text
500 MT
103
4.49 ms
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Mọi node cùng có 500 lần đếm giống hệt. → **Thực tế:** mỗi node có microtick riêng; cần đồng bộ.
- **Hiểu sai:** Macrotick biến mọi oscillator thành một. → **Thực tế:** đó là kết quả của cơ chế đồng bộ có giới hạn sai số.
- **Hiểu sai:** Frame bắt đầu ngay đầu slot. → **Thực tế:** frame bắt đầu ở action point.
- **Hiểu sai:** Macrotick là bit-time. → **Thực tế:** bit-time thuộc PHY, macrotick thuộc lịch.
- **Hiểu sai:** Slot 1 trong main.c là quyền phát. → **Thực tế:** chỉ là kết quả phép chia nguyên.

## Tự kiểm tra

1. **Microtick thuộc về ai?** Đáp án: đồng hồ cục bộ của từng controller.
2. **Một cycle 5 ms có bao nhiêu MT trong mô hình?** Đáp án: bằng 500 MT.
3. **Slot bắt đầu ở MT 100, offset 3 MT thì frame bắt đầu ở đâu?** Đáp án: ở MT 103.
4. **Tick trong bài này là đơn vị gì?** Đáp án: macrotick của mô hình.
5. **Action point dùng để làm gì?** Đáp án: mốc trong slot để bắt đầu phát.

## Tóm tắt

- Microtick cục bộ, macrotick chung.
- Action point nằm trong slot.
- 5 ms / 10 µs = 500 MT.
- Tick không phải bit-time.

## Đọc tiếp

Chương 04: Communication Cycle được tổ chức ra sao.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
