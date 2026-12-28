---
status: ai-draft
---
# Chương 12 – Bài tập và tự kiểm tra

> Bạn sẽ học: tự tính biên vùng nhớ, ghi bằng chứng thí nghiệm và thêm một word .data · Cần biết trước: chương 01–11 · Đầu vào → Công cụ → Đầu ra: ELF và bản sao project → nm, objdump, shell → biên 4/16 byte và .data 8 byte

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài hoàn thành khi bạn nối được địa chỉ ELF → thanh ghi → lệnh → word SRAM. Các bài tập này kiểm tra đúng điều đó.

## Khái niệm cần nắm

- Kích thước vùng = địa chỉ cuối − địa chỉ đầu. Địa chỉ cuối không được ghi.
- Bằng chứng thật là output đã ghi, không phải "chương trình báo hai cờ bằng 1".
- Ghi rõ output lấy từ board hay từ mô phỏng. Build trên máy tính không chứng minh được SWD hay lập trình Flash.

## Thực hành từng bước

### Bước 1 – Tính biên offline

Lấy địa chỉ từ `arm-none-eabi-nm -n` (chương 04) và tính:

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
printf "%d %d\n" $((0x20000004 - 0x20000000)) $((0x20000014 - 0x20000004))
```

**Kết quả mong đợi:** `4 16`: .data 4 byte, .bss 16 byte. Ô tại 0x20000004 (_edata) và 0x20000014 (_ebss) không thuộc vùng ghi tương ứng.

### Bước 2 – Ghi bằng chứng

| Điểm quan sát | Điều cần chứng minh | Chương |
|---|---|---|
| Trước copy | Giá trị đầu đúng ở Flash, mẫu sai ở SRAM | 08 |
| Sau LDR | r3 đúng, r0 tăng 4, SRAM chưa đổi | 08 |
| Sau STR copy | SRAM đúng, r1 tăng 4 | 08 |
| Trước clear | Bốn word đều mẫu sai, r2 = 0 | 09 |
| Sau STR clear đầu | Chỉ word đầu đổi, r0 tăng 4 | 09 |
| Trước bl main | Bốn word bằng 0, r0 tới giới hạn | 09 |
| main trước và sau if | Hai cờ từ 0/0 thành 1/1 | 10 |
| Watchpoint | Count từ 0 sang 1 | 10 |

### Bước 3 – Thêm một word .data trên bản sao

Làm trên một bản sao của project, không sửa bản chính. Thêm ngay sau dòng định nghĩa Data:

```text
volatile uint32_t Extra = 0x11223344U;
```

Build lại theo chương 06 (với startup đã vá), rồi đọc:

```bash
arm-none-eabi-objdump -h build/flash/firmware.elf | grep -E "\.data"
arm-none-eabi-nm -n build/flash/firmware.elf | grep -E "_sdata|_edata|Data$|Extra"
```

**Kết quả mong đợi:** .data dài 8 byte, `_edata − _sdata = 8`, vòng copy chạy hai lượt. Đọc thứ tự Data và Extra từ nm, không giả định theo thứ tự khai báo.

Phép thử ghi mẫu bốn word .bss ở chương 09 chỉ dùng cho bản chính. Không chép sang layout khác khi chưa kiểm tra lại biên.

### Bước 4 – Tự giải thích

- Vì sao `.word _estack` là dữ liệu, không phải lệnh gán SP?
- Vì sao có giá trị đầu trong Flash vẫn cần LDR và STR trước main?
- Vì sao .bss 16 byte không thêm 16 byte 0 vào BIN?
- Sau STR post-index, vì sao phải đọc ở con trỏ cũ?
- Vì sao Zero = 0 sau reset chưa đủ chứng minh vòng xóa đã chạy?
- Nếu main trả về, CPU đi đâu?

## Cần mạch – tạm bỏ qua

- Ghi bằng chứng của bảng ở Bước 2 trên STM32F103 thật để so với QEMU.

## Ví dụ output thật

```text
4 16
```

```text
  2 .data         00000008  20000000  080001a0  00002000  2**2
20000000 D Data
20000000 D _sdata
20000004 D Extra
20000008 D _edata
```

Lần build này xếp Extra ngay sau Data.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Kích thước vùng gồm cả ô tại địa chỉ cuối. → **Thực tế:** cuối − đầu, ô cuối không thuộc vùng.
- **Hiểu sai:** Thêm Extra thì phải sửa startup. → **Thực tế:** linker cập nhật _edata, vòng copy tự chạy hai lượt.
- **Hiểu sai:** Biến luôn được xếp theo thứ tự khai báo. → **Thực tế:** đọc nm hoặc MAP để biết.
- **Hiểu sai:** Hai cờ bằng 1 là đủ chứng minh startup. → **Thực tế:** cần bằng chứng từng lệnh LDR và STR.
- **Hiểu sai:** Kết quả QEMU thay được board. → **Thực tế:** ghi rõ nguồn; QEMU là STM32F405.

## Tự kiểm tra

1. **.data và .bss của bản chính dài bao nhiêu?** Đáp án: 4 byte và 16 byte.
2. **Thêm Extra thì _edata − _sdata bằng bao nhiêu?** Đáp án: bằng 8 byte.
3. **Vì sao .word _estack không phải lệnh?** Đáp án: nó là dữ liệu vector; CPU tự nạp MSP từ đó khi reset.
4. **Vì sao .bss không chiếm byte trong BIN?** Đáp án: .bss là NOLOAD; startup ghi 0 lúc chạy.
5. **Nếu main trả về, CPU đi đâu?** Đáp án: vào lệnh b tại chỗ ngay sau bl main.
6. **Vì sao cần đặt mẫu sai trước khi bước qua startup?** Đáp án: để thấy chính startup sửa giá trị, không phải SRAM tình cờ đúng.

## Tóm tắt

- Biên vùng: cuối − đầu.
- Bằng chứng là output từng lệnh.
- Thêm biến .data không cần sửa startup.
- Ghi rõ output từ QEMU hay board.

## Đọc tiếp

Bài 05: Tìm nguyên nhân HardFault và UsageFault bằng GDB.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
