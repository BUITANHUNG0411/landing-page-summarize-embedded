---
status: ai-draft
---
# Chương 11 – RCC_CR — control register

> Bạn sẽ học: đọc bit ON và RDY của HSI, HSE, PLL trong RCC_CR · Cần biết trước: Chương 10 · Đầu vào → Công cụ → Đầu ra: giá trị RCC_CR đọc trên board → shell → từng bit ON, RDY

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

RCC_CR cho biết nguồn nào đã bật và đã sẵn sàng. Đây là thanh ghi đầu tiên cần đọc khi clock có vấn đề.

## Khái niệm cần nắm

| Bit | Trường | Ý nghĩa |
|---|---|---|
| 0 / 1 | HSION / HSIRDY | Yêu cầu bật HSI / HSI ổn định |
| 7:3 / 15:8 | HSITRIM / HSICAL | Hiệu chỉnh / calibration HSI |
| 16 / 17 | HSEON / HSERDY | Yêu cầu bật HSE / HSE ổn định |
| 18 / 19 | HSEBYP / CSSON | Bypass / giám sát HSE |
| 24 / 25 | PLLON / PLLRDY | Yêu cầu bật PLL / PLL đã khóa |

- Bit ON do phần mềm ghi (RW). Bit RDY do phần cứng báo, chỉ đọc.
- CSSON bật Clock Security System. HSEBYP chọn clock ngoài thay cho tinh thể.
- Không ghi đè bit reserved. Không tắt nguồn đang cấp SYSCLK.
- HSICAL khác nhau giữa các chip, nên không đòi cả word CR giống tuyệt đối.
- CR cho biết PLL bật và khóa, **chưa** cho biết SYSCLK là PLL: phải đọc SWS.

## Thực hành từng bước

### Bước 1 – Giải mã giá trị RCC_CR mà giáo trình đọc trên board

Giá trị 0x03039F83 lấy từ giáo trình (GDB trên board). Ở đây chỉ giải mã bằng shell.

```bash
c=0x03039F83; printf "HSION=%d HSIRDY=%d HSEON=%d HSERDY=%d HSEBYP=%d CSSON=%d PLLON=%d PLLRDY=%d\n" $(( c & 1 )) $(( (c >> 1) & 1 )) $(( (c >> 16) & 1 )) $(( (c >> 17) & 1 )) $(( (c >> 18) & 1 )) $(( (c >> 19) & 1 )) $(( (c >> 24) & 1 )) $(( (c >> 25) & 1 ))
```

**Kết quả mong đợi:** HSI, HSE, PLL đều ON và RDY; HSEBYP = 0, CSSON = 0.

### Bước 2 – Giải mã giá trị ở mốc HSI

```bash
c=0x00009F83; printf "HSION=%d HSIRDY=%d HSEON=%d HSERDY=%d HSEBYP=%d CSSON=%d PLLON=%d PLLRDY=%d\n" $(( c & 1 )) $(( (c >> 1) & 1 )) $(( (c >> 16) & 1 )) $(( (c >> 17) & 1 )) $(( (c >> 18) & 1 )) $(( (c >> 19) & 1 )) $(( (c >> 24) & 1 )) $(( (c >> 25) & 1 ))
```

**Kết quả mong đợi:** chỉ còn HSI bật và sẵn sàng.

## Cần mạch – tạm bỏ qua

- Đọc RCC_CR thật bằng `x/wx 0x40021000` trong GDB qua OpenOCD. Chưa chạy trên board.

## Ví dụ output thật

```text
HSION=1 HSIRDY=1 HSEON=1 HSERDY=1 HSEBYP=0 CSSON=0 PLLON=1 PLLRDY=1
```

```text
HSION=1 HSIRDY=1 HSEON=0 HSERDY=0 HSEBYP=0 CSSON=0 PLLON=0 PLLRDY=0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PLLON = 1 và PLLRDY = 1 nghĩa là CPU chạy PLL. → **Thực tế:** phải đọc SWS trong RCC_CFGR.
- **Hiểu sai:** Ghi PLLRDY để báo PLL sẵn sàng. → **Thực tế:** PLLRDY chỉ đọc, do phần cứng đặt.
- **Hiểu sai:** Mọi board phải đọc đúng 0x03039F83. → **Thực tế:** phần HSICAL khác giữa các chip.

## Tự kiểm tra

1. **Bit nào của RCC_CR báo HSE ổn định?** Đáp án: HSERDY, bit 17.
2. **PLLON và PLLRDY khác nhau thế nào?** Đáp án: PLLON là yêu cầu bật, ghi được; PLLRDY là trạng thái khóa, chỉ đọc.
3. **CR = 0x00009F83 cho biết gì?** Đáp án: chỉ HSI bật và sẵn sàng; HSE và PLL đã tắt.

## Tóm tắt

- ON là yêu cầu, RDY là trạng thái.
- HSICAL thay đổi theo chip.
- Biết nguồn SYSCLK phải đọc SWS.

## Đọc tiếp

Chương 12 – RCC_CFGR — configuration register.

Dựa trên Bài 08 – RCC và Clock Tree
