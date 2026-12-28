---
status: ai-draft
---
# Chương 09 – Từ hai byte RPM tới một Classical CAN Data Frame hoàn chỉnh

> Bạn sẽ học: các trường của Standard Data Frame, bit stuffing, CRC15, ACK, Standard và Extended ID, lỗi và bus load · Cần biết trước: Chương 01, Chương 08 · Đầu vào → Công cụ → Đầu ra: ID 0x180, DATA 80 25 → bash → CRC15 0x71CD, ba stuff bit, 66 bit-time

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

ECU động cơ không thể đưa thẳng 16 bit DATA lên dây. Frame cho bên nhận biết đầu, cuối, độ dài và cách kiểm lỗi.

## Khái niệm cần nắm

| Trường | Độ dài | Vai trò |
|---|---:|---|
| SOF | 1 | Dominant 0, bắt đầu frame, đồng bộ cứng |
| Identifier | 11 | 0x180, ID10 trước |
| RTR | 1 | 0: DATA frame |
| IDE | 1 | 0: Standard ID |
| r0 | 1 | Reserved |
| DLC | 4 | 0010: 2 byte DATA |
| DATA | 16 | 0x80 rồi 0x25, bit 7 trước |
| CRC sequence | 15 | CRC15 |
| CRC delimiter | 1 | Recessive 1 |
| ACK slot | 1 | A phát 1; node nhận đúng ghi đè 0 |
| ACK delimiter | 1 | Recessive 1 |
| EOF | 7 | Bảy bit recessive |
| Intermission | 3 | Ngoài frame, vẫn chiếm bus |

- Chưa stuffing: 63 bit-time (đã có intermission). Công thức N = 47 + 8 × DLC.
- **Bit stuffing**: từ SOF đến hết CRC sequence, sau năm bit cùng mức chèn một bit ngược. Không áp dụng cho CRC delimiter, ACK, EOF. Bit thứ sáu vẫn cùng mức: stuff error.
- **CRC15**: G(x) = x¹⁵ + x¹⁴ + x¹⁰ + x⁸ + x⁷ + x⁴ + x³ + 1, đa thức thấp 0x4599, khởi tạo 0, tính trên SOF..DATA chưa stuffing.
- Đảo bit vị trí 22 trên dây: DATA[0] thành 0xC0, CRC không khớp → CAN_FRAME_CRC_ERROR (ví dụ phân tích, main.c không tự làm).
- **ACK**: A luôn phát 1; B đã kiểm tới CRC delimiter thì kéo 0; A thấy 0. ACK nằm trước EOF nên B không chờ EOF. ACK không chứng minh ứng dụng đã dùng dữ liệu. Không ai ACK: ACK error; mô phỏng trả CAN_SESSION_NO_ACK hoặc CAN_SESSION_RX_ERROR tùy nguyên nhân.
- Standard 11 bit (0x000–0x7FF) và Extended 29 bit (11 base + 18 extension, có SRR, IDE). Cùng base ID, Standard Data Frame (RTR = 0) thắng Extended (SRR = 1). `CanFrame_Build()` chỉ nhận Standard Data Frame.
- Lỗi: stuff, CRC, form (bộ thu); ACK, bit error (bộ phát). Controller thật phát error flag, đếm TEC, REC, error active, passive, bus-off. Mô phỏng chưa có những phần này.

| Vị trí trên dây | Trường |
|---|---|
| 0 | SOF |
| 1–9, 11–12 | ID 00110000000 |
| 10, 16, 27 | Stuff bit 1 |
| 13–15 | RTR, IDE, r0 |
| 17–20 | DLC 0010 |
| 21–26, 28–37 | DATA |
| 38–52 | CRC15 111000111001101 |
| 53 | CRC delimiter |
| 54 | ACK slot |
| 55 | ACK delimiter |
| 56–62 | EOF |
| 63–65 | Intermission |

- 500 kbit/s: 2 µs mỗi bit; 63 bit = 126 µs, 66 bit = 132 µs. Phát mỗi 10 ms: tải tối thiểu một bản tin = 100 × 63 / 500000 = 1,26 %.

## Thực hành từng bước

### Bước 1 – Tính CRC15 trên SOF..DATA

```bash
bits(){ v=$(( $1 )); n=$2; s=""; for ((i=n-1;i>=0;i--)); do s="$s$(( (v>>i)&1 ))"; done; echo $s; }
L="0$(bits 0x180 11)000$(bits 2 4)$(bits 0x80 8)$(bits 0x25 8)"
crc=0
for ((k=0;k<${#L};k++)); do
  b=${L:k:1}; fb=$(( b ^ ((crc>>14)&1) ))
  crc=$(( (crc<<1) & 0x7FFF )); [ $fb -eq 1 ] && crc=$(( crc ^ 0x4599 ))
  [ $k -lt 7 ] && printf "bit %d = %s -> CRC 0x%04X\n" $k $b $crc
done
printf "SOF..DATA %d bit, CRC15 = 0x%04X\n" ${#L} $crc
```

**Kết quả mong đợi:** bảy bước đầu 0x0000, 0x0000, 0x0000, 0x4599, 0x0B32, 0x1664, 0x2CC8; CRC cuối 0x71CD.

### Bước 2 – Chèn bit stuffing

```bash
bits(){ v=$(( $1 )); n=$2; s=""; for ((i=n-1;i>=0;i--)); do s="$s$(( (v>>i)&1 ))"; done; echo $s; }
S="0$(bits 0x180 11)000$(bits 2 4)$(bits 0x80 8)$(bits 0x25 8)$(bits 0x71CD 15)"
out=""; run=0; last=x; pos=""
for ((k=0;k<${#S};k++)); do
  b=${S:k:1}; out="$out$b"
  if [ "$b" = "$last" ]; then run=$((run+1)); else run=1; last=$b; fi
  if [ $run -eq 5 ]; then sb=$(( 1 - b )); pos="$pos ${#out}"; out="$out$sb"; last=$sb; run=1; fi
done
echo "stuff bit o vi tri:$pos"
echo "SOF..CRC tren day: ${#out} bit"
echo "tong frame + intermission: $(( ${#out} + 1 + 1 + 1 + 7 + 3 )) bit-time"
```

**Kết quả mong đợi:** stuff bit ở 10, 16, 27; tổng 66 bit-time.

### Bước 3 – Số bit và thời gian

```bash
for d in 0 2 8; do echo "DLC $d: $(( 47 + 8 * d )) bit-time"; done; awk "BEGIN { printf \"63 bit: %d us, 66 bit: %d us, tai RPM: %.2f %%\\n\", 63 * 2, 66 * 2, 100 * 63 / 500000 * 100 }"
```

**Kết quả mong đợi:** 47, 63, 111; 126 µs, 132 µs, 1,26 %.

### Bước 4 – Đảo bit DATA vị trí 22

```bash
echo "DATA[0] 0x80 -> 0x$(printf %X $(( 0x80 | 0x40 )))"
```

**Kết quả mong đợi:** bit thứ hai của DATA[0] đảo thành 1, byte thành 0xC0.

## Ví dụ output thật

```text
bit 0 = 0 -> CRC 0x0000
bit 1 = 0 -> CRC 0x0000
bit 2 = 0 -> CRC 0x0000
bit 3 = 1 -> CRC 0x4599
bit 4 = 1 -> CRC 0x0B32
bit 5 = 0 -> CRC 0x1664
bit 6 = 0 -> CRC 0x2CC8
SOF..DATA 35 bit, CRC15 = 0x71CD
```

```text
stuff bit o vi tri: 10 16 27
SOF..CRC tren day: 53 bit
tong frame + intermission: 66 bit-time
```

```text
DLC 0: 47 bit-time
DLC 2: 63 bit-time
DLC 8: 111 bit-time
63 bit: 126 us, 66 bit: 132 us, tai RPM: 1.26 %
```

```text
DATA[0] 0x80 -> 0xC0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Intermission thuộc data frame. → **Thực tế:** nằm ngoài frame nhưng vẫn chiếm 3 bit-time.
- **Hiểu sai:** Stuff bit được đưa vào phép CRC. → **Thực tế:** CRC tính trên chuỗi chưa stuffing.
- **Hiểu sai:** A thấy 0 ở ACK slot là bit error. → **Thực tế:** đó là ngoại lệ cố ý của ACK.
- **Hiểu sai:** DATA luôn bắt đầu ở cùng vị trí trên dây. → **Thực tế:** vị trí đổi theo số stuff bit phía trước.

## Tự kiểm tra

1. **Frame 2 byte có bao nhiêu bit-time trước stuffing, tính cả intermission?** Đáp án: 63 bit-time.
2. **CRC15 của frame RPM là bao nhiêu?** Đáp án: CRC15 = 0x71CD.
3. **ACK slot nằm ở vị trí nào trong chuỗi 66 bit?** Đáp án: vị trí 54.

## Tóm tắt

- Frame có nhiều overhead.
- Stuffing chèn bit, CRC bỏ qua chúng.
- ACK nằm trước EOF.

## Đọc tiếp

Chương 10 – Hai ECU không dùng chung đồng hồ: tại sao vẫn đọc đúng bit?

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
