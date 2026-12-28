---
status: ai-draft
---
# Chương 04 – Đi hết một ví dụ: vì sao master phát 0x96 nhưng nhận 0x3C?

> Bạn sẽ học: theo từng chu kỳ SCK khi hai thanh ghi dịch trao đổi 0x96 và 0x3C · Cần biết trước: Chương 02, Chương 03 · Đầu vào → Công cụ → Đầu ra: MOSI 0x96, MISO 0x3C → shell → bảng 8 chu kỳ

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Dữ liệu hai hướng độc lập dù cùng clock. Theo hết 8 chu kỳ giúp thấy TX và RX không phải một biến.

## Khái niệm cần nắm

- Mode 0, MSB-first. CS bắt đầu HIGH, SCK nghỉ LOW. Khi chọn slave, master đưa bit MOSI đầu lên trước cạnh lên đầu.
- Mỗi chu kỳ: Position = 7 − Index; nếu bit MISO = 1 thì `Data | (1 << Position)`.
- Chu kỳ 3: Position = 5, MISO = 1, nhưng MOSI = 0. TX và RX khác nhau.
- Nối MOSI sang MISO thì nhận lại byte phát (loopback): chỉ là một cách nối, không phải quy luật SPI.
- CPHA = 1: bit đầu chuyển ở leading, đọc ở trailing. Đổi CPOL chỉ đảo mức nghỉ; code dùng `Idle ^ 1U` thay vì bốn hàm riêng.
- **Software**: main khai báo SpiSoftware_ConfigType (Role, Direction, Mode, BitOrder, timing). Init copy cấu hình. Master tạo SCK và CS; slave polling NSS, SCK. Không gọi từ main và ISR cùng lúc.
- **Hardware**: Master/main.c có SPI1_Init và SPI1_Wait; main gọi thẳng SPI_I2S_SendData, SPI_I2S_ReceiveData. Hai hàm static chỉ chia luồng trong file.
- Mang sang dự án khác: software cần thư mục SpiSoftware cùng CMSIS, SPL; hardware tham khảo SPI1_Init. Cả hai dành riêng PA4..PA7.
- TXE = 1, RXNE = 0: chưa đọc được phản hồi. RXNE có nhưng BSY = 1: chưa khẳng định clock đã kết thúc.

## Thực hành từng bước

### Bước 1 – Mô phỏng 8 chu kỳ trao đổi

```bash
tx=0x96; rx=0x3C; d=0; for i in 0 1 2 3 4 5 6 7; do p=$(( 7 - i )); mo=$(( (tx >> p) & 1 )); mi=$(( (rx >> p) & 1 )); d=$(( d | (mi << p) )); printf "chu ky %d bit %d MOSI=%d MISO=%d Receive=0x%02X\n" $(( i + 1 )) $p $mo $mi $d; done
```

**Kết quả mong đợi:** Receive lên 0x20 ở chu kỳ 3, 0x30, 0x38, 0x3C ở chu kỳ 6 rồi giữ 0x3C.

### Bước 2 – Dòng ghép bit trong TransferByte

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
grep -n "Data | (uint8_t)(ReadPin(RxPin) << Position)" SpiSoftware/SpiSoftware.c
```

**Kết quả mong đợi:** hai dòng: một cho CPHA = 0, một cho CPHA = 1.

## Ví dụ output thật

```text
chu ky 1 bit 7 MOSI=1 MISO=0 Receive=0x00
chu ky 2 bit 6 MOSI=0 MISO=0 Receive=0x00
chu ky 3 bit 5 MOSI=0 MISO=1 Receive=0x20
chu ky 4 bit 4 MOSI=1 MISO=1 Receive=0x30
chu ky 5 bit 3 MOSI=0 MISO=1 Receive=0x38
chu ky 6 bit 2 MOSI=1 MISO=1 Receive=0x3C
chu ky 7 bit 1 MOSI=1 MISO=0 Receive=0x3C
chu ky 8 bit 0 MOSI=0 MISO=0 Receive=0x3C
```

```text
284:            Data = (uint8_t)(Data | (uint8_t)(ReadPin(RxPin) << Position));
301:            Data = (uint8_t)(Data | (uint8_t)(ReadPin(RxPin) << Position));
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Master phát 0x96 thì nhận lại 0x96. → **Thực tế:** chỉ khi nối loopback; slave tự chọn byte trên MISO.
- **Hiểu sai:** TX và RX dùng chung một biến. → **Thực tế:** chu kỳ 3 có MOSI = 0 nhưng MISO = 1.
- **Hiểu sai:** Cần bốn hàm cho bốn mode. → **Thực tế:** dùng leading, trailing và `Idle ^ 1U`.

## Tự kiểm tra

1. **Sau chu kỳ 4, Receive bằng bao nhiêu?** Đáp án: Receive = 0x30.
2. **TXE = 1 và RXNE = 0 thì đọc phản hồi được chưa?** Đáp án: Chưa; TXE chỉ báo đường phát nhận được byte mới.
3. **Muốn dùng lại SPI software ở dự án khác cần mang gì?** Đáp án: thư mục SpiSoftware (.c, .h, SpiTypes.h) cùng CMSIS, SPL.

## Tóm tắt

- Hai thanh ghi dịch, hai dữ liệu độc lập.
- Ghép bit theo Position.
- Software dùng ConfigType, hardware gọi SPL trực tiếp.

## Đọc tiếp

Chương 05 – Hai example hardware: Master phát, Slave nhận

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
