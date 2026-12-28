---
status: ai-draft
---
# Chương 02 – Từ START đến byte địa chỉ và ACK

> Bạn sẽ học: START, STOP, byte địa chỉ 7-bit kèm R/W và ai ACK ở mỗi giai đoạn · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: địa chỉ 0x50 → shell, grep → byte 0xA0, 0xA1

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi giao dịch I²C mở đầu bằng START và byte địa chỉ. Sai cách dịch địa chỉ là lỗi rất hay gặp.

## Khái niệm cần nắm

- Khi truyền bit, SDA phải ổn định lúc SCL HIGH. Số xung SCL quyết định số bit.
- **START**: SDA xuống khi SCL HIGH. **STOP**: SDA lên khi SCL HIGH. Chúng là điều kiện điều khiển, không phải byte trong buffer.
- Target ví dụ có địa chỉ **7-bit 0x50**. Byte địa chỉ = địa chỉ dịch trái 1 bit, cộng bit R/W.

| Ý định | Địa chỉ 7-bit | R/W | Byte trên dây |
|---|---|---:|---|
| Master ghi | 0x50 | 0 | 0xA0 |
| Master đọc | 0x50 | 1 | 0xA1 |

- 0xA0 và 0xA1 là hai byte address của **cùng** thiết bị.
- Sau 8 bit, bên phát nhả SDA; bên nhận kéo LOW ở clock thứ 9 để **ACK**, hoặc nhả để **NACK**. Master tạo cả clock thứ 9.

| Giai đoạn | Bên phát byte | Bên ACK, NACK |
|---|---|---|
| Địa chỉ (W và R) | Master | Slave có địa chỉ khớp |
| Dữ liệu master ghi | Master | Slave |
| Dữ liệu master đọc | Slave | Master |

- Đọc nhiều byte: master ACK các byte còn muốn, NACK byte cuối. NACK cuối là kết thúc bình thường.
- ACK địa chỉ chỉ cho biết có thiết bị trả lời, chưa xác nhận ứng dụng slave đã xử lý.

## Thực hành từng bước

### Bước 1 – Tính byte địa chỉ

```bash
a=0x50; printf "ghi: 0x%02X\ndoc: 0x%02X\n" $(( (a << 1) | 0 )) $(( (a << 1) | 1 ))
```

**Kết quả mong đợi:** ghi 0xA0, đọc 0xA1.

### Bước 2 – Địa chỉ trong source

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -nE "define (TARGET|OWN)_ADDRESS_7BIT|TARGET_ADDRESS_7BIT << 1U|OWN_ADDRESS_7BIT << 1U" Master/main.c Slave/main.c
```

## Ví dụ output thật

```text
ghi: 0xA0
doc: 0xA1
```

```text
Master/main.c:14:#define TARGET_ADDRESS_7BIT (0x50U)
Master/main.c:166:                I2C_Send7bitAddress(I2C1, (uint8_t)(TARGET_ADDRESS_7BIT << 1U),
Slave/main.c:12:#define OWN_ADDRESS_7BIT (0x50U)
Slave/main.c:68:    I2c.I2C_OwnAddress1 = (uint16_t)(OWN_ADDRESS_7BIT << 1U); /* 0x50→0xA0. */
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** 0xA0 và 0xA1 là hai thiết bị. → **Thực tế:** cùng thiết bị 0x50, khác bit R/W.
- **Hiểu sai:** NACK byte cuối nghĩa là slave hỏng. → **Thực tế:** đó là cách master kết thúc lần đọc.
- **Hiểu sai:** START, STOP là byte trong buffer. → **Thực tế:** là điều kiện điều khiển trên dây.
- **Hiểu sai:** ACK địa chỉ là slave đã xử lý xong. → **Thực tế:** chỉ là có thiết bị trả lời.

## Tự kiểm tra

1. **Byte address khi master đọc thiết bị 0x50 là gì?** Đáp án: 0xA1.
2. **Ai ACK byte dữ liệu khi master đọc?** Đáp án: master.
3. **STOP được tạo thế nào trên dây?** Đáp án: SDA lên trong lúc SCL HIGH.

## Tóm tắt

- Địa chỉ dịch trái, cộng R/W.
- Bên nhận ACK.
- NACK cuối là bình thường.

## Đọc tiếp

Chương 03 – Theo một lượt ghi rồi đọc

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
