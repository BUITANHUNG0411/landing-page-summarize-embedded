---
status: ai-draft
---
# Chương 01 – ECU tạo dữ liệu gì, và tại sao ECU khác phải nhận dữ liệu đó?

> Bạn sẽ học: vì sao các ECU cần chia sẻ dữ liệu, cách mã hóa 2.400 rpm thành hai byte và khi nào CAN phù hợp · Cần biết trước: Bài 18 · Đầu vào → Công cụ → Đầu ra: 2.400 rpm → shell → raw 0x2580, DATA 80 25

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Động cơ quay 2.400 rpm; con số chỉ có trong RAM ECU động cơ. Cụm đồng hồ ở nơi khác phải nhận nó qua mạng, không qua dây riêng cho từng giá trị. CAN cung cấp bus chung, ưu tiên thông điệp, phát hiện lỗi, bit stuffing và đồng bộ bit-time.

## Khái niệm cần nắm

| ECU | Dữ liệu ví dụ | Vai trò |
|---|---|---|
| Động cơ | 2.400 rpm | Gửi ID 0x180, DATA 80 25 |
| ABS | Trạng thái ABS | Có thể phát ID 0x080 |
| EPS | Góc lái | Có thể phát ID 0x120 |
| Cụm đồng hồ | Vòng tua, cảnh báo | Nhận và hiển thị |
| Gateway | Dữ liệu các mạng | Nhận, chuyển tiếp có chọn lọc |

- ID và DATA là quy ước minh họa, không phải của một mẫu xe.
- Quy ước ứng dụng: số 16 bit không dấu, 0,25 rpm mỗi đơn vị, byte thấp trước. RawRPM = 2400 / 0,25 = 9600 = 0x2580 → DATA[0] = 0x80, DATA[1] = 0x25.
- Ứng dụng quy định độ phân giải và thứ tự byte; CAN chỉ chở byte trong frame có kiểm tra.

| Đặc điểm | Giúp gì | Đánh đổi |
|---|---|---|
| Multi-master | Nhiều ECU được yêu cầu truyền | Phải phân xử |
| Broadcast | Một bản tin tới nhiều ECU | Chung băng thông |
| ID ưu tiên | Tin quan trọng đi trước | ID thấp ưu tiên có thể chờ lâu |
| CRC, stuffing | Phát hiện nhiều lỗi | Không tự sửa mọi lỗi |
| Tối đa 8 byte | Hợp dữ liệu điều khiển nhỏ | Không hợp dữ liệu lớn |
| Mức frame | Node tự lọc, tự giải mã | Không tự xác thực, mã hóa |

- Trên cùng PCB: SPI, I²C thường hợp hơn. Mạng phụ chậm, rẻ: LIN. Dữ liệu lớn: Ethernet.

## Thực hành từng bước

### Bước 1 – Mã hóa và giải mã RPM

```bash
rpm=2400; raw=$(( rpm * 4 )); printf "raw = %d = 0x%04X\nDATA = %02X %02X\n" $raw $raw $(( raw & 0xFF )) $(( raw >> 8 )); echo "giai ma: $(( (0x80 | (0x25 << 8)) / 4 )) rpm"
```

**Kết quả mong đợi:** raw 9600 = 0x2580, DATA 80 25, giải mã lại 2400 rpm.

### Bước 2 – Hàm giải mã trong main.c

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -n -A5 "^static uint16_t App_DecodeRpm" src/main.c
```

## Ví dụ output thật

```text
raw = 9600 = 0x2580
DATA = 80 25
giai ma: 2400 rpm
```

```text
58:static uint16_t App_DecodeRpm(const uint8_t Low, const uint8_t High)
59-{
60-    const uint16_t Raw = (uint16_t)((uint16_t)Low | ((uint16_t)High << 8u));
61-    return (uint16_t)(Raw / 4u);
62-}
63-
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CAN quy định ý nghĩa của payload. → **Thực tế:** ứng dụng quy định độ phân giải và thứ tự byte.
- **Hiểu sai:** CAN là lựa chọn tốt nhất cho mọi đường truyền trên xe. → **Thực tế:** tùy độ dài dữ liệu, số node, độ trễ, chi phí.
- **Hiểu sai:** ID 0x180 là địa chỉ của cụm đồng hồ. → **Thực tế:** ID là nhãn thông điệp.

## Tự kiểm tra

1. **2.400 rpm mã hóa thành raw bao nhiêu?** Đáp án: raw 9600, tức 0x2580.
2. **DATA[0] của bản tin RPM là byte nào?** Đáp án: byte thấp 0x80.
3. **Gửi video thô có hợp với Classical CAN không?** Đáp án: Không; mỗi frame tối đa 8 byte DATA.

## Tóm tắt

- Dữ liệu sinh ra ở một ECU, cần ở ECU khác.
- Ứng dụng tự quy ước mã hóa.
- CAN hợp dữ liệu điều khiển ngắn, nhiều node.

## Đọc tiếp

Chương 02 – Từ vi điều khiển đến một bus chung

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
