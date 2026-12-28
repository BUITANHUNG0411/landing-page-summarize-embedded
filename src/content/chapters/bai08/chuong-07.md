---
status: ai-draft
---
# Chương 07 – Prescaler AHB/APB

> Bạn sẽ học: tính HCLK, PCLK1, PCLK2 từ trên xuống và giữ dưới giới hạn của chip · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: SYSCLK 72 MHz → shell → bảng HCLK, PCLK1, PCLK2

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

APB1 chỉ chịu được 36 MHz. Nếu chọn PLL 72 MHz mà APB1 vẫn /1, bus APB1 sẽ vượt giới hạn.

## Khái niệm cần nắm

- **Prescaler**: bộ chia tần số. Tính từ nguồn xuống, không lấy APB trực tiếp từ PLL.
- HCLK = SYSCLK / hệ số AHB.
- PCLK1 = HCLK / hệ số APB1.
- PCLK2 = HCLK / hệ số APB2.
- Giới hạn STM32F103C8T6: SYSCLK và HCLK 72 MHz, PCLK1 36 MHz, PCLK2 72 MHz (datasheet Rev16, Table 9).
- SYSCLK 72 MHz và AHB /1: đặt APB1 /2 **trước** khi chuyển sang PLL.

## Thực hành từng bước

### Bước 1 – Tính các bus với SYSCLK 72 MHz

```bash
s=72; for a in 1 2; do h=$(( s / a )); echo "AHB /$a: HCLK=$h, APB1 /1 -> PCLK1=$h, APB1 /2 -> PCLK1=$(( h / 2 )), APB2 /1 -> PCLK2=$h (MHz)"; done
```

**Kết quả mong đợi:** với AHB /1, APB1 /1 cho 72 MHz (vượt 36 MHz), APB1 /2 cho 36 MHz (đạt). Với AHB /2, HCLK còn 36 MHz.

## Ví dụ output thật

```text
AHB /1: HCLK=72, APB1 /1 -> PCLK1=72, APB1 /2 -> PCLK1=36, APB2 /1 -> PCLK2=72 (MHz)
AHB /2: HCLK=36, APB1 /1 -> PCLK1=36, APB1 /2 -> PCLK1=18, APB2 /1 -> PCLK2=36 (MHz)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PCLK1 = SYSCLK / APB1. → **Thực tế:** PCLK1 = HCLK / APB1; HCLK đã qua bộ chia AHB.
- **Hiểu sai:** Có thể chọn PLL trước rồi mới chia APB1. → **Thực tế:** chia APB1 trước để không vượt 36 MHz.
- **Hiểu sai:** PCLK2 cũng bị giới hạn 36 MHz. → **Thực tế:** PCLK2 tối đa 72 MHz.

## Tự kiểm tra

1. **SYSCLK 72 MHz, AHB /1, APB1 /2 thì PCLK1 bao nhiêu?** Đáp án: 36 MHz.
2. **Giới hạn PCLK1 trên STM32F103C8T6 là bao nhiêu?** Đáp án: 36 MHz.
3. **Vì sao đặt APB1 /2 trước khi chọn PLL?** Đáp án: nếu APB1 còn /1, PCLK1 sẽ là 72 MHz, vượt giới hạn.

## Tóm tắt

- Tính từ SYSCLK xuống HCLK rồi xuống APB.
- APB1 ≤ 36 MHz, APB2 ≤ 72 MHz.
- Đặt bộ chia trước khi tăng tốc.

## Đọc tiếp

Chương 08 – Timer clock không luôn bằng PCLK.

Dựa trên Bài 08 – RCC và Clock Tree
