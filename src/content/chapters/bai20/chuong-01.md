---
status: ai-draft
---
# Chương 01 – HIỂU ĐƯỜNG ĐI CỦA MỘT FRAME

> Bạn sẽ học: RPM đi từ RAM qua bxCAN và transceiver ra hai dây, bốn loại frame Classical CAN, độ dài một Standard Data Frame và cách tính bit timing, thanh ghi BTR · Cần biết trước: Bài 19 · Đầu vào → Công cụ → Đầu ra: 2.400 rpm, PCLK1 36 MHz → shell, grep → DATA 80 25, CRC15 0x71CD, BRP 9, BTR 0x011C0008

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một biến RPM trong RAM không tự xuất hiện trên mạng xe. Phải biết frame được đóng gói thế nào, chạy trên dây ra sao và được lấy mẫu khi nào, trước khi đụng tới mailbox hay filter.

## Khái niệm cần nắm

- Quy ước của bài: 1 LSB = 0,25 rpm, 16 bit không dấu, byte thấp trước. 2400 / 0,25 = 9600 = 0x2580 → `StdId = 0x180`, `DLC = 2`, DATA `80 25`. ID là nhãn ưu tiên, không phải địa chỉ ECU.

| Thông điệp | ECU | ID | DATA | Chu kỳ giả định |
|---|---|---|---|---:|
| RPM | Engine | 0x180 | 80 25 | 10 ms |
| Trạng thái phanh | ABS | 0x080 | 01 00 | 10 ms |
| Dữ liệu lái | EPS | 0x120 | 10 00 | 20 ms |
| Heartbeat | Một ECU | 0x280 | 01 00 | 100 ms |

- bxCAN hiểu ID, DLC, CRC, arbitration, ACK, filter, FIFO. Transceiver chỉ đổi TXD, RXD thành CAN_H, CAN_L.
- Blue Pill, CAN1 remap 1: `PB9 = CAN_TX` → D/TXD của SN65HVD230, `PB8 = CAN_RX` ← R/RXD. PB8 là input pull-up, PB9 là AF push-pull. Bật clock GPIOB, AFIO, CAN1 trước.
- Hai điện trở 120 Ω ở hai đầu trunk: đo khi không cấp nguồn có thể thấy khoảng 60 Ω.
- `CAN_Mode_LoopBack`: chuyển TX sang RX trong CAN core, không cần transceiver. `CAN_Mode_Normal`: cần bus đúng và ít nhất một node khác ACK.
- **SPL không tạo giao thức CAN**: nó ghi thanh ghi bxCAN; stuff bit, CRC do ngoại vi làm.

| Tầng | Quan sát được | Chưa chứng minh |
|---|---|---|
| Ứng dụng Engine | raw 9600, Data[0] 0x80, Data[1] 0x25 | Đã phát ra dây |
| TX mailbox | TXRQ, mailbox, TSR | ECU khác đã giải mã |
| Đường CAN | SOF, arbitration, CRC, ACK qua analyzer | Ứng dụng đã đọc RX FIFO |
| Cluster | CAN_Receive(), DLC 2, RPM 2400 | Mọi bản tin sau đều đúng hạn |

- Bốn loại frame: **Data**, **Remote**, **Error**, **Overload**. Standard 11 bit và Extended 29 bit chỉ là định dạng ID. Interframe Space không phải loại frame thứ năm.
- Remote Frame: RTR recessive, không có DATA; không tự lấy RPM nếu phía phát không được thiết kế để đáp.
- Standard Data Frame: SOF 1, ID 11, RTR/IDE/r0 3, DLC 4, DATA 16, CRC 15, CRC delimiter 1, ACK slot và delimiter 2, EOF 7, intermission 3 = **63 bit-time trước stuffing, đã gồm intermission**; tổng quát `47 + 8d`.
- CRC15 tính trên 35 bit SOF..DATA: 0x71CD; 3 stuff bit → 66 bit-time. DLC không quyết định số stuff bit.
- Bit timing: PCLK1 36 MHz, 250 kbit/s, 16 tq: BRP = 36.000.000 / (250.000 × 16) = 9, tq = 250 ns. Sync 1 + BS1 13 + BS2 2, SJW 2 tq. Bit 4 µs, sample point (1 + 13)/16 = 87,5 %.
- `CAN_Prescaler = 9` nhưng trường BRP trong `CAN_BTR` giữ 8. Bài giả định PCLK1 24 MHz mà giữ prescaler 9: 166.666,7 bit/s, lệch 33,33 %; SJW không sửa được.
- Frame 66 bit = 264 µs; bỏ stuffing 63 bit = 252 µs.
- Ngân sách trễ giả định: trunk 40 m, 5 ns/m, transceiver 135 ns: vòng ≈ 2 × (40 × 5 + 135) = 670 ns. Nếu tách BS1 thành PropSeg 7: 1750 ns, margin 1080 ns. bxCAN không có thanh ghi PropSeg riêng; 1080 ns không phải chứng nhận.
- `RCC_GetClocksFreq()` suy từ thanh ghi và `HSE_VALUE`, không đo tần số thật.

## Thực hành từng bước

### Bước 1 – Mã hóa RPM thành hai byte

```bash
raw=$(( 2400 * 4 )); printf "raw = %d = 0x%04X, DATA = %02X %02X\n" $raw $raw $(( raw & 0xFF )) $(( raw >> 8 )); echo "Cluster: $(( (0x25 << 8 | 0x80) / 4 )) rpm"
```

**Kết quả mong đợi:** DATA 80 25, giải mã lại 2400 rpm.

### Bước 2 – Remap và chân CAN trong firmware loopback

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "GPIO_Remap1_CAN1|GPIO_Pin_[89];|GPIO_Mode_(IPU|AF_PP)" examples/01_loopback/single.c | sed "s/  */ /g"
```

### Bước 3 – Độ dài frame và CRC15

```bash
bits(){ v=$(( $1 )); n=$2; s=""; for ((i=n-1;i>=0;i--)); do s="$s$(( (v>>i)&1 ))"; done; echo $s; }
frame(){ L="0$(bits $1 11)000$(bits 2 4)$(bits $2 8)$(bits $3 8)"; crc=0
 for ((k=0;k<${#L};k++)); do b=${L:k:1}; fb=$(( b ^ ((crc>>14)&1) )); crc=$(( (crc<<1) & 0x7FFF )); [ $fb -eq 1 ] && crc=$(( crc ^ 0x4599 )); done
 S="$L$(bits $crc 15)"; n=0; run=0; last=x
 for ((k=0;k<${#S};k++)); do b=${S:k:1}; if [ "$b" = "$last" ]; then run=$((run+1)); else run=1; last=$b; fi; if [ $run -eq 5 ]; then n=$((n+1)); last=$(( 1 - b )); run=1; fi; done
 printf "ID 0x%03X DATA %02X %02X: CRC15 0x%04X, %d stuff bit, %d bit-time, %d us\n" $1 $2 $3 $crc $n $((63+n)) $(( (63+n)*4 )); }
frame 0x180 0x80 0x25; for d in 0 2 8; do echo "DLC $d: $(( 47 + 8 * d )) bit-time truoc stuffing"; done
```

**Kết quả mong đợi:** CRC15 0x71CD, 3 stuff bit, 66 bit-time, 264 µs.

### Bước 4 – Tính bit timing

```bash
awk "BEGIN { brp = 36000000 / (250000 * 16); printf \"BRP = %d, tq = %.0f ns, bit = %.0f us, SP = %.1f %%\\n\", brp, brp / 36e6 * 1e9, 16 * brp / 36e6 * 1e6, (1 + 13) / 16 * 100; r = 24000000 / (9 * 16); printf \"PCLK1 24 MHz, BRP 9: %.1f bit/s, lech %.2f %%\\n\", r, (250000 - r) / 250000 * 100; printf \"63 bit: %d us, 66 bit: %d us\\n\", 63 * 4, 66 * 4; t = 2 * (40 * 5 + 135); printf \"tre vong 40 m: %d ns, margin PropSeg 7: %d ns\\n\", t, 7 * 250 - t }"
```

**Kết quả mong đợi:** BRP 9, tq 250 ns, 87,5 %; 166.666,7 bit/s lệch 33,33 %; 670 ns và 1080 ns.

### Bước 5 – Ghép giá trị CAN_BTR

```bash
sjw=2; bs1=13; bs2=2; brp=9; btr=$(( (sjw-1)<<24 | (bs2-1)<<20 | (bs1-1)<<16 | (brp-1) )); printf "normal:   BTR = 0x%08X\nloopback: BTR = 0x%08X\n" $btr $(( btr | 1<<30 ))
```

**Kết quả mong đợi:** 0x011C0008 và 0x411C0008 (bit 30 LBKM).

### Bước 6 – Cấu hình CAN_Init trong firmware

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "CAN_Mode =|CAN_SJW =|CAN_BS1 =|CAN_BS2 =|CAN_Prescaler =" examples/01_loopback/single.c | sed "s/  */ /g"
```

## Cần mạch – tạm bỏ qua

- Nối Blue Pill qua SN65HVD230: PB9 → D/TXD, R/RXD → PB8, 3,3 V, GND chung, CAN_H nối CAN_H, CAN_L nối CAN_L; 120 Ω chỉ ở hai đầu trunk.
- Đo điện trở giữa CAN_H và CAN_L khi đã ngắt nguồn. Kết quả mong đợi: khoảng 60 Ω.
- Đọc `CAN1->BTR` bằng GDB (`p/x *(volatile unsigned int*)0x4000641C`). Kết quả mong đợi (course, đã đối chiếu trên Blue Pill): `0x011C0008` ở normal, `0x411C0008` ở loopback.
- Chưa chạy trên board.

## Ví dụ output thật

```text
raw = 9600 = 0x2580, DATA = 80 25
Cluster: 2400 rpm
```

```text
83: GPIO_PinRemapConfig(GPIO_Remap1_CAN1, ENABLE);
88: GPIO_InitStructure.GPIO_Pin = GPIO_Pin_8;
90: GPIO_InitStructure.GPIO_Mode = GPIO_Mode_IPU;
92: GPIO_InitStructure.GPIO_Pin = GPIO_Pin_9;
93: GPIO_InitStructure.GPIO_Mode = GPIO_Mode_AF_PP;
```

```text
ID 0x180 DATA 80 25: CRC15 0x71CD, 3 stuff bit, 66 bit-time, 264 us
DLC 0: 47 bit-time truoc stuffing
DLC 2: 63 bit-time truoc stuffing
DLC 8: 111 bit-time truoc stuffing
```

```text
BRP = 9, tq = 250 ns, bit = 4 us, SP = 87.5 %
PCLK1 24 MHz, BRP 9: 166666.7 bit/s, lech 33.33 %
63 bit: 252 us, 66 bit: 264 us
tre vong 40 m: 670 ns, margin PropSeg 7: 1080 ns
```

```text
normal:   BTR = 0x011C0008
loopback: BTR = 0x411C0008
```

```text
126: CAN_InitStructure.CAN_Mode = CAN_Mode_LoopBack;
127: CAN_InitStructure.CAN_SJW = CAN_SJW_2tq;
128: CAN_InitStructure.CAN_BS1 = CAN_BS1_13tq;
129: CAN_InitStructure.CAN_BS2 = CAN_BS2_2tq;
130: CAN_InitStructure.CAN_Prescaler = (uint16_t)Prescaler;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** DLC = 2 nghĩa là frame dài 16 bit. → **Thực tế:** hai byte DATA chỉ chiếm 16 bit payload; frame Standard DLC = 2 cần 63 bit-time kể cả intermission trước stuffing; ví dụ 0x180 / 80 25 cần 66.
- **Hiểu sai:** TXOK trong loopback chứng minh hệ thống đã đấu dây đúng. → **Thực tế:** loopback chỉ xác nhận đường truyền, nhận bên trong controller.
- **Hiểu sai:** Đổi clock APB1 vẫn giữ prescaler cũ là đủ. → **Thực tế:** phải tính lại BRP từ `RCC_GetClocksFreq()` và kiểm tính chia hết.
- **Hiểu sai:** Có thể nối PB9 thẳng vào CAN_H. → **Thực tế:** GPIO không tạo tín hiệu vi sai; phải qua transceiver.

## Tự kiểm tra

1. **PCLK1 36 MHz, 250 kbit/s, 16 tq thì CAN_Prescaler bằng bao nhiêu?** Đáp án: CAN_Prescaler = 9; trường BRP trong BTR giữ 8.
2. **Sample point của cấu hình 1 + 13 + 2 tq là bao nhiêu?** Đáp án: (1 + 13)/16 = 87,5 %.
3. **Vì sao BTR ở loopback khác normal?** Đáp án: bit điều khiển mode (LBKM, bit 30) cũng nằm trong BTR: 0x411C0008 thay vì 0x011C0008.
4. **Remote Frame có mang DATA không?** Đáp án: Không; RTR recessive, DLC chỉ biểu thị độ dài được yêu cầu.

## Tóm tắt

- bxCAN lo giao thức, transceiver lo điện.
- Frame 0x180 / 80 25 dài 66 bit-time.
- Kiểm clock trước khi tin BTR.

## Đọc tiếp

Chương 02 – TỪ LỆNH GỬI ĐẾN MỘT FRAME THỰC SỰ ĐƯỢC PHÁT

Dựa trên Bài 20 – Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU
