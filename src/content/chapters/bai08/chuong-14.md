---
status: ai-draft
---
# Chương 14 – Từ API SPL đến thanh ghi

> Bạn sẽ học: mỗi API RCC và FLASH của SPL đọc, xóa, ghép và ghi trường nào · Cần biết trước: Chương 11, Chương 12, Chương 13 · Đầu vào → Công cụ → Đầu ra: stm32f10x_rcc.c → grep, shell → mask, địa chỉ bit-band, mã cờ READY

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

main.c chỉ gọi API. Muốn hiểu GDB đọc được gì, bạn phải biết mỗi API thay trường nào trong thanh ghi.

## Khái niệm cần nắm

- Mẫu chung: đọc thanh ghi vào biến tạm, xóa trường bằng mask, OR mã mới, ghi lại. Các trường khác giữ nguyên.
- `RCC_SYSCLKConfig()`: mask 0xFFFFFFFC xóa SW, OR mã nguồn. SWS do phần cứng cập nhật sau đó.
- Ví dụ: CFGR 0x001D8400 → yêu cầu PLL ghi 0x001D8402 → phần cứng chuyển xong, đọc lại 0x001D840A.
- `RCC_HSICmd()`, `RCC_PLLCmd()`, `RCC_ClockSecuritySystemCmd()` ghi qua **bit-band**: một word alias ứng với đúng một bit. HSION ở 0x42420000.
- `RCC_GetFlagStatus()`: phần `flag >> 5` chọn thanh ghi (1 = RCC_CR), phần `flag & 0x1F` là số bit. HSIRDY 0x21 (bit 1), HSERDY 0x31 (bit 17), PLLRDY 0x39 (bit 25).
- `RCC_HSEConfig(RCC_HSE_ON)`: xóa HSEON và HSEBYP, rồi đặt lại HSEON. Hàm không kiểm tra nguồn đang cấp SYSCLK; chương trình phải đi đúng thứ tự.
- `RCC_PLLConfig()`: mask 0xFFC0FFFF xóa bit 21:16, ghép nguồn và hệ số. PLLON vẫn bằng 0.
- `RCC_PCLK1Config()` dùng nguyên tham số (PPRE1 bit 10:8); `RCC_PCLK2Config()` dịch thêm 3 bit (PPRE2 bit 13:11). `RCC_HCLK_Div2` = 0x400, dịch thành 0x2000.
- `FLASH_SetLatency()`: mask 0x38 giữ bit 3–5. `FLASH_PrefetchBufferCmd()`: mask 0xFFFFFFEF.
- `RCC_APB2PeriphClockCmd()`: OR mask khi ENABLE, AND phần bù khi DISABLE. GPIOC là 0x10.
- `assert_param()` chỉ kiểm tra khi bật USE_FULL_ASSERT. Dù bật, vẫn phải chờ READY và SWS.

## Thực hành từng bước

### Bước 1 – Xem các mask trong SPL

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define CFGR_SW_Mask\|define CFGR_PLL_Mask\|define CFGR_PPRE2_Reset_Mask\|define FLAG_Mask" platform/SPL/src/stm32f10x_rcc.c
```

**Kết quả mong đợi:** có hai dòng `CFGR_PLL_Mask`; dòng 0xFFC0FFFF là cho medium-density (STM32F103C8), dòng kia cho connectivity line.

### Bước 2 – Áp mask bằng tay

```bash
printf "SW:    0x%08X\nPPRE2: 0x%08X\nPLL:   0x%08X\n" $(( (0x001D8400 & 0xFFFFFFFC) | 0x02 )) $(( 0x400 << 3 )) $(( (0x001D0000 & 0xFFC0FFFF) | 0x00010000 | 0x001C0000 ))
```

**Kết quả mong đợi:** 0x001D8402; 0x00002000; 0x001D0000 (cấu hình PLL HSE/1 ×9 đã có sẵn nên kết quả không đổi).

### Bước 3 – Tính địa chỉ bit-band

```bash
printf "HSION_BB 0x%08X\nCSSON_BB 0x%08X\nPLLON_BB 0x%08X\n" $((0x42000000 + (0x40021000-0x40000000)*32 + 0*4)) $((0x42000000 + (0x40021000-0x40000000)*32 + 19*4)) $((0x42000000 + (0x40021000-0x40000000)*32 + 24*4))
```

### Bước 4 – Tách mã cờ READY

```bash
for f in 0x21 0x31 0x39; do printf "flag %s: thanh ghi %d (1 = RCC_CR), bit %d\n" $f $(( f >> 5 )) $(( f & 0x1F )); done
```

## Ví dụ output thật

```text
128: #define CFGR_PLL_Mask            ((uint32_t)0xFFC2FFFF)
130: #define CFGR_PLL_Mask            ((uint32_t)0xFFC0FFFF)
137:#define CFGR_SW_Mask              ((uint32_t)0xFFFFFFFC)
142:#define CFGR_PPRE2_Reset_Mask     ((uint32_t)0xFFFFC7FF)
162:#define FLAG_Mask                 ((uint8_t)0x1F)
```

```text
SW:    0x001D8402
PPRE2: 0x00002000
PLL:   0x001D0000
```

```text
HSION_BB 0x42420000
CSSON_BB 0x4242004C
PLLON_BB 0x42420060
```

```text
flag 0x21: thanh ghi 1 (1 = RCC_CR), bit 1
flag 0x31: thanh ghi 1 (1 = RCC_CR), bit 17
flag 0x39: thanh ghi 1 (1 = RCC_CR), bit 25
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** API tự ghi SWS để báo thành công. → **Thực tế:** API chỉ ghi SW; SWS do phần cứng cập nhật.
- **Hiểu sai:** `RCC_PLLConfig()` bật PLL. → **Thực tế:** nó chỉ ghi PLLSRC, PLLXTPRE, PLLMUL; `RCC_PLLCmd(ENABLE)` mới bật.
- **Hiểu sai:** RCC_PCLK1Config và RCC_PCLK2Config ghi cùng vị trí. → **Thực tế:** PCLK2 dịch tham số thêm 3 bit.
- **Hiểu sai:** Bật assert_param là đủ an toàn. → **Thực tế:** vẫn phải chờ READY, SWS và giữ giới hạn clock.

## Tự kiểm tra

1. **RCC_FLAG_HSERDY = 0x31 chọn thanh ghi và bit nào?** Đáp án: 0x31 >> 5 = 1 là RCC_CR; 0x31 & 0x1F = 17 là HSERDY.
2. **Vì sao CFGR đọc lại là 0x001D840A chứ không phải 0x001D8402?** Đáp án: phần cứng đã đặt SWS = 10 sau khi chuyển sang PLL.
3. **RCC_HCLK_Div2 = 0x400 thành bao nhiêu khi ghi vào PPRE2?** Đáp án: dịch trái 3 bit, thành 0x2000.

## Tóm tắt

- Đọc, xóa bằng mask, OR mã, ghi lại.
- Bit-band ghi đúng một bit.
- Cấu hình, bật và chọn PLL là ba API khác nhau.

## Đọc tiếp

Chương 15 – Bước 1–2: quan sát Startup, khởi tạo LED.

Dựa trên Bài 08 – RCC và Clock Tree
