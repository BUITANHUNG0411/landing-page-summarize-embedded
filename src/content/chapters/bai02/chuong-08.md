---
status: ai-draft
---
# Chương 08 – Tạo và đọc BIN

> Bạn sẽ học: BIN là ảnh byte thô, tìm giá trị đầu của biến bằng LMA · Cần biết trước: chương 07 · Đầu vào → Công cụ → Đầu ra: firmware.elf → arm-none-eabi-objcopy → firmware.bin

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Nhiều công cụ nạp dùng tệp BIN. BIN chỉ là dãy byte, không có tên biến hay địa chỉ. Bạn cần biết cách tính vị trí của một biến trong BIN từ thông tin của ELF.

## Khái niệm cần nắm

- **BIN**: ảnh byte thô, sắp theo LMA, bắt đầu từ LMA thấp nhất. Không có symbol, không có debug.
- **objcopy -O binary**: trích các section cần nạp từ ELF ra BIN.
- **Little-endian**: byte thấp đứng trước. `0x1234A55A` được lưu thành `5a a5 34 12`.
- **Offset trong BIN**: LMA trừ địa chỉ nền của ảnh (ở đây 0x08000000).

| Công cụ | Dùng để |
|---|---|
| `objdump -s -j .data` | In byte của section .data trong ELF |
| `od -An -tx1 -v` | In từng byte hex của tệp |
| `od -j N -N 4` | Bỏ qua N byte, in 4 byte |
| `xxd -s N -l 4` | Cách khác để xem 4 byte từ offset N |

## Thực hành từng bước

### Bước 1 – Xuất BIN

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
arm-none-eabi-objcopy -O binary build/flash/firmware.elf build/flash/firmware.bin
ls -l build/flash/firmware.bin
```

Đừng mở BIN bằng editor để tìm tên biến: trong BIN không có tên.

**Kết quả mong đợi:** có firmware.bin dài 436 byte.

### Bước 2 – Xem byte của .data trong ELF

```bash
arm-none-eabi-objdump -s -j .data build/flash/firmware.elf
```

Cột trái là VMA (0x20000000), không phải vị trí trong BIN. Bốn byte là `5aa53412`.

**Kết quả mong đợi:** thấy `5aa53412`.

### Bước 3 – Đọc đầu BIN: bảng vector

```bash
od -An -tx1 -v build/flash/firmware.bin
xxd -l 8 build/flash/firmware.bin
```

- Bốn byte đầu `00 50 00 20` là 0x20005000: giá trị stack ban đầu, đúng `_estack`.
- Bốn byte tiếp `6d 01 00 08` là 0x0800016d: Reset_Handler cộng bit Thumb.

**Kết quả mong đợi:** hai word đầu khớp `_estack` và entry point.

### Bước 4 – Tính offset rồi đọc đúng bốn byte

```text
offset = LMA(.data) − địa chỉ nền = 0x080001B0 − 0x08000000 = 0x1B0 = 432
```

```bash
printf "%d\n" $((0x080001B0 - 0x08000000))
od -An -tx1 -j 432 -N 4 build/flash/firmware.bin
xxd -s 432 -l 4 build/flash/firmware.bin
```

Nếu LMA trong build của bạn khác, thay 432 bằng số bạn tính được.

**Kết quả mong đợi:** `5a a5 34 12`.

### Bước 5 – Cùng dãy byte có thể xuất hiện nhiều lần

```bash
od -An -tx1 -v build/flash/firmware.bin | grep -c "5a a5 34 12"
```

Ở lần chạy này, dãy byte xuất hiện 2 lần. Lần kia nằm trong literal pool của CheckMemory: hằng dùng để so sánh. Vì vậy phải tìm bằng LMA và offset, không tìm bằng cách dò byte.

**Kết quả mong đợi:** 2.

### Bước 6 – Kích thước BIN

BIN dài 436 byte = 432 byte vector, mã + 4 byte giá trị đầu của .data. 16 byte .bss không có trong BIN, vì startup tự xóa vùng đó.

## Ví dụ output thật

**1. Kích thước và nội dung .data**

```text
436 build/flash/firmware.bin
```

(lệnh: `stat -c "%s %n" build/flash/firmware.bin`)

```text
Contents of section .data:
 20000000 5aa53412                             Z.4.            
```

**2. Đầu và cuối BIN**

```text
 00 50 00 20 6d 01 00 08 97 01 00 08 97 01 00 08
 97 01 00 08 97 01 00 08 97 01 00 08 00 00 00 00
 00 00 00 00 00 00 00 00 00 00 00 00 97 01 00 08
 97 01 00 08 00 00 00 00 97 01 00 08 97 01 00 08
```

(4 dòng đầu, lệnh `od -An -tx1 -v ... | head -4`)

```text
 ff f7 ac ff fe e7 ff f7 fe bf 00 00 b0 01 00 08
 00 00 00 20 04 00 00 20 04 00 00 20 14 00 00 20
 5a a5 34 12
```

(3 dòng cuối, lệnh `od -An -tx1 -v ... | tail -3`)

**3. Offset và bốn byte**

```text
432
 5a a5 34 12
000001b0: 5aa5 3412                                Z.4.
```

**4. Số lần dãy byte xuất hiện**

```text
2
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** BIN chứa tên biến và địa chỉ. → **Thực tế:** BIN chỉ là byte thô, không có symbol.
- **Hiểu sai:** Cột địa chỉ của objdump -s là vị trí trong BIN. → **Thực tế:** đó là VMA; vị trí trong BIN tính bằng LMA.
- **Hiểu sai:** 0x1234A55A được lưu là 12 34 a5 5a. → **Thực tế:** little-endian lưu 5a a5 34 12.
- **Hiểu sai:** Thấy dãy byte giống thì đó là biến. → **Thực tế:** cùng giá trị có thể nằm trong literal pool.
- **Hiểu sai:** BIN có 16 byte 0 cho .bss. → **Thực tế:** .bss không nằm trong BIN; startup xóa nó lúc chạy.
- **Hiểu sai:** Kích thước BIN luôn bằng tổng cột size. → **Thực tế:** layout khác có thể có khoảng trống; phải đo tệp thật.

## Tự kiểm tra

1. **Offset của MemorySections_Init trong BIN được tính thế nào?** Đáp án: LMA của .data trừ 0x08000000; ở đây 432.
2. **Bốn byte đầu của BIN nghĩa là gì?** Đáp án: 0x20005000, giá trị stack ban đầu (_estack).
3. **Vì sao BIN dài 436 byte mà không phải 452?** Đáp án: 16 byte .bss không có trong BIN.
4. **Vì sao dãy 5a a5 34 12 xuất hiện hai lần?** Đáp án: một lần là giá trị đầu của biến, một lần là hằng so sánh trong literal pool.
5. **GDB nên mở tệp nào để biết tên biến?** Đáp án: firmware.elf, vì BIN không có symbol.

## Tóm tắt

- objcopy trích byte cần nạp từ ELF thành BIN.
- BIN không có tên, không có địa chỉ.
- Offset trong BIN = LMA − địa chỉ nền.
- Giá trị lưu little-endian.
- .bss không chiếm byte trong BIN.

## Đọc tiếp

Chương 09: theo một biến và một lời gọi hàm qua cả chuỗi build, rồi quan sát startup bằng GDB.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
