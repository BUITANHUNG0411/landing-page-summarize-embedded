---
status: ai-draft
---
# Chương 06 – Thanh ghi CPU và điều khiển LED

> Bạn sẽ học: halt, resume, reset, detach, quit; ý nghĩa PC, SP, LR, xPSR; vì sao các lệnh mmw, mww bật tắt được LED khi CPU đang dừng · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: giá trị ví dụ của course → phép toán bit → trường T, IPSR, reset vector, mặt nạ RCC, CRH, BSRR

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Thanh ghi CPU cho biết CPU đang ở đâu lúc dừng; thanh ghi ngoại vi cho phép điều khiển chân trực tiếp. Hiểu mặt nạ bit thì không ghi nhầm cả thanh ghi.

## Khái niệm cần nắm

- `monitor targets` báo `running` hay `halted`; `unknown`, reset hay lỗi truy cập → kiểm kết nối trước khi diễn giải thanh ghi.

| Thao tác | Tác dụng |
|---|---|
| `halt` | Dừng CPU tại vị trí hiện tại |
| `resume` | Cho CPU chạy tiếp từ vị trí dừng |
| Reset | Khởi động lại MCU; khác resume |
| `detach` | Ngắt GDB khỏi target |
| `quit` | Đóng GDB |

- GDB có thể halt CPU ngay khi kết nối nên `halted` không chứng minh đã dừng từ trước. Cấu hình STM32F1 của OpenOCD còn đặt bit dừng watchdog khi CPU halt. Resume không khởi tạo lại GPIO, không về đầu chương trình.
- `monitor reg ... force` đọc lại từ MCU thay cho giá trị có thể nằm trong cache.

| Thanh ghi | Ý nghĩa |
|---|---|
| PC | Vị trí lệnh lúc CPU dừng |
| SP | Con trỏ ngăn xếp hiện tại |
| LR | Thường giữ thông tin quay về khi gọi hàm |
| xPSR | Trạng thái thực thi, cờ, thông tin ngoại lệ |

- PC `0x08001234`, SP `0x20004FC0` nằm trong Flash và SRAM: phù hợp vùng địa chỉ, chưa đủ kết luận firmware chạy đúng.
- `T = (xPSR >> 24) & 0x1`, `IPSR = xPSR & 0x1FF`. `0x01000000`: Thread mode; `0x01000003`: IPSR 3 = HardFault. LR khi xử lý ngoại lệ có thể là EXC_RETURN như `0xFFFFFFF9`.
- Hai word đầu Flash (nếu là bảng vector): MSP ban đầu và reset vector. `0x08000101` → reset handler `0x08000100`, bit 0 là Thumb. `0x20005000` là mốc ngay sau byte cuối SRAM, không phải byte được phép đọc.

| Địa chỉ | Thanh ghi | Vai trò |
|---|---|---|
| `0x40021018` | RCC_APB2ENR | Bật clock GPIOC |
| `0x40011004` | GPIOC_CRH | Cấu hình PC13 ở bit [23:20] |
| `0x40011010` | GPIOC_BSRR | Đặt hoặc xóa riêng bit PC13 |

- `mmw địa_chỉ mặt_nạ_đặt mặt_nạ_xóa`: đọc, xóa bit chỉ định, đặt bit cần bật; bit khác giữ nguyên. `0x10` = bit 4. CRH: mặt nạ `0x00F00000`, đặt `0x00600000` → open-drain, tốc độ cấu hình 2 MHz (không phải tần số nháy).
- Open-drain kéo chân xuống GND: dẫn → LED sáng; nhả → LED tắt. Chuẩn bị mức tắt trước khi chuyển PC13 sang đầu ra.
- BSRR: `0x00002000 = 1 << 13` đặt bit → LED tắt; `0x20000000 = 1 << 29` xóa bit 13 → LED sáng. OpenOCD ghi qua SWD nên PC13 đổi mức dù CPU dừng.

## Thực hành từng bước

### Bước 1 – Trường T và IPSR của xPSR

```bash
for x in 0x01000000 0x01000003; do printf "xPSR %s: T = %d, IPSR = %d\n" $x $(( (x >> 24) & 1 )) $(( x & 0x1FF )); done
```

**Kết quả mong đợi:** IPSR 0 là Thread mode, 3 là HardFault.

### Bước 2 – Hai word đầu Flash ví dụ

```bash
msp=0x20005000; rv=0x08000101; printf "MSP ban dau 0x%08X; reset handler 0x%08X, Thumb bit = %d\n" $msp $(( rv & ~1 )) $(( rv & 1 ))
```

### Bước 3 – Mặt nạ trong các lệnh mmw, mww

```bash
printf "RCC bit 4: 0x%08X\nCRH mask [23:20]: 0x%08X, set 0x%08X\nBSRR 1<<13: 0x%08X (LED tat)\nBSRR 1<<29: 0x%08X (LED sang)\n" $(( 1 << 4 )) $(( 0xF << 20 )) $(( 0x6 << 20 )) $(( 1 << 13 )) $(( 1 << 29 ))
```

### Bước 4 – mmw trên giá trị CRH giả định 0x44444444

```bash
old=0x44444444; printf "(0x%08X & ~0x00F00000) | 0x00600000 = 0x%08X\n" $old $(( (old & ~0x00F00000) | 0x00600000 ))
```

**Kết quả mong đợi:** chỉ nibble của PC13 đổi thành 6.

## Ví dụ output thật

```text
xPSR 0x01000000: T = 1, IPSR = 0
xPSR 0x01000003: T = 1, IPSR = 3
```

```text
MSP ban dau 0x20005000; reset handler 0x08000100, Thumb bit = 1
```

```text
RCC bit 4: 0x00000010
CRH mask [23:20]: 0x00F00000, set 0x00600000
BSRR 1<<13: 0x00002000 (LED tat)
BSRR 1<<29: 0x20000000 (LED sang)
```

```text
(0x44444444 & ~0x00F00000) | 0x00600000 = 0x44644444
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CPU báo `halted` ngay sau khi GDB kết nối là đã dừng từ trước. → **Thực tế:** cấu hình mặc định có thể halt CPU khi GDB kết nối.
- **Hiểu sai:** PC khác reset handler là firmware lỗi. → **Thực tế:** PC là vị trí đang thực thi lúc dừng, không nhất thiết là điểm bắt đầu.
- **Hiểu sai:** LED cần chương trình blink đang chạy mới đổi được. → **Thực tế:** OpenOCD ghi thanh ghi GPIO qua SWD; CPU không cần chạy mã.
- **Hiểu sai:** Ghi `0x00002000` vào BSRR làm LED sáng. → **Thực tế:** giá trị này đặt bit 13, LED tắt; `0x20000000` mới làm LED sáng.
- **Hiểu sai:** Resume sau phép thử LED là đủ. → **Thực tế:** resume không khởi tạo lại clock và GPIO; phải cho board khởi động lại.

## Tự kiểm tra

1. **PC khác địa chỉ lệnh của reset handler có đủ kết luận firmware lỗi không?** Đáp án: Không. PC là vị trí đang thực thi ở thời điểm dừng, không nhất thiết bằng điểm bắt đầu chương trình.
2. **CPU báo `halted` ngay sau khi GDB kết nối có chứng minh đã dừng từ trước không?** Đáp án: Không. Cấu hình mặc định có thể halt CPU khi GDB kết nối.
3. **Vì sao LED đổi trạng thái khi CPU vẫn dừng?** Đáp án: OpenOCD ghi thanh ghi GPIO qua SWD; CPU không cần chạy mã blink.
4. **Hai giá trị `0x00002000` và `0x20000000` ghi vào BSRR khác nhau thế nào?** Đáp án: Giá trị thứ nhất đặt bit đầu ra 13, LED tắt; giá trị thứ hai xóa bit đầu ra 13, LED sáng với mạch PC13 của bài.
5. **Vì sao cần cho board khởi động lại sau phép thử LED thay vì chỉ resume?** Đáp án: Phép thử đã thay clock/cấu hình GPIO. Resume chỉ tiếp tục CPU, không khởi tạo lại các thanh ghi đó.

## Tóm tắt

- halt, resume, reset là ba việc khác nhau.
- Tách trường bằng dịch và mặt nạ.
- BSRR: nửa thấp đặt, nửa cao xóa.

## Đọc tiếp

Chương 07 – Xử lý lỗi

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
