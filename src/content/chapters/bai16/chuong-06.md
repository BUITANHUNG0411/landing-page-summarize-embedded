---
status: ai-draft
---
# Chương 06 – Quan sát trên STM32 bằng GDB, tách rõ bằng chứng

> Bạn sẽ học: dùng GDB với OpenOCD để đọc record và biến runtime, và kiểm trước trên ELF những địa chỉ sẽ dùng · Cần biết trước: Chương 04, Chương 05 · Đầu vào → Công cụ → Đầu ra: firmware.elf → gdb-multiarch, objdump → địa chỉ hàm, vòng lặp cuối, biến

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Chỉ GDB trên chip thật mới cho biết trang Flash của board có gì. Trước khi nối board, kiểm trên ELF những địa chỉ breakpoint và biến sẽ dùng.

## Khái niệm cần nắm

- Công cụ: `gdb-multiarch`, OpenOCD, ST-Link. `monitor reset halt` reset rồi dừng, chưa chạy ứng dụng; `continue` mới chạy.
- OpenOCD phải nhận target và mở port 3333. Không mở OpenOCD thứ hai cùng ST-Link.
- Board có DPIDR khác mặc định (course gặp `0x2BA01477`): `set CPUTAPID` phải đặt trước `-f target/stm32f1x.cfg`. Không kết luận nhà sản xuất từ ID.
- `thbreak FlashRecord_Decode` chỉ dừng nếu Init và ReadWords đã OK. Không dừng thì dùng Ctrl+C.
- `x/3wx 0x0800FC00` đọc ba word; `x/12bx` đọc 12 byte; `x/hx 0x1FFFF7E0` đọc Flash-size (mong đợi 0x0040 = 64 KiB).
- Firmware đang chạy phải khớp ELF nạp vào GDB (`compare-sections`).
- Nhánh record hợp lệ và checksum sai được course thử bằng cách sửa **buffer SRAM** qua GDB, không sửa Flash. Đó không chứng minh record lưu bền.
- Địa chỉ breakpoint và `r0` chỉ đúng với binary đã dùng.
- Trước mọi lần nạp: đúng board, backup trang cấu hình, biết công cụ erase gì, verify và đọc lại trang cấu hình. Kết thúc bằng `detach`, `quit`.

## Thực hành từng bước

### Bước 1 – Địa chỉ các hàm trong bản build này

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
make OPT=-Og all >/dev/null 2>&1; gdb-multiarch -q -nx -batch -ex "info address main" -ex "info address Flash_Init" -ex "info address Flash_ReadWords" -ex "info address FlashRecord_Decode" output/gnu/Og/firmware.elf
```

**Kết quả mong đợi:** course dùng FlashRecord_Decode ở 0x080002C0; bản build này lệch vì kích thước code khác.

### Bước 2 – Vòng while (1) cuối main

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
arm-none-eabi-objdump -d output/gnu/Og/firmware.elf | awk "/<main>:/,/<Flash_Init>:/" | grep -E "nop|b\.n" | head -2
```

**Kết quả mong đợi:** course dừng ở PC 0x08000170 trong vòng này.

### Bước 3 – Địa chỉ các biến sẽ đọc

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
arm-none-eabi-nm -n -S output/gnu/Og/firmware.elf | grep -E " [BbDd] (ActiveValue|LastFlashResult|ValueFromFlash|LastRecordResult|IsInitialized|ActiveConfig)$"
```

## Cần mạch – tạm bỏ qua

- Nối ST-Link qua SWD, GND chung; chạy `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c "adapter speed 100" -c "bindto 127.0.0.1"`.
- Trong GDB: `target remote 127.0.0.1:3333`, `monitor reset halt`, `thbreak main`, `continue`, rồi `thbreak FlashRecord_Decode`, `continue`.
- Kết quả mong đợi với trang cấu hình trống (course đo): `IsInitialized` 1, `LastFlashResult` FLASH_OK, `LastRecordResult` FLASH_RECORD_INVALID_MAGIC, `ActiveValue` 0x7B (123), `ValueFromFlash` 0, `x/3wx 0x0800FC00` ba word 0xFFFFFFFF.
- Kết quả mong đợi khi sửa buffer SRAM thành record hợp lệ: FLASH_RECORD_OK, ActiveValue 0xDEADBEEF, ValueFromFlash 1. Khi Value 0xDEADBEEE với checksum cũ: FLASH_RECORD_INVALID_CHECKSUM, ActiveValue 123.
- Chưa chạy trên board.

## Ví dụ output thật

```text
Symbol "main" is a function at address 0x8000154.
Symbol "Flash_Init" is a function at address 0x80001c8.
Symbol "Flash_ReadWords" is a function at address 0x8000254.
Symbol "FlashRecord_Decode" is a function at address 0x80002bc.
```

```text
 8000170:	bf00      	nop
 8000172:	e7fd      	b.n	8000170 <main+0x1c>
```

```text
20000000 00000004 D ActiveValue
20000004 00000001 D LastFlashResult
20000008 00000001 B ValueFromFlash
20000009 00000001 B LastRecordResult
2000000a 00000001 b IsInitialized
2000000c 00000008 b ActiveConfig
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Breakpoint decoder không dừng là debugger hỏng. → **Thực tế:** Init hoặc Read có thể đã lỗi nên decoder không chạy.
- **Hiểu sai:** Sửa buffer SRAM qua GDB là đã có record trong Flash. → **Thực tế:** chỉ chứng minh decoder chạy đúng trên Cortex-M3.
- **Hiểu sai:** Dùng lại địa chỉ breakpoint của course cho mọi build. → **Thực tế:** địa chỉ đổi theo binary; tra lại trên ELF.
- **Hiểu sai:** ELF khác phiên bản vẫn đọc biến đúng. → **Thực tế:** phải khớp firmware đang chạy.

## Tự kiểm tra

1. **monitor reset halt có chạy logic ứng dụng không?** Đáp án: Không; CPU reset rồi dừng, phải continue mới chạy.
2. **set CPUTAPID phải đặt ở đâu?** Đáp án: trước -f target/stm32f1x.cfg.
3. **x/hx 0x1FFFF7E0 trên chip 64 KiB cho giá trị gì?** Đáp án: 0x0040, tức 64 KiB.

## Tóm tắt

- Kiểm địa chỉ trên ELF trước.
- GDB đọc chip, không ghi.
- Tách bằng chứng Flash và SRAM.

## Đọc tiếp

Chương 07 – Giới hạn thiết kế, chẩn đoán và kết luận

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
