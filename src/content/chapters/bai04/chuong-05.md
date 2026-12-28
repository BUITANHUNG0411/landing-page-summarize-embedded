---
status: ai-draft
---
# Chương 05 – Đọc startup assembly theo thứ tự chạy

> Bạn sẽ học: đọc Reset_Handler: lấy địa chỉ, copy .data, xóa .bss, gọi main · Cần biết trước: chương 03 và 04 · Đầu vào → Công cụ → Đầu ra: startup_stm32f103.s, firmware.elf → nl, objdump -d → luồng chạy của startup

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Startup chỉ có khoảng 15 lệnh. Đọc hiểu từng lệnh, bạn sẽ biết chính xác CPU làm gì trước main. Chương 08 và 09 sẽ bước qua đúng các lệnh này.

## Khái niệm cần nắm

| Thành phần | Ý nghĩa |
|---|---|
| `.syntax unified`, `.cpu`, `.thumb` | Chọn cú pháp, lõi, tập lệnh |
| `.section` | Chọn section để đặt nội dung |
| `.word` | Tạo một word dữ liệu, ví dụ một entry vector |
| `.rept 43` | Assembler lặp lại 43 lần lúc dịch, không phải vòng lặp CPU |
| `.global` | Cho linker và GDB thấy tên |
| `.thumb_func` | Đánh dấu điểm vào hàm Thumb |
| LDR, STR, CMP, B, BL | Lệnh CPU thật |

- `ldr r0, =_sidata`: đưa **giá trị địa chỉ** _sidata vào r0. Disassembly hiện thành `ldr r0, [pc, #...]` đọc từ literal pool.
- `ldr r3, [r0], #4`: đọc word tại r0 cũ vào r3, **rồi** r0 tăng 4 (post-index).
- `bcs`: thoát khi so sánh không dấu thấy r1 ≥ r2. Disassembler có thể viết `bhs`.

## Thực hành từng bước

### Bước 1 – Đọc source

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
nl -ba startup/startup_stm32f103.s
```

### Bước 2 – Đọc mã máy của Reset_Handler

```bash
arm-none-eabi-objdump -d build/flash/firmware.elf | sed -n "/<Reset_Handler>:/,/<Default_Handler>:/p"
```

ELF được tạo ở chương 06. Đọc theo thứ tự:

- Ba `ldr` đầu nạp r0 = _sidata, r1 = _sdata, r2 = _edata.
- Vòng copy: `cmp r1, r2` → `bcs` thoát → `ldr r3, [r0], #4` → `str r3, [r1], #4` → `b` quay lại.
- Startup_Data_Done: r0 = _sbss, r1 = _ebss, r2 = 0.
- Vòng xóa: `cmp r0, r1` → `bcs` thoát → `str r2, [r0], #4` → `b` quay lại.
- Startup_Bss_Done: `bl main`. Nếu main trả về, `b.n` tại chỗ giữ CPU lại.
- Cuối hàm là literal pool: năm word chứa 0x080001a0, 0x20000000, 0x20000004, 0x20000004, 0x20000014.

**Kết quả mong đợi:** nối được mỗi word trong literal pool với một symbol biên.

## Ví dụ output thật

```text
08000154 <Reset_Handler>:
 8000154:	480c      	ldr	r0, [pc, #48]	@ (8000188 <Startup_Bss_Done+0x8>)
 8000156:	490d      	ldr	r1, [pc, #52]	@ (800018c <Startup_Bss_Done+0xc>)
 8000158:	4a0d      	ldr	r2, [pc, #52]	@ (8000190 <Startup_Bss_Done+0x10>)

0800015a <Startup_Data_Copy>:
 800015a:	4291      	cmp	r1, r2
 800015c:	f080 8006 	bcs.w	800016c <Startup_Data_Done>
 8000160:	f850 3b04 	ldr.w	r3, [r0], #4
 8000164:	f841 3b04 	str.w	r3, [r1], #4
 8000168:	f7ff bff7 	b.w	800015a <Startup_Data_Copy>

0800016c <Startup_Data_Done>:
 800016c:	4809      	ldr	r0, [pc, #36]	@ (8000194 <Startup_Bss_Done+0x14>)
 800016e:	490a      	ldr	r1, [pc, #40]	@ (8000198 <Startup_Bss_Done+0x18>)
 8000170:	2200      	movs	r2, #0

08000172 <Startup_Bss_Clear>:
 8000172:	4288      	cmp	r0, r1
 8000174:	f080 8004 	bcs.w	8000180 <Startup_Bss_Done>
 8000178:	f840 2b04 	str.w	r2, [r0], #4
 800017c:	f7ff bff9 	b.w	8000172 <Startup_Bss_Clear>

08000180 <Startup_Bss_Done>:
 8000180:	f7ff ffb4 	bl	80000ec <main>
 8000184:	e7fe      	b.n	8000184 <Startup_Bss_Done+0x4>
 8000186:	0000      	.short	0x0000
 8000188:	080001a0 	.word	0x080001a0
 800018c:	20000000 	.word	0x20000000
 8000190:	20000004 	.word	0x20000004
 8000194:	20000004 	.word	0x20000004
 8000198:	20000014 	.word	0x20000014
```

Đây là bản build dùng tệp startup đã vá ở chương 06. Các lệnh nhảy ra dạng `.w` (4 byte) vì nhãn đích là symbol toàn cục.

## Lỗi hiểu thường gặp

- **Hiểu sai:** .rept 43 là vòng lặp CPU chạy 43 lần. → **Thực tế:** assembler lặp lúc dịch để tạo 43 entry.
- **Hiểu sai:** ldr r0, =_sidata đọc dữ liệu tại _sidata. → **Thực tế:** nó chỉ đưa địa chỉ vào r0.
- **Hiểu sai:** Sau ldr r3, [r0], #4 thì r3 là word tại r0 mới. → **Thực tế:** r3 là word tại r0 cũ; r0 tăng sau.
- **Hiểu sai:** Vòng xóa cũng đọc Flash. → **Thực tế:** vòng xóa chỉ ghi r2 = 0 vào SRAM.
- **Hiểu sai:** main trả về thì CPU chạy tiếp lung tung. → **Thực tế:** lệnh b tại chỗ ngay sau bl main giữ CPU lại.
- **Hiểu sai:** Startup này cấu hình clock và ngoại vi. → **Thực tế:** nó chỉ copy, xóa và gọi main.

## Tự kiểm tra

1. **Ba thanh ghi nào được chuẩn bị cho vòng copy?** Đáp án: r0 = _sidata, r1 = _sdata, r2 = _edata.
2. **Vòng copy thoát khi nào?** Đáp án: khi r1 lớn hơn hoặc bằng r2 (so sánh không dấu).
3. **Vòng xóa ghi giá trị gì?** Đáp án: r2, bằng 0.
4. **Nếu main trả về, CPU đi đâu?** Đáp án: vào lệnh b tại chỗ ngay sau bl main.
5. **Literal pool ở cuối Reset_Handler dùng để làm gì?** Đáp án: chứa các địa chỉ biên mà lệnh ldr r0, =... đọc vào.

## Tóm tắt

- Startup: lấy địa chỉ → copy .data → xóa .bss → gọi main.
- ldr =symbol lấy địa chỉ; ldr [r0] mới đọc dữ liệu.
- Post-index: truy cập ở địa chỉ cũ rồi mới tăng.
- Lệnh assembler như .rept, .word chạy lúc dịch, không chạy trên CPU.

## Đọc tiếp

Chương 06: build thủ công và đọc ELF.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
