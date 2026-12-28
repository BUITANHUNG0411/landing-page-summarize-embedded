---
status: ai-draft
---
# Chương 08 – Slave: theo cờ ngay trong vòng `while (1)`

> Bạn sẽ học: thứ tự xử lý cờ của slave, cách dùng TRA, buffer Working và công bố frame tại STOP · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: Slave/main.c → grep, nm → state, mã kết quả, biến RAM

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Slave polling phải phân biệt phiên cũ và phiên mới trong cùng một lần đọc cờ.

## Khái niệm cần nắm

- Slave polling trong main, state IDLE, RX, TX, WAIT_STOP, FAULT. Không có giao dịch thì chờ tiếp; idle không phải timeout.
- Mỗi vòng lấy một snapshot SR1. Thứ tự: **lỗi nghiêm trọng → AF → dữ liệu nhận cuối → STOP cũ → ADDR mới → TX**. Lỗi nghiêm trọng: tắt ngoại vi, FAULT, dừng.
- ADDR: đọc SR1 rồi SR2 vừa xóa ADDR vừa lấy TRA. TRA = 1: slave phát; TRA = 0: slave nhận. Bit R/W của master quyết định.
- RX: RXNE = 1 có một byte, BTF = 1 có hai byte. Mỗi byte vào `Working` nếu còn chỗ; vượt 8 byte thì Rejected, OVERFLOW, tắt ACK.
- Chỉ khi STOPF, frame không overflow và có dữ liệu, Working mới copy sang LastRxBuffer.
- Byte vượt đầu tiên có thể đã được phần cứng ACK: ACK không chứng minh buffer còn chỗ.
- TX: ADDR hướng đọc thì nạp 3C; TXE cho nạp byte tiếp. Hết 8 byte thì nạp FF. TxLoadedCount đếm lần ghi DR, không phải byte master nhận.
- AF trong TX là master NACK bình thường → WAIT_STOP. AF ở state khác là lỗi. ADDR mới khi phiên cũ chưa xong: UNEXPECTED_RESTART, FAULT.

## Thực hành từng bước

### Bước 1 – State và mã kết quả của Slave

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
sed -n 15,33p Slave/main.c | grep -E "I2C_SLAVE_"
```

### Bước 2 – Biến RAM của Slave

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
make EXAMPLE=Slave >/dev/null 2>&1; arm-none-eabi-nm -n -S output/Slave/Og/firmware.elf | grep -E " [bB] [A-Z]"
```

**Kết quả mong đợi:** Working và LastRxBuffer đều 8 byte.

## Ví dụ output thật

```text
    I2C_SLAVE_IDLE = 0,
    I2C_SLAVE_RX,
    I2C_SLAVE_TX,
    I2C_SLAVE_WAIT_STOP,
    I2C_SLAVE_FAULT
    I2C_SLAVE_OK = 0,
    I2C_SLAVE_OVERFLOW,
    I2C_SLAVE_BUS_ERROR,
    I2C_SLAVE_OVERRUN,
    I2C_SLAVE_UNEXPECTED_NACK,
    I2C_SLAVE_UNEXPECTED_RESTART
```

```text
20000000 00000001 b Rejected
20000002 00000002 b TxIndex
20000004 00000002 b RxCount
20000008 00000008 b Working
20000010 00000004 B ErrorCount
20000014 00000004 B TxLoadedCount
20000018 00000004 B BytesReceived
2000001c 00000004 B TxEndCount
20000020 00000004 B RxFrameCount
20000024 00000002 B LastLength
20000028 00000008 B LastRxBuffer
20000030 00000001 B LastResult
20000031 00000001 B State
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Slave tự chọn hướng bằng cấu hình. → **Thực tế:** bit R/W của master quyết định, đọc qua TRA.
- **Hiểu sai:** Byte nhận là frame đã công bố. → **Thực tế:** chỉ khi STOP và frame hợp lệ.
- **Hiểu sai:** ACK trên dây chứng minh buffer còn chỗ. → **Thực tế:** byte vượt đầu tiên có thể đã được ACK.
- **Hiểu sai:** AF ở TX là lỗi. → **Thực tế:** đó là master NACK kết thúc bình thường.

## Tự kiểm tra

1. **TRA = 1 nghĩa là gì?** Đáp án: slave đang phát (master đọc).
2. **Khi nào Working được copy sang LastRxBuffer?** Đáp án: khi thấy STOPF, frame không overflow và có dữ liệu.
3. **Hết 8 byte payload mà TXE vẫn yêu cầu thì slave nạp gì?** Đáp án: byte FF.

## Tóm tắt

- Một snapshot, thứ tự cố định.
- TRA chọn hướng.
- Công bố frame tại STOP.

## Đọc tiếp

Chương 09 – Hiểu đúng kết quả và phần dữ liệu hợp lệ

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
