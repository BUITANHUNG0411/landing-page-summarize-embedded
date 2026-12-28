---
status: ai-draft
---
# Chương 06 – `EncodeStaticBits()`: thêm bit để xác định ranh giới

> Bạn sẽ học: 128 bit của static bitstream, cách packed-bit lưu MSB trước và cách DecodeStaticBits đọc lại · Cần biết trước: chương 04, Bài 22 chương 09 · Đầu vào → Công cụ → Đầu ra: 12 byte logic → shell → 128 bit, Bits[0] = 0x06, Bits[1] = 0x20

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài 22 nói vì sao có TSS, FSS, BSS, FES. Chương này xem code C đặt từng bit vào RAM ra sao.

## Khái niệm cần nắm

| Sequence | Mô hình | Độ dài |
|---|---|---:|
| TSS | bit LOW, `TssBits` 3…15 | 5 bit 0 |
| FSS | một bit HIGH | 1 |
| BSS | `1,0` trước mỗi byte | 2 × 12 = 24 |
| Data | 12 byte × 8 | 96 |
| FES | `0,1` | 2 |
| **Tổng** | | **128** |

- **Packed-bit**: 128 bit chỉ cần 16 byte trong `Wire.Bits[]`, thay vì 128 byte.
- `FLEXRAY_FRAME_MAX_STATIC_BITS = 2640` nên mảng Bits tối đa 330 byte.
- Chọn byte và bit:

```text
byteIndex = index / 8
mask = 1 << (7 - index % 8)
```

- `7 -` vì lưu **MSB trước**. index 0: byte 0, mask 0x80; index 7: mask 0x01; index 8: byte 1, mask 0x80.
- Với TSS = 5: `Bits[0] = 0x06` chứa TSS, FSS, BSS đầu; Header byte 0 (0x20) nằm ở `Bits[1]`. Đổi TSS thì ranh giới lệch đi.
- `DecodeStaticBits()`: kiểm TSS = 0, FSS = 1; mỗi byte đọc BSS `10` rồi 8 bit. Ban đầu `targetBytes = 5`; đọc xong Header thì `targetBytes = 8 + 2 × PayloadLengthWords` = 12. Kiểm FES `01`, rồi gọi `Decode()`.
- BSS byte thứ hai đổi thành `00`: FORMAT_ERROR. Payload đổi mà marker đúng: TRAILER_CRC_ERROR.
- Không có DTS, idle, transceiver hay lấy mẫu bit. Không gọi đây là tín hiệu FlexRay đã phát.

## Thực hành từng bước

### Bước 1 – Thử công thức mask

```bash
for i in 0 7 8; do printf "index=%d byte=%d mask=0x%02X\n" $i $(( i / 8 )) $(( 1 << (7 - i % 8) )); done
printf "Bits0=0x%02X\n" $((2#00000110)); echo $(( 128 / 8 )) byte, $(( 2640 / 8 )) byte
```

### Bước 2 – Dựng lại bitstream 128 bit

```bash
s="000001"; for b in 20 01 04 65 40 60 09 00 00 51 D1 DE; do s+="10$(printf "%08d" $(echo "obase=2; $((16#$b))" | bc))"; done; s+="01"
echo ${#s} bit; for i in 0 1 2; do printf "Bits[%d]=0x%02X\n" $i $((2#${s:$((i*8)):8})); done
```

- `s="000001"`: TSS 5 bit 0 và FSS 1.
- Mỗi byte: `10` (BSS) rồi 8 bit của byte.
- Cuối: `01` (FES).

**Kết quả mong đợi:** 128 bit, `Bits[0]=0x06`, `Bits[1]=0x20`.

## Ví dụ output thật

```text
index=0 byte=0 mask=0x80
index=7 byte=0 mask=0x01
index=8 byte=1 mask=0x80
Bits0=0x06
16 byte, 330 byte
```

```text
128 bit
Bits[0]=0x06
Bits[1]=0x20
Bits[2]=0x80
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bits[0] là Header byte 0x20. → **Thực tế:** Bits[0] = 0x06 chứa TSS, FSS, BSS.
- **Hiểu sai:** Một bit cần một byte RAM. → **Thực tế:** packed-bit lưu 8 bit mỗi byte.
- **Hiểu sai:** Bit 0 của byte là bit đầu tiên. → **Thực tế:** bit đầu nằm ở bit 7 (MSB trước).
- **Hiểu sai:** Biết độ dài frame ngay từ đầu. → **Thực tế:** phải đọc xong 5 byte Header mới biết.
- **Hiểu sai:** Bitstream này là tín hiệu trên dây. → **Thực tế:** chỉ là chuỗi bit logic trong RAM.

## Tự kiểm tra

1. **Static bitstream mẫu dài bao nhiêu bit?** Đáp án: dài 128 bit.
2. **128 bit cần bao nhiêu byte packed?** Đáp án: cần 16 byte.
3. **index 8 nằm ở byte nào, mask nào?** Đáp án: byte 1, mask 0x80.
4. **Bits[0] bằng bao nhiêu khi TSS = 5?** Đáp án: 0x06.
5. **targetBytes ban đầu bằng bao nhiêu và vì sao?** Đáp án: bằng 5, vì phải đọc xong Header mới biết payload dài bao nhiêu.

## Tóm tắt

- 128 bit = 5 + 1 + 12 × 10 + 2.
- Packed-bit, MSB trước.
- Bits[0] = 0x06, Bits[1] = 0x20.
- Decoder dùng length chỉ sau khi đọc đủ Header.

## Đọc tiếp

Chương 07: Config, trạng thái và vòng đời.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
