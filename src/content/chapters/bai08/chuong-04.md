---
status: ai-draft
---
# Chương 04 – PLL — bộ nhân clock

> Bạn sẽ học: PLL nhận nguồn nào, nhân bao nhiêu, và thứ tự an toàn khi cấu hình · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: stm32f10x_rcc.h → grep, shell → mã PLLMUL 7 = ×9, 72 MHz và 36 MHz

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

HSE chỉ có 8 MHz. Để CPU chạy 72 MHz cần PLL nhân lên. Chọn sai nguồn vào PLL, bạn được 36 MHz thay vì 72 MHz.

## Khái niệm cần nắm

- **PLL** (Phase-Locked Loop) tạo clock cao từ một nguồn tham chiếu.
- Trên STM32F103 medium-density, đầu vào PLL là HSI/2, HSE/1 hoặc HSE/2.
- Hệ số nhân mã hóa trong trường **PLLMUL**. Mã 0111 nghĩa là ×9 (mã + 2).
- HSE/1 × 9 = 72 MHz. HSI/2 × 9 = 4 × 9 = 36 MHz.
- HSI/2 là bộ chia **đầu vào** PLL, không phải chia đầu ra.
- Phải tắt PLL và thấy PLLRDY = 0 trước khi đổi PLLSRC, PLLXTPRE, PLLMUL.
- Bật PLL rồi chờ PLLRDY = 1. PLL sẵn sàng **chưa** có nghĩa CPU đã dùng PLL.

## Thực hành từng bước

### Bước 1 – Xem mã SPL cho HSE/1 và ×9

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define RCC_PLLSource_HSE_Div1 \|define RCC_PLLMul_9 " platform/SPL/inc/stm32f10x_rcc.h | head -2
```

### Bước 2 – Giải mã PLLMUL và tính tần số

```bash
m=0x001C0000; echo "PLLMUL = $(( (m >> 18) & 15 )), he so = $(( ((m >> 18) & 15) + 2 ))"; echo "HSE/1 x 9 = $(( 8 * 9 )) MHz"; echo "HSI/2 x 9 = $(( 8 / 2 * 9 )) MHz"
```

**Kết quả mong đợi:** mã PLLMUL 7, hệ số 9; 72 MHz từ HSE, 36 MHz từ HSI/2.

## Ví dụ output thật

```text
83: #define RCC_PLLSource_HSE_Div1           ((uint32_t)0x00010000)
109: #define RCC_PLLMul_9                    ((uint32_t)0x001C0000)
```

```text
PLLMUL = 7, he so = 9
HSE/1 x 9 = 72 MHz
HSI/2 x 9 = 36 MHz
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** HSI/2 chia đầu ra PLL. → **Thực tế:** HSI/2 là đầu vào PLL.
- **Hiểu sai:** Đổi PLLMUL lúc PLL đang chạy cũng được. → **Thực tế:** phải tắt PLL và chờ PLLRDY = 0 trước.
- **Hiểu sai:** PLLRDY = 1 nghĩa là CPU đã chạy 72 MHz. → **Thực tế:** còn phải chọn PLL bằng SW và xác nhận SWS.

## Tự kiểm tra

1. **Dùng HSI làm nguồn PLL với ×9 được bao nhiêu?** Đáp án: khoảng 36 MHz, vì đầu vào là HSI/2 = 4 MHz.
2. **Mã PLLMUL nào cho ×9?** Đáp án: mã 0111.
3. **Khi nào được đổi cấu hình PLL?** Đáp án: khi PLL đã tắt và PLLRDY = 0.

## Tóm tắt

- HSE/1 × 9 = 72 MHz.
- Cấu hình PLL khi PLL tắt.
- PLL sẵn sàng và PLL được chọn là hai việc khác nhau.

## Đọc tiếp

Chương 05 – SYSCLK mux và SW/SWS.

Dựa trên Bài 08 – RCC và Clock Tree
