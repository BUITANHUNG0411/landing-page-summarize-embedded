---
status: ai-draft
---
# Chương 08 – Đọc source: từ dữ liệu ứng dụng đến kết quả GDB

> Bạn sẽ học: cấu trúc project, tám bước của main, build ba mức tối ưu và các biến cần đọc bằng GDB · Cần biết trước: chương 04–07 · Đầu vào → Công cụ → Đầu ra: LinFrame, LinSignal, main.c → make → ELF O0, Og, Os

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn nối lý thuyết với code thật: mỗi con số đã tính ở các chương trước có một hàm và một biến tương ứng.

## Khái niệm cần nắm

- **LinSignal** hiểu định dạng DATA. **LinFrame** hiểu PID và checksum. **main.c** chọn ID, dữ liệu mẫu và thứ tự gọi API.

| Bước | API | Cần thấy |
|---|---|---|
| 1 | LinSignal_Pack | DATA 88 FF 53 |
| 2 | LinFrame_CreatePid | PID 0x92 |
| 3 | LinFrame_ValidatePid | parity đúng |
| 4 | LinFrame_CalculateChecksum hai lần | classic 0x24, enhanced 0x91 |
| 5 | LinFrame_ValidateChecksum hai lần | 0x91 nhận, 0x90 từ chối |
| 6 | LinSignal_Unpack | −120, 3, 5 |
| 7 | Chép PayloadSnapshot bằng while | ExampleCompleted = 1 |
| 8 | while (1) cuối main | giữ để quan sát |

- Mỗi bước chỉ chạy khi bước trước thành công. Các biến `Last...Status` khởi tạo bằng `INVALID_ARGUMENT` để biết bước nào chưa chạy.
- `LastCorruptedStatus` **phải bằng** `LIN_FRAME_CHECKSUM_MISMATCH`: chương trình cố ý thử 0x90.

| Điều kiện | Status |
|---|---|
| ID vượt sáu bit | LIN_FRAME_INVALID_IDENTIFIER |
| PID parity sai | LIN_FRAME_INVALID_PID |
| ID 62, 63 khi tính checksum | LIN_FRAME_RESERVED_IDENTIFIER |
| Buffer nhỏ hơn 3 byte | LIN_SIGNAL_BUFFER_TOO_SMALL |
| Status hoặc Counter lớn hơn 15 | LIN_SIGNAL_OUT_OF_RANGE |
| Nhận 0x90 với DATA 88 FF 53 | LIN_FRAME_CHECKSUM_MISMATCH |

- **Capacity** (Pack) là chỗ ghi được; **Length** (Unpack, checksum) là số byte thật của frame.

## Thực hành từng bước

### Bước 1 – Build ba mức tối ưu

```bash
cd ~/Github_Project/learning-stm32/Bai_17_LIN_Ly_Thuyet/project
make matrix
```

**Kết quả mong đợi:** ba thư mục `output/O0`, `output/Og`, `output/Os`, mỗi thư mục có firmware.elf và firmware.bin.

### Bước 2 – Tạo listing và bảng symbol

```bash
make OPT=-Og inspect
grep -E " (ProtectedIdentifier|PayloadSnapshot|ClassicChecksum|EnhancedChecksum|ExampleCompleted|main|LinFrame_[A-Za-z]+|LinSignal_[A-Za-z]+)$" output/Og/firmware.symbols
```

**Kết quả mong đợi:** có firmware.lst và firmware.symbols; các biến kết quả nằm trong SRAM (0x2000xxxx), các hàm trong Flash (0x0800xxxx).

## Cần mạch – tạm bỏ qua

Nạp `output/Og/firmware.elf` lên board, dừng ở vòng `while (1)` cuối main, rồi đọc:

```text
p/x ProtectedIdentifier
p/x PayloadSnapshot
p/x ClassicChecksum
p/x EnhancedChecksum
p LastPidCheckStatus
p LastVerifyStatus
p LastCorruptedStatus
p ReceivedTemperatureRaw
p ReceivedStatus
p ReceivedCounter
p ExampleCompleted
x/3xb &PayloadSnapshot
```

Kết quả mong đợi (theo công thức và source, chưa chạy trên board):

| Biến | Kết quả mong đợi |
|---|---|
| ProtectedIdentifier | 0x92 |
| PayloadSnapshot | {0x88, 0xff, 0x53} |
| ClassicChecksum | 0x24 |
| EnhancedChecksum | 0x91 |
| LastPidCheckStatus | LIN_FRAME_OK |
| LastVerifyStatus | LIN_FRAME_OK |
| LastCorruptedStatus | LIN_FRAME_CHECKSUM_MISMATCH |
| ReceivedTemperatureRaw | -120 |
| ReceivedStatus | 3 |
| ReceivedCounter | 5 |
| ExampleCompleted | 1 |

Chỉ coi là xong khi ExampleCompleted = 1. Trong `x/3xb`: x là xem bộ nhớ, 3 là số đơn vị, x là hex, b là một byte.

## Ví dụ output thật

```text
arm-none-eabi-size output/O0/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   1944	      8	     16	   1968	    7b0	output/O0/firmware.elf
```

```text
arm-none-eabi-size output/Og/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   1452	      8	     12	   1472	    5c0	output/Og/firmware.elf
```

```text
arm-none-eabi-size output/Os/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   1312	      8	     12	   1332	    534	output/Os/firmware.elf
```

(ba đoạn trích từ output `make matrix`)

```text
08000154 T main
080002e4 T LinFrame_CreatePid
08000324 T LinFrame_ValidatePid
0800034e T LinFrame_CalculateChecksum
080003ce T LinFrame_ValidateChecksum
080003fc T LinSignal_Pack
0800043e T LinSignal_Unpack
20000008 B ExampleCompleted
2000000e B EnhancedChecksum
2000000f B ClassicChecksum
20000010 B PayloadSnapshot
20000013 B ProtectedIdentifier
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** LastCorruptedStatus = MISMATCH là lỗi. → **Thực tế:** đó là kết quả đúng của phép thử 0x90 cố ý.
- **Hiểu sai:** Status INVALID_ARGUMENT nghĩa là đã truyền NULL. → **Thực tế:** có thể bước đó chưa chạy.
- **Hiểu sai:** Checksum 0x00 báo lỗi. → **Thực tế:** lỗi báo bằng status, không bằng giá trị checksum.
- **Hiểu sai:** Build được ba mức tối ưu là đã chạy đúng trên board. → **Thực tế:** bảng GDB chỉ là kết quả mong đợi.
- **Hiểu sai:** Capacity và Length là một. → **Thực tế:** Capacity là chỗ ghi được, Length là số byte thật.
- **Hiểu sai:** Status trong bài này gồm cả lỗi bus. → **Thực tế:** chỉ là lỗi thuật toán trong RAM.

## Tự kiểm tra

1. **Bước nào tạo DATA 88 FF 53?** Đáp án: LinSignal_Pack, bước 1.
2. **LastCorruptedStatus phải bằng gì khi chạy đúng?** Đáp án: LIN_FRAME_CHECKSUM_MISMATCH.
3. **make matrix tạo những bản nào?** Đáp án: O0, Og và Os trong thư mục output.
4. **Biến nào cho biết toàn bộ luồng đã xong?** Đáp án: ExampleCompleted, phải bằng 1.
5. **Status/Counter lớn hơn 15 trả gì?** Đáp án: LIN_SIGNAL_OUT_OF_RANGE.
6. **Bản Og có text bao nhiêu byte?** Đáp án: bằng 1452 byte trong lần build này.

## Tóm tắt

- LinSignal lo DATA, LinFrame lo PID và checksum.
- Tám bước, mỗi bước chờ bước trước thành công.
- make matrix build O0, Og, Os.
- Kết quả GDB cần board; ở đây chỉ là mong đợi.

## Đọc tiếp

Bài 18: Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
