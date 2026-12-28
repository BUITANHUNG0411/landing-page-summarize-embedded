---
status: ai-draft
---
# Chương 04 – Compile: chuyển C thành assembly

> Bạn sẽ học: biến C thành chỉ thị assembler, if/else thành lệnh rẽ nhánh · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: main.i, Memory.i → arm-none-eabi-gcc -S → main.s, Memory.s

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và số dòng có thể khác trên máy bạn.

## Vì sao cần bước này

Compile dịch C thành assembly của Cortex-M3. Đọc tệp .s cho bạn thấy biến được đặt vào section nào. Bạn cũng thấy một câu if/else trở thành đọc, so sánh, rẽ nhánh và ghi.

## Khái niệm cần nắm

- **Assembly (.s)**: văn bản mô tả lệnh CPU và dữ liệu. Vẫn đọc được bằng editor.
- **Directive (chỉ thị)**: dòng bắt đầu bằng dấu chấm, ví dụ `.section`, `.word`. Nó hướng dẫn assembler, CPU không chạy nó.
- **Instruction (lệnh)**: thao tác CPU, ví dụ `ldr`, `cmp`, `str`.
- **Section**: nhóm mã hoặc dữ liệu. `.data.X` chứa biến có giá trị đầu, `.bss.X` chứa biến bắt đầu bằng 0.
- **Thanh ghi**: `r2`, `r3` là ô nhớ làm việc bên trong CPU.
- **Nhãn**: `.L2:` đánh dấu một vị trí để lệnh nhảy tới.
- **Literal pool**: vùng hằng ở cuối hàm, chứa địa chỉ biến và hằng số mà lệnh `ldr` tải vào.

| Cờ mới | Ý nghĩa |
|---|---|
| `-O0` | Không tối ưu, dễ đối chiếu với C |
| `-g` | Thêm thông tin debug |
| `-fno-common` | Biến toàn cục không giá trị đầu vào thẳng .bss |
| `-ffunction-sections -fdata-sections` | Mỗi hàm, mỗi biến một section riêng |
| `-Wall -Wextra -Werror` | Bật cảnh báo, coi cảnh báo là lỗi |
| `-S` | Dừng ở assembly |
| `-x cpp-output` | Báo rằng đầu vào đã qua preprocess |

## Thực hành từng bước

### Bước 1 – Tạo main.s và Memory.s từ tệp .i

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -O0 -g \
  -ffreestanding -fno-common -ffunction-sections -fdata-sections \
  -Wall -Wextra -Werror -S -x cpp-output \
  build/flash/main.i -o build/flash/main.s
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -O0 -g \
  -ffreestanding -fno-common -ffunction-sections -fdata-sections \
  -Wall -Wextra -Werror -S -x cpp-output \
  build/flash/Memory.i -o build/flash/Memory.s
ls -l build/flash/main.s build/flash/Memory.s
```

Đầu vào là hai tệp .i của chương 03, không phải tệp .c. Sửa .c hoặc .h thì phải tạo lại .i trước.

**Kết quả mong đợi:** không có cảnh báo, ls thấy hai tệp .s.

### Bước 2 – Biến có giá trị đầu nằm ở .data

```bash
grep -n -B6 -A1 "^MemorySections_Init:" build/flash/Memory.s
```

`-B6 -A1` in thêm 6 dòng trước và 1 dòng sau dòng khớp. Có thể xem cả tệp bằng `nl -ba build/flash/Memory.s`.

- `.global`: cho object khác dùng tên này.
- `.section .data.MemorySections_Init,"aw"`: section dữ liệu; `a` là cần chỗ trong bộ nhớ, `w` là ghi được.
- `.align 2`: căn theo 2 mũ 2, tức 4 byte.
- `.size ..., 4`: biến dài 4 byte.
- `.word 305440090`: giá trị đầu, bằng `0x1234A55A`.

**Kết quả mong đợi:** thấy `.word 305440090` ngay sau nhãn `MemorySections_Init:`.

### Bước 3 – Biến BSS khác ở chỗ nào

```bash
grep -n -B6 -A1 "^MemorySections_Bss:" build/flash/Memory.s
```

- `%nobits`: section không mang byte nội dung trong tệp.
- `.space 4`: chỉ dành chỗ 4 byte. Startup sẽ ghi 0 vào đó lúc chạy.

**Kết quả mong đợi:** thấy `.bss.MemorySections_Bss` có `%nobits` và `.space 4`.

### Bước 4 – Theo một câu if/else trong CheckMemory

```bash
awk "/^CheckMemory:/,/\.size\tCheckMemory/" build/flash/Memory.s | grep -v "^\s*\.\(loc\|cfi\|LVL\)" | grep -v "^\.LF\|^\.LB\|^\.LV"
```

Lệnh này in hàm CheckMemory và bỏ bớt các dòng debug để dễ đọc. Đọc phép so sánh thứ nhất:

- `ldr r3, .L7`: lấy địa chỉ biến từ literal pool.
- `ldr r3, [r3]`: đọc giá trị tại địa chỉ đó.
- `ldr r2, .L7+4`: lấy hằng `305440090` ở word kế tiếp.
- `cmp r3, r2` rồi `bne .L2`: khác nhau thì nhảy tới nhánh sai.
- Nhánh đúng ghi 1 vào DataOk, rồi `b .L3` bỏ qua nhánh sai.
- Tại `.L2`, nhánh sai ghi 0 vào DataOk.

**Kết quả mong đợi:** nhận ra được đọc → so sánh → rẽ nhánh → ghi.

### Bước 5 – Lời gọi hàm và biến Count trong main.s

```bash
grep -n "^main:\|bl\s*CheckMemory\|DataOk\|BssOk\|Count" build/flash/main.s | head -30
```

- `bl CheckMemory`: gọi hàm và lưu địa chỉ quay về. Đích cuối cùng chưa biết, linker sẽ điền sau.
- Count có section `.bss.Count` trong main.s, vì Count được định nghĩa ở main.c.
- DataOk và BssOk chỉ xuất hiện dưới dạng tên trong literal pool, vì chúng định nghĩa ở Memory.c.

**Kết quả mong đợi:** thấy `main:`, `bl CheckMemory` và `.section .bss.Count`.

## Ví dụ output thật

**1. Biến .data và biến .bss trong Memory.s**

```text
18-	.global	MemorySections_Init
19-	.section	.data.MemorySections_Init,"aw"
20-	.align	2
21-	.type	MemorySections_Init, %object
22-	.size	MemorySections_Init, 4
23:MemorySections_Init:
24-	.word	305440090
25-	.global	MemorySections_Bss
26-	.section	.bss.MemorySections_Bss,"aw",%nobits
27-	.align	2
28-	.type	MemorySections_Bss, %object
29-	.size	MemorySections_Bss, 4
30:MemorySections_Bss:
31-	.space	4
```

Ghép từ output của hai lệnh grep ở bước 2 và 3.

**2. Phép so sánh thứ nhất của CheckMemory (trích)**

```text
	ldr	r3, .L7
	ldr	r3, [r3]
	ldr	r2, .L7+4
	cmp	r3, r2
	bne	.L2
	ldr	r3, .L7+8
	movs	r2, #1
	str	r2, [r3]
	b	.L3
.L2:
	ldr	r3, .L7+8
	movs	r2, #0
	str	r2, [r3]
.L3:
```

**3. Literal pool ở cuối hàm**

```text
.L7:
	.word	MemorySections_Init
	.word	305440090
	.word	DataOk
	.word	MemorySections_Bss
	.word	BssOk
```

**4. main.s (trích)**

```text
19:	.section	.bss.Count,"aw",%nobits
32:main:
45:	bl	CheckMemory
71:	.word	DataOk
72:	.word	BssOk
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Mọi dòng trong .s đều là lệnh CPU chạy. → **Thực tế:** dòng bắt đầu bằng dấu chấm là chỉ thị cho assembler.
- **Hiểu sai:** .word 305440090 là CPU gán giá trị lúc chạy main. → **Thực tế:** nó tạo sẵn byte giá trị đầu trong section dữ liệu.
- **Hiểu sai:** .space 4 trong .bss nghĩa là tệp BIN chứa bốn byte 0. → **Thực tế:** %nobits không mang byte nội dung; startup xóa vùng này lúc chạy.
- **Hiểu sai:** ldr r3, .L7 đã đọc giá trị biến. → **Thực tế:** lệnh đó lấy địa chỉ; ldr r3, [r3] mới đọc giá trị.
- **Hiểu sai:** #1 là địa chỉ của một biến. → **Thực tế:** #1 là giá trị tức thời 1.
- **Hiểu sai:** Tên nhãn .L2, .L7 luôn giống nhau. → **Thực tế:** compiler tự đặt; compiler khác có thể đặt tên khác.

## Tự kiểm tra

1. **Chỉ thị nào cho biết MemorySections_Bss không có byte nội dung trong tệp?** Đáp án: %nobits trong dòng .section.
2. **305440090 bằng bao nhiêu ở hệ hex?** Đáp án: 0x1234A55A.
3. **Vì sao Count nằm trong main.s còn DataOk nằm trong Memory.s?** Đáp án: mỗi biến nằm ở tệp định nghĩa nó.
4. **bne .L2 làm gì?** Đáp án: nếu hai giá trị khác nhau thì nhảy tới nhãn .L2, tức nhánh ghi 0.
5. **Sửa Memory.c rồi chạy lại bước này ngay có được không?** Đáp án: Không; phải tạo lại Memory.i trước.

## Tóm tắt

- `-S` dừng ở assembly, đầu vào là tệp .i.
- Biến có giá trị đầu vào .data; biến bằng 0 vào .bss với %nobits.
- Chỉ thị khác lệnh CPU.
- if/else thành đọc, so sánh, rẽ nhánh, ghi.
- Lời gọi hàm sang tệp khác vẫn chỉ là tên, chưa có địa chỉ.

## Đọc tiếp

Chương 05: assemble thành object, đọc symbol và relocation.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
