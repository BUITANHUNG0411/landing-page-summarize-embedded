---
status: ai-draft
---
# Chương 04 – Cấu hình và điều khiển GPIO qua SPL

> Bạn sẽ học: GPIO_InitTypeDef, mask GPIO_Pin_13, chọn CRL hay CRH, MODE và CNF, GPIO_Init và GPIO_WriteBit với BSRR và BRR · Cần biết trước: chương 03, Bài 06 · Đầu vào → Công cụ → Đầu ra: stm32f10x_gpio.h/.c, firmware.elf → grep, objdump → str offset 16 và 20

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn lần theo `GPIO_Init()` và `GPIO_WriteBit()` tới đúng bit trong CRH, BSRR và BRR.

## Khái niệm cần nắm

- `GPIO_InitTypeDef GPIO_InitStructure;` là biến local. Gán field không sửa thanh ghi; `GPIO_Init(GPIOC, &GPIO_InitStructure)` mới đọc struct qua con trỏ và ghi CRH.
- Ba field: `GPIO_Pin` (mask), `GPIO_Speed` (MODE), `GPIO_Mode` (CNF). Padding và kích thước struct phụ thuộc ABI.
- `GPIO_Pin_13 = ((uint16_t)0x2000)` = 1 << 13. Truyền số 13 = 0x000D sẽ chọn bit 0, 2, 3.
- CRL chân 0–7, CRH chân 8–15. PC13: 13 − 8 = 5, bit bắt đầu 5 × 4 = 20, trường CRH[23:20]. PC5 cũng là [23:20] nhưng ở **CRL**.

| Cấu hình | CNF | MODE | nibble |
|---|---|---|---|
| Output push-pull 2 MHz | 00 | 10 | 0x2 |
| Output push-pull 10 MHz | 00 | 01 | 0x1 |
| Output push-pull 50 MHz | 00 | 11 | 0x3, tránh trên PC13 |
| Output open-drain 2 MHz | 01 | 10 | 0x6 |
| Floating input | 01 | 00 | 0x4 |

- PC13–PC15: tốc độ tối đa 2 MHz, dòng tối đa 3 mA, không dùng để cấp dòng cho LED.
- `GPIO_Init` nhánh CRH: `pos = pinpos << 2` = 20, `mask = 0xF << 20`, `value = (old & ~mask) | (0x2 << 20)`. Từ 0x44444444 thành 0x44244444. Điều kiện bền vững: `(CRH >> 20) & 0xF == 2`.
- Đặt PC13 HIGH (`Bit_SET`) **sau** khi bật clock, **trước** GPIO_Init, để giảm glitch. Không bảo đảm gì lúc vừa cấp nguồn.
- `GPIO_WriteBit`: `Bit_SET` ghi `0x2000` vào BSRR (0x40011010), `Bit_RESET` ghi `0x2000` vào BRR (0x40011014).
- Đọc ODR để biết latch, IDR để biết logic ở chân. LED active-low: RESET thì sáng, SET thì tắt.

## Thực hành từng bước

### Bước 1 – Mask và vị trí trường

```bash
printf "0x%04X 0x%04X\n" $(( 1 << 13 )) 13; echo $(( 13 - 8 )) $(( (13 - 8) * 4 )); printf "mask=0x%08X\n" $(( 0xF << 20 ))
```

### Bước 2 – GPIO_WriteBit trong máy

```bash
cd ~/Github_Project/learning-stm32/Bai_07_GPIO_Thu_Vien_SPL/project
arm-none-eabi-objdump -d output/gnu/Og/firmware.elf | grep -A5 "<GPIO_WriteBit>:"
```

- r0 = GPIOx, r1 = GPIO_Pin, r2 = BitVal (ABI).
- `cbz r2`: BitVal = 0 thì nhảy tới nhánh RESET.
- `str r1, [r0, #16]`: ghi BSRR (offset 0x10). `str r1, [r0, #20]`: ghi BRR (offset 0x14).

**Kết quả mong đợi:** 0x2000 khác 0x000D; trường bắt đầu ở bit 20; hai lệnh STR offset 16 và 20.

## Cần mạch – tạm bỏ qua

- Dừng ở `src/main.c:67`, rồi lần lượt `next` qua bật clock, `Bit_SET`, `GPIO_Init` (breakpoint `src/main.c:89`) và hai lần WriteBit trong vòng lặp (`src/main.c:103`). Đọc `0x4001100C` và `0x40011004` trước và sau mỗi bước.
- Mong đợi: ODR13 = 1 sau Bit_SET; `(CRH >> 20) & 0xF = 2` sau GPIO_Init; ODR13 = 0 sau Bit_RESET, = 1 sau Bit_SET.
- Giáo trình ghi một lần đo: CRH `0x44444444 → 0x44244444`, ODR `0x00002000 → 0x00000000 → 0x00002000`. Chưa đo lại trên board.

## Ví dụ output thật

```text
0x2000 0x000D
5 20
mask=0x00F00000
```

```text
080003b0 <GPIO_WriteBit>:
 80003b0:	b10a      	cbz	r2, 80003b6 <GPIO_WriteBit+0x6>
 80003b2:	6101      	str	r1, [r0, #16]
 80003b4:	4770      	bx	lr
 80003b6:	6141      	str	r1, [r0, #20]
 80003b8:	4770      	bx	lr
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Gán GPIO_InitStructure.GPIO_Pin là đã cấu hình chân. → **Thực tế:** GPIO_Init mới ghi CRH.
- **Hiểu sai:** GPIO_Pin_13 bằng 13. → **Thực tế:** bằng mask 0x2000.
- **Hiểu sai:** PC5 và PC13 cùng [23:20] nên cùng thanh ghi. → **Thực tế:** PC5 ở CRL, PC13 ở CRH.
- **Hiểu sai:** Chọn 50 MHz cho PC13 nhanh hơn. → **Thực tế:** PC13 giới hạn 2 MHz.
- **Hiểu sai:** Bit_RESET cũng ghi BSRR. → **Thực tế:** SPL ghi BRR cho RESET.
- **Hiểu sai:** Đặt HIGH trước Init bảo đảm không bao giờ lóe. → **Thực tế:** chỉ giảm glitch lúc đổi cấu hình phần mềm.

## Tự kiểm tra

1. **GPIO_Pin_13 có giá trị bao nhiêu?** Đáp án: 0x2000, tức 1 << 13.
2. **PC13 nằm ở trường nào?** Đáp án: CRH[23:20].
3. **Output push-pull 2 MHz cho nibble bao nhiêu?** Đáp án: 0x2, CNF 00 và MODE 10.
4. **Bit_RESET ghi thanh ghi nào?** Đáp án: BRR ở 0x40011014.
5. **Output open-drain 2 MHz cho nibble bao nhiêu?** Đáp án: 0x6.

## Tóm tắt

- Struct chỉ là dữ liệu; GPIO_Init ghi CRH.
- GPIO_Pin là mask.
- Nibble PC13 = 0x2.
- SET ghi BSRR, RESET ghi BRR.

## Đọc tiếp

Chương 05: delay, build và debug.

Dựa trên Bài 07 – Dùng STM32F10x SPL để điều khiển GPIO
