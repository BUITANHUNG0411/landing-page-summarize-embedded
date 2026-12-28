---
status: ai-draft
---
# Chương 01 – Vì sao Classical CAN 8 byte trở thành giới hạn?

> Bạn sẽ học: vì sao 32 byte trên Classical CAN tốn bốn frame và CAN FD đổi điều gì · Cần biết trước: Bài 19 và 20 · Đầu vào → Công cụ → Đầu ra: khối 32 byte 00..1F → shell arithmetic → 444 bit-time, 888 µs

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Engine ECU cần gửi cho Cluster một khối chẩn đoán 32 byte `00 01 … 1F`, ID `0x180`. Classical CAN chỉ mang 8 byte mỗi frame, nên phải chia nhỏ.

## Khái niệm cần nắm

| Frame | DATA (hex) | Số byte |
|---|---|---:|
| 1 | `00 01 02 03 04 05 06 07` | 8 |
| 2 | `08 09 0A 0B 0C 0D 0E 0F` | 8 |
| 3 | `10 11 12 13 14 15 16 17` | 8 |
| 4 | `18 19 1A 1B 1C 1D 1E 1F` | 8 |

- Mỗi frame có SOF, ID, control, CRC, ACK, EOF riêng, và phải chờ quyền truyền riêng.
- Bốn frame chia thô này **không** phải ISO-TP. ISO-TP có thêm byte điều khiển và Flow Control.
- Một Standard Classical CAN frame 8 byte có **111 bit-time** (gồm 3 bit intermission, chưa tính stuff bit).
- **CAN FD** mang tối đa **64 byte** trong một frame và cho phép phần DATA chạy ở bit rate cao hơn. Đó là **hai cơ chế độc lập**.
- ID `0x180` ở đây là một thông điệp giả định thay cho bản tin RPM cũ, không phải hai định dạng cùng tồn tại trên một mạng thật.

## Thực hành từng bước

### Bước 1 – Tính sàn thời gian của bốn frame

```bash
echo $(( 4 * 111 )) bit-time; awk "BEGIN {printf \"%.0f us\n\", 444/500000*1e6}"
```

**Kết quả mong đợi:** 444 bit-time, 888 µs ở 500 kbit/s, chưa tính stuff bit và tranh quyền.

## Ví dụ output thật

```text
444 bit-time
888 us
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bốn frame 8 byte là chi phí thật của ISO-TP. → **Thực tế:** ISO-TP còn có byte điều khiển và Flow Control.
- **Hiểu sai:** 888 µs là thời gian thật. → **Thực tế:** đó là sàn; stuff bit và tranh quyền làm dài thêm.
- **Hiểu sai:** CAN FD chỉ là CAN nhanh hơn. → **Thực tế:** CAN FD vừa mở rộng DATA vừa cho phép đổi bit rate, hai cơ chế riêng.
- **Hiểu sai:** Mất một frame không ảnh hưởng gì. → **Thực tế:** bên nhận cần quy ước để phát hiện phần thiếu.
- **Hiểu sai:** Một ID có thể mang hai định dạng tùy ý. → **Thực tế:** các ECU phải thống nhất ý nghĩa của mỗi ID.

## Tự kiểm tra

1. **Classical CAN mang tối đa bao nhiêu byte DATA?** Đáp án: 8 byte.
2. **CAN FD mang tối đa bao nhiêu byte?** Đáp án: 64 byte.
3. **Bốn frame 8 byte chiếm ít nhất bao nhiêu bit-time?** Đáp án: bằng 444 bit-time.
4. **444 bit-time ở 500 kbit/s là bao lâu?** Đáp án: 888 µs, chưa tính stuff bit.
5. **CAN FD giải quyết bằng mấy cơ chế?** Đáp án: hai: DATA dài hơn và bit rate cao hơn ở phần DATA.

## Tóm tắt

- 32 byte trên Classical CAN cần bốn frame.
- Mỗi frame có overhead và tranh quyền riêng.
- CAN FD: tới 64 byte, và có thể tăng tốc phần DATA.
- Hai cơ chế độc lập.

## Đọc tiếp

Chương 02: hai tốc độ trong một frame.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
