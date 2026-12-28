---
status: ai-draft
---
# Chương 11 – Bài tập và tự kiểm tra

> Bạn sẽ học: tự kiểm chứng lại cả chuỗi build, đổi linker script trên bản sao để thấy tác dụng · Cần biết trước: chương 03–10 · Đầu vào → Công cụ → Đầu ra: ba object, bản sao linker script → arm-none-eabi-ld, objdump, nm → ELF thí nghiệm và lỗi link có chủ ý

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Làm lại bằng tay là cách chắc nhất để biết mình đã hiểu. Hai phép thử cuối đổi linker script trên một bản sao. Bạn sẽ thấy địa chỉ đổi mà không cần compile lại, và thấy linker từ chối khi Flash quá nhỏ.

## Khái niệm cần nắm

- **Bản sao thí nghiệm**: chép script vào `build/experiments/` rồi sửa bản sao. Script gốc giữ nguyên.
- **VMA tường minh**: viết `.data 0x20000100 :` để ép .data chạy ở địa chỉ đó.
- **Phép thử âm tính**: cố ý làm sai để xem công cụ báo lỗi đúng. Không dùng đầu ra của lệnh lỗi.
- **Overflow vùng nhớ**: nội dung lớn hơn LENGTH của vùng trong MEMORY.

## Thực hành từng bước

### Bước 1 – Bảy câu hỏi tự làm

Dùng output của chính bạn, không chép số trong bài:

- Trong main.i, tìm một khai báo từ Memory.h. Trong Memory.i, tìm định nghĩa đã thay macro.
- Ghi các symbol U của main.o và startup.o, và nơi cung cấp từng symbol.
- Theo phép gán DataOk từ C sang Memory.s, Memory.o, ELF. Chỉ ra chỉ thị và lệnh CPU.
- Ghi VMA, LMA, Size của .data, Size của .bss, địa chỉ CheckMemory. Tính offset trong BIN và đọc bốn byte.
- Giải thích vì sao các cờ bằng 0 ở đầu CheckMemory chưa phải lỗi.
- Dự đoán hai cờ và Count khi chỉ Init sai, chỉ Bss sai, cả hai sai.
- Link thiếu Memory.o (lệnh ở chương 10, bước 4) và đọc lỗi.

**Kết quả mong đợi:** trả lời được bằng output của bạn. Đáp án gợi ý ở mục Tự kiểm tra.

### Bước 2 – Tính vùng nhớ và đối chiếu _estack

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
arm-none-eabi-nm -n build/flash/firmware.elf | grep _estack
```

Từ script: RAM bắt đầu 0x20000000, dài 20K = 0x5000. Đỉnh là 0x20005000.

**Kết quả mong đợi:** `20005000 R _estack`.

### Bước 3 – Dời VMA của .data trên bản sao

```bash
mkdir -p build/experiments
cp platform/stm32f103c8.ld build/experiments/data-shift.ld
sed -i 's/^    \.data :$/    .data 0x20000100 :/' build/experiments/data-shift.ld
diff platform/stm32f103c8.ld build/experiments/data-shift.ld
```

Có thể sửa bằng editor thay cho `sed`: đổi dòng `.data :` thành `.data 0x20000100 :`. `diff` phải chỉ ra đúng một dòng khác.

```bash
arm-none-eabi-ld -T build/experiments/data-shift.ld \
  -Map build/experiments/data-shift.map --gc-sections --build-id=none \
  build/flash/main.o build/flash/Memory.o build/flash/startup.o \
  -o build/experiments/data-shift.elf
arm-none-eabi-objdump -h build/experiments/data-shift.elf
arm-none-eabi-nm -n build/experiments/data-shift.elf
```

- .data và MemorySections_Init chuyển sang 0x20000100.
- LMA vẫn là 0x080001b0. VMA đổi không kéo LMA đổi theo.
- .bss đi theo sau, từ 0x20000104. `_end` thành 0x20000118.
- `_estack` vẫn 0x20005000, vì MEMORY không đổi.
- Không compile lại tệp C nào, nhưng địa chỉ trong ảnh đã đổi.

**Kết quả mong đợi:** .data có VMA 0x20000100, LMA 0x080001b0.

### Bước 4 – Flash quá nhỏ

```bash
cp platform/stm32f103c8.ld build/experiments/flash-small.ld
sed -i 's/LENGTH = 64K/LENGTH = 256/' build/experiments/flash-small.ld
diff platform/stm32f103c8.ld build/experiments/flash-small.ld
arm-none-eabi-ld -T build/experiments/flash-small.ld \
  --gc-sections --build-id=none \
  build/flash/main.o build/flash/Memory.o build/flash/startup.o \
  -o build/experiments/flash-small.elf
```

Chỉ dòng FLASH có `64K`, nên `sed` chỉ đổi dòng đó. Ảnh cần 0x1b0 = 432 byte vector và mã, cộng 4 byte giá trị đầu của .data, tức 436 byte. Flash chỉ còn 256 byte.

**Kết quả mong đợi:** linker báo `.text` không vừa FLASH và vùng FLASH tràn. Đây là lỗi lúc link, CPU chưa chạy gì.

### Bước 5 – Xác nhận script gốc không đổi

```bash
grep -n "64K" platform/stm32f103c8.ld
```

**Kết quả mong đợi:** dòng FLASH gốc vẫn là 64K.

## Ví dụ output thật

**1. Bản sao data-shift: dòng đã sửa**

```text
40c40
<     .data :
---
>     .data 0x20000100 :
```

**2. Section của data-shift.elf (trích)**

```text
Idx Name          Size      VMA       LMA       File off  Algn
  0 .isr_vector   000000ec  08000000  08000000  00001000  2**2
                  CONTENTS, ALLOC, LOAD, READONLY, DATA
  1 .text         000000c4  080000ec  080000ec  000010ec  2**2
                  CONTENTS, ALLOC, LOAD, READONLY, CODE
  2 .data         00000004  20000100  080001b0  00002100  2**2
                  CONTENTS, ALLOC, LOAD, DATA
  3 .bss          00000010  20000104  080001b4  00002104  2**2
```

**3. Symbol dữ liệu của data-shift.elf**

Lệnh: `arm-none-eabi-nm -n build/experiments/data-shift.elf | grep -v " W " | sed -n "/__data_load__/,\$p"` (bỏ handler W, in từ `__data_load__` trở đi).

```text
080001b0 A __data_load__
20000100 D __data_start__
20000100 D MemorySections_Init
20000104 B __bss_start__
20000104 B Count
20000104 D __data_end__
20000108 B MemorySections_Bss
2000010c B DataOk
20000110 B BssOk
20000114 B __bss_end__
20000118 B _end
20005000 R _estack
```

**4. Flash quá nhỏ**

```text
7c7
<     FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 64K
---
>     FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 256
```

```text
arm-none-eabi-ld: build/experiments/flash-small.elf section `.text' will not fit in region `FLASH'
arm-none-eabi-ld: region `FLASH' overflowed by 180 bytes
```

180 = 436 − 256.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Sửa thẳng script gốc để thử cho nhanh. → **Thực tế:** sửa trên bản sao trong build/experiments để giữ script gốc.
- **Hiểu sai:** Đổi VMA của .data thì LMA cũng đổi theo. → **Thực tế:** LMA vẫn ở 0x080001b0; chỉ VMA đổi.
- **Hiểu sai:** Đổi địa chỉ thì phải compile lại tệp C. → **Thực tế:** chỉ link lại; object không đổi.
- **Hiểu sai:** Đổi .data thì _estack cũng đổi. → **Thực tế:** _estack tính từ MEMORY, không phụ thuộc .data.
- **Hiểu sai:** Lỗi overflow là CPU chạy rồi bị tràn. → **Thực tế:** đó là lỗi bố trí lúc link.
- **Hiểu sai:** Có thể nạp ELF của phép thử lên board. → **Thực tế:** đầu ra thí nghiệm chỉ để phân tích trên máy.

## Tự kiểm tra

1. **Vì sao cùng một header không tạo hai bản sao biến?** Đáp án: header chỉ có khai báo extern; biến được định nghĩa một lần ở Memory.c.
2. **startup.o cần những gì và ai cung cấp?** Đáp án: main từ main.o; _estack và các ranh giới data, bss từ linker script.
3. **Trong Memory.s, dòng nào là chỉ thị, dòng nào là lệnh CPU?** Đáp án: .section, .word, .size là chỉ thị; ldr, cmp, str là lệnh.
4. **Vì sao DataOk bằng 0 ở đầu CheckMemory chưa phải lỗi?** Đáp án: .bss vừa được xóa và hàm chưa so sánh; kết quả chỉ có sau khi hàm chạy.
5. **Chỉ Init sai, chỉ Bss sai, cả hai sai: hai cờ là gì và Count có tăng không?** Đáp án: 0/1, 1/0, 0/0; cả ba trường hợp Count không tăng.
6. **Dời .data sang 0x20000100, _estack có đổi không?** Đáp án: Không; vẫn 0x20005000.
7. **FLASH 256 byte thiếu bao nhiêu byte?** Đáp án: 180 byte, theo thông báo của linker.

## Tóm tắt

- Tự làm lại bằng output của chính mình.
- Thí nghiệm trên bản sao, giữ script gốc.
- Đổi VMA không đổi LMA, không cần compile lại.
- Vùng nhớ quá nhỏ thì linker báo overflow.
- Đầu ra thí nghiệm không dùng để nạp board.

## Đọc tiếp

Bài 03: bộ nhớ, lời gọi hàm và stack.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
