---
status: ai-draft
---
# Chương 06 – Master: START, gửi địa chỉ và ghi dữ liệu

> Bạn sẽ học: vòng Direction, chờ có giới hạn sau START, gửi địa chỉ và ghi từng byte đến BTF · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: Master/main.c → grep, sed → vị trí START, Send7bitAddress, BTF

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần ghi cho thấy mẫu chung của mọi điểm chờ trong master: lỗi trước, event sau, giới hạn số lượt.

## Khái niệm cần nắm

- Trong main, vòng `Direction` chạy hai lượt: 0 ghi, 1 đọc. Chung các bước bus rảnh → START → address. `I2C1_Init()` chỉ gọi một lần.
- Trước START, chờ BUSY và STOP cũ nhả trong `I2C_WAIT_LIMIT` lượt; không đạt thì BUS_BUSY, chưa phát START.
- Sau `I2C_GenerateSTART`, vòng `do` đọc SR1 đến khi có lỗi (`I2C_ERROR_FLAGS`) hoặc SB, hoặc hết lượt. Lỗi được ưu tiên trước event. Hết lượt mà chưa có SB: TIMEOUT. `break` thoát block giao dịch, không retry.
- `I2C_Send7bitAddress` nhận địa chỉ đã dịch, đặt R/W theo Direction: 0xA0 hoặc 0xA1.
- Nhánh ghi: xóa ADDR bằng SR1 → SR2, chờ TXE trước mỗi byte, `I2C_SendData`, chờ BTF.
- `LastTransferred` chỉ tăng sau BTF. Byte nạp mà bị NACK hoặc timeout trước BTF thì không được đếm.
- Sau byte cuối: yêu cầu STOP, chờ STOP tự xóa và BUSY nhả. TXE, BTF, GenerateSTOP là ba mức khác nhau.

## Thực hành từng bước

### Bước 1 – Các mốc của giao dịch trong main

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -nE "LastStage = I2C_STAGE_|I2C_GenerateSTART\(I2C1, ENABLE\)|I2C_Send7bitAddress|I2C_SendData\(I2C1|\+\+LastTransferred; /\*" Master/main.c | head -12
```

### Bước 2 – Giới hạn chờ

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -n "define I2C_WAIT_LIMIT" Master/main.c
```

**Kết quả mong đợi:** 100000 lượt, không phải millisecond.

## Ví dụ output thật

```text
47:volatile I2cApp_StageType LastStage = I2C_STAGE_IDLE;
115:            LastStage = I2C_STAGE_BUS;
145:                LastStage = I2C_STAGE_START;
146:                I2C_GenerateSTART(I2C1, ENABLE);
165:                LastStage = I2C_STAGE_ADDRESS;
166:                I2C_Send7bitAddress(I2C1, (uint8_t)(TARGET_ADDRESS_7BIT << 1U),
185:                LastStage = I2C_STAGE_DATA;
213:                        I2C_SendData(I2C1, Tx[Index]);
231:                        ++LastTransferred; /* Byte đã qua BTF, không chỉ mới nạp DR. */
556:                            LastStage = I2C_STAGE_STOP;
613:                LastStage = I2C_STAGE_VERIFY;
```

```text
15:#define I2C_WAIT_LIMIT (100000U)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nạp DR là byte đã ghi xong. → **Thực tế:** LastTransferred chỉ tăng sau BTF.
- **Hiểu sai:** `break` sau điểm chờ là thử lại. → **Thực tế:** nó thoát block để tới phần kết thúc, không retry.
- **Hiểu sai:** Gọi I2C_GenerateSTOP là STOP đã xong. → **Thực tế:** còn chờ STOP tự xóa và BUSY nhả.

## Tự kiểm tra

1. **Sau START, master chờ cờ nào?** Đáp án: SB (hoặc một cờ lỗi trong I2C_ERROR_FLAGS).
2. **LastTransferred tăng khi nào trong nhánh ghi?** Đáp án: sau khi byte đạt BTF.
3. **Bus chưa rảnh trước START thì kết quả là gì?** Đáp án: BUS_BUSY, chưa phát START.

## Tóm tắt

- Lỗi trước, event sau.
- Mọi điểm chờ có giới hạn.
- Đếm byte sau BTF.

## Đọc tiếp

Chương 07 – Master nhận: một byte trước, hai và nhiều byte sau

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
