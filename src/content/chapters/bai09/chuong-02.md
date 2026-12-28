---
status: ai-draft
---
# Chương 02 – GPIO, AFIO, EXTI và NVIC

> Bạn sẽ học: PA0 input pull-up, AFIO chọn port cho EXTI0, chọn cạnh, các thanh ghi EXTI và W1C, NVIC với IRQ6, priority grouping và byte ưu tiên · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: cấu hình PA0, PC13, IRQ6 → shell → nibble CRL, EXTICR, địa chỉ thanh ghi, byte 0x80

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một cạnh ở PA0 phải đi qua GPIO, AFIO, EXTI rồi NVIC mới tới CPU. Mỗi khối có thanh ghi riêng; sai một bit là ISR không chạy.

## Khái niệm cần nắm

- PA0 input pull-up: nút mở → mức cao; nhấn nối GND → cao xuống thấp. LED PC13 bật khi ODR13 = 0 (active-low).
- GPIOA_CRL bốn bit thấp cho PA0: MODE = 00, CNF = 10 → nibble 0x8. Hướng kéo chọn bằng ODR0 (1 kéo lên). IDR0 là mức thật. `GPIO_Speed` chỉ có ý nghĩa với output.
- PC13 output push-pull 2 MHz: nibble bit 23:20 của CRH = 0x2.
- **AFIO_EXTICR1** trường EXTI0[3:0]: 0000 GPIOA, 0001 GPIOB. Mỗi EXTICR quản lý bốn line. `GPIO_EXTILineConfig()` chọn thanh ghi bằng `PinSource >> 2`, vị trí bằng `4 × (PinSource & 3)`. Phải bật clock AFIO; PA0 là mặc định sau reset nên quên bật AFIO có thể bị che khuất.
- Cạnh xuống: FTSR0 = 1, RTSR0 = 0. Giữ PA0 thấp không tạo cạnh mới. Nút thật có bounce; project không debounce.

| Thanh ghi | Địa chỉ | Ý nghĩa |
|---|---|---|
| EXTI_IMR | 0x40010400 | Interrupt mask |
| EXTI_EMR | 0x40010404 | Event mask |
| EXTI_RTSR | 0x40010408 | Cạnh lên |
| EXTI_FTSR | 0x4001040C | Cạnh xuống |
| EXTI_SWIER | 0x40010410 | Yêu cầu bằng phần mềm |
| EXTI_PR | 0x40010414 | Cờ pending, W1C |

- IMR0 = 1 mở đường interrupt; EMR0 = 0. SWIER0 thử đường EXTI → NVIC → CPU không cần nút.
- **EXTI_PR là W1C**: ghi 1 xóa bit đó, ghi 0 giữ nguyên. Không dùng `EXTI->PR &= ~1U`.
- NVIC: IRQ6 ở bit 6 của nhóm 0. ISER ghi 1 enable, ICER ghi 1 disable, ISPR set/đọc pending, ICPR xóa pending, IABR đọc active. Ghi 0 vào ISER không disable.
- Tắt IRQ6 rồi ghi SWIER0: Counter không đổi nhưng PR0 và ISPR0 bit 6 đều set; bật lại thì CPU xử lý.
- STM32F103 dùng 4 bit cao của mỗi byte IPR; số nhỏ ưu tiên cao. `NVIC_PriorityGroup_2` → PRIGROUP = 5, chia 2 + 2 bit.
- Group priority cao hơn có thể preempt; subpriority chỉ sắp thứ tự khi cùng group đang pending.
- Project 01: preemption 2, sub 0 → 10 00 → 0x80 ở byte 0xE000E406.
- Ghi AIRCR cần VECTKEY = 0x5FA; không đọc rồi ghi lại tùy ý.

## Thực hành từng bước

### Bước 1 – Nibble cấu hình PA0 và PC13

```bash
mode=0; cnf=2; printf "PA0 CRL[3:0] = 0x%X\n" $(( cnf << 2 | mode )); mode=2; cnf=0; printf "PC13 CRH[23:20] = 0x%X\n" $(( cnf << 2 | mode ))
```

**Kết quả mong đợi:** 0x8 và 0x2.

### Bước 2 – Trường EXTICR cho PA0 và PB5

```bash
for p in "PA0 0 0" "PB5 1 5"; do set -- $p; printf "%s: EXTICR%d, bit %d..%d, ma port %d\n" $1 $(( ($3 >> 2) + 1 )) $(( 4 * ($3 & 3) + 3 )) $(( 4 * ($3 & 3) )) $2; done
```

**Kết quả mong đợi:** PA0 ở EXTICR1 bit 3..0; PB5 ở EXTICR2 bit 7..4.

### Bước 3 – Địa chỉ thanh ghi EXTI

```bash
i=0; for r in IMR EMR RTSR FTSR SWIER PR; do printf "EXTI_%-6s 0x%08X\n" $r $(( 0x40010400 + i * 4 )); i=$(( i + 1 )); done
```

### Bước 4 – W1C: ghi 1 vào PR khi PR0, PR1 cùng set

```bash
pr=3; w=1; echo "dung W1C: PR = $(( pr & ~w ))"; echo "doc-sua-ghi PR &= ~1 ghi 2 -> xoa nham PR1: PR = $(( pr & ~2 ))"
```

**Kết quả mong đợi:** W1C đúng còn PR = 2 (PR1 giữ nguyên).

### Bước 5 – Byte ưu tiên IRQ6 theo SPL

```bash
aircr_grp=0x500; t=$(( (0x700 - aircr_grp) >> 8 )); pre=$(( 4 - t )); sub=$(( 0xF >> t )); p=$(( (2 << pre | (0 & sub)) << 4 )); printf "tmppriority %d, tmppre %d, tmpsub %d -> IP[6] = 0x%02X tai 0x%08X\nISER0 = 0x%02X\n" $t $pre $sub $p $(( 0xE000E400 + 6 )) $(( 1 << 6 ))
```

**Kết quả mong đợi:** IP[6] = 0x80 ở 0xE000E406, ISER0 = 0x40.

## Ví dụ output thật

```text
PA0 CRL[3:0] = 0x8
PC13 CRH[23:20] = 0x2
```

```text
PA0: EXTICR1, bit 3..0, ma port 0
PB5: EXTICR2, bit 7..4, ma port 1
```

```text
EXTI_IMR    0x40010400
EXTI_EMR    0x40010404
EXTI_RTSR   0x40010408
EXTI_FTSR   0x4001040C
EXTI_SWIER  0x40010410
EXTI_PR     0x40010414
```

```text
dung W1C: PR = 2
doc-sua-ghi PR &= ~1 ghi 2 -> xoa nham PR1: PR = 1
```

```text
tmppriority 2, tmppre 2, tmpsub 3 -> IP[6] = 0x80 tai 0xE000E406
ISER0 = 0x40
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** EMR0 = 1 là bật IRQ trong NVIC. → **Thực tế:** EMR điều khiển đường event, khác bật IRQ.
- **Hiểu sai:** Xóa cờ PR bằng `EXTI->PR &= ~1U`. → **Thực tế:** PR là W1C; đọc-sửa-ghi có thể xóa nhầm pending khác.
- **Hiểu sai:** Disable IRQ6 là xóa luôn pending. → **Thực tế:** PR0 và ISPR0 vẫn set; bật lại thì CPU xử lý.
- **Hiểu sai:** Subpriority cho phép ngắt handler cùng group. → **Thực tế:** chỉ phân thứ tự giữa các yêu cầu đang pending.
- **Hiểu sai:** Quên bật AFIO thì PA0 chắc chắn không chạy. → **Thực tế:** PA0 là mặc định sau reset nên lỗi có thể bị che khuất.

## Tự kiểm tra

1. **Nibble CRL của PA0 input pull-up là bao nhiêu?** Đáp án: 0x8 (MODE 00, CNF 10).
2. **PB5 được chọn ở thanh ghi AFIO nào?** Đáp án: EXTICR2, bit 7..4.
3. **PR0 và PR1 cùng bằng 1, ghi EXTI->PR = 1 thì PR còn gì?** Đáp án: PR = 2, chỉ PR1 còn set.
4. **Preemption 2, sub 0 với Group 2 cho byte ưu tiên nào?** Đáp án: 0x80 tại 0xE000E406.

## Tóm tắt

- AFIO chọn port, EXTI chọn cạnh và mask.
- PR là W1C.
- NVIC giữ enable, pending, active và ưu tiên.

## Đọc tiếp

Chương 03 – Project 01: EXTI và NVIC

Dựa trên Bài 09 – Ngắt ngoài EXTI, NVIC và SysTick
