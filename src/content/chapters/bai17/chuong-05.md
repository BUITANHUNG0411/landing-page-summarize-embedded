---
status: ai-draft
---
# Chương 05 – Master phát header, nhưng ai tạo response và ba byte DATA?

> Bạn sẽ học: đóng gói −120, Status 3, Counter 5 thành 88 FF 53 và giải mã ngược · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: ba tín hiệu ứng dụng → shell arithmetic, grep → DATA 88 FF 53

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Header chỉ cho biết loại frame, không chứa nhiệt độ. Publisher phải biến các giá trị ứng dụng thành byte theo một định dạng mà hai bên đã thống nhất.

## Khái niệm cần nắm

- **PID không chứa độ dài DATA.** Hai node phải thống nhất cấu hình trước, ví dụ qua **LDF** (LIN Description File).

| Cấu hình của ID 0x12 | Giá trị |
|---|---|
| Master phát header | ECU A |
| Publisher của response | ECU B |
| Số byte DATA | 3 |
| Kiểu checksum | Enhanced |
| Định dạng | TemperatureRaw signed 16 bit, Status 4 bit, Counter 4 bit |

- **−120 thành 88 FF**: bù hai 16 bit là 65536 − 120 = 65416 = 0xFF88. Byte thấp gửi trước: DATA[0] = 88, DATA[1] = FF.
- **Status 3, Counter 5 thành 0x53**: Counter ở bốn bit cao, Status ở bốn bit thấp: `0101 0011`.
- Thứ tự byte của tín hiệu và thứ tự bit trong một byte UART là hai quy tắc khác nhau.
- **Giải mã**: 0xFF88 = 65416; bit cao bằng 1 nên trừ 65536 ra −120. `0x53 & 0x0F` = 3, `0x53 >> 4` = 5.
- `LinSignal_Pack` và `LinSignal_Unpack` làm hai chiều này. Chúng không ép con trỏ payload thành struct, vì padding và thứ tự byte của C có thể khác định dạng giao thức.

## Thực hành từng bước

### Bước 1 – Đóng gói và giải mã trong shell

```bash
printf "0x%04X %d\n" $(( -120 & 0xFFFF )) $(( -120 & 0xFFFF ))
printf "%02X %02X %02X\n" $(( -120 & 0xFF )) $(( (-120 >> 8) & 0xFF )) $(( (5 << 4) | 3 ))
echo $(( 0xFF88 - 65536 )) $(( 0x53 & 0x0F )) $(( 0x53 >> 4 ))
```

**Kết quả mong đợi:** `0xFF88 65416`, rồi `88 FF 53`, rồi `-120 3 5`.

### Bước 2 – Đối chiếu với source

```bash
cd ~/Github_Project/learning-stm32/Bai_17_LIN_Ly_Thuyet/project
grep -n "Payload\[[012]\] =" LinSignal/LinSignal.c
```

- `Raw & 0xFFu` giữ byte thấp, `Raw >> 8u` lấy byte cao.
- `Counter << 4u` đẩy Counter lên nửa byte cao.
- Theo C, đổi int16_t âm sang uint16_t là lấy modulo 65536.

## Ví dụ output thật

```text
0xFF88 65416
88 FF 53
-120 3 5
```

```text
53:    Payload[0] = (uint8_t)(Raw & 0xFFu);  /* -120 -> 0x88 */
54:    Payload[1] = (uint8_t)(Raw >> 8u);    /* -120 -> 0xFF */
59:    Payload[2] = (uint8_t)(((uint16_t)Signal->Counter << 4u) |
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Từ PID suy ra được số byte DATA. → **Thực tế:** phải có cấu hình thống nhất trước, ví dụ LDF.
- **Hiểu sai:** −120 gửi thành FF 88. → **Thực tế:** byte thấp 88 gửi trước, FF sau.
- **Hiểu sai:** Ép payload thành struct là đủ. → **Thực tế:** padding và thứ tự byte có thể khác định dạng.
- **Hiểu sai:** Status nằm ở bốn bit cao. → **Thực tế:** Status ở bốn bit thấp, Counter ở bốn bit cao.
- **Hiểu sai:** Thứ tự byte và thứ tự bit là một. → **Thực tế:** byte thấp trước là quy tắc tín hiệu; D0 trước là quy tắc UART.

## Tự kiểm tra

1. **−120 ở dạng bù hai 16 bit là gì?** Đáp án: 0xFF88.
2. **DATA[2] khi Status = 3, Counter = 5 bằng bao nhiêu?** Đáp án: 0x53.
3. **Giải mã 0xFF88 về số có dấu thế nào?** Đáp án: 65416 − 65536 = −120.
4. **Bên nhận biết phải chờ bao nhiêu byte DATA nhờ đâu?** Đáp án: nhờ cấu hình thống nhất của ID, không nhờ PID.
5. **Lấy Status từ 0x53 bằng phép gì?** Đáp án: 0x53 & 0x0F.

## Tóm tắt

- Response do publisher phát.
- Độ dài DATA đến từ cấu hình.
- −120, 3, 5 thành 88 FF 53.
- Pack và Unpack là hai chiều.

## Đọc tiếp

Chương 06: checksum phát hiện byte sai.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
