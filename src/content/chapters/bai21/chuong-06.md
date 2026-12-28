---
status: ai-draft
---
# Chương 06 – CRC và stuffing mới: vì sao 64 byte cần cách bảo vệ khác?

> Bạn sẽ học: CRC-17 và CRC-21, dynamic stuffing, Stuff Bit Count và fixed stuff bit · Cần biết trước: chương 03, Bài 19 · Đầu vào → Công cụ → Đầu ra: 19 dynamic stuff bit, CRC 0x08AAF8 → shell, bc → SBC 0101, 301 bit, 32 bit CRC field

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Frame dài hàng trăm bit cần cách bảo vệ mạnh hơn. CAN FD còn phải bảo vệ chính các stuff bit, vì một stuff bit sai có thể làm lệch ranh giới.

## Khái niệm cần nắm

| DATA | CRC sequence | Đa thức (có bậc cao nhất) |
|---|---:|---|
| 0–16 byte | 17 bit | 0x3685B |
| 20–64 byte | 21 bit | 0x302899 |

- CRC chọn theo độ dài DATA, không theo BRS hay ID. Frame 32 byte dùng CRC-21.
- **Dynamic stuffing** (SOF tới hết DATA): sau năm bit cùng mức, chèn một bit đảo. Tính cả stuff bit đã chèn trước.

```text
Bit logic:          0 0 0 0 0 0 1
Bit trên bus:       0 0 0 0 0 1 0 1
                              ^
                       dynamic stuff = 1
```

- Frame ví dụ có **19** dynamic stuff bit. L là vị trí trong chuỗi logic, W là vị trí trên bus; không dùng thay nhau được.
- Byte cuối `0x1F` kết thúc bằng năm bit 1. Ngay sau DATA là **FS0**, fixed stuff bit đầu của CRC field, nên không đếm thêm một dynamic stuff thứ 20.
- **SBC** (Stuff Bit Count): số dynamic stuff bit mod 8, mã Gray ba bit, cộng một bit parity chẵn. 19 mod 8 = 3 → `011` → Gray `010` → parity 1 → **SBC = 0101**.
- Fixed stuff bit không được đếm vào SBC.
- **Đầu vào CRC-21**: 278 bit logic + 19 dynamic stuff + 4 SBC = **301 bit**. Fixed stuff bit không vào CRC.
- Thanh ghi 21 bit khởi tạo `0x100000`; XOR với `0x102899` khi feedback bằng 1. Kết quả của giáo trình: **CRC-21 = 0x08AAF8**.
- **CRC field**: FS0 + SBC 4 bit + CRC 21 bit, cứ sau bốn bit thông tin lại một fixed stuff bit: 7 fixed stuff bit, tổng **32 bit**, chưa tính CRC delimiter.
- ISO CAN FD có SBC; Non-ISO thì không. Không trộn hai loại trên cùng mạng.

| Hiện tượng | Phát hiện bằng |
|---|---|
| Sáu bit liên tiếp cùng mức trong vùng dynamic | Stuff Error |
| SBC không khớp hoặc parity SBC sai | FCRC Error |
| Fixed stuff bit không đảo mức | Form Error |
| CRC-21 không khớp | FCRC Error |
| Không ai kéo ACK slot | ACK Error (transmitter phát hiện) |
| ESI recessive | Chỉ là trạng thái, không phải lỗi |

- ACK chỉ cho biết ít nhất một receiver thấy frame nhất quán ở lớp CAN, không phải ứng dụng đã xử lý.

## Thực hành từng bước

### Bước 1 – SBC, đầu vào CRC và CRC field

```bash
N=19; B=$(( N % 8 )); G=$(( B ^ (B >> 1) )); printf "mod8=%d gray=%03d\n" $B $(echo "obase=2; $G" | bc)
echo $(( 278 + 19 + 4 )) $(( 4 + 21 + 7 ))
printf "0x%06X\n" $(( 0x302899 & 0x1FFFFF ))
```

- Dòng 1: 19 mod 8 và mã Gray.
- Dòng 2: số bit vào CRC và số bit của CRC field.
- Dòng 3: bỏ hệ số bậc 21 để có giá trị XOR cho thanh ghi 21 bit.

### Bước 2 – Viết CRC-21 thành 21 bit

```bash
B=$(echo "obase=2; $((0x08AAF8))" | bc); printf "%21s\n" "$B" | tr " " 0
```

**Kết quả mong đợi:** `010001010101011111000`, khớp dãy C20 … C0 của giáo trình.

Lần đầu thử in bằng `printf "%021d"`, bash báo `Numerical result out of range` vì chuỗi 20 chữ số quá lớn cho số nguyên. Cách ở trên đệm bằng chuỗi.

Giá trị 0x08AAF8 và vị trí 19 stuff bit lấy từ giáo trình. Chương này không tự tính lại CRC-21 trên 301 bit.

## Ví dụ output thật

```text
mod8=3 gray=010
301 32
```

```text
0x102899
```

```text
010001010101011111000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CAN FD luôn dùng CRC-21. → **Thực tế:** 0–16 byte dùng CRC-17.
- **Hiểu sai:** BRS quyết định đa thức CRC. → **Thực tế:** độ dài DATA quyết định.
- **Hiểu sai:** Frame ví dụ có 20 dynamic stuff bit. → **Thực tế:** 19; vị trí thứ 20 là FS0.
- **Hiểu sai:** SBC đếm cả fixed stuff bit. → **Thực tế:** chỉ đếm dynamic stuff bit, mod 8.
- **Hiểu sai:** CRC-21 khởi tạo bằng 0 như CRC-15. → **Thực tế:** khởi tạo 0x100000.
- **Hiểu sai:** ACK là ứng dụng đã xử lý xong. → **Thực tế:** ACK chỉ ở lớp CAN.

## Tự kiểm tra

1. **Frame 32 byte dùng CRC nào?** Đáp án: CRC-21.
2. **SBC của frame ví dụ là gì?** Đáp án: chuỗi bốn bit 0101.
3. **Đầu vào CRC-21 có bao nhiêu bit?** Đáp án: bằng 301 bit = 278 + 19 + 4.
4. **CRC field của frame ví dụ dài bao nhiêu bit?** Đáp án: bằng 32 bit, chưa tính CRC delimiter.
5. **Fixed stuff bit không đảo mức gây lỗi gì?** Đáp án: Form Error.
6. **Vì sao không có dynamic stuff bit thứ 20?** Đáp án: ngay sau DATA là FS0, fixed stuff bit của CRC field.

## Tóm tắt

- CRC-17 cho ≤ 16 byte, CRC-21 cho ≥ 20 byte.
- 19 dynamic stuff bit → SBC 0101.
- CRC-21 tính trên 301 bit, ra 0x08AAF8.
- CRC field có 7 fixed stuff bit, tổng 32 bit.

## Đọc tiếp

Chương 07: hiệu quả thực tế và giới hạn trên Blue Pill.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
