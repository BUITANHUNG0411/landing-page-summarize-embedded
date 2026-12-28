---
status: ai-draft
---
# Chương 13 – FLASH_ACR — wait state và prefetch

> Bạn sẽ học: vì sao phải đặt wait state Flash trước khi tăng SYSCLK · Cần biết trước: Chương 10 · Đầu vào → Công cụ → Đầu ra: FLASH_ACR 0x32 và 0x30, stm32f10x_flash.c → shell, grep → LATENCY, PRFTBE, PRFTBS

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Flash đọc chậm hơn CPU 72 MHz. Không thêm wait state trước khi tăng tốc, CPU có thể đọc sai lệnh.

## Khái niệm cần nắm

- **Wait state**: số chu kỳ chờ thêm khi đọc Flash.
- LATENCY[2:0]: 0 cho SYSCLK ≤ 24 MHz; 1 cho trên 24 đến 48 MHz; 2 cho trên 48 đến 72 MHz (RM0008, PM0075).
- Đặt latency **trước** khi tăng SYSCLK. Chỉ giảm sau khi đã chuyển xuống nguồn chậm hơn.
- Bài giữ 2 wait state khi SYSCLK 72 MHz, dù AHB /2 cho HCLK 36 MHz. Không suy ra latency từ HCLK.
- FLASH_ACR: LATENCY bit 2:0, HLFCYA bit 3, PRFTBE bit 4, PRFTBS bit 5.
- Prefetch phải bật khi AHB khác /1. Chỉ bật tắt prefetch khi SYSCLK dưới 24 MHz và AHB /1.
- PRFTBS là trạng thái phần cứng, không phải bit để bật prefetch.
- Flash latency không phải bộ chia CPU.

## Thực hành từng bước

### Bước 1 – Giải mã hai giá trị ACR của giáo trình

Hai giá trị lấy từ giáo trình (GDB trên board, mốc PLL và mốc HSI).

```bash
c=0x32; printf "LATENCY=%d HLFCYA=%d PRFTBE=%d PRFTBS=%d\n" $(( c & 7 )) $(( (c >> 3) & 1 )) $(( (c >> 4) & 1 )) $(( (c >> 5) & 1 ))
c=0x30; printf "LATENCY=%d HLFCYA=%d PRFTBE=%d PRFTBS=%d\n" $(( c & 7 )) $(( (c >> 3) & 1 )) $(( (c >> 4) & 1 )) $(( (c >> 5) & 1 ))
```

**Kết quả mong đợi:** 0x32 là latency 2, prefetch bật; 0x30 là latency 0, prefetch vẫn bật.

### Bước 2 – Mask SPL dùng cho FLASH_ACR

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define ACR_LATENCY_Mask\|define ACR_PRFTBE_Mask" platform/SPL/src/stm32f10x_flash.c; grep -n "define FLASH_Latency_0 \|define FLASH_Latency_2 " platform/SPL/inc/stm32f10x_flash.h
```

**Kết quả mong đợi:** `ACR_LATENCY_Mask = 0x38` giữ bit 3–5 và xóa bit 2:0; `ACR_PRFTBE_Mask = 0xFFFFFFEF` xóa riêng PRFTBE.

## Ví dụ output thật

```text
LATENCY=2 HLFCYA=0 PRFTBE=1 PRFTBS=1
LATENCY=0 HLFCYA=0 PRFTBE=1 PRFTBS=1
```

```text
46:#define ACR_LATENCY_Mask         ((uint32_t)0x00000038)
48:#define ACR_PRFTBE_Mask          ((uint32_t)0xFFFFFFEF)
70:#define FLASH_Latency_0                ((uint32_t)0x00000000)  /*!< FLASH Zero Latency cycle */
72:#define FLASH_Latency_2                ((uint32_t)0x00000002)  /*!< FLASH Two Latency cycles */
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** HCLK 36 MHz thì giảm latency xuống 1. → **Thực tế:** latency theo SYSCLK; SYSCLK vẫn 72 MHz nên giữ 2.
- **Hiểu sai:** Ghi PRFTBS để bật prefetch. → **Thực tế:** PRFTBS là trạng thái; bật bằng PRFTBE.
- **Hiểu sai:** Flash latency làm CPU chậm như một bộ chia. → **Thực tế:** nó chỉ thêm chu kỳ chờ khi đọc Flash.

## Tự kiểm tra

1. **SYSCLK 72 MHz cần LATENCY bao nhiêu?** Đáp án: bằng 2 wait state.
2. **FLASH_ACR = 0x30 nghĩa là gì?** Đáp án: latency 0, PRFTBE = 1 và PRFTBS = 1.
3. **Đặt latency trước hay sau khi tăng SYSCLK?** Đáp án: trước khi tăng SYSCLK.

## Tóm tắt

- Latency theo SYSCLK.
- Tăng latency trước khi tăng tốc.
- PRFTBE bật, PRFTBS báo.

## Đọc tiếp

Chương 14 – Từ API SPL đến thanh ghi.

Dựa trên Bài 08 – RCC và Clock Tree
