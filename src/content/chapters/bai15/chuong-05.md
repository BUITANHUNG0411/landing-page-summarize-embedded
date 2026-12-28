---
status: ai-draft
---
# Chương 05 – Đọc các cờ ngoại vi trước khi theo source

> Bạn sẽ học: ý nghĩa SB, ADDR, TXE, BTF, RXNE, STOPF, AF, BUSY, TRA, và vì sao không dùng I2C_CheckEvent ở mọi chỗ · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: Master/main.c, SPL → grep → nhóm cờ lỗi, nơi đọc SR2

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

CPU không thấy "giao dịch xong"; nó đọc từng cờ. Một số lần đọc còn làm thay đổi phần cứng.

## Khái niệm cần nắm

| Cờ | Ý nghĩa |
|---|---|
| SR2.BUSY | Bus đang bận; chưa chắc CPU này là master |
| SR1.SB | START đã tạo; tiếp theo nạp địa chỉ vào DR |
| SR1.ADDR | Địa chỉ đã xử lý; đọc SR1 rồi SR2 để xóa |
| SR1.TXE | DR phát có chỗ; chưa phải byte đã xong |
| SR1.BTF | TX: byte xong và DR trống. RX: DR và thanh ghi dịch đang chứa hai byte |
| SR1.RXNE | Có byte trong DR |
| SR1.STOPF | Slave thấy STOP; xóa bằng đọc SR1 rồi ghi CR1 |
| SR1.AF | Không được ACK; diễn giải theo vai trò, giai đoạn |
| SR2.TRA | Ở slave: đang phát hay nhận |

- **DR** là thanh ghi CPU đọc, ghi. **Thanh ghi dịch** là phần đang dịch bit trên dây. Vì có cả hai nên có lúc hai byte nhận chờ CPU.
- `I2C_CheckEvent()` đọc cả SR1 và SR2, có thể xóa ADDR trước khi CPU chuẩn bị ACK, POS. Source chờ bằng SR1 và đọc SR2 đúng bước.
- Đọc thanh ghi bằng debugger cũng có tác dụng phụ.

## Thực hành từng bước

### Bước 1 – Nhóm cờ lỗi

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -n "define I2C_ERROR_FLAGS" Master/main.c
```

**Kết quả mong đợi:** ARLO, BERR, OVR, AF.

### Bước 2 – I2C_CheckEvent đọc SR1 và SR2

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -n -A12 "^ErrorStatus I2C_CheckEvent" platform/SPL/src/stm32f10x_i2c.c | grep -E "SR1|SR2"
```

## Ví dụ output thật

```text
17:#define I2C_ERROR_FLAGS (I2C_SR1_ARLO | I2C_SR1_BERR | I2C_SR1_OVR | I2C_SR1_AF)
```

```text
1040-  flag1 = I2Cx->SR1;
1041-  flag2 = I2Cx->SR2;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** TXE là byte đã gửi xong. → **Thực tế:** chỉ là DR có chỗ; BTF mới là byte hoàn tất.
- **Hiểu sai:** Dùng I2C_CheckEvent ở mọi điểm chờ là an toàn. → **Thực tế:** nó có thể xóa ADDR quá sớm.
- **Hiểu sai:** BUSY = 1 là CPU này đang làm master. → **Thực tế:** chỉ là bus bận.

## Tự kiểm tra

1. **Xóa ADDR bằng cách nào?** Đáp án: đọc SR1 rồi đọc SR2.
2. **BTF trong chiều nhận báo gì?** Đáp án: DR và thanh ghi dịch đang chứa hai byte chờ CPU.
3. **Slave xóa STOPF thế nào?** Đáp án: đọc SR1 rồi ghi CR1.

## Tóm tắt

- Mỗi cờ một ý nghĩa.
- Đọc thanh ghi có tác dụng phụ.
- Chờ bằng SR1, đọc SR2 đúng bước.

## Đọc tiếp

Chương 06 – Master: START, gửi địa chỉ và ghi dữ liệu

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
