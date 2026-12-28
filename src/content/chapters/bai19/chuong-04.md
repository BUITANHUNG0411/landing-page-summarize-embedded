---
status: ai-draft
---
# Chương 04 – Vì sao truyền vi sai giúp chống nhiễu?

> Bạn sẽ học: khử nhiễu đồng pha, khi nào nó không đủ, và vì sao vẫn cần GND tham chiếu · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: mức dominant cộng nhiễu → awk → Vdiff trước và sau nhiễu

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đo một dây so với mass thì nhiễu trên dây đó làm sai mức đọc. Đọc hiệu hai dây loại được phần nhiễu giống nhau trên cả hai.

## Khái niệm cần nắm

- Dominant danh định: V_H = 3,5 V, V_L = 1,5 V → Vdiff = 2,0 V.
- Nhiễu làm cả hai dây tăng 0,5 V: V_H' = 4,0 V, V_L' = 2,0 V → Vdiff vẫn 2,0 V. Đó là **common-mode rejection**.
- Nhiễu không giống nhau (H tăng 0,5 V, L tăng 0,1 V): Vdiff = 2,4 V. Không thể nói "CAN không bị nhiễu".
- Cáp xoắn đôi giúp nhiễu trên hai lõi gần đồng pha hơn; chất lượng cáp, đường hồi dòng, lệch mass vẫn ảnh hưởng.
- Transceiver chỉ chấp nhận một dải common-mode. Mass hai node lệch quá dải: lỗi thông điệp hoặc hỏng linh kiện.

## Thực hành từng bước

### Bước 1 – Vdiff khi có nhiễu

```bash
awk "BEGIN { h = 3.5; l = 1.5; printf \"khong nhieu: %.1f V\\n\", h - l; printf \"nhieu dong pha 0,5 V: %.1f V\\n\", (h + 0.5) - (l + 0.5); printf \"nhieu lech (0,5 V va 0,1 V): %.1f V\\n\", (h + 0.5) - (l + 0.1) }"
```

**Kết quả mong đợi:** 2,0 V; 2,0 V; 2,4 V.

## Ví dụ output thật

```text
khong nhieu: 2.0 V
nhieu dong pha 0,5 V: 2.0 V
nhieu lech (0,5 V va 0,1 V): 2.4 V
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Dùng hai dây là luôn đọc đúng bit. → **Thực tế:** nhiễu không đồng pha vẫn làm đổi Vdiff.
- **Hiểu sai:** Truyền vi sai nên không cần GND chung. → **Thực tế:** vẫn phải nằm trong dải common-mode.
- **Hiểu sai:** Cáp xoắn đôi loại bỏ mọi nhiễu. → **Thực tế:** chỉ làm nhiễu gần đồng pha hơn.

## Tự kiểm tra

1. **Nhiễu cộng 0,5 V vào cả hai dây thì Vdiff dominant bằng bao nhiêu?** Đáp án: vẫn 2,0 V.
2. **Common-mode rejection là gì?** Đáp án: loại bỏ phần nhiễu tác động giống nhau lên cả hai dây.
3. **Vì sao vẫn cần GND tham chiếu?** Đáp án: vì transceiver chỉ chấp nhận một dải điện áp common-mode nhất định.

## Tóm tắt

- Đọc hiệu hai dây.
- Khử được nhiễu đồng pha.
- Vẫn cần mass hợp lý.

## Đọc tiếp

Chương 05 – Vì sao điện trở 120 Ω nằm ở hai đầu đường bus?

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
