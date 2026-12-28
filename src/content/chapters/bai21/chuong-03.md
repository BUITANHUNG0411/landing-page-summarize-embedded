---
status: ai-draft
---
# Chương 03 – Đọc cấu trúc một CAN FD Frame thực sự

> Bạn sẽ học: các trường từ SOF tới DATA của frame ví dụ và ý nghĩa FDF, BRS, ESI · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: ID 0x180, DLC 13, 32 byte → shell, bc → 278 bit logic

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Các chương sau đếm stuff bit, tính CRC và thời gian dựa trên đúng chuỗi bit này. Bạn cần biết từng trường dài bao nhiêu.

## Khái niệm cần nắm

Base Frame 11 bit, `0` = dominant, `1` = recessive:

| Trường | Số bit | Giá trị | Ý nghĩa |
|---|---:|---|---|
| SOF | 1 | 0 | Bắt đầu frame |
| Identifier | 11 | 0x180 | Ưu tiên khi tranh quyền |
| RRS | 1 | 0 | Thay vị trí RTR; không có Remote Frame FD |
| IDE | 1 | 0 | ID 11 bit |
| FDF | 1 | 1 | Định dạng FD |
| res | 1 | 0 | Dự phòng |
| BRS | 1 | 1 | Cho phép data timing |
| ESI | 1 | 0 | Transmitter đang Error Active |
| DLC | 4 | 1101 | Tra bảng ra 32 byte |
| DATA | 256 | 00 … 1F | 32 byte |

```text
SOF | ID10..ID0   | RRS IDE FDF res BRS ESI | DLC  | DATA
 0  | 00110000000 |  0   0   1   0   1   0  | 1101 | 00 01 ... 1F
```

- 278 bit là chuỗi **chưa chèn stuff bit**.
- Trong mỗi byte DATA, bit 7 phát trước. Đây là thứ tự bit trên bus, không phải endian của tín hiệu ứng dụng.
- **FDF** chọn định dạng. **BRS** chọn timing. **ESI** báo trạng thái lỗi của transmitter. ESI = 1 không có nghĩa payload sai; ESI = 0 không chứng minh frame đúng.
- CAN FD không có Remote Frame.
- Khi Classical và FD cùng ID, bit reserved dominant của Classical thắng FDF recessive.
- Controller CAN FD nói được Classical, nhưng controller chỉ biết Classical có thể phát Error Flag khi gặp frame FD.

## Thực hành từng bước

### Bước 1 – Cộng số bit và viết ID dạng nhị phân

```bash
echo $(( 1+11+1+1+1+1+1+1+4+256 )); printf "%011d\n" $(echo "obase=2; $((0x180))" | bc)
```

**Kết quả mong đợi:** 278 bit logic; ID 0x180 = `00110000000`.

## Ví dụ output thật

```text
278
00110000000
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** 278 bit là độ dài thật trên bus. → **Thực tế:** còn phải chèn stuff bit.
- **Hiểu sai:** ESI = 1 nghĩa là frame lỗi. → **Thực tế:** ESI chỉ báo transmitter đang Error Passive.
- **Hiểu sai:** CAN FD có Remote Frame. → **Thực tế:** không có Remote Frame FD.
- **Hiểu sai:** Thứ tự bit trên bus là endian của tín hiệu. → **Thực tế:** hai quy tắc khác nhau.
- **Hiểu sai:** Node Classical đọc được frame FD. → **Thực tế:** nó có thể phát Error Flag làm hỏng frame.

## Tự kiểm tra

1. **Từ SOF tới hết DATA có bao nhiêu bit logic?** Đáp án: bằng 278 bit.
2. **ID 0x180 viết 11 bit là gì?** Đáp án: dạng nhị phân 00110000000.
3. **Bit nào cho biết đây là frame FD?** Đáp án: FDF.
4. **ESI = 1 cho biết gì?** Đáp án: transmitter đang Error Passive; không nói gì về payload.
5. **RRS thay vị trí bit nào của Classical CAN?** Đáp án: RTR.

## Tóm tắt

- Frame ví dụ: ID 0x180, DLC 1101, 32 byte.
- 278 bit trước khi chèn stuff bit.
- FDF, BRS, ESI có ba ý nghĩa khác nhau.
- Không có Remote Frame FD.

## Đọc tiếp

Chương 04: DLC bốn bit và 64 byte.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
