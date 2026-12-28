---
status: ai-draft
---
# Chương 01 – Từ chương trình C đến sơ đồ phần cứng

> Bạn sẽ học: so cách tự viết driver với cách dùng SPL, và hai đường khác nhau từ CPU tới GPIOC · Cần biết trước: Bài 06 · Đầu vào → Công cụ → Đầu ra: main.c, stm32f10x.h → grep → GPIO_WriteBit ghi BSRR, GPIOC_BASE trên APB2

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ở Bài 06 bạn tự ghi thanh ghi. Giờ dùng `GPIO_Init()` và `GPIO_WriteBit()` của ST. Phần cứng vẫn là RCC và GPIOC; bạn mở source ST để xem nó ghi gì.

## Khái niệm cần nắm

| Hướng | Code ứng dụng | Logic nằm ở | Học được gì |
|---|---|---|---|
| Tự viết driver | Ghi mask vào MMIO | File tự định nghĩa | Bit, địa chỉ, tác động vật lý |
| Dùng SPL | `GPIO_Init`, `GPIO_WriteBit` | `stm32f10x_gpio.c/.h` và CMSIS | Đọc tài liệu hãng, debug nhiều tầng |

- `GPIO_WriteBit(GPIOC, GPIO_Pin_13, Bit_SET)`: nhánh SET ghi `GPIOx->BSRR = GPIO_Pin`.
- Bộ nhớ: Flash 64 KiB từ 0x08000000; SRAM 20 KiB từ 0x20000000, `_estack = 0x20005000`; ngoại vi từ 0x40000000.
- APB1 có USART2, SPI2; APB2 có GPIOA, GPIOC, USART1.
- **Hai đường khác nhau**: CPU đọc ghi **thanh ghi** RCC và GPIOC qua bus; RCC cấp **clock** cho GPIOC qua clock gate của APB2.
- CPU không lấy địa chỉ GPIO trong RAM; nó gửi giao dịch tới cầu ngoại vi.
- Trình tự ứng dụng: startup gọi `SystemInit()` rồi `main()`; bật clock GPIOC; đặt ODR13 HIGH; gọi `GPIO_Init()`; vòng lặp RESET, chờ, SET, chờ.

## Thực hành từng bước

### Bước 1 – Tìm chỗ SPL ghi BSRR và BRR

```bash
cd ~/Github_Project/learning-stm32/Bai_07_GPIO_Thu_Vien_SPL/project
sed -n "398,407p" platform/SPL/src/stm32f10x_gpio.c
```

### Bước 2 – GPIOC nằm trên APB2

```bash
grep -n "GPIOC_BASE\|RCC_BASE\|APB2PERIPH_BASE\|define PERIPH_BASE\|define AHBPERIPH_BASE" platform/CMSIS/DeviceSupport/stm32f10x.h | grep -vE "AFIO|EXTI|GPIOA|GPIOB" | head -6
```

**Kết quả mong đợi:** `GPIOC_BASE = APB2PERIPH_BASE + 0x1000`; `RCC_BASE` thuộc AHB.

## Ví dụ output thật

```text
  assert_param(IS_GPIO_BIT_ACTION(BitVal)); 
  
  if (BitVal != Bit_RESET)
  {
    GPIOx->BSRR = GPIO_Pin;
  }
  else
  {
    GPIOx->BRR = GPIO_Pin;
  }
```

```text
1277:#define PERIPH_BASE           ((uint32_t)0x40000000) /*!< Peripheral base address in the alias region */
1286:#define APB2PERIPH_BASE       (PERIPH_BASE + 0x10000)
1287:#define AHBPERIPH_BASE        (PERIPH_BASE + 0x20000)
1320:#define GPIOC_BASE            (APB2PERIPH_BASE + 0x1000)
1321:#define GPIOD_BASE            (APB2PERIPH_BASE + 0x1400)
1322:#define GPIOE_BASE            (APB2PERIPH_BASE + 0x1800)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Dùng SPL thì không còn ghi thanh ghi. → **Thực tế:** SPL vẫn ghi đúng các thanh ghi RCC, GPIOC.
- **Hiểu sai:** GPIOC có địa chỉ APB2 nghĩa là CPU nhận clock từ APB2. → **Thực tế:** đường truy cập thanh ghi và đường cấp clock là hai đường khác nhau.
- **Hiểu sai:** Địa chỉ GPIO là một ô RAM. → **Thực tế:** là thanh ghi ngoại vi, truy cập qua cầu bus.
- **Hiểu sai:** RCC nằm trên APB2. → **Thực tế:** RCC_BASE nằm ở AHB.
- **Hiểu sai:** Sơ đồ khối chứa mọi offset. → **Thực tế:** offset phải tra RM0008.

## Tự kiểm tra

1. **GPIO_WriteBit nhánh SET ghi thanh ghi nào?** Đáp án: BSRR.
2. **Nhánh RESET ghi thanh ghi nào?** Đáp án: BRR.
3. **GPIOC_BASE tính từ macro nào?** Đáp án: APB2PERIPH_BASE + 0x1000.
4. **RCC_BASE thuộc bus nào?** Đáp án: AHB, AHBPERIPH_BASE + 0x1000.
5. **Đỉnh stack khởi tạo là bao nhiêu?** Đáp án: 0x20005000.

## Tóm tắt

- SPL vẫn ghi cùng thanh ghi.
- GPIOC trên APB2, RCC trên AHB.
- Truy cập thanh ghi khác cấp clock.
- Mở source ST để kiểm chứng.

## Đọc tiếp

Chương 02: startup và hệ thống clock.

Dựa trên Bài 07 – Dùng STM32F10x SPL để điều khiển GPIO
