---
status: ai-draft
---
# Chương 10 – Từ API tới instruction STR

> Bạn sẽ học: tìm hai lệnh STR ghi BSRR trong Gpio_WritePin và đọc địa chỉ hiệu dụng · Cần biết trước: chương 09, Bài 03 · Đầu vào → Công cụ → Đầu ra: firmware.elf → objdump → STR ở 0x080003FA và 0x08000408

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một dòng C sinh nhiều LDR, STR. Bạn phải tìm đúng lệnh STR thật sự ghi MMIO, không nhầm với STR lưu biến trên stack.

## Khái niệm cần nắm

- Hai nhánh của `Gpio_WritePin` đều có `str r2, [r3, #16]`: r3 giữ base GPIOC, offset 16 = 0x10 chọn BSRR, r2 giữ mask.
- Nhánh HIGH: r2 = 1 << pin. Nhánh LOW: `adds r3, #16` trước rồi r2 = 1 << (pin + 16).
- Các `str r3, [r7, #...]` là lưu biến local trên stack, **không** phải ghi MMIO.
- Ở entry, trước prologue, đọc tham số qua r0, r1, r2 (ABI): Port = 2, Pin = 13, Level = 0.
- **Khác giáo trình**: giáo trình (GCC 10.3.1) ghi STR nhánh HIGH ở 0x080003F2, nhánh LOW ở 0x08000400. Bản GCC 15.2 này: 0x080003FA và 0x08000408. Luôn dùng địa chỉ của ELF bạn vừa build.

## Thực hành từng bước

### Bước 1 – Tìm STR ghi offset 16

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
arm-none-eabi-objdump -d build/firmware.elf | sed -n "/<Gpio_WritePin>:/,/^$/p" | grep -nE "str.*#16\]"
```

### Bước 2 – Xem hai nhánh

```bash
arm-none-eabi-objdump -d build/firmware.elf | sed -n "/<Gpio_WritePin>:/,/^$/p" | sed -n "36,48p"
```

**Kết quả mong đợi:** hai `str r2, [r3, #16]`, nhánh LOW có `adds r3, #16` phía trước.

## Cần mạch – tạm bỏ qua

- `delete`, `monitor reset halt`, `thbreak Gpio_Init`, `continue`, `finish`, `hbreak *Gpio_WritePin`, `continue`, `disassemble /r Gpio_WritePin`, `info registers r0 r1 r2 r3 pc`.
- Dừng trước STR nhánh LOW: `delete`, `thbreak *0x08000408` (địa chỉ của bản này), `continue`, `x/i $pc`, `print /x ($r3 + 0x10)`, `print /x $r2`, đọc ODR13, `stepi`, đọc lại ODR13.
- Mong đợi: địa chỉ hiệu dụng 0x40011010, r2 = 0x20000000, ODR13 từ 1 thành 0 sau stepi. Chưa chạy trên board.

## Ví dụ output thật

```text
41: 80003fa:	611a      	str	r2, [r3, #16]
48: 8000408:	611a      	str	r2, [r3, #16]
```

```text
 80003f0:	d105      	bne.n	80003fe <Gpio_WritePin+0x56>
 80003f2:	2201      	movs	r2, #1
 80003f4:	68bb      	ldr	r3, [r7, #8]
 80003f6:	409a      	lsls	r2, r3
 80003f8:	68fb      	ldr	r3, [r7, #12]
 80003fa:	611a      	str	r2, [r3, #16]
 80003fc:	e005      	b.n	800040a <Gpio_WritePin+0x62>
 80003fe:	68bb      	ldr	r3, [r7, #8]
 8000400:	3310      	adds	r3, #16
 8000402:	2201      	movs	r2, #1
 8000404:	409a      	lsls	r2, r3
 8000406:	68fb      	ldr	r3, [r7, #12]
 8000408:	611a      	str	r2, [r3, #16]
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Thấy chữ STR là lệnh ghi MMIO. → **Thực tế:** nhiều STR chỉ lưu biến trên stack.
- **Hiểu sai:** Dùng địa chỉ 0x08000400 của giáo trình. → **Thực tế:** compiler khác cho địa chỉ khác.
- **Hiểu sai:** Tham số C ở entry luôn đúng. → **Thực tế:** trước prologue, đọc r0, r1, r2.
- **Hiểu sai:** Offset 16 là pin 16. → **Thực tế:** 16 = 0x10 là offset BSRR.
- **Hiểu sai:** Một dòng C là một lệnh máy. → **Thực tế:** một dòng C có thể sinh nhiều lệnh.

## Tự kiểm tra

1. **STR nhánh LOW nằm ở đâu trong bản build này?** Đáp án: ở 0x08000408.
2. **r3 + 0x10 phải bằng bao nhiêu?** Đáp án: 0x40011010, tức GPIOC_BSRR.
3. **r2 trước STR nhánh LOW là bao nhiêu?** Đáp án: 0x20000000.
4. **Ở entry Gpio_WritePin, r1 giữ gì?** Đáp án: Pin, bằng 13.
5. **Vì sao nhánh LOW có adds r3, #16?** Đáp án: để dịch mask lên nửa RESET của BSRR.

## Tóm tắt

- Hai STR ghi BSRR.
- Nhánh LOW cộng 16 vào số bit.
- Địa chỉ phụ thuộc compiler.
- Bước stepi cần board.

## Đọc tiếp

Chương 11: kết thúc phiên và xử lý lỗi.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
