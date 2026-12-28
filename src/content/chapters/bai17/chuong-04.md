---
status: ai-draft
---
# Chương 04 – Từ ID sáu bit đến PID tám bit: bảo vệ điều gì?

> Bạn sẽ học: tính PID 0x92 từ ID 0x12 bằng công thức parity · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: ID 0x12 → shell arithmetic → P0, P1 và PID

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bên nhận phải biết PID có bị sai bit trên đường truyền không. Hai bit parity giúp phát hiện điều đó.

## Khái niệm cần nắm

- ID LIN chỉ có **sáu bit** (ID0 đến ID5). Hai bit cao của PID là P0 và P1.

```text
P0 = ID0 XOR ID1 XOR ID2 XOR ID4
P1 = NOT(ID1 XOR ID3 XOR ID4 XOR ID5)
```

- `0x12 = 0b010010`: ID0 đến ID5 là `0,1,0,0,1,0`.

```text
P0 = 0 XOR 1 XOR 0 XOR 1      = 0
P1 = NOT(1 XOR 0 XOR 1 XOR 0) = 1

PID = [P1 P0 ID5 ID4 ID3 ID2 ID1 ID0]
    =  1  0   0   1   0   0   1   0
    = 0b10010010 = 0x92
```

- Parity chỉ bảo vệ ID. Nó không phát hiện mọi lỗi nhiều bit và không kiểm DATA.
- PID đúng parity không có nghĩa ID được phép dùng. ID 60, 61 dùng cho chẩn đoán; 62, 63 được dành riêng.
- `LinFrame_CreatePid(0x12, &Pid)` trả Pid = 0x92. `LinFrame_ValidatePid(Pid)` tính lại để kiểm.
- ID 64 (quá sáu bit) trả `LIN_FRAME_INVALID_IDENTIFIER` và không ghi đè PID.

## Thực hành từng bước

### Bước 1 – Tính PID trong shell

```bash
ID=0x12
b() { echo $(( (ID >> $1) & 1 )); }
P0=$(( $(b 0) ^ $(b 1) ^ $(b 2) ^ $(b 4) ))
P1=$(( 1 - ( $(b 1) ^ $(b 3) ^ $(b 4) ^ $(b 5) ) ))
printf "P0=%d P1=%d PID=0x%02X\n" $P0 $P1 $(( (P1 << 7) | (P0 << 6) | ID ))
```

- `b n` lấy bit thứ n của ID.
- `^` là XOR. `1 - x` là NOT của một bit.

**Kết quả mong đợi:** P0 = 0, P1 = 1, PID = 0x92.

### Bước 2 – Đọc hàm trong source

```bash
cd ~/Github_Project/learning-stm32/Bai_17_LIN_Ly_Thuyet/project
grep -n "LinFrame_CreatePid\|LinFrame_ValidatePid" LinFrame/LinFrame.h
```

## Ví dụ output thật

```text
P0=0 P1=1 PID=0x92
```

```text
76:LinFrame_StatusType LinFrame_CreatePid(uint8_t Identifier, uint8_t *Pid);
84:LinFrame_StatusType LinFrame_ValidatePid(uint8_t Pid);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** ID LIN có tám bit. → **Thực tế:** ID có sáu bit; hai bit còn lại là parity.
- **Hiểu sai:** Parity PID bảo vệ cả DATA. → **Thực tế:** chỉ bảo vệ ID; DATA cần checksum.
- **Hiểu sai:** PID đúng parity là ID hợp lệ để dùng. → **Thực tế:** ID 62, 63 vẫn được dành riêng.
- **Hiểu sai:** Parity bắt được mọi lỗi. → **Thực tế:** không phát hiện được mọi dạng lỗi nhiều bit.
- **Hiểu sai:** ID 64 sẽ bị cắt thành ID 0. → **Thực tế:** API trả INVALID_IDENTIFIER, không ghi đè output.

## Tự kiểm tra

1. **ID 0x12 cho P0 và P1 bằng bao nhiêu?** Đáp án: P0 = 0, P1 = 1.
2. **PID của ID 0x12 là gì?** Đáp án: 0x92.
3. **Hàm nào kiểm parity khi nhận?** Đáp án: LinFrame_ValidatePid.
4. **ID 60 và 61 dùng cho việc gì?** Đáp án: chẩn đoán.
5. **Truyền ID 64 vào CreatePid thì sao?** Đáp án: trả LIN_FRAME_INVALID_IDENTIFIER, PID output không đổi.

## Tóm tắt

- ID sáu bit, PID tám bit.
- P0, P1 tính bằng XOR.
- 0x12 thành 0x92.
- Parity chỉ bảo vệ ID.

## Đọc tiếp

Chương 05: ai tạo response và ba byte DATA.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
