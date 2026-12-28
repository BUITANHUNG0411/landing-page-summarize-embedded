---
status: ai-draft
---
# Chương 05 – KHI ĐƯỜNG BUS KHÔNG CÒN HOẠT ĐỘNG BÌNH THƯỜNG

> Bạn sẽ học: năm nhóm lỗi CAN, Error Frame, chi phí một lần phát lại, TEC và REC qua Error Active, Passive, Bus-Off, đọc CAN_ESR và ba chữ "over" · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: kịch bản lỗi giả định → bash, grep → 103 bit-time, ngưỡng TEC, trường ESR, 56 µs

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi bit bị đọc sai, mỗi loại lỗi có tên, vị trí phát hiện và phản ứng riêng. Hiểu đúng giúp không đoán bừa nguyên nhân khi Cluster ngừng cập nhật.

## Khái niệm cần nắm

| Nhóm lỗi | Tình huống | Ai phát hiện | Chú ý |
|---|---|---|---|
| Bit Error | Phát 0 đọc 1 (hoặc ngược lại) ở vị trí không được phép | Node đang giám sát bit đã phát | Thua arbitration, ACK slot dominant không phải Bit Error |
| Stuff Error | Sau năm bit 0, stuff bit phải là 1 nhưng đọc 0 | Node nhận hoặc phát | Có thể trước khi CRC kết thúc |
| CRC Error | B nhận C0 25, CRC A vẫn 71CD | B tính lại CRC | Thường chỉ phát hiện khi đủ CRC |
| Form Error | Delimiter hoặc trường cố định sai | Node quan sát | Có ngoại lệ, ví dụ bit EOF cuối |
| ACK Error | Không receiver nào kéo ACK slot xuống 0 | Node đang phát | Không suy ra receiver nào chết |

- Loại lỗi phụ thuộc vị trí bit và chuỗi thật; đảo một bit không phải lúc nào cũng là CRC Error.
- **Error Frame**: Error Flag + Error Delimiter. Active Error Flag 6 bit dominant; Passive 6 bit recessive; delimiter 8 bit recessive. Flag có thể chồng lấn.
- Kịch bản giả định: lỗi sau 20 bit, flag 6, delimiter 8, intermission 3, phát lại thành công 66 → 103 bit-time = 412 µs, thêm 148 µs so với 264 µs. Không phải luật cố định.
- Không có API SPL "gửi Error Frame"; ghi byte lỗi vào DATA chỉ tạo Data Frame.

| Trạng thái | Điều kiện | Hệ quả |
|---|---|---|
| Error Warning | TEC hoặc REC đạt 96 | Cảnh báo |
| Error Active | Dưới ngưỡng Passive, chưa Bus-Off | Gửi Active Error Flag |
| Error Passive | TEC hoặc REC ≥ 128 | Passive flag; Suspend Transmission thêm 8 bit sau intermission |
| Bus-Off | TEC vượt 255 | Ngừng tham gia truyền |

- Giả định TEC +8 mỗi lần: 12 lần → 96, 16 → 128, 32 → 256. **Không được viết "32 lần thiếu ACK chắc chắn Bus-Off"**: có ngoại lệ khi transmitter Error Passive chỉ gặp ACK Error.
- `CAN_ESR`: EWGF, EPVF, BOFF, LEC (bit 6..4), TEC (bit 23..16), REC (bit 31..24).

| LEC | Ý nghĩa |
|---:|---|
| 0 | No error |
| 1 | Stuff Error |
| 2 | Form Error |
| 3 | Acknowledgment Error |
| 4 | Bit recessive Error |
| 5 | Bit dominant Error |
| 6 | CRC Error |
| 7 | Giá trị phần mềm ghi; không phải loại lỗi thứ bảy |

- LEC là lỗi gần nhất, không phải lịch sử. `11_ack_busoff`: A normal, `NART = ENABLE`, `ABOM = DISABLE`; B `CAN_Mode_Silent` không ACK → A có thể thấy LEC 3. Chỉ thử trên bus học tập cách ly.
- ABOM: 128 lần 11 bit recessive ≈ 128 × 11 × 4 µs = 5,632 ms ở 250 kbit/s trong điều kiện lý tưởng.
- **Overload Frame**: flag 6 dominant + delimiter 8 recessive = 14 bit-time = 56 µs; hai cái liên tiếp 112 µs; tối đa hai. Không tự xuất hiện vì CPU chậm. Không có API SPL được xác nhận để chủ động phát.

| Hiện tượng | Tầng | Bit đặc biệt trên bus? | Bằng chứng |
|---|---|---|---|
| Overload Frame | Giao thức | Có flag, delimiter | Analyzer |
| FIFO Overrun | Bộ đệm RX bxCAN | Không nhất thiết | FOVR0, FMP0, RFLM |
| Bus Load cao | Lịch dùng bus | Không | Đo thời gian chiếm bus |

## Thực hành từng bước

### Bước 1 – Chèn stuff bit cho chuỗi 0000001

```bash
L=0000001; out=""; run=0; last=x; for ((k=0;k<${#L};k++)); do b=${L:k:1}; out="$out$b"; if [ "$b" = "$last" ]; then run=$((run+1)); else run=1; last=$b; fi; if [ $run -eq 5 ]; then out="$out[$(( 1 - b ))]"; last=$(( 1 - b )); run=1; fi; done; echo "logic: $L"; echo "day:   $out"
```

**Kết quả mong đợi:** stuff bit [1] chèn sau năm bit 0.

### Bước 2 – Chi phí một lần phát lại (giả định)

```bash
n=$(( 20 + 6 + 8 + 3 + 66 )); echo "$n bit-time = $(( n * 4 )) us, them $(( n * 4 - 264 )) us"
```

**Kết quả mong đợi:** 103 bit-time, 412 µs, thêm 148 µs.

### Bước 3 – Ngưỡng TEC khi giả định +8 mỗi lần

```bash
for k in 12 16 32; do t=$(( k * 8 )); s=$([ $t -ge 256 ] && echo Bus-Off || ([ $t -ge 128 ] && echo "Error Passive" || echo "Error Warning")); echo "$k lan: TEC = $t -> $s"; done
```

**Kết quả mong đợi:** 96, 128, 256.

### Bước 4 – Tách trường ESR (giá trị tự dựng: TEC 128, LEC 3, EPVF 1)

```bash
esr=$(( 0<<24 | 128<<16 | 3<<4 | 1<<1 )); printf "ESR = 0x%08X\n" $esr; echo "TEC = $(( (esr >> 16) & 0xFF )), REC = $(( (esr >> 24) & 0xFF )), LEC = $(( (esr >> 4) & 7 )), EPVF = $(( (esr >> 1) & 1 )), BOFF = $(( (esr >> 2) & 1 ))"
```

**Kết quả mong đợi:** ESR 0x00800032; LEC 3 là ACK Error.

### Bước 5 – Thời gian ABOM và Overload

```bash
echo "ABOM: $(( 128 * 11 * 4 )) us"; echo "1 overload: $(( (6 + 8) * 4 )) us, 2 overload: $(( 2 * (6 + 8) * 4 )) us"
```

**Kết quả mong đợi:** 5632 µs, 56 µs, 112 µs.

### Bước 6 – Firmware lỗi ACK: đọc ESR và chế độ B

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "g_can_(tec|rec|last_error_code|bus_off) =|CAN_NART =|CAN_ABOM =" examples/11_ack_busoff/ecu_a.c | sed "s/  */ /g"; grep -n "CAN_Mode =" examples/11_ack_busoff/ecu_b.c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
logic: 0000001
day:   00000[1]01
```

```text
103 bit-time = 412 us, them 148 us
```

```text
12 lan: TEC = 96 -> Error Warning
16 lan: TEC = 128 -> Error Passive
32 lan: TEC = 256 -> Bus-Off
```

```text
ESR = 0x00800032
TEC = 128, REC = 0, LEC = 3, EPVF = 1, BOFF = 0
```

```text
ABOM: 5632 us
1 overload: 56 us, 2 overload: 112 us
```

```text
128: CAN_InitStructure.CAN_NART = ENABLE;
129: CAN_InitStructure.CAN_ABOM = DISABLE;
180: (g_can_tracked_tx_mailbox >= 3u) && (g_can_bus_off == 0u))
205: g_can_tec = (esr >> 16u) & 0xFFu;
206: g_can_rec = (esr >> 24u) & 0xFFu;
207: g_can_last_error_code = (esr >> 4u) & 0x07u;
208: g_can_bus_off = ((esr & CAN_ESR_BOFF) != 0u) ? 1u : 0u;
214: if ((g_can_last_error_code == 3u) || (g_can_bus_off != 0u))
122: CAN_InitStructure.CAN_Mode = CAN_Mode_Silent;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** FIFO tràn nên xuất hiện Overload Frame. → **Thực tế:** không có suy luận tất yếu như vậy. FIFO overrun là trạng thái buffer của ngoại vi; Overload Frame là tín hiệu CAN có điều kiện riêng tại intermission/delimiter.
- **Hiểu sai:** 32 lần thiếu ACK chắc chắn Bus-Off. → **Thực tế:** có ngoại lệ fault confinement; TEC không cộng 8 ở mọi lần TERR.
- **Hiểu sai:** Error Flag luôn xuất hiện ngay tại bit bị nhiễu. → **Thực tế:** CRC Error chỉ phát hiện sau khi nhận đủ CRC.
- **Hiểu sai:** LEC cho biết lịch sử lỗi cả phiên. → **Thực tế:** chỉ là mã lỗi gần nhất.
- **Hiểu sai:** Có thể gửi Error Frame bằng SPL như gửi DATA. → **Thực tế:** controller tự tạo Error Flag theo CAN 2.0.

## Tự kiểm tra

1. **LEC = 3 nghĩa là gì?** Đáp án: Acknowledgment Error (ACK Error).
2. **TEC đạt ngưỡng nào thì vào Error Passive?** Đáp án: từ 128 trở lên.
3. **Một Overload Frame không chồng lấn dài bao nhiêu ở 250 kbit/s?** Đáp án: 14 bit-time, tức 56 µs.
4. **Trong 11_ack_busoff, vì sao A có thể thấy ACK Error?** Đáp án: vì B ở CAN_Mode_Silent nên không kéo ACK slot xuống dominant.

## Tóm tắt

- Năm nhóm lỗi, mỗi nhóm có vị trí phát hiện riêng.
- TEC, REC dẫn tới Passive, Bus-Off theo state machine.
- Ba chữ "over" ở ba tầng khác nhau.

## Đọc tiếp

Chương 06 – ĐỌC SOURCE SPL, GDB VÀ KIỂM CHỨNG HỆ THỐNG

Dựa trên Bài 20 – Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU
