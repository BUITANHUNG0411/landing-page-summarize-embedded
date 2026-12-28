---
status: ai-draft
---
# Chương 18 – Bước 9–10: chia bus và xử lý lỗi

> Bạn sẽ học: giảm HCLK bằng bộ chia AHB mà không đổi nguồn, và cách StopOnClockError dừng chương trình · Cần biết trước: Chương 17 · Đầu vào → Công cụ → Đầu ra: main.c, ba giá trị CFGR → grep, shell, gdb-multiarch → bảng 72/36/18/18/3 MHz

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Giảm tốc CPU không cần đổi nguồn SYSCLK. Chỉ cần đổi bộ chia AHB, nhưng mọi bus phía dưới cũng giảm theo.

## Khái niệm cần nắm

- `RCC_HCLKConfig(RCC_SYSCLK_Div2)`: PLL vẫn 72 MHz, HCLK còn 36 MHz. PCLK1 lập tức còn 18, PCLK2 còn 36.
- `RCC_PCLK1Config(RCC_HCLK_Div2)`: giống giá trị cũ, PCLK1 không giảm thêm.
- `RCC_PCLK2Config(RCC_HCLK_Div2)`: PCLK2 từ 36 xuống 18 MHz. ADC /6 còn 3 MHz. Timer mỗi bus nhận 36 MHz.
- Giữ latency 2 và prefetch vì SYSCLK vẫn 72 MHz.
- Mỗi vòng chờ giới hạn 1.000.000 lần đọc, không phải 1.000.000 ms.
- `StopOnClockError()` lưu mã lỗi, bật LED (active-low) rồi dừng. Nó không tự đổi nguồn, không tự phục hồi.
- Gặp lỗi: đọc `ClockError`, RCC_CR, RCC_CFGR; sửa nguyên nhân rồi reset.

| Sau thao tác | SYSCLK | HCLK | PCLK1 | PCLK2 |
|---|---:|---:|---:|---:|
| Chưa đổi bộ chia | 72 | 72 | 36 | 72 |
| AHB /2 | 72 | 36 | 18 | 36 |
| APB1 /2 | 72 | 36 | 18 | 36 |
| APB2 /2 | 72 | 36 | 18 | 18 |

## Thực hành từng bước

### Bước 1 – Đọc Bước 9–10 và giới hạn chờ

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
sed -n 243,268p src/main.c | grep -n "RCC_\|ClockStage\|GPIO_\|Delay"; sed -n 49p src/main.c
```

### Bước 2 – Tính tần số từ ba giá trị CFGR của giáo trình

```bash
for v in 0x001D840A 0x001D848A 0x001DA48A; do c=$v; h=$(( (c >> 4) & 15 )); p1=$(( (c >> 8) & 7 )); p2=$(( (c >> 11) & 7 )); a=$(( h >= 8 ? 2 : 1 )); d1=$(( p1 >= 4 ? 2 : 1 )); d2=$(( p2 >= 4 ? 2 : 1 )); H=$(( 72 / a )); echo "$v: HCLK=$H PCLK1=$(( H / d1 )) PCLK2=$(( H / d2 )) ADC=$(( H / d2 / 6 )) (MHz)"; done
```

**Kết quả mong đợi:** 72/36/72/12, rồi 36/18/36/6, rồi 36/18/18/3.

### Bước 3 – Kiểm tra các dòng breakpoint

```bash
gdb-multiarch -q -nx -batch -ex "info line src/main.c:250" -ex "info line src/main.c:251" -ex "info line src/main.c:253" -ex "info line src/main.c:255" output/gnu/Og/firmware.elf
```

## Cần mạch – tạm bỏ qua

- `thbreak src/main.c:255`, `continue`, `p DividedClocks`, `p SystemCoreClock`, đọc CFGR, ACR, rồi `next` và `p ClockStage`.
- **Kết quả mong đợi** (giáo trình, trên board): 72/36/18/18/3 MHz; SystemCoreClock = 36000000; CFGR = 0x001DA48A; ACR = 0x32; ClockStage = DIVIDED; RCC_APB2ENR = 0x10; GPIOC_CRH = 0x44244444.
- Từng bộ chia: dòng 250 CFGR = 0x001D848A; dòng 251 vẫn 0x001D848A; dòng 253 là 0x001DA48A. Chưa chạy trên board.

## Ví dụ output thật

```text
7:    RCC_HCLKConfig(RCC_SYSCLK_Div2);
8:    RCC_PCLK1Config(RCC_HCLK_Div2);
9:    RCC_PCLK2Config(RCC_HCLK_Div2);
12:    RCC_GetClocksFreq(&DividedClocks);
13:    ClockStage = CLOCK_STAGE_DIVIDED;
17:     * Vòng lặp Delay không có đơn vị ms.
21:        GPIO_ResetBits(GPIOC, GPIO_Pin_13);
22:        Delay();
23:        GPIO_SetBits(GPIOC, GPIO_Pin_13);
24:        Delay();
static const uint32_t ClockWaitLimit = 1000000U;
```

```text
0x001D840A: HCLK=72 PCLK1=36 PCLK2=72 ADC=12 (MHz)
0x001D848A: HCLK=36 PCLK1=18 PCLK2=36 ADC=6 (MHz)
0x001DA48A: HCLK=36 PCLK1=18 PCLK2=18 ADC=3 (MHz)
```

```text
Line 250 of "src/main.c" starts at address 0x8000324 <main+404> and ends at 0x800032c <main+412>.
Line 251 of "src/main.c" starts at address 0x800032c <main+412> and ends at 0x8000334 <main+420>.
Line 253 of "src/main.c" starts at address 0x8000334 <main+420> and ends at 0x8000338 <main+424>.
Line 255 of "src/main.c" starts at address 0x800033e <main+430> and ends at 0x8000342 <main+434>.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Muốn CPU chậm lại phải đổi về HSI. → **Thực tế:** chỉ cần đổi bộ chia AHB.
- **Hiểu sai:** HCLK 36 MHz thì giảm latency được. → **Thực tế:** SYSCLK vẫn 72 MHz, giữ latency 2.
- **Hiểu sai:** StopOnClockError tự chuyển sang nguồn khác. → **Thực tế:** nó chỉ ghi lỗi, bật LED và dừng.
- **Hiểu sai:** Dừng ở dòng 253 thì SystemCoreClock đã là giá trị mới. → **Thực tế:** SystemCoreClockUpdate chưa chạy.

## Tự kiểm tra

1. **Sau AHB /2, PCLK1 bằng bao nhiêu khi APB1 vẫn /2?** Đáp án: 18 MHz.
2. **Vì sao gọi RCC_PCLK1Config(RCC_HCLK_Div2) không đổi CFGR?** Đáp án: APB1 đã là /2 từ bước trước.
3. **ClockWaitLimit = 1000000 có nghĩa là 1000 giây?** Đáp án: Không; là số lần đọc cờ, thời gian phụ thuộc HCLK và mã máy.

## Tóm tắt

- AHB /2 kéo mọi bus giảm theo.
- Latency theo SYSCLK, không theo HCLK.
- StopOnClockError chỉ ghi lỗi và dừng.

## Đọc tiếp

Chương 19 – Chuẩn bị và build.

Dựa trên Bài 08 – RCC và Clock Tree
