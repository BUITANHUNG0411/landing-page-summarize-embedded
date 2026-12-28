---
status: ai-draft
---
# Chương 12 – RCC_CFGR — configuration register

> Bạn sẽ học: giải mã RCC_CFGR thành nguồn SYSCLK, PLL và các bộ chia · Cần biết trước: Chương 05, Chương 11 · Đầu vào → Công cụ → Đầu ra: CFGR 0x001D840A → shell → SWS = PLL, ×9, 72/72/36/72/12 MHz

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một con số 32 bit chứa cả nguồn clock lẫn mọi bộ chia. Biết tách trường là tự tính được toàn bộ Clock Tree.

## Khái niệm cần nắm

| Trường | Bit | Mã cần nhớ |
|---|---|---|
| SW / SWS | 1:0 / 3:2 | 00 HSI, 01 HSE, 10 PLL |
| HPRE | 7:4 | 0xxx /1; 1000 /2; 1001 /4; 1010 /8; 1011 /16 … |
| PPRE1 / PPRE2 | 10:8 / 13:11 | 0xx /1; 100 /2; 101 /4; 110 /8; 111 /16 |
| ADCPRE | 15:14 | 00 /2, 01 /4, 10 /6, 11 /8 |
| PLLSRC / PLLXTPRE | 16 / 17 | HSI/2 hoặc HSE; HSE /1 hoặc /2 |
| PLLMUL | 21:18 | 0111 = ×9 |

- Bước 1: SWS = (CFGR >> 2) & 3 cho biết nguồn SYSCLK.
- Bước 2: PLLSRC, PLLXTPRE, PLLMUL cho tần số PLL.
- Bước 3: HPRE, PPRE1, PPRE2, ADCPRE cho các bus.
- CFGR còn USBPRE, MCO và bit reserved: không tự sửa ngoài phạm vi bài.

## Thực hành từng bước

### Bước 1 – Tách các trường của 0x001D840A

Giá trị này lấy từ giáo trình (GDB đọc trên board ở mốc PLL).

```bash
c=0x001D840A; printf "SW=%d SWS=%d HPRE=%d PPRE1=%d PPRE2=%d ADCPRE=%d PLLSRC=%d PLLXTPRE=%d PLLMUL=%d\n" $(( c & 3 )) $(( (c >> 2) & 3 )) $(( (c >> 4) & 15 )) $(( (c >> 8) & 7 )) $(( (c >> 11) & 7 )) $(( (c >> 14) & 3 )) $(( (c >> 16) & 1 )) $(( (c >> 17) & 1 )) $(( (c >> 18) & 15 ))
```

**Kết quả mong đợi:** SW = SWS = 2 (PLL); PLLSRC = 1, PLLXTPRE = 0, PLLMUL = 7 (×9); HPRE 0 (/1); PPRE1 4 (/2); PPRE2 0 (/1); ADCPRE 2 (/6).

### Bước 2 – Ra tần số

Từ bước 1: SYSCLK = 8 × 9 = 72 MHz; HCLK 72; PCLK1 36; PCLK2 72; ADCCLK = 72 / 6 = 12 MHz.

## Cần mạch – tạm bỏ qua

- Đọc CFGR thật bằng `x/wx 0x40021004`. Chưa chạy trên board.

## Ví dụ output thật

```text
SW=2 SWS=2 HPRE=0 PPRE1=4 PPRE2=0 ADCPRE=2 PLLSRC=1 PLLXTPRE=0 PLLMUL=7
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đọc từng chữ số hex để tìm trường. → **Thực tế:** dùng phép dịch và mask theo vị trí bit.
- **Hiểu sai:** PLLMUL = 7 nghĩa là ×7. → **Thực tế:** mã 0111 là ×9.
- **Hiểu sai:** SW = 10 đủ để kết luận PLL. → **Thực tế:** đọc SWS; ở đây SW và SWS cùng bằng 10 nên khớp.

## Tự kiểm tra

1. **(0x001D840A >> 2) & 3 bằng bao nhiêu và nghĩa là gì?** Đáp án: bằng 2, mã 10, PLL đang cấp SYSCLK.
2. **PPRE1 = 100 chia bao nhiêu?** Đáp án: chia 2, PCLK1 = 36 MHz.
3. **ADCPRE = 10 cho ADCCLK bao nhiêu khi PCLK2 72 MHz?** Đáp án: chia 6, được 12 MHz.

## Tóm tắt

- Đọc SWS trước.
- PLLMUL + 2 = hệ số nhân.
- Tách trường bằng dịch và mask.

## Đọc tiếp

Chương 13 – FLASH_ACR — wait state và prefetch.

Dựa trên Bài 08 – RCC và Clock Tree
