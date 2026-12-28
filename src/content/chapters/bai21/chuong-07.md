---
status: ai-draft
---
# Chương 07 – Hiệu quả thực tế và giới hạn triển khai trên Blue Pill

> Bạn sẽ học: tính thời gian frame 216 µs, giới hạn của STM32F103 và build project CAN FD Software · Cần biết trước: chương 05 và 06 · Đầu vào → Công cụ → Đầu ra: frame 32 byte, project → shell, prepare_vendor.sh, make → 216 µs và 36 firmware

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Để biết CAN FD nhanh hơn bao nhiêu, phải tính đúng frame này, với đúng dữ liệu và timing. Sau đó bạn build project để thấy phần mềm làm được gì trên Blue Pill và chưa làm được gì.

## Khái niệm cần nắm

| Phần | Số bit |
|---|---:|
| SOF tới hết DLC | 22 |
| DATA | 256 |
| CRC field: 4 SBC + 21 CRC + 7 fixed stuff + 1 delimiter | 33 |
| ACK slot, ACK delimiter, EOF | 9 |
| Intermission | 3 |
| **Tổng trước dynamic stuffing** | **323** |

| Thành phần | Cách tính | Thời gian |
|---|---|---:|
| 16 bit trước BRS | 16 × 2 µs | 32,00 µs |
| BRS | 1,625 + 0,125 | 1,75 µs |
| 293 bit data timing | 293 × 0,5 µs | 146,50 µs |
| CRC delimiter | 0,375 + 0,375 | 0,75 µs |
| ACK, EOF, intermission (12 bit) | 12 × 2 µs | 24,00 µs |
| **Tổng chưa dynamic stuffing** | | **205,00 µs** |

- 19 dynamic stuff bit: 1 bit trước BRS (2 µs) và 18 bit ở data timing (18 × 0,5 µs). Thêm 11 µs.
- **T_FD = 216 µs**, tổng 342 bit, trong điều kiện không lỗi, không phát lại, không tranh quyền.
- Bốn Classical frame có 13, 8, 5, 7 stuff bit (theo giáo trình), tổng 954 µs. Tỷ lệ khoảng 4,42. Đây là kết quả của **một bộ dữ liệu**, không phải hệ số cố định.
- Payload nhỏ hoặc BRS tắt không đem lại lợi ích tương tự.
- Không thể nâng một ECU rồi gọi cả mạng là CAN FD: node chỉ biết Classical có thể phát Error Flag.
- Transceiver, chiều dài bus, stub và kết thúc đường dây phải phù hợp data rate.
- **STM32F103 chỉ có bxCAN (Classical CAN), không có FDCAN.** Phần mềm phải tự làm mọi việc: dựng frame, phát bit đúng lúc, lấy mẫu, arbitration, BRS, TDC, stuffing, CRC, ACK, lỗi.
- Ở 2 Mbit/s, một bit 500 ns chỉ bằng 36 chu kỳ CPU 72 MHz, chưa tính độ trễ ngắt và GPIO.
- Project Bài 21 có hai module `CanFdFrame`, `CanFdSoftware` và sáu cặp firmware ECU A/B. Đây là bản nghiên cứu, chưa được chứng minh tương thích CAN FD trên bus thật.

## Thực hành từng bước

### Bước 1 – Kiểm lại phép tính thời gian

```bash
echo $(( 16*2000 + 1750 + 293*500 + 750 + 12*2000 )) ns; echo $(( 1*2000 + 18*500 )) ns; echo $(( 22+256+33+9+3 )) $(( 323 + 19 ))
awk "BEGIN {printf \"%.2f\n\", 954/216}"; awk "BEGIN {printf \"%.0f\n\", 72e6*500e-9}"
```

**Kết quả mong đợi:** 205000 ns, 11000 ns, 323 và 342 bit, tỷ lệ 4,42, 36 chu kỳ.

### Bước 2 – Chép CMSIS và SPL từ Bài 12

```bash
cd ~/Github_Project/learning-stm32/Bai_21_CAN_FD_Software/project
sh prepare_vendor.sh
```

- Script chép CMSIS, SPL và linker.ld từ `Bai_12_UART_Software/project/platform` của cùng repo.
- Nó từ chối ghi đè nếu thư mục ST đã có.
- Làm trên một bản sao của khóa học nếu bạn muốn giữ repo gốc sạch: bản sao phải có cả thư mục Bài 12 ở đúng vị trí tương đối.

**Kết quả mong đợi:** dòng `Đã sao chép nguyên bản ST CMSIS/SPL/linker từ Bài 12.`

### Bước 3 – Build một firmware

```bash
make EXAMPLE=01_basic_tx_rx NODE=ecu_a OPT=-Og all
```

### Bước 4 – Build cả ma trận

```bash
make all-matrix > build-matrix.log 2>&1; echo "exit=$?"
find output -name firmware.elf | wc -l; find output -name firmware.bin | wc -l
grep -iE "warning:|error:" build-matrix.log | wc -l
```

`all-matrix` build 12 firmware ở ba mức -O0, -Og, -Os, với `-Wall -Wextra -Werror`.

**Kết quả mong đợi:** exit=0, 36 ELF và 36 BIN, 0 dòng cảnh báo hay lỗi.

## Cần mạch – tạm bỏ qua

- Nạp hai firmware ECU A và B lên hai Blue Pill với transceiver và đo trên bus.
- Kiểm BRS, CRC delimiter, TDC/SSP, arbitration, jitter do ngắt, ACK, Error Flag, bus-off: cần controller CAN FD tham chiếu và waveform TXD, RXD, CAN_H, CAN_L.
- Giáo trình ghi một lượt kiểm thử ngày 20/11/2026: firmware Bài 19 và Bài 20 chạy trên chip; Bài 21 mới build 36/36 và kiểm codec trên host, **chưa đo trên bus CAN FD**.
- Build thành công hay dừng được bằng GDB không chứng minh tương thích ISO 11898-1.

## Ví dụ output thật

```text
205000 ns
11000 ns
323 342
4.42
36
```

```text
Đã sao chép nguyên bản ST CMSIS/SPL/linker từ Bài 12.
```

```text
arm-none-eabi-size output/01_basic_tx_rx/ecu_a/Og/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   9144	     76	   3700	  12920	   3278	output/01_basic_tx_rx/ecu_a/Og/firmware.elf
```

(trích cuối output `make EXAMPLE=01_basic_tx_rx NODE=ecu_a OPT=-Og all`)

```text
exit=0
36
36
0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CAN FD luôn nhanh gấp bốn. → **Thực tế:** 4,42 chỉ đúng cho bộ dữ liệu và timing này.
- **Hiểu sai:** Lấy 323 bit chia 2 Mbit/s là ra thời gian. → **Thực tế:** đầu và cuối frame chạy nominal, còn hai bit chuyển pha.
- **Hiểu sai:** Đổi firmware một ECU là mạng thành CAN FD. → **Thực tế:** node Classical có thể phá frame FD bằng Error Flag.
- **Hiểu sai:** STM32F103 có CAN FD phần cứng. → **Thực tế:** chỉ có bxCAN Classical.
- **Hiểu sai:** Build 36/36 là chứng minh chạy đúng trên bus. → **Thực tế:** build chỉ kiểm biên dịch; bus thật cần đo.
- **Hiểu sai:** 36 chu kỳ CPU mỗi bit là dư dả. → **Thực tế:** còn độ trễ ngắt, lưu thanh ghi và GPIO.

## Tự kiểm tra

1. **Frame ví dụ dài bao lâu trong điều kiện lý tưởng?** Đáp án: 216 µs = 205 + 11.
2. **19 stuff bit thêm bao nhiêu thời gian?** Đáp án: 11 µs: 1 bit nominal và 18 bit data.
3. **Tỷ lệ so với bốn Classical frame là bao nhiêu?** Đáp án: khoảng 4,42 cho bộ dữ liệu này.
4. **STM32F103 có controller nào?** Đáp án: bxCAN, chỉ Classical CAN.
5. **make all-matrix tạo bao nhiêu firmware?** Đáp án: 36, gồm 12 firmware ở ba mức tối ưu.
6. **prepare_vendor.sh lấy CMSIS và SPL từ đâu?** Đáp án: từ project Bài 12 trong cùng repo.

## Tóm tắt

- 323 bit + 19 stuff bit = 342 bit, 216 µs.
- Lợi ích phụ thuộc payload và BRS.
- Blue Pill không có FDCAN; phần mềm phải làm hết.
- Build 36/36 trên máy; bus thật chưa đo.

## Đọc tiếp

Bài 22: FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
