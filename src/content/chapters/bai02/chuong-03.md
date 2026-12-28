---
status: ai-draft
---
# Chương 03 – Preprocess: xử lý header và macro

> Bạn sẽ học: preprocess biến .c thành .i, header và macro đi vào đâu · Cần biết trước: chương 01 và 02 · Đầu vào → Công cụ → Đầu ra: main.c, Memory.c → arm-none-eabi-gcc -E → main.i, Memory.i

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và số dòng có thể khác trên máy bạn.

## Vì sao cần bước này

Preprocess là bước đầu tiên của chuỗi build. Nó dán nội dung header vào tệp C và thay macro bằng giá trị. Đọc tệp .i giúp bạn thấy compiler thật sự nhận được gì. Chưa có mã máy, chưa có địa chỉ.

## Khái niệm cần nắm

- **Preprocess**: xử lý các dòng bắt đầu bằng `#` (`#include`, `#define`) trước khi compile.
- **Tệp .i**: văn bản C sau preprocess. Đọc được bằng editor.
- **Translation unit**: một tệp C cộng nội dung các header nó include. Mỗi tệp C được xử lý riêng.
- **Macro**: tên được thay bằng nội dung, ví dụ `INIT_VALUE` thành `(0x1234A55AU)`.
- **Dấu mốc nguồn (linemarker)**: dòng `# số "tệp" cờ`, ghi lại dòng .i đến từ tệp nào.
- **typedef**: đặt tên cho một kiểu, không tạo biến.

| Cờ | Ý nghĩa |
|---|---|
| `-mcpu=cortex-m3 -mthumb` | Chọn lõi và tập lệnh đích |
| `-std=c11` | Dùng chuẩn C11 |
| `-ffreestanding` | Môi trường nhúng, không có hệ điều hành |
| `-E` | Dừng sau preprocess |
| `-o tệp` | Đặt tên tệp đầu ra |

## Thực hành từng bước

### Bước 1 – Tạo main.i và Memory.i

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
mkdir -p build/flash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -ffreestanding \
  -E src/main.c -o build/flash/main.i
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -ffreestanding \
  -E src/Memory.c -o build/flash/Memory.i
ls -l build/flash/main.i build/flash/Memory.i
```

Hai lệnh chạy riêng cho hai tệp C. Thành công thì không in gì.

**Kết quả mong đợi:** ls liệt kê hai tệp. Nếu gcc báo lỗi, dừng lại, kể cả khi ls vẫn thấy tệp.

### Bước 2 – Tìm nội dung Memory.h trong main.i

```bash
wc -l build/flash/main.i build/flash/Memory.i
grep -n "extern volatile\|CheckMemory\|Count" build/flash/main.i
```

`grep -n` in số dòng của .i trước mỗi dòng khớp. Có thể xem cả tệp bằng `nl -ba build/flash/main.i`.

- Các dòng `extern` và prototype `void CheckMemory(void);` đến từ Memory.h.
- main.i có lời gọi `CheckMemory();` nhưng không có thân hàm. `#include` không dán Memory.c vào.

**Kết quả mong đợi:** thấy bốn khai báo `extern`, prototype, định nghĩa Count và lời gọi hàm.

### Bước 3 – Đọc dấu mốc nguồn và typedef

```bash
grep -n "^# " build/flash/main.i | head -20
grep -n "uint32_t;" build/flash/main.i
```

- Số sau `#` là số dòng trong **tệp được ghi tên**, không phải số dòng của .i.
- Cờ 1: bắt đầu vào một tệp. Cờ 2: quay về tệp đã include nó. Cờ 3 và 4 đi cùng header hệ thống.
- `typedef long unsigned int uint32_t;` đặt tên kiểu. Với toolchain Arm này, `unsigned long` rộng 32 bit.

**Kết quả mong đợi:** thấy `src/Memory.h` với cờ 1, rồi `src/main.c` với cờ 2.

### Bước 4 – Xem macro đã được thay trong Memory.i

```bash
grep -n "MemorySections_Init\|0x1234A55A" build/flash/Memory.i
```

Tên `INIT_VALUE` không còn. Ở cả định nghĩa biến và phép so sánh, nó đã thành `(0x1234A55AU)`. Comment và các dòng `#define` cũng đã biến mất.

**Kết quả mong đợi:** một dòng `extern`, một dòng định nghĩa có giá trị, một dòng `if`.

## Ví dụ output thật

**1. Số dòng của hai tệp .i**

```text
 128 build/flash/main.i
 152 build/flash/Memory.i
 280 total
```

**2. Nội dung từ header trong main.i**

```text
88:extern volatile uint32_t MemorySections_Init;
89:extern volatile uint32_t MemorySections_Bss;
92:extern volatile uint32_t DataOk;
93:extern volatile uint32_t BssOk;
100:void CheckMemory(void);
109:volatile uint32_t Count;
118:    CheckMemory();
125:            Count = Count + 1U;
```

Có lời gọi ở dòng 118 nhưng không có thân CheckMemory.

**3. Dấu mốc nguồn**

```text
1:# 0 "src/main.c"
2:# 0 "<built-in>"
3:# 0 "<command-line>"
4:# 1 "src/main.c"
12:# 1 "src/Memory.h" 1
13:# 11 "src/Memory.h"
14:# 1 "/usr/lib/gcc/arm-none-eabi/15.2.0/include/stdint.h" 1 3 4
15:# 14 "/usr/lib/gcc/arm-none-eabi/15.2.0/include/stdint.h" 3 4
16:# 1 "/usr/lib/gcc/arm-none-eabi/15.2.0/include/stdint-gcc.h" 1 3 4
17:# 34 "/usr/lib/gcc/arm-none-eabi/15.2.0/include/stdint-gcc.h" 3 4
19:# 34 "/usr/lib/gcc/arm-none-eabi/15.2.0/include/stdint-gcc.h" 3 4
79:# 15 "/usr/lib/gcc/arm-none-eabi/15.2.0/include/stdint.h" 2 3 4
80:# 12 "src/Memory.h" 2
101:# 9 "src/main.c" 2
```

Dòng 12 vào Memory.h, dòng 14 vào stdint.h của toolchain (cờ 3 4: header hệ thống), dòng 80 trở về Memory.h, dòng 101 trở về main.c.

```text
38:typedef long unsigned int uint32_t;
```

**4. Macro đã được thay**

```text
88:extern volatile uint32_t MemorySections_Init;
108:volatile uint32_t MemorySections_Init = (0x1234A55AU);
134:    if (MemorySections_Init == (0x1234A55AU))
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** #include "Memory.h" dán cả Memory.c vào main.c. → **Thực tế:** chỉ dán nội dung header; thân hàm vẫn ở Memory.c.
- **Hiểu sai:** Hai tệp C được preprocess chung thành một tệp. → **Thực tế:** mỗi tệp C thành một .i riêng.
- **Hiểu sai:** Số trong dòng `# 12 "src/Memory.h" 2` là số dòng của .i. → **Thực tế:** đó là số dòng trong tệp được ghi tên.
- **Hiểu sai:** typedef tạo một biến uint32_t. → **Thực tế:** typedef chỉ đặt tên kiểu.
- **Hiểu sai:** Kích thước long trên PC giống trên Arm. → **Thực tế:** phải xem theo compiler đích; ở đây unsigned long là 32 bit.
- **Hiểu sai:** Sau preprocess đã có mã máy. → **Thực tế:** .i vẫn là văn bản C, chưa có địa chỉ.

## Tự kiểm tra

1. **Vì sao main.i có lời gọi CheckMemory nhưng không có thân hàm?** Đáp án: header chỉ có prototype; thân hàm nằm ở Memory.c.
2. **INIT_VALUE trong Memory.i đã thành gì?** Đáp án: (0x1234A55AU).
3. **Cờ 1 và cờ 2 trong dấu mốc nguồn nghĩa là gì?** Đáp án: 1 là vào một tệp mới, 2 là trở về tệp đã include.
4. **Sửa Memory.h thì phải tạo lại tệp .i nào?** Đáp án: cả main.i và Memory.i, vì cả hai include header đó.
5. **Lệnh gcc báo lỗi nhưng ls vẫn thấy main.i. Có dùng tiếp được không?** Đáp án: Không; dừng lại và sửa lỗi trước.

## Tóm tắt

- `-E` dừng sau preprocess, tạo tệp .i dạng văn bản.
- Header được dán vào từng tệp C; Memory.c không được dán.
- Macro được thay bằng giá trị.
- Dấu mốc nguồn ghi tên tệp và số dòng gốc.
- Chưa có mã máy, chưa có địa chỉ.

## Đọc tiếp

Chương 04: compile main.i và Memory.i thành assembly, đọc .data, .bss và một phép so sánh.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
