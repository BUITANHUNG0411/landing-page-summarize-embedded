---
status: ai-draft
---
# Chương 03 – Từ instruction gây lỗi tới handler

> Bạn sẽ học: vì sao cùng một lệnh lỗi có thể vào HardFault hoặc UsageFault · Cần biết trước: Bài 04 chương 03 · Đầu vào → Công cụ → Đầu ra: SHCSR, bảng vector → đọc lý thuyết và nm → đường xử lý dự đoán

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn sẽ dừng ở hai handler khác nhau cho cùng một lệnh UDF. Bạn cần biết bit nào quyết định đường đi, để không đọc nhầm kết quả.

## Khái niệm cần nắm

- **Exception**: cơ chế CPU chuyển sang xử lý một sự kiện (reset, fault, ngắt).
- **Fault**: nhóm exception do lỗi thực thi hoặc truy cập.
- **Undefined instruction** (lệnh UDF) gây ra một UsageFault.

| Điều kiện | Đường đi |
|---|---|
| SHCSR.USGFAULTENA = 0 | UsageFault bị chuyển cấp thành HardFault |
| SHCSR.USGFAULTENA = 1 | Vào thẳng UsageFault_Handler |

- **CFSR.UNDEFINSTR** (bit 16): cờ báo nguyên nhân, không phải bit cho phép.
- **HFSR.FORCED** (bit 30): HardFault đến từ chuyển cấp.
- Mode 1: CFSR bit 16 = 1, HFSR bit 30 = 1. Mode 2: CFSR bit 16 = 1, HFSR bit 30 = 0.
- `__builtin_trap()` là builtin của compiler. Lệnh nó sinh ra tùy phiên bản; phải đọc ELF để biết.

| Index | Địa chỉ word | Nội dung |
|---:|---|---|
| 0 | 0x08000000 | MSP ban đầu 0x20005000 |
| 1 | 0x08000004 | Reset_Handler + bit Thumb |
| 3 | 0x0800000C | HardFault_Handler + bit Thumb |
| 4 | 0x08000010 | MemManage_Handler + bit Thumb |
| 5 | 0x08000014 | BusFault_Handler + bit Thumb |
| 6 | 0x08000018 | UsageFault_Handler + bit Thumb |

Startup khai báo các handler là **weak alias** của Default_Handler. Handler C cùng tên là định nghĩa mạnh, nên linker chọn handler C.

## Thực hành từng bước

### Bước 1 – Xem handler nào thắng

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
arm-none-eabi-nm -n build/firmware.elf | grep -E "Handler$" | grep -v " W "
```

ELF được tạo ở chương 06.

- Bốn handler fault là `T`: định nghĩa mạnh từ main.c.
- Default_Handler cũng `T`. Các handler còn lại là `W`: weak, cùng trỏ về Default_Handler.

**Kết quả mong đợi:** HardFault_Handler 0x080001f4, UsageFault_Handler 0x08000202.

## Ví dụ output thật

```text
080001f4 T HardFault_Handler
08000202 T UsageFault_Handler
08000210 T MemManage_Handler
0800021e T BusFault_Handler
080002cc T Reset_Handler
080002f6 T Default_Handler
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** UNDEFINSTR bật thì UsageFault_Handler chạy. → **Thực tế:** USGFAULTENA mới quyết định; UNDEFINSTR chỉ báo nguyên nhân.
- **Hiểu sai:** HardFault nghĩa là lỗi khác UsageFault. → **Thực tế:** ở đây cùng một UDF, chỉ khác đường xử lý.
- **Hiểu sai:** __builtin_trap luôn sinh cùng một lệnh. → **Thực tế:** tùy compiler; phải đọc ELF.
- **Hiểu sai:** Weak alias nghĩa là handler C bị bỏ qua. → **Thực tế:** định nghĩa mạnh thắng weak.
- **Hiểu sai:** Địa chỉ hàm trong nm có bit Thumb. → **Thực tế:** nm cho địa chỉ chẵn; word vector mới có bit 0 = 1.

## Tự kiểm tra

1. **Bit nào quyết định vào HardFault hay UsageFault?** Đáp án: SHCSR.USGFAULTENA, bit 18.
2. **HFSR.FORCED = 1 cho biết gì?** Đáp án: HardFault đến từ một fault bị chuyển cấp.
3. **Vector index 6 trỏ tới đâu?** Đáp án: UsageFault_Handler.
4. **Vì sao linker chọn handler trong main.c?** Đáp án: định nghĩa mạnh thắng weak alias trong startup.
5. **Mode 2 có HFSR bit 30 bằng bao nhiêu?** Đáp án: bằng 0.

## Tóm tắt

- Cùng một UDF, hai đường xử lý.
- USGFAULTENA chọn đường; UNDEFINSTR báo nguyên nhân.
- FORCED đánh dấu chuyển cấp.
- Handler C thắng weak alias.

## Đọc tiếp

Chương 04: CPU lưu gì trên stack khi vào exception.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
