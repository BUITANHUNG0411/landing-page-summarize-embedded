---
status: ai-draft
---
# Chương 04 – Linker bố trí bộ nhớ và cung cấp symbol

> Bạn sẽ học: các symbol biên _sidata, _sdata, _edata, _sbss, _ebss đến từ đâu · Cần biết trước: Bài 02 chương 06 · Đầu vào → Công cụ → Đầu ra: stm32f103c8.ld, firmware.elf → nl, nm → địa chỉ các biên

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Startup không biết .data và .bss nằm ở đâu. Linker tính các địa chỉ đó và đặt tên cho chúng. Startup chỉ dùng các tên này.

## Khái niệm cần nắm

- **VMA**: địa chỉ khi chạy (SRAM). **LMA**: địa chỉ cất giá trị đầu (Flash).
- `.data > RAM AT > FLASH`: .data chạy ở SRAM, giá trị đầu cất trong Flash.
- **Symbol biên** là tên của một địa chỉ, không phải biến C chứa địa chỉ.

| Symbol | Ý nghĩa | Thanh ghi trong startup |
|---|---|---|
| `_sidata` | Đầu giá trị đầu .data trong Flash | r0, nguồn copy |
| `_sdata` | Đầu .data trong SRAM | r1, đích copy |
| `_edata` | Ngay sau .data | r2, giới hạn copy |
| `_sbss` | Đầu .bss | r0, đích xóa |
| `_ebss` | Ngay sau .bss | r1, giới hạn xóa |
| `_estack` | Đỉnh stack | word 0 của bảng vector |

- Vòng copy xử lý `[_sdata, _edata)`, vòng xóa xử lý `[_sbss, _ebss)`. Địa chỉ cuối **không** được ghi.
- `ASSERT((_end + _Min_Stack_Size) <= _estack, ...)` kiểm tra lúc link còn ít nhất 1024 byte. Nó không giới hạn stack ở 1024 byte và không theo dõi stack lúc chạy.

## Thực hành từng bước

### Bước 1 – Đọc linker script

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
nl -ba linker/stm32f103c8.ld
```

Tìm khối MEMORY, `_estack`, `_Min_Stack_Size`, khối .data với `_sdata`, `_edata`, dòng `_sidata = LOADADDR(.data)`, khối .bss với `_sbss`, `_ebss`, và ASSERT.

### Bước 2 – Đọc giá trị các symbol trong ELF

```bash
arm-none-eabi-nm -n build/flash/firmware.elf | grep -v " W "
```

ELF được tạo ở chương 06.

- `_sidata` = 0x080001a0 (Flash), `_sdata` = 0x20000000, `_edata` = 0x20000004: .data dài 4 byte.
- `_sbss` = 0x20000004, `_ebss` = 0x20000014: .bss dài 16 byte.
- `_Min_Stack_Size` là `A` (absolute): một con số 0x400, không phải địa chỉ trong bộ nhớ.

**Kết quả mong đợi:** .data 4 byte, .bss 16 byte.

## Ví dụ output thật

```text
00000400 A _Min_Stack_Size
08000000 R __isr_vector
080000ec T main
08000154 T Reset_Handler
0800015a T Startup_Data_Copy
0800016c T Startup_Data_Done
08000172 T Startup_Bss_Clear
08000180 T Startup_Bss_Done
0800019c T Default_Handler
080001a0 A _sidata
20000000 D Data
20000000 D _sdata
20000004 D _edata
20000004 B _sbss
20000004 B Zero
20000008 B DataOk
2000000c B BssOk
20000010 B Count
20000014 B _ebss
20000018 B _end
20005000 R _estack
```

Bốn nhãn Startup_ mang chữ T vì bản build này dùng tệp startup đã vá ở chương 06.

## Lỗi hiểu thường gặp

- **Hiểu sai:** _sidata là một biến chứa địa chỉ. → **Thực tế:** _sidata chính là địa chỉ, không chiếm ô nhớ.
- **Hiểu sai:** Vòng copy ghi cả ô tại _edata. → **Thực tế:** _edata là ranh giới không được ghi.
- **Hiểu sai:** ASSERT giới hạn stack ở 1024 byte. → **Thực tế:** nó chỉ kiểm tra khoảng trống lúc link.
- **Hiểu sai:** Linker copy .data. → **Thực tế:** linker tính địa chỉ; startup copy khi CPU chạy.
- **Hiểu sai:** .bss có 16 byte 0 trong BIN. → **Thực tế:** NOLOAD không có byte nạp; startup ghi 0 lúc chạy.
- **Hiểu sai:** VMA nghĩa là có MMU. → **Thực tế:** đó chỉ là thuật ngữ của linker cho địa chỉ chạy.

## Tự kiểm tra

1. **_sidata nằm ở Flash hay SRAM?** Đáp án: Flash, 0x080001a0.
2. **.bss dài bao nhiêu byte và tính thế nào?** Đáp án: 16 byte = _ebss − _sbss.
3. **Thanh ghi nào giữ giới hạn của vòng copy?** Đáp án: r2, bằng _edata.
4. **Ô tại địa chỉ _ebss có bị xóa không?** Đáp án: Không; đó là ranh giới không được ghi.
5. **ASSERT kiểm tra điều gì?** Đáp án: còn ít nhất 1024 byte từ _end tới _estack lúc link.

## Tóm tắt

- Linker tính địa chỉ biên và đặt tên.
- .data: VMA ở SRAM, LMA ở Flash.
- Khoảng copy và xóa không gồm địa chỉ cuối.
- Startup chỉ dùng các symbol biên.

## Đọc tiếp

Chương 05: đọc startup assembly theo thứ tự chạy.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
