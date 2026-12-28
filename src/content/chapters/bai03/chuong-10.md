---
status: ai-draft
---
# Chương 10 – Tính lượng stack từ kết quả đã quan sát

> Bạn sẽ học: tính stack của một đường chạy từ SP thật, so với báo cáo của compiler · Cần biết trước: chương 05–09 · Đầu vào → Công cụ → Đầu ra: SP đã ghi, disassembly → phép tính, -fstack-usage → bảng lượng stack

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45, QEMU 11.1.4, GDB 18.1. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn đã có SP thật ở từng điểm dừng. Giờ tính xem chương trình dùng bao nhiêu stack. Bạn cũng học cách không nhầm khoảng cách giữa hai biến với tổng stack.

## Khái niệm cần nắm

- **Lượng stack của đường chạy**: đỉnh 0x20005000 trừ SP thấp nhất đã thấy.
- **Khoảng cách hai Local**: chỉ đo số bước giữa các frame, không phải tổng stack.
- **-fstack-usage**: GCC ghi tệp `.su` báo stack của **từng hàm**. Nó không tự cộng các lời gọi lồng nhau.
- **static** trong tệp .su: hàm dùng lượng stack cố định. Không liên quan từ khóa `static` của C.

| Điểm quan sát | SP (QEMU) | Đã dùng so với 0x20005000 |
|---|---|---:|
| Trước khi startup gọi main | 0x20005000 | 0 byte |
| Trong main sau prologue | 0x20004ff8 | 8 byte |
| SumRecursive mức 3 sau prologue | 0x20004fd8 | 40 byte |
| SumRecursive mức 0 | 0x20004f78 | 136 byte |
| Sau hai phép tính, ở main | 0x20004ff8 | 8 byte |

## Thực hành từng bước

Output GDB trong chương này chạy trên QEMU (máy netduinoplus2, chip STM32F405), không phải STM32F103 thật; giá trị có thể khác trên board.

### Bước 1 – Tính lượng stack sâu nhất

```bash
printf "%d\n" $((0x20004FE8 - 0x20004F88)) $((0x20005000 - 0x20004F78))
```

- Bốn frame đệ quy: 4 × 32 = 128 byte. main thêm 8 byte. Tổng 136 byte.
- Startup gọi main bằng BL, không dành frame riêng.

**Kết quả mong đợi:** 96 và 136.

### Bước 2 – Hiểu số 96

- 0x20004fe8 − 0x20004f88 = 96 byte là khoảng cách giữa Local ngoài cùng và trong cùng.
- Nó chỉ đi qua **ba** bước giữa bốn frame. Không gồm đủ bốn frame, không gồm main.
- Vì vậy 96 không phải tổng stack.

### Bước 3 – So đệ quy với vòng lặp

| Cách tính | Số frame tính tổng cùng lúc | Stack của các frame đó |
|---|---:|---:|
| SumRecursive mức 3 | 4 | 128 byte |
| SumLoop mức 3 | 1 | 32 byte |

### Bước 4 – Báo cáo stack của compiler

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
mkdir -p build/analysis
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O0 -g3 \
  -std=c11 -Wall -Wextra -ffreestanding -fstack-usage \
  -c src/main.c -o build/analysis/main.o
cat build/analysis/main.su
```

Đây là bản phân tích riêng, không thay firmware.elf.

**Kết quả mong đợi:** SumRecursive 32, SumLoop 32, main 8, cùng nhãn static.

Số này chỉ đúng cho đường chạy của bài trong điều kiện lab. Ngắt, handler lỗi, tối ưu khác hay toolchain khác đều có thể làm số thay đổi.

## Ví dụ output thật

```text
96
136
```

```text
src/main.c:35:10:SumRecursive	32	static
src/main.c:68:10:SumLoop	32	static
src/main.c:93:5:main	8	static
```

SP ở bảng trên lấy từ output GDB của chương 06–09.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Khoảng cách 96 byte là tổng stack. → **Thực tế:** nó chỉ qua ba bước giữa bốn frame; tổng là 136.
- **Hiểu sai:** Tệp .su đã cộng sẵn bốn lời gọi đệ quy. → **Thực tế:** .su báo từng hàm; phải tự nhân với độ sâu.
- **Hiểu sai:** static trong .su là hàm static của C. → **Thực tế:** đó là kiểu dùng stack cố định.
- **Hiểu sai:** 136 byte là ngân sách stack cho mọi trường hợp. → **Thực tế:** ngắt và hàm khác có thể dùng thêm.
- **Hiểu sai:** ASSERT trong linker script theo dõi stack lúc chạy. → **Thực tế:** nó chỉ kiểm tra khoảng trống tĩnh lúc link.

## Tự kiểm tra

1. **Ở mức sâu nhất, chương trình dùng bao nhiêu byte stack?** Đáp án: 136 byte.
2. **136 gồm những phần nào?** Đáp án: bốn frame SumRecursive 4 × 32 = 128 và 8 byte của main.
3. **Vì sao 96 không phải tổng stack?** Đáp án: nó chỉ đo ba bước giữa bốn frame, không gồm đủ frame và main.
4. **SumLoop mức 3 cần bao nhiêu byte cho frame tính tổng?** Đáp án: 32 byte, một frame.
5. **Cờ nào yêu cầu GCC báo stack theo từng hàm?** Đáp án: -fstack-usage.

## Tóm tắt

- Lượng stack = đỉnh trừ SP thấp nhất.
- Đệ quy mức 3 dùng 136 byte ở điểm sâu nhất.
- Khoảng cách giữa hai Local không phải tổng stack.
- .su báo theo hàm, không cộng lời gọi lồng nhau.
- Số đo chỉ đúng cho đường chạy đang xét.

## Đọc tiếp

Chương 11: xử lý lỗi theo điểm dừng.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
