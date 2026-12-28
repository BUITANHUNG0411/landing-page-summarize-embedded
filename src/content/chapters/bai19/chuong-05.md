---
status: ai-draft
---
# Chương 05 – Vì sao điện trở 120 Ω nằm ở hai đầu đường bus?

> Bạn sẽ học: phản xạ trên đường truyền, termination hai đầu trunk và ý nghĩa phép đo 60 Ω · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: số điện trở 120 Ω → awk → điện trở tương đương

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Với cạnh tín hiệu nhanh, dây là đường truyền có trở kháng đặc tính. Đầu dây không phối hợp trở kháng sẽ phản xạ, làm tín hiệu chưa ổn định lúc lấy mẫu.

## Khái niệm cần nắm

- Thay đổi điện áp lan dọc dây, không xuất hiện cùng lúc ở mọi điểm.
- Tải cuối dây không hợp trở kháng: phản xạ, rung, quá điều chỉnh.
- High-speed CAN, cáp khoảng 120 Ω: một điện trở 120 Ω giữa CAN_H và CAN_L **ở mỗi đầu trunk**. Số điện trở theo số đầu dây, không theo số ECU.
- Split termination: hai điện trở khoảng 60 Ω và tụ; theo datasheet và topology.
- Bus ngắt nguồn, hai điện trở song song: R = 120 × 120 / 240 = 60 Ω. Một điện trở: khoảng 120 Ω. Ba điện trở: khoảng 40 Ω.
- 60 Ω không chứng nhận bus đúng hoàn toàn. Không đo điện trở khi bus đang cấp nguồn.
- ECU ở giữa nối qua stub ngắn, không cần 120 Ω riêng. Stub dài cũng gây phản xạ; độ dài phù hợp tùy tốc độ bit, cáp, topology.
- CAN là bus chung, không phải nối hình sao tùy ý.

## Thực hành từng bước

### Bước 1 – Điện trở tương đương

```bash
awk "BEGIN { for (n = 1; n <= 3; n++) printf \"%d dien tro 120 ohm song song: %.0f ohm\\n\", n, 120 / n }"
```

**Kết quả mong đợi:** 120, 60, 40 Ω.

## Ví dụ output thật

```text
1 dien tro 120 ohm song song: 120 ohm
2 dien tro 120 ohm song song: 60 ohm
3 dien tro 120 ohm song song: 40 ohm
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Ba ECU cần ba điện trở 120 Ω. → **Thực tế:** chỉ hai, ở hai đầu trunk.
- **Hiểu sai:** Đo được 60 Ω là bus đúng hoàn toàn. → **Thực tế:** còn ảnh hưởng của transceiver, bảo vệ, stub.
- **Hiểu sai:** Nối hình sao bao nhiêu nhánh cũng được. → **Thực tế:** CAN cần bus chung với stub ngắn.
- **Hiểu sai:** Thêm termination luôn tốt hơn. → **Thực tế:** ba điện trở cho 40 Ω, sai thiết kế.

## Tự kiểm tra

1. **Hai điện trở 120 Ω song song cho bao nhiêu?** Đáp án: khoảng 60 Ω.
2. **ECU ở giữa trunk có cần 120 Ω riêng không?** Đáp án: Không; nó nối qua stub ngắn.
3. **Đo điện trở bus khi đang cấp nguồn có được không?** Đáp án: Không; phải ngắt nguồn an toàn trước.

## Tóm tắt

- Termination ở hai đầu trunk.
- 60 Ω là dấu hiệu, không phải chứng nhận.
- Stub phải ngắn.

## Đọc tiếp

Chương 06 – A phát 1, B phát 0: không có master thì ai dừng?

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
