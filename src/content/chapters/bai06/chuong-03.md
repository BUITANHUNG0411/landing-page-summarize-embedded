---
status: ai-draft
---
# Chương 03 – Terminal A/B — điều khiển PC13 trực tiếp

> Bạn sẽ học: bật clock GPIOC, cấu hình PC13 và bật tắt LED bằng cách ghi địa chỉ trong GDB · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: địa chỉ RCC và GPIOC → shell arithmetic, GDB trên board → giá trị APB2ENR, CRH, BSRR

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi đọc API, bạn tự ghi từng thanh ghi và thấy hiệu ứng. Trên máy, bạn tính trước mọi giá trị sẽ ghi.

## Khái niệm cần nắm

- RCC_APB2ENR ở 0x40021018; bit 4 IOPCEN, mask 0x10. Ghi bằng **OR** để giữ bit khác: trước 0x04 thì sau 0x14.
- Ghi BSRR = 0x2000 **trước** khi đổi PC13 sang output, để LED bắt đầu ở trạng thái tắt.
- CRH: xóa riêng 4 bit [23:20] bằng AND `0xFF0FFFFF`, rồi OR `0x00200000`. Từ 0x44444444 thành 0x44244444; trường PC13 = 2.
- BSRR nửa thấp là SET, nửa cao là RESET: SET PC13 = 1 << 13 = 0x2000; RESET = 1 << 29 = 0x20000000.
- Đọc ODR để biết latch; không đọc BSRR.
- Ghi bằng debugger chưa chứng minh CPU đã chạy lệnh STR của driver.

## Thực hành từng bước

### Bước 1 – Tính trước các giá trị

```bash
printf "0x%08X\n" $(( 0x40021000 + 0x18 )) $(( 0x40011000 + 0x04 )) $(( 0x40011000 + 0x0C )) $(( 0x40011000 + 0x10 ))
printf "0x%08X 0x%08X\n" $(( 0x04 | 0x10 )) $(( (0x44444444 & 0xFF0FFFFF) | 0x00200000 )); echo shift=$(( (13 % 8) * 4 )) nib=$(( (0x44244444 >> 20) & 0xF ))
printf "SET=0x%X RESET=0x%X\n" $(( 1 << 13 )) $(( 1 << (13 + 16) ))
```

- Dòng 1: địa chỉ APB2ENR, CRH, ODR, BSRR.
- Dòng 2: APB2ENR sau OR, CRH sau sửa, vị trí và giá trị trường PC13.
- Dòng 3: mask SET và RESET của PC13.

**Kết quả mong đợi:** khớp các giá trị trong phần khái niệm.

## Cần mạch – tạm bỏ qua

- Terminal A: `openocd -l logs/openocd.log -f interface/stlink.cfg -f target/stm32f1x.cfg -c "adapter speed 100"`.
- Terminal B: `gdb-multiarch -q build/firmware.elf`, rồi `set pagination off`, `set confirm off`, `target extended-remote localhost:3333`, `monitor reset halt`, `load`, `monitor reset halt`, `thbreak main`, `continue`. Mong đợi `AppStatus = 0`, `Count = 0`. **Không continue** trong các bước dưới.
- Bật clock: `set {unsigned int}0x40021018 = $clock_before | 0x00000010`; mask cuối phải 0x10.
- Đặt HIGH rồi đổi CRH: `set {unsigned int}0x40011010 = 0x00002000`, rồi `set {unsigned int}0x40011004 = ($crh_before & 0xFF0FFFFF) | 0x00200000`. Mong đợi CRH 0x44244444, trường PC13 = 2, ODR13 = 1.
- Bật LED: `set {unsigned int}0x40011010 = 0x20000000`, ODR13 = 0. Tắt LED: ghi lại 0x00002000, ODR13 = 1.
- Chưa chạy trên board.

## Ví dụ output thật

```text
0x40021018
0x40011004
0x4001100C
0x40011010
0x00000014 0x44244444
shift=20 nib=2
SET=0x2000 RESET=0x20000000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Ghi thẳng APB2ENR = 0x10. → **Thực tế:** có thể xóa clock khác; phải OR.
- **Hiểu sai:** Chỉ OR là đủ cho CRH. → **Thực tế:** phải AND xóa trường cũ trước.
- **Hiểu sai:** Đọc BSRR để biết trạng thái chân. → **Thực tế:** đọc ODR.
- **Hiểu sai:** Đổi sang output trước rồi đặt mức. → **Thực tế:** đặt HIGH trước để LED không chớp sáng.
- **Hiểu sai:** Ghi bằng GDB là driver đã chạy. → **Thực tế:** đó là debugger ghi, chưa phải lệnh STR của CPU.

## Tự kiểm tra

1. **Địa chỉ RCC_APB2ENR là gì?** Đáp án: 0x40021018.
2. **APB2ENR trước 0x04, sau khi OR 0x10 là gì?** Đáp án: 0x14.
3. **CRH sau khi đặt PC13 output 2 MHz là gì?** Đáp án: 0x44244444.
4. **Giá trị ghi BSRR để bật LED là gì?** Đáp án: 0x20000000, tức RESET PC13.
5. **Đọc thanh ghi nào để biết latch PC13?** Đáp án: ODR.

## Tóm tắt

- Bật clock bằng OR.
- CRH: AND xóa, OR chèn.
- BSRR: SET nửa thấp, RESET nửa cao.
- Thí nghiệm GDB cần board.

## Đọc tiếp

Chương 04: giải thích các thao tác vừa làm.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
