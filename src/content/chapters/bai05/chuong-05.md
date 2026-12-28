---
status: ai-draft
---
# Chương 05 – Đọc SCB và các phép toán trong source

> Bạn sẽ học: bốn thanh ghi SCB, con trỏ thanh ghi, bật tắt bit và xóa cờ W1C · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: main.c → đọc source, tính mask → giá trị mask đúng

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn sẽ đọc CFSR, HFSR, SHCSR và ICSR trong GDB. Bạn cần biết bit nào mang ý nghĩa gì, và source dùng phép toán nào để đọc, ghi chúng.

## Khái niệm cần nắm

| Thanh ghi | Địa chỉ | Trường cần đọc |
|---|---|---|
| ICSR | 0xE000ED04 | VECTACTIVE bit 8:0, exception đang active |
| SHCSR | 0xE000ED24 | USGFAULTENA bit 18 |
| CFSR | 0xE000ED28 | UNDEFINSTR bit 16; MSTKERR bit 4, STKERR bit 12 |
| HFSR | 0xE000ED2C | FORCED bit 30 |

- CFSR gồm ba phần: MMFSR bit 7:0, BFSR bit 15:8, UFSR bit 31:16. UNDEFINSTR là bit 0 của UFSR, tức bit 16 của CFSR.
- `ICSR & 0x1FF` giữ chín bit VECTACTIVE. HardFault là số 3, UsageFault là số 6.
- `static volatile uint32_t *const ScbCfsr = (volatile uint32_t *)0xE000ED28UL;`
    - `uint32_t`: mỗi lần truy cập 32 bit.
    - `*`: ScbCfsr là con trỏ; `*ScbCfsr` là giá trị tại địa chỉ đó.
    - `const` sau `*`: con trỏ không đổi địa chỉ.
    - `volatile`: mỗi lần đọc, ghi trong source phải thật sự xảy ra.
- **Bật bit**: `x | mask`. **Tắt bit**: `x & ~mask`. Hai phép này giữ nguyên các bit khác.
- **W1C** (write 1 to clear): ghi 1 vào cờ để xóa nó. Fault_Test ghi thẳng mask vào CFSR và HFSR, không đọc–OR–ghi, để không xóa nhầm cờ khác.

| Thanh ghi phụ | Địa chỉ | Ghi chú |
|---|---|---|
| CCR | 0xE000ED14 | Bài không đổi |
| DFSR | 0xE000ED30 | Trạng thái debug |
| MMFAR | 0xE000ED34 | Có nghĩa khi CFSR bit 7 = 1 |
| BFAR | 0xE000ED38 | Có nghĩa khi CFSR bit 15 = 1 |
| AFSR | 0xE000ED3C | Tùy chip |

MMFAR hoặc BFAR bằng 0 khi Valid = 0 không có nghĩa lỗi tại địa chỉ 0.

## Thực hành từng bước

### Bước 1 – Tính các mask

```bash
printf "0x%08X 0x%08X 0x%08X 0x%03X\n" $((1<<16)) $((1<<18)) $((1<<30)) $(( (1<<4) | (1<<12) ))
```

**Kết quả mong đợi:** UNDEFINSTR 0x00010000, USGFAULTENA 0x00040000, FORCED 0x40000000, mask lỗi stacking 0x1010.

### Bước 2 – Tìm các phép toán trong source

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
grep -n "UsageFaultEnable\|ScbCfsr = \|ScbHfsr = " src/main.c
```

Tìm chỗ OR để bật, chỗ AND với `~` để tắt, và hai dòng ghi W1C trong Fault_Test.

## Ví dụ output thật

```text
0x00010000 0x00040000 0x40000000 0x1010
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** UNDEFINSTR là bit 0 của CFSR. → **Thực tế:** là bit 0 của UFSR, tức bit 16 của CFSR.
- **Hiểu sai:** Toàn bộ ICSR là số exception. → **Thực tế:** chỉ chín bit thấp VECTACTIVE.
- **Hiểu sai:** Xóa cờ W1C bằng cách ghi 0. → **Thực tế:** ghi 1 vào đúng cờ cần xóa.
- **Hiểu sai:** Đọc–OR–ghi là cách an toàn để xóa cờ. → **Thực tế:** nó ghi 1 vào mọi cờ đang bật và xóa hết.
- **Hiểu sai:** MMFAR = 0 nghĩa là lỗi ở địa chỉ 0. → **Thực tế:** chỉ có nghĩa khi MMARVALID = 1.

## Tự kiểm tra

1. **1UL << 18 bằng bao nhiêu?** Đáp án: 0x00040000, mask USGFAULTENA.
2. **Tắt bit 18 của SHCSR bằng phép nào?** Đáp án: AND với ~UsageFaultEnable.
3. **W1C nghĩa là gì?** Đáp án: ghi 1 vào cờ để xóa nó.
4. **Mask 0x1010 lọc những bit nào?** Đáp án: MSTKERR bit 4 và STKERR bit 12.
5. **Fault.Cfsr có phải thanh ghi CFSR không?** Đáp án: Không; đó là bản sao trong SRAM.

## Tóm tắt

- Bốn thanh ghi chính: ICSR, SHCSR, CFSR, HFSR.
- OR bật bit, AND ~ tắt bit.
- CFSR và HFSR xóa cờ bằng W1C.
- Chỉ tin MMFAR, BFAR khi cờ Valid bằng 1.

## Đọc tiếp

Chương 06: build thủ công và đọc ELF.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
