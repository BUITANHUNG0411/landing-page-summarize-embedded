---
status: ai-draft
---
# Chương 05 – Đọc một frame từ disassembly

> Bạn sẽ học: đọc prologue, epilogue và vị trí từng local trong frame · Cần biết trước: chương 03 và 04 · Đầu vào → Công cụ → Đầu ra: firmware.elf → objdump --disassemble → bảng layout frame

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Kích thước một frame không suy ra được từ số biến trong C. Bạn phải đọc lệnh compiler thật sự sinh ra. Từ đó bạn biết mỗi lời gọi tốn bao nhiêu byte stack và mỗi local nằm ở đâu.

## Khái niệm cần nắm

- **push {r7, lr}**: cất hai thanh ghi, SP giảm 8 byte.
- **sub sp, #24**: dành thêm 24 byte, SP giảm tiếp.
- **add r7, sp, #0**: dùng r7 làm mốc, bằng SP sau prologue.
- **[r7, #16]**: ô nhớ tại địa chỉ r7 + 16.
- **pop {r7, pc}**: lấy lại r7 và đưa địa chỉ quay về vào PC, SP tăng 8.
- **objdump --disassemble=TÊN**: chỉ dịch ngược một hàm.

## Thực hành từng bước

### Bước 1 – Dịch ngược hai hàm

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
arm-none-eabi-objdump -d --disassemble=SumRecursive build/flash/firmware.elf
arm-none-eabi-objdump -d --disassemble=SumLoop build/flash/firmware.elf
```

objdump chỉ đọc ELF, CPU không chạy. Tìm theo tên hàm, đừng gõ địa chỉ mẫu vào debugger.

### Bước 2 – Tính kích thước frame của SumRecursive

- `push {r7, lr}`: 8 byte.
- `sub sp, #24`: 24 byte.
- Tổng: **8 + 24 = 32 byte** cho mỗi lời gọi.

### Bước 3 – Đối chiếu local với ô nhớ

Lệnh `str r0, [r7, #4]` cất Level. `str r3, [r7, #16]` sau phép cộng là Local. `str r0, [r7, #12]` sau `bl` là Child. `str r3, [r7, #20]` là Result.

| Offset từ SP | Nội dung |
|---:|---|
| +0 đến +3 | Không dùng |
| +4 đến +7 | Level |
| +8 đến +11 | Không dùng |
| +12 đến +15 | Child (chỉ có giá trị sau lời gọi con) |
| +16 đến +19 | Local |
| +20 đến +23 | Result |
| +24 đến +27 | r7 của hàm gọi |
| +28 đến +31 | LR được cất |

Local chỉ 4 byte, nhưng cả frame là 32 byte.

### Bước 4 – Lời gọi và phần trả về

- Trước `bl`: `subs r3, #1` rồi `mov r0, r3` chuẩn bị Level − 1 trong r0.
- Sau `bl`: `str r0, [r7, #12]` mới ghi kết quả vào Child. Vừa quay về chưa có nghĩa Child đã được gán.
- Cuối hàm: Result vào r0, `adds r7, #24` và `mov sp, r7` thu hồi 24 byte, `pop {r7, pc}` quay về.

### Bước 5 – So với SumLoop

SumLoop dùng `push {r7}` và `sub sp, #28`: cũng 4 + 28 = 32 byte. Nó không gọi hàm nào, nên không cất LR và trả về bằng `bx lr`.

## Ví dụ output thật

```text
080000ec <SumRecursive>:
 80000ec:	b580      	push	{r7, lr}
 80000ee:	b086      	sub	sp, #24
 80000f0:	af00      	add	r7, sp, #0
 80000f2:	6078      	str	r0, [r7, #4]
 80000f4:	4b0e      	ldr	r3, [pc, #56]	@ (8000130 <SumRecursive+0x44>)
 80000f6:	681b      	ldr	r3, [r3, #0]
 80000f8:	687a      	ldr	r2, [r7, #4]
 80000fa:	4413      	add	r3, r2
 80000fc:	613b      	str	r3, [r7, #16]
 80000fe:	687b      	ldr	r3, [r7, #4]
 8000100:	2b00      	cmp	r3, #0
 8000102:	d00a      	beq.n	800011a <SumRecursive+0x2e>
 8000104:	687b      	ldr	r3, [r7, #4]
 8000106:	3b01      	subs	r3, #1
 8000108:	4618      	mov	r0, r3
 800010a:	f7ff ffef 	bl	80000ec <SumRecursive>
 800010e:	60f8      	str	r0, [r7, #12]
```

(đầu hàm, 17 dòng đầu của output)

```text
 8000124:	697b      	ldr	r3, [r7, #20]
 8000126:	4618      	mov	r0, r3
 8000128:	3718      	adds	r7, #24
 800012a:	46bd      	mov	sp, r7
 800012c:	bd80      	pop	{r7, pc}
```

```text
08000138 <SumLoop>:
 8000138:	b480      	push	{r7}
 800013a:	b087      	sub	sp, #28
 800013c:	af00      	add	r7, sp, #0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Frame chỉ gồm các biến local. → **Thực tế:** frame còn có thanh ghi được cất và ô căn chỉnh.
- **Hiểu sai:** Ba local 4 byte thì frame 12 byte. → **Thực tế:** frame của SumRecursive là 32 byte.
- **Hiểu sai:** Vừa quay về từ bl là Child đã có giá trị. → **Thực tế:** lệnh str ngay sau bl mới ghi vào Child.
- **Hiểu sai:** Mọi hàm có prologue giống nhau. → **Thực tế:** SumLoop không cất LR vì không gọi hàm khác.
- **Hiểu sai:** #24 là địa chỉ. → **Thực tế:** # là giá trị tức thời; [r7, #4] mới là ô nhớ.
- **Hiểu sai:** Layout này đúng với mọi compiler. → **Thực tế:** nó thuộc đúng compiler và cấu hình -O0 này.

## Tự kiểm tra

1. **Một lời gọi SumRecursive dùng bao nhiêu byte stack?** Đáp án: 32 byte (8 từ push, 24 từ sub).
2. **Local nằm ở offset nào so với SP?** Đáp án: +16.
3. **Lệnh nào ghi kết quả của lời gọi con vào Child?** Đáp án: str r0, [r7, #12] ngay sau bl.
4. **Vì sao SumLoop không cất LR?** Đáp án: nó không gọi hàm khác nên LR không bị ghi đè.
5. **pop {r7, pc} làm gì?** Đáp án: lấy lại r7, đưa địa chỉ quay về vào PC và tăng SP 8 byte.

## Tóm tắt

- Đọc kích thước frame từ push và sub.
- SumRecursive và SumLoop đều dùng 32 byte.
- Mỗi local có một offset cố định trong bản build này.
- Kết quả hàm con về qua r0, rồi mới được ghi vào Child.
- Epilogue khôi phục SP của hàm gọi.

## Đọc tiếp

Chương 06: chạy firmware và dừng ở main.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
