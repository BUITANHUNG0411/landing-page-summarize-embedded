---
status: ai-draft
---
# Chương 03 – Bộ nhớ và lời gọi hàm

> Bạn sẽ học: biến nằm ở Flash hay SRAM, vai trò của SP, LR, PC, r0 · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: firmware.elf → objdump -h, nm → bản đồ biến và stack

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Để hiểu lời gọi hàm, bạn cần biết dữ liệu nằm ở đâu và CPU dùng thanh ghi nào. Chương này nối các biến của main.c với vùng nhớ thật. ELF dùng ở đây được tạo ở chương 04; bạn có thể làm chương 04 trước rồi quay lại.

## Khái niệm cần nắm

- **Flash**: 64 KiB từ 0x08000000. Chứa vector, mã lệnh, giá trị đầu của Data.
- **SRAM**: 20 KiB từ 0x20000000. Chứa biến khi chạy và stack.
- **Stack**: dùng vùng dưới đỉnh 0x20005000. Dành thêm chỗ thì SP **giảm**.
- **Stack frame**: phần stack của một lời gọi: thanh ghi được lưu, local, phần căn chỉnh.
- **Prologue / epilogue**: phần đầu hàm dành chỗ và lưu thanh ghi; phần cuối khôi phục.

| Thanh ghi | Vai trò trong ví dụ |
|---|---|
| PC | Địa chỉ lệnh đang chạy |
| LR | Địa chỉ quay về sau lệnh gọi |
| SP | Ranh giới vùng stack đang dùng |
| r0 | Mang Level khi gọi; mang kết quả khi trả về |
| r7 | Mốc để truy cập frame trong bản -O0 |

- `BL` ghi địa chỉ quay về vào LR. Nó **không** tự đẩy LR lên stack.
- SumRecursive gọi tiếp chính nó, nên prologue phải lưu LR lên stack trước lệnh BL tiếp theo.

## Thực hành từng bước

### Bước 1 – Xem section nằm ở đâu

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
arm-none-eabi-objdump -h build/flash/firmware.elf | grep -E "Idx|isr_vector|\.text|\.data|\.bss"
```

- `.isr_vector` và `.text` ở Flash.
- `.data` chạy ở 0x20000000, giá trị đầu cất ở 0x080001f8.
- `.bss` 16 byte ngay sau .data.

**Kết quả mong đợi:** .data có VMA khác LMA.

### Bước 2 – Xem biến toàn cục nằm ở đâu

```bash
arm-none-eabi-nm -n -S build/flash/firmware.elf | grep -E " (D|B) (Data|Zero|InitSum|LoopSum|Count)$"
```

- Data là `D`: có giá trị đầu 7.
- Zero, InitSum, LoopSum, Count là `B`: startup đưa về 0.
- Stack không nằm trong danh sách này. Nó dùng phần SRAM còn lại, từ 0x20005000 trở xuống.

**Kết quả mong đợi:** năm biến, mỗi biến 4 byte, ở 0x20000000–0x20000013.

### Bước 3 – Ranh giới SRAM

- Byte cuối của SRAM: 0x20004FFF.
- SP ban đầu 0x20005000 là ranh giới ngay sau byte cuối, không phải một ô đang chứa dữ liệu.
- Lần cất đầu tiên lên stack ghi vào địa chỉ thấp hơn 0x20005000.

## Ví dụ output thật

```text
Idx Name          Size      VMA       LMA       File off  Algn
  0 .isr_vector   000000ec  08000000  08000000  00001000  2**2
  1 .text         0000010c  080000ec  080000ec  000010ec  2**2
  2 .data         00000004  20000000  080001f8  00002000  2**2
  3 .bss          00000010  20000004  080001fc  00002004  2**2
```

```text
20000000 00000004 D Data
20000004 00000004 B Zero
20000008 00000004 B InitSum
2000000c 00000004 B LoopSum
20000010 00000004 B Count
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Stack là một section trong ELF giống .bss. → **Thực tế:** stack dùng phần SRAM còn lại, dưới _estack.
- **Hiểu sai:** Dành thêm chỗ trên stack thì SP tăng. → **Thực tế:** trên Cortex-M, SP giảm.
- **Hiểu sai:** 0x20005000 là ô nhớ cuối của SRAM. → **Thực tế:** byte cuối là 0x20004FFF.
- **Hiểu sai:** BL tự đẩy địa chỉ quay về lên stack. → **Thực tế:** BL ghi vào LR; prologue mới lưu LR lên stack khi cần.
- **Hiểu sai:** r0 lúc nào cũng bằng Level. → **Thực tế:** r0 mang Level lúc gọi và kết quả lúc trả về; ở giữa nó có thể giữ giá trị khác.
- **Hiểu sai:** Local hết tồn tại thì RAM tự bị xóa. → **Thực tế:** byte cũ có thể còn, nhưng không còn là biến của ai.

## Tự kiểm tra

1. **Data nằm ở đâu khi chạy, và giá trị đầu 7 cất ở đâu?** Đáp án: chạy ở 0x20000000 (SRAM), giá trị đầu ở 0x080001f8 (Flash).
2. **Khi dành thêm chỗ trên stack, SP thay đổi thế nào?** Đáp án: SP giảm.
3. **LR dùng để làm gì?** Đáp án: giữ địa chỉ quay về sau lệnh gọi.
4. **Vì sao SumRecursive phải lưu LR lên stack?** Đáp án: nó gọi BL lần nữa, lệnh này sẽ ghi đè LR.
5. **Thanh ghi nào mang kết quả trả về kiểu uint32_t?** Đáp án: r0.

## Tóm tắt

- Mã ở Flash; biến và stack ở SRAM.
- Data có giá trị đầu; bốn biến còn lại ở .bss.
- Stack đi xuống từ 0x20005000.
- PC, LR, SP, r0 là bốn thanh ghi cần theo dõi.
- Prologue lưu LR khi hàm còn gọi tiếp hàm khác.

## Đọc tiếp

Chương 04: build thủ công và kiểm tra ELF.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
