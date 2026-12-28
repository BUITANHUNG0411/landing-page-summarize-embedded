---
status: ai-draft
---
# Chương 03 – Theo một lượt ghi rồi đọc

> Bạn sẽ học: chuỗi bus của một lượt ghi và một lượt đọc, và các độ dài 1, 2, 3, 8 byte · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: Master/main.c, Slave/main.c → sed → mảng Tx, Expected, Lengths, TxPayload

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ví dụ chạy luân phiên ghi rồi đọc. Biết trước byte nào mong đợi giúp đọc kết quả đúng.

## Khái niệm cần nắm

| Giao dịch | Chuỗi trên bus | Kết quả mong đợi |
|---|---|---|
| Ghi | START → A0 → ACK → 96 → ACK → STOP | Slave công bố một byte 96 sau STOP |
| Đọc | START → A1 → ACK → 3C → NACK → STOP | Master nhận một byte 3C |

- Hai giao dịch có **STOP riêng**, có khoảng nghỉ giữa chúng.
- Payload slave cố định `3C A5 01 02 03 04 05 06`: không phải echo của `96 69 10 20 30 40 50 60`, cũng không phải mã ACK.
- Master lần lượt chọn Length 1, 2, 3, 8 rồi quay lại 1.

| Length | Master ghi | Master mong đợi khi đọc |
|---:|---|---|
| 1 | 96 | 3C |
| 2 | 96 69 | 3C A5 |
| 3 | 96 69 10 | 3C A5 01 |
| 8 | 96 69 10 20 30 40 50 60 | 3C A5 01 02 03 04 05 06 |

- Buffer 8 phần tử không có nghĩa mọi phiên dùng 8 byte; đuôi buffer có thể còn dữ liệu cũ.
- Slave phải khởi tạo và polling trước khi master bắt đầu. Giữ CPU slave bằng debugger khi đang stretch SCL có thể làm master timeout.

## Thực hành từng bước

### Bước 1 – Dữ liệu và độ dài trong Master

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
sed -n 90,93p Master/main.c
```

### Bước 2 – Payload của Slave

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -n "TxPayload\[BUFFER_CAPACITY\]" Slave/main.c
```

**Kết quả mong đợi:** 3C A5 01 02 03 04 05 06, trùng mảng Expected của Master.

## Ví dụ output thật

```text
    static const uint8_t Tx[BUFFER_CAPACITY] = { 0x96U, 0x69U, 0x10U, 0x20U,
                                                 0x30U, 0x40U, 0x50U, 0x60U };
    static const uint8_t Expected[BUFFER_CAPACITY] = { 0x3CU, 0xA5U, 1U, 2U, 3U, 4U, 5U, 6U };
    static const uint16_t Lengths[] = { 1U, 2U, 3U, 8U };
```

```text
47:static const uint8_t TxPayload[BUFFER_CAPACITY] = { 0x3CU, 0xA5U, 1U, 2U, 3U, 4U, 5U, 6U };
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Slave echo lại byte vừa nhận. → **Thực tế:** payload cố định, độc lập dữ liệu nhận.
- **Hiểu sai:** Cả 8 byte buffer đều thuộc giao dịch hiện tại. → **Thực tế:** chỉ phần đầu theo độ dài hợp lệ.
- **Hiểu sai:** Timeout chỉ ra nguyên nhân. → **Thực tế:** phải đọc cùng giai đoạn và cờ lỗi.

## Tự kiểm tra

1. **Length 3 thì master mong đợi đọc được gì?** Đáp án: 3C A5 01.
2. **Ghi và đọc dùng chung một STOP không?** Đáp án: Không; mỗi giao dịch có STOP riêng.
3. **Board nào phải chạy trước?** Đáp án: slave, khởi tạo và polling trước khi master bắt đầu.

## Tóm tắt

- Ghi rồi đọc, hai STOP.
- Payload slave cố định.
- Độ dài 1, 2, 3, 8.

## Đọc tiếp

Chương 04 – Cấu hình I2C1: phần cứng làm gì, CPU làm gì?

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
