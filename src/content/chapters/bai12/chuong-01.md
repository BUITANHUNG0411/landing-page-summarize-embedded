---
status: ai-draft
---
# Chương 01 – Từ mức điện áp đến thời gian truyền bit

> Bạn sẽ học: HIGH, LOW và logic trên một dây DATA, vì sao hai bit 1 liền nhau vẫn tách được, baud rate, START để đồng bộ, lấy mẫu giữa bit và cấu trúc frame UART · Cần biết trước: Bài 09 · Đầu vào → Công cụ → Đầu ra: baud, byte cần gửi → awk, shell → thời gian bit, chuỗi bit 0x03, 0x55, parity

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai STM32 chỉ có GPIO. Khi A gửi hai bit 1, dây giữ HIGH liên tục, không có cạnh nào. Phải hiểu vì sao B vẫn đếm được bit trước khi đọc timer hay state machine.

## Khái niệm cần nắm

- ECU A: PA9 output push-pull (TX). ECU B: PA10 input pull-up (RX). Nối A.PA9 → B.PA10 và **chung GND**. Không nối 5 V hay RS-232 ±12 V vào GPIO 3,3 V.
- HIGH gần 3,3 V là logic 1, LOW gần 0 V là logic 0. `GPIO_SetBits`, `GPIO_ResetBits` chỉ đổi mức chân, không tự truyền một byte.
- **Idle HIGH là quy ước giao thức do TX chủ động tạo ra**, không phải vì có điện trở kéo lên nội.
- Hai bit 1 liền nhau giữ HIGH xuyên suốt; B không đếm bit bằng cạnh. Phải thỏa thuận **độ dài mỗi bit** và một mốc bắt đầu.
- 9600 baud: Tbit = 1/9600 s ≈ 104,167 µs; nửa bit 52,083 µs; frame 8N1 = 10 Tbit ≈ 1,041667 ms; tối đa 960 byte/s. **9600 baud không phải 9600 byte/s.**
- Đồng bộ: IDLE HIGH → START LOW một bit → RX lấy cạnh xuống làm t = 0 → DATA LSB-first. START LOW do TX chủ động kéo xuống.

| Mốc từ cạnh START | B làm gì |
|---|---|
| 0 | EXTI nhận cạnh HIGH → LOW |
| 0,5T | Kiểm RX vẫn LOW |
| 1,5T | Đọc D0 |
| 2,5T | Đọc D1 |
| 8,5T | Đọc D7 (8 bit) |
| 9,5T | Kiểm STOP HIGH (8N1) |
| 10T | Kết thúc frame |

- Không dùng `T + Δ` lặp lại mỗi bit (sai số tích lũy); giữ nhịp một bit từ mốc START.
- Bài lấy **một mẫu mỗi bit**; nhiễu đúng lúc lấy mẫu vẫn gây sai. Oversampling là hướng mở rộng.
- Frame: `IDLE HIGH | START LOW | D0..Dn | PARITY? | STOP HIGH | IDLE HIGH`. DATA 5–9 bit (dùng `uint16_t` cho bit thứ 9). Parity NONE, EVEN, ODD: phát hiện một số lỗi, không sửa. STOP 1; 1,5 hoặc 2 bit.
- `8N1` = 8 data, không parity, 1 stop. Hai ECU phải thống nhất baud, data bit, parity, stop.

## Thực hành từng bước

### Bước 1 – Thời gian bit theo baud

```bash
for b in 4800 9600 19200; do awk -v b=$b "BEGIN { printf \"%5d baud: Tbit %.3f us, nua bit %.3f us, frame 8N1 %.6f ms, %d byte/s\\n\", b, 1e6 / b, 5e5 / b, 10e3 / b, b / 10 }"; done
```

**Kết quả mong đợi:** 9600: 104,167 µs, 52,083 µs, 1,041667 ms, 960 byte/s.

### Bước 2 – Chuỗi bit LSB-first của 0x03 và 0x55

```bash
uf(){ d=$(( $1 )); n=$2; s="START=0"; ones=0; for ((i=0;i<n;i++)); do b=$(( (d>>i)&1 )); s="$s D$i=$b"; ones=$((ones+b)); done; case $3 in E) s="$s P=$(( ones & 1 ))";; O) s="$s P=$(( (ones + 1) & 1 ))";; esac; echo "$s STOP=1"; }; uf 0x03 8 N; uf 0x55 8 N
```

**Kết quả mong đợi:** 0x03: D0 = D1 = 1, D2..D7 = 0.

### Bước 3 – Parity EVEN và ODD

```bash
uf(){ d=$(( $1 )); n=$2; s="START=0"; ones=0; for ((i=0;i<n;i++)); do b=$(( (d>>i)&1 )); s="$s D$i=$b"; ones=$((ones+b)); done; case $3 in E) s="$s P=$(( ones & 1 ))";; O) s="$s P=$(( (ones + 1) & 1 ))";; esac; echo "$s STOP=1"; }; for d in 0x03 0x55; do echo "$d EVEN: $(uf $d 8 E | grep -o " P=[01]")  ODD: $(uf $d 8 O | grep -o " P=[01]")"; done
```

**Kết quả mong đợi:** 0x03 và 0x55: EVEN 0, ODD 1.

### Bước 4 – Mốc lấy mẫu 8N1 từ cạnh START

```bash
awk "BEGIN { printf \"START kiem tai 0.5T\\n\"; for (i = 0; i < 8; i++) printf \"D%d tai %.1fT = %.3f us\\n\", i, 1.5 + i, (1.5 + i) * 1e6 / 9600; printf \"STOP tai 9.5T\\n\" }"
```

**Kết quả mong đợi:** D0 ở 1,5T ≈ 156,250 µs.

## Ví dụ output thật

```text
 4800 baud: Tbit 208.333 us, nua bit 104.167 us, frame 8N1 2.083333 ms, 480 byte/s
 9600 baud: Tbit 104.167 us, nua bit 52.083 us, frame 8N1 1.041667 ms, 960 byte/s
19200 baud: Tbit 52.083 us, nua bit 26.042 us, frame 8N1 0.520833 ms, 1920 byte/s
```

```text
START=0 D0=1 D1=1 D2=0 D3=0 D4=0 D5=0 D6=0 D7=0 STOP=1
START=0 D0=1 D1=0 D2=1 D3=0 D4=1 D5=0 D6=1 D7=0 STOP=1
```

```text
0x03 EVEN:  P=0  ODD:  P=1
0x55 EVEN:  P=0  ODD:  P=1
```

```text
START kiem tai 0.5T
D0 tai 1.5T = 156.250 us
D1 tai 2.5T = 260.417 us
D2 tai 3.5T = 364.583 us
D3 tai 4.5T = 468.750 us
D4 tai 5.5T = 572.917 us
D5 tai 6.5T = 677.083 us
D6 tai 7.5T = 781.250 us
D7 tai 8.5T = 885.417 us
STOP tai 9.5T
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** UART idle HIGH vì có điện trở kéo lên nội. → **Thực tế:** idle HIGH là quy ước giao thức và do TX chủ động tạo ra.
- **Hiểu sai:** 9600 baud là 9600 byte mỗi giây. → **Thực tế:** START, STOP chiếm thời gian; 8N1 lý tưởng 960 byte/s.
- **Hiểu sai:** B đếm bit bằng số cạnh điện áp. → **Thực tế:** timer và mốc START mới tách bit.
- **Hiểu sai:** Lấy mẫu giữa bit chống được mọi nhiễu. → **Thực tế:** bài chỉ lấy một mẫu mỗi bit.
- **Hiểu sai:** Ghi 8E1 dù code dùng UART_PARITY_NONE. → **Thực tế:** tên format phải khớp cấu hình.

## Tự kiểm tra

1. **Vì sao hai bit 1 liên tiếp vẫn phân biệt được?** Đáp án: vì B đọc theo mốc thời gian một bit tính từ START, không theo cạnh.
2. **Nửa bit 9600 baud dài bao nhiêu micro giây?** Đáp án: khoảng 52,083 µs.
3. **Vì sao RX lấy mẫu ở 1,5T thay vì ở 1T?** Đáp án: 1,5T là tâm D0, xa hai cạnh bit nên ổn định hơn.
4. **Với 9 data bit và parity EVEN, dữ liệu có vừa uint8_t không?** Đáp án: Không; cần uint16_t để giữ bit thứ 9.

## Tóm tắt

- Bit được tách bằng thời gian, không bằng cạnh.
- START là mốc đồng bộ.
- Lấy mẫu ở tâm bit.

## Đọc tiếp

Chương 02 – Từ thời gian bit sang timer và ngắt STM32F103

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
