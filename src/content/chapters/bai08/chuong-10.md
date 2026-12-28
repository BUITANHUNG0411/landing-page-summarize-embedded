---
status: ai-draft
---
# Chương 10 – Địa chỉ thanh ghi

> Bạn sẽ học: tính địa chỉ thanh ghi bằng base + offset và đọc RCC->CFGR theo cách CMSIS · Cần biết trước: Bài 06, Bài 07 · Đầu vào → Công cụ → Đầu ra: stm32f10x.h → grep, shell → RCC 0x40021000, FLASH 0x40022000, sáu địa chỉ cần đọc

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần GDB của bài đọc thanh ghi bằng địa chỉ. Bạn cần tự tính được các địa chỉ đó.

## Khái niệm cần nắm

- Cortex-M3 truy cập ngoại vi qua **memory-mapped register**.
- RCC base 0x40021000; Flash interface base 0x40022000.
- Địa chỉ thanh ghi = base + offset.
- CMSIS định nghĩa `RCC` là con trỏ tới `RCC_TypeDef`. `RCC->CFGR` là word ở offset 0x04.
- `->` chọn thành viên struct qua con trỏ, không phải một giao thức truyền dữ liệu.

| Thanh ghi | Offset | Chức năng |
|---|---|---|
| RCC_CR | 0x00 | Bật tắt oscillator, READY |
| RCC_CFGR | 0x04 | Chọn nguồn, chia nhân clock |
| RCC_APB2ENR | 0x18 | Clock gate APB2 |
| FLASH_ACR | 0x00 | Flash latency, prefetch |
| GPIOC_CRH | 0x04 | Cấu hình PC8–PC15 |
| GPIOC_ODR | 0x0C | Dữ liệu output GPIOC |

## Thực hành từng bước

### Bước 1 – Lần theo base trong CMSIS

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define PERIPH_BASE \|define APB2PERIPH_BASE\|define AHBPERIPH_BASE\|define GPIOC_BASE\|define RCC_BASE\|define FLASH_R_BASE" platform/CMSIS/DeviceSupport/stm32f10x.h
```

**Kết quả mong đợi:** RCC = AHB + 0x1000 = 0x40021000; FLASH = AHB + 0x2000 = 0x40022000; GPIOC = APB2 + 0x1000 = 0x40011000.

### Bước 2 – Cộng offset

```bash
printf "RCC_CR      0x%08X\nRCC_CFGR    0x%08X\nRCC_APB2ENR 0x%08X\nFLASH_ACR   0x%08X\nGPIOC_CRH   0x%08X\nGPIOC_ODR   0x%08X\n" $((0x40021000+0x00)) $((0x40021000+0x04)) $((0x40021000+0x18)) $((0x40022000+0x00)) $((0x40011000+0x04)) $((0x40011000+0x0C))
```

## Ví dụ output thật

```text
1277:#define PERIPH_BASE           ((uint32_t)0x40000000) /*!< Peripheral base address in the alias region */
1286:#define APB2PERIPH_BASE       (PERIPH_BASE + 0x10000)
1287:#define AHBPERIPH_BASE        (PERIPH_BASE + 0x20000)
1320:#define GPIOC_BASE            (APB2PERIPH_BASE + 0x1000)
1355:#define RCC_BASE              (AHBPERIPH_BASE + 0x1000)
1358:#define FLASH_R_BASE          (AHBPERIPH_BASE + 0x2000) /*!< Flash registers base address */
```

```text
RCC_CR      0x40021000
RCC_CFGR    0x40021004
RCC_APB2ENR 0x40021018
FLASH_ACR   0x40022000
GPIOC_CRH   0x40011004
GPIOC_ODR   0x4001100C
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** `RCC->CFGR` gửi lệnh qua một bus giao tiếp. → **Thực tế:** đó là đọc ghi một word ở địa chỉ 0x40021004.
- **Hiểu sai:** RCC_CR và FLASH_ACR cùng địa chỉ vì cùng offset 0x00. → **Thực tế:** base khác nhau.
- **Hiểu sai:** RCC nằm trên APB2 như GPIOC. → **Thực tế:** RCC và FLASH nằm trên AHB.

## Tự kiểm tra

1. **Địa chỉ RCC_CFGR là bao nhiêu?** Đáp án: 0x40021004.
2. **Địa chỉ RCC_APB2ENR là bao nhiêu?** Đáp án: 0x40021018.
3. **FLASH_ACR nằm ở đâu?** Đáp án: 0x40022000, offset 0x00 của Flash interface.

## Tóm tắt

- Địa chỉ = base + offset.
- RCC 0x40021000, FLASH 0x40022000.
- `->` chỉ là truy cập struct.

## Đọc tiếp

Chương 11 – RCC_CR — control register.

Dựa trên Bài 08 – RCC và Clock Tree
