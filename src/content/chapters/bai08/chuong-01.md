---
status: ai-draft
---
# Chương 01 – Clock và RCC

> Bạn sẽ học: clock là gì, RCC làm gì, và vì sao bật clock GPIOC không đổi tốc độ CPU · Cần biết trước: Bài 07 · Đầu vào → Công cụ → Đầu ra: stm32f10x_rcc.h → grep, shell → mask IOPCEN 0x10, chu kỳ 125 ns và 13,89 ns

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ở Bài 07, `RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOC, ENABLE)` bật clock GPIOC. Lệnh đó không làm CPU nhanh hay chậm hơn. Muốn biết CPU chạy bao nhiêu MHz, bạn phải lần theo đường clock trong RCC.

## Khái niệm cần nắm

- **Clock**: tín hiệu tuần hoàn đồng bộ mạch số. 8 MHz cho chu kỳ 125 ns; 72 MHz cho khoảng 13,89 ns.
- Một lệnh CPU không chắc xong trong một chu kỳ (pipeline, Flash, bus, ngắt). Không suy ra thời gian vòng lặp C từ số dòng.
- **RCC** (Reset and Clock Control): chọn nguồn clock, chia tần số, đóng mở clock ngoại vi, reset ngoại vi.
- **Clock source** tạo tín hiệu. **Clock gate** cho phép hay chặn tín hiệu tới một khối.
- Bật IOPCEN (bit 4 của RCC_APB2ENR) chỉ mở clock GPIOC, không đổi SYSCLK.
- Reset ngoại vi là chức năng khác với tắt clock.

## Thực hành từng bước

### Bước 1 – Tìm mask cấp clock GPIOC và ADC

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define RCC_APB2Periph_GPIOC \|define RCC_APB2Periph_ADC1 \|define RCC_APB2Periph_ADC2 " platform/SPL/inc/stm32f10x_rcc.h
```

**Kết quả mong đợi:** GPIOC là 0x10 (bit 4); ADC1 là 0x200 (bit 9), ADC2 là 0x400 (bit 10).

### Bước 2 – Tính độ dài một chu kỳ

```bash
echo "8 MHz: $(( 1000000000 / 8000000 )) ns"; awk "BEGIN { printf \"72 MHz: %.2f ns\\n\", 1000 / 72 }"
```

## Ví dụ output thật

```text
499:#define RCC_APB2Periph_GPIOC             ((uint32_t)0x00000010)
504:#define RCC_APB2Periph_ADC1              ((uint32_t)0x00000200)
505:#define RCC_APB2Periph_ADC2              ((uint32_t)0x00000400)
```

```text
8 MHz: 125 ns
72 MHz: 13.89 ns
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bật clock GPIOC làm CPU nhanh hơn. → **Thực tế:** IOPCEN chỉ mở clock cho GPIOC trên APB2, SYSCLK giữ nguyên.
- **Hiểu sai:** Mỗi lệnh CPU chạy đúng một chu kỳ clock. → **Thực tế:** còn pipeline, truy cập Flash, bus và ngắt.
- **Hiểu sai:** Tắt clock ngoại vi là reset nó. → **Thực tế:** reset ngoại vi là chức năng riêng của RCC.

## Tự kiểm tra

1. **Một chu kỳ 8 MHz dài bao nhiêu?** Đáp án: khoảng 125 ns.
2. **RCC_APB2PeriphClockCmd(RCC_APB2Periph_GPIOC, ENABLE) sửa bit nào?** Đáp án: IOPCEN, bit 4 của RCC_APB2ENR (mask 0x10).
3. **Clock source khác clock gate thế nào?** Đáp án: source tạo tín hiệu; gate cho phép hoặc chặn tín hiệu tới một khối.

## Tóm tắt

- RCC lo nguồn, bộ chia, gate và reset.
- Gate GPIOC không đổi tần số CPU.
- Thời gian chạy không suy ra được từ số dòng C.

## Đọc tiếp

Chương 02 – Từ reset đến main.

Dựa trên Bài 08 – RCC và Clock Tree
