---
status: ai-draft
---
# Chương 05 – Assemble: tạo object từ assembly

> Bạn sẽ học: object có mã máy nhưng vẫn thiếu địa chỉ, symbol và relocation · Cần biết trước: chương 04 · Đầu vào → Công cụ → Đầu ra: main.s, Memory.s → arm-none-eabi-gcc -c → main.o, Memory.o

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Assemble biến văn bản assembly thành mã máy trong tệp object. Object đã có byte lệnh, nhưng chưa biết hàm và biến của tệp khác nằm ở đâu. Bạn sẽ thấy object ghi lại những chỗ còn thiếu để linker điền sau.

## Khái niệm cần nắm

- **Object (.o)**: tệp ELF loại relocatable. Có mã máy, chưa có địa chỉ cuối cùng. Là tệp nhị phân.
- **Symbol**: tên hàm hoặc biến kèm vị trí và kích thước.
- **Symbol U (undefined)**: object dùng tên này nhưng không định nghĩa nó.
- **Relocation**: ghi chú "chỗ này cần điền địa chỉ của symbol X khi link".
- **Offset**: vị trí tính từ đầu section, chưa phải địa chỉ trên MCU.

| Chữ trong nm | Ý nghĩa |
|---|---|
| `U` | Dùng nhưng chưa định nghĩa ở đây |
| `T` | Thuộc phần mã |
| `D` | Dữ liệu có giá trị đầu |
| `B` | BSS, bắt đầu bằng 0 |

| Công cụ | Dùng để |
|---|---|
| `readelf -h` | Xem header ELF: loại tệp, kiến trúc |
| `objdump -h` | Xem danh sách section |
| `nm -n -S` | Liệt kê symbol, sắp theo địa chỉ, kèm kích thước |
| `objdump -dr -j` | Dịch ngược mã máy của một section, kèm relocation |

## Thực hành từng bước

### Bước 1 – Tạo main.o và Memory.o

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g -c -x assembler \
  build/flash/main.s -o build/flash/main.o
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -g -c -x assembler \
  build/flash/Memory.s -o build/flash/Memory.o
ls -l build/flash/main.o build/flash/Memory.o
```

`-c` dừng trước bước link. `-x assembler` báo đầu vào là assembly. Đừng mở .o bằng editor; dùng các công cụ ở bước sau.

**Kết quả mong đợi:** không có lỗi, ls thấy hai tệp .o.

### Bước 2 – Xác nhận đây là object Arm

```bash
arm-none-eabi-readelf -h build/flash/main.o
arm-none-eabi-objdump -h build/flash/Memory.o
```

- `Class: ELF32`, `Machine: ARM`, `Type: REL`: object 32 bit cho Arm, chưa thực thi được.
- Mỗi biến có section riêng, ví dụ `.data.MemorySections_Init`, `.bss.DataOk`. Đó là nhờ `-fdata-sections`.
- Các section `.debug_*` là thông tin debug, không chạy trên MCU.

**Kết quả mong đợi:** Type là REL, Machine là ARM.

### Bước 3 – Đọc bảng symbol

```bash
arm-none-eabi-nm -n -S build/flash/main.o
arm-none-eabi-nm -n -S build/flash/Memory.o
```

- main.o có `U CheckMemory`, `U DataOk`, `U BssOk`: dùng nhưng không định nghĩa.
- Memory.o có `T CheckMemory`, `D MemorySections_Init` và ba biến `B`.
- Nhiều symbol cùng giá trị 0. Đó là offset trong từng section riêng, chưa phải địa chỉ thật, nên chúng không chồng lên nhau.
- main.o không có `U MemorySections_Init`, vì main.c không dùng biến này dù header có khai báo.

**Kết quả mong đợi:** thấy ba symbol U trong main.o và năm symbol có định nghĩa trong Memory.o.

### Bước 4 – Xem mã máy và relocation

```bash
arm-none-eabi-objdump -dr -j .text.main build/flash/main.o
arm-none-eabi-objdump -r -j .text.CheckMemory build/flash/Memory.o
```

`-j` chỉ xem một section, để không lẫn relocation của phần debug.

- Ở offset 4 có `bl 0 <CheckMemory>` và dòng `R_ARM_THM_CALL CheckMemory`. Số 0 là đích tạm, linker sẽ thay.
- Cuối main có ba dòng `R_ARM_ABS32` cho DataOk, BssOk, Count: chỗ cần điền địa chỉ 32 bit của biến.
- Memory.o có bốn `R_ARM_ABS32` trong literal pool. Hằng `305440090` không cần relocation, vì nó không phải địa chỉ.

**Kết quả mong đợi:** thấy `R_ARM_THM_CALL CheckMemory` ở offset 4.

## Ví dụ output thật

**1. Header của main.o (trích)**

```text
  Class:                             ELF32
  Type:                              REL (Relocatable file)
  Machine:                           ARM
```

**2. Symbol**

```text
$ arm-none-eabi-nm -n -S build/flash/main.o
         U BssOk
         U CheckMemory
         U DataOk
00000000 00000004 B Count
00000000 00000030 T main
$ arm-none-eabi-nm -n -S build/flash/Memory.o
00000000 00000004 B BssOk
00000000 00000050 T CheckMemory
00000000 00000004 B DataOk
00000000 00000004 B MemorySections_Bss
00000000 00000004 D MemorySections_Init
```

**3. Mã máy và relocation của main**

Đầu hàm:

```text
00000000 <main>:
   0:	b580      	push	{r7, lr}
   2:	af00      	add	r7, sp, #0
   4:	f7ff fffe 	bl	0 <CheckMemory>
			4: R_ARM_THM_CALL	CheckMemory
```

Cuối hàm (dòng `...` do objdump tự in cho vùng literal pool):

```text
  22:	e7f1      	b.n	8 <main+0x8>
	...
			24: R_ARM_ABS32	DataOk
			28: R_ARM_ABS32	BssOk
			2c: R_ARM_ABS32	Count
```

**4. Relocation của CheckMemory**

```text
RELOCATION RECORDS FOR [.text.CheckMemory]:
OFFSET   TYPE              VALUE
0000003c R_ARM_ABS32       MemorySections_Init
00000044 R_ARM_ABS32       DataOk
00000048 R_ARM_ABS32       MemorySections_Bss
0000004c R_ARM_ABS32       BssOk
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Object đã chạy được trên MCU. → **Thực tế:** object là REL, chưa có địa chỉ cuối cùng.
- **Hiểu sai:** Các symbol cùng giá trị 0 nghĩa là chúng chồng lên nhau. → **Thực tế:** đó là offset trong các section riêng.
- **Hiểu sai:** Có Memory.h thì không cần Memory.o. → **Thực tế:** header chỉ khai báo; định nghĩa nằm trong Memory.o.
- **Hiểu sai:** bl 0 nghĩa là gọi địa chỉ 0. → **Thực tế:** 0 là đích tạm; relocation báo linker điền đích thật.
- **Hiểu sai:** Header khai báo tên nào thì object có symbol U tên đó. → **Thực tế:** chỉ tên được mã dùng thật mới thành U.
- **Hiểu sai:** Có thể tạo Memory.h.o. → **Thực tế:** header đã được dán vào .i, không có object riêng.

## Tự kiểm tra

1. **Type trong readelf -h của main.o là gì?** Đáp án: REL, tức object relocatable.
2. **Vì sao main.o có U CheckMemory?** Đáp án: main gọi hàm này nhưng hàm được định nghĩa ở Memory.o.
3. **R_ARM_THM_CALL ở offset 4 báo điều gì?** Đáp án: lệnh bl tại đó cần linker điền địa chỉ của CheckMemory.
4. **Vì sao hằng 305440090 không có relocation?** Đáp án: nó là giá trị cố định, không phải địa chỉ symbol.
5. **Chữ D và B trong nm khác nhau thế nào?** Đáp án: D có giá trị đầu, B bắt đầu bằng 0.

## Tóm tắt

- `-c` tạo object ELF loại REL, có mã máy.
- nm cho biết symbol nào được định nghĩa, symbol nào còn thiếu.
- Giá trị symbol lúc này chỉ là offset.
- Relocation đánh dấu chỗ linker phải điền địa chỉ.
- Header không thay được object chứa định nghĩa.

## Đọc tiếp

Chương 06: tạo startup.o và đọc linker script trước khi link.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
