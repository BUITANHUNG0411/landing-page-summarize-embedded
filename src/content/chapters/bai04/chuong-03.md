---
status: ai-draft
---
# Chương 03 – Reset, alias Flash và bảng vector

> Bạn sẽ học: CPU lấy MSP và điểm bắt đầu từ đâu sau reset · Cần biết trước: chương 02 · Đầu vào → Công cụ → Đầu ra: firmware.elf → objdump -s → hai word vector đầu

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Sau reset, CPU chưa biết gì về C. Nó chỉ đọc hai word đầu của bảng vector: giá trị stack ban đầu và địa chỉ Reset_Handler. Chương này đọc hai word đó trong ELF. ELF được tạo ở chương 06; bạn có thể làm chương 06 trước rồi quay lại.

## Khái niệm cần nắm

- **BOOT0 = 0**: STM32F103 khởi động từ Main Flash. Flash được ánh xạ thêm ở địa chỉ 0x00000000 (alias), cùng nội dung với 0x08000000. Không phải hai bản firmware.
- **Word 0 (+0x00)**: `_estack`, giá trị MSP ban đầu = 0x20005000.
- **Word 1 (+0x04)**: reset vector, địa chỉ Reset_Handler với **bit 0 = 1** (Thumb).
- **Little-endian**: byte thấp ở địa chỉ thấp. `00 50 00 20` là 0x20005000.

| Entry | Nội dung |
|---:|---|
| 0 | MSP ban đầu |
| 1 | Reset_Handler |
| 2–6 | NMI và các fault, trỏ Default_Handler |
| 7–10, 13 | Reserved, bằng 0 |
| 11, 12, 14, 15 | SVCall, DebugMonitor, PendSV, SysTick |
| 16–58 | 43 IRQ, trỏ Default_Handler |

Tổng 59 word = 236 byte = 0xEC.

## Thực hành từng bước

### Bước 1 – Đọc hai word đầu

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
arm-none-eabi-objdump -s -j .isr_vector build/flash/firmware.elf
```

- Byte đầu: `00 50 00 20` → 0x20005000.
- Bốn byte tiếp: `55 01 00 08` → 0x08000155.
- Lệnh đầu của Reset_Handler ở 0x08000154. Chênh 1 vì bit Thumb.

**Kết quả mong đợi:** MSP 0x20005000, reset vector 0x08000155.

### Bước 2 – Các entry còn lại

Word thứ ba trở đi là `9d 01 00 08` → 0x0800019d: Default_Handler (0x0800019c) cộng bit Thumb. Các word bằng 0 là chỗ Reserved. Bài không bật IRQ; Default_Handler chỉ là vòng lặp vô hạn.

## Ví dụ output thật

```text
Contents of section .isr_vector:
 8000000 00500020 55010008 9d010008 9d010008  .P. U...........
 8000010 9d010008 9d010008 9d010008 00000000  ................
```

(hai dòng đầu của phần nội dung)

## Lỗi hiểu thường gặp

- **Hiểu sai:** 0x00000000 và 0x08000000 chứa hai firmware. → **Thực tế:** đó là hai địa chỉ của cùng Flash khi BOOT0 = 0.
- **Hiểu sai:** .word _estack là lệnh gán SP. → **Thực tế:** đó là dữ liệu; CPU tự nạp MSP từ word này khi reset.
- **Hiểu sai:** Reset vector 0x08000155 là địa chỉ lẻ sai. → **Thực tế:** bit 0 = 1 đánh dấu Thumb; lệnh thật ở 0x08000154.
- **Hiểu sai:** Hai word vector đầu là hai lệnh CPU. → **Thực tế:** chúng là hai giá trị địa chỉ.
- **Hiểu sai:** 0x20005000 là ô nhớ cuối SRAM. → **Thực tế:** byte cuối là 0x20004FFF.

## Tự kiểm tra

1. **Word 0 của bảng vector chứa gì?** Đáp án: MSP ban đầu, 0x20005000.
2. **Vì sao reset vector là 0x08000155 mà Reset_Handler ở 0x08000154?** Đáp án: bit 0 = 1 đánh dấu mã Thumb.
3. **Bảng vector dài bao nhiêu byte?** Đáp án: 236 byte, 59 word.
4. **Byte 00 50 00 20 đọc thành giá trị nào?** Đáp án: 0x20005000, theo little-endian.
5. **BOOT0 = 0 chọn khởi động từ đâu?** Đáp án: Main Flash.

## Tóm tắt

- CPU đọc MSP và địa chỉ reset từ hai word đầu.
- Reset vector mang bit Thumb.
- Bảng vector 59 word ở đầu Flash.
- Little-endian: byte thấp trước.

## Đọc tiếp

Chương 04: linker bố trí bộ nhớ và cung cấp symbol.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
