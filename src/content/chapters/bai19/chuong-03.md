---
status: ai-draft
---
# Chương 03 – Hai dây CAN tạo ra bit 0 và bit 1 như thế nào?

> Bạn sẽ học: recessive, dominant, điện áp vi sai và vì sao bit 0 lấn bit 1 · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: mức CAN_H, CAN_L danh định → awk, shell → Vdiff, bảng AND

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Cơ chế phân xử dựa vào việc dominant lấn recessive. Phải hiểu trạng thái bus trước.

## Khái niệm cần nắm

| Trạng thái | Bit | CAN_H | CAN_L | CAN_H − CAN_L |
|---|---:|---:|---:|---:|
| Recessive | 1 | ≈ 2,5 V | ≈ 2,5 V | ≈ 0 V |
| Dominant | 0 | ≈ 3,5 V | ≈ 1,5 V | ≈ 2 V |

- Đó là mức điển hình để hình dung, không phải ngưỡng cố định của mọi transceiver; xem datasheet.
- Bộ thu quan tâm Vdiff = V(CAN_H) − V(CAN_L).
- Dominant: có node chủ động điều khiển bus. Recessive: không node nào ép dominant.
- Mô hình logic: `Bus = A AND B` với dominant = 0, recessive = 1, khi tín hiệu đã ổn định lúc lấy mẫu. Không phải chỉ dẫn nối GPIO thành cổng AND.
- Node phát 1 có thể thấy 0 do node khác; node phát 0 luôn thấy 0 của mình.

## Thực hành từng bước

### Bước 1 – Vdiff của hai trạng thái

```bash
awk "BEGIN { printf \"recessive: %.1f V\\ndominant: %.1f V\\n\", 2.5 - 2.5, 3.5 - 1.5 }"
```

**Kết quả mong đợi:** 0,0 V và 2,0 V.

### Bước 2 – Bảng bus chung

```bash
for a in 1 0; do for b in 1 0; do echo "A=$a B=$b -> bus $(( a & b ))"; done; done
```

**Kết quả mong đợi:** chỉ khi cả hai phát 1 thì bus mới là 1.

## Ví dụ output thật

```text
recessive: 0.0 V
dominant: 2.0 V
```

```text
A=1 B=1 -> bus 1
A=1 B=0 -> bus 0
A=0 B=1 -> bus 0
A=0 B=0 -> bus 0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Recessive là 0 V, dominant là 3,3 V. → **Thực tế:** là trạng thái bus vi sai, không phải mức GPIO.
- **Hiểu sai:** Các mức trong bảng là ngưỡng đọc của mọi transceiver. → **Thực tế:** ngưỡng thật theo datasheet.
- **Hiểu sai:** Bus = A AND B là cách nối hai chân GPIO. → **Thực tế:** chỉ là mô hình logic của trạng thái tổng hợp.

## Tự kiểm tra

1. **Dominant tương ứng bit logic nào?** Đáp án: bit 0.
2. **A phát 1, B phát 0 thì bus là gì?** Đáp án: bus là 0 (dominant).
3. **Bộ thu CAN đọc đại lượng nào?** Đáp án: hiệu điện áp CAN_H − CAN_L.

## Tóm tắt

- Recessive = 1, dominant = 0.
- Dominant lấn recessive.
- Bộ thu đọc hiệu hai dây.

## Đọc tiếp

Chương 04 – Vì sao truyền vi sai giúp chống nhiễu?

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
