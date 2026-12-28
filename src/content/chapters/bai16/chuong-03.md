---
status: ai-draft
---
# Chương 03 – Cây source, kiến trúc thư viện và Config

> Bạn sẽ học: vì sao tách main, Flash, FlashRecord; Config được copy; hợp đồng ba API và vai trò của linker · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: project → find, grep → cây tệp, prototype, biến private

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tách ba trách nhiệm (chọn vùng, truy cập phần cứng, hiểu định dạng) để đổi địa chỉ không phải sửa driver, đổi checksum không phải sửa phần đọc.

## Khái niệm cần nắm

- `src/main.c`: chọn vùng Flash, record format, fallback. `Flash/`: kiểm vùng, đọc word memory-mapped. `FlashRecord/`: XOR, Magic, chỉ xử lý buffer RAM. `platform/linker.ld`: dành riêng trang cuối.
- `FlashRecord.c` không include header STM32, không biết địa chỉ 0x0800FC00. `Flash.c` gắn với memory map và thanh ghi Flash-size của STM32F103.
- `Flash_Init` kiểm từng trường rồi `ActiveConfig = *Config`: copy nội dung, không giữ pointer. Hai biến private: `ActiveConfig`, `IsInitialized`.
- Mỗi lần Init xóa trạng thái cũ trước khi kiểm; Init sau lỗi thì ReadWords trả FLASH_NOT_INITIALIZED.

| API | Caller truyền | Thành công nghĩa là |
|---|---|---|
| Flash_Init(&Config) | StartAddress, LengthBytes | Vùng đúng alignment, nằm trong Flash chip báo; Config được copy |
| Flash_ReadWords(Address, Data, WordCount) | Địa chỉ, buffer, số word | Đã load đủ word, chưa kiểm format |
| FlashRecord_Decode(Words, &Format, &Value) | ≥ 3 word, Magic, Salt, output | Đúng Magic và XOR, Value được ghi |

- `Flash_StatusType` và `FlashRecord_StatusType` là hai enum riêng; main giữ `LastFlashResult`, `LastRecordResult` riêng.
- Lỗi tham số không sửa buffer; Decode chỉ ghi `*Value` ở nhánh OK.
- Flash_Init không biết linker đã dành trang nào. Bảo đảm lúc link: `CONFIG_FLASH` tách khỏi firmware. Bảo đảm lúc chạy: Init và ReadWords kiểm miền. Linker không chống mass erase.

## Thực hành từng bước

### Bước 1 – Cây source của ứng dụng

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
find src Flash FlashRecord -type f | sort; ls platform
```

### Bước 2 – Prototype public

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -nE "^(Flash|FlashRecord)_StatusType [A-Za-z_]+\(" Flash/Flash.h FlashRecord/FlashRecord.h
```

### Bước 3 – Biến private và câu copy Config

```bash
cd ~/Github_Project/learning-stm32/Bai_16_Flash/project
grep -nE "^static (Flash_ConfigType|uint8_t) |ActiveConfig = \*Config" Flash/Flash.c
```

## Ví dụ output thật

```text
Flash/Flash.c
Flash/Flash.h
FlashRecord/FlashRecord.c
FlashRecord/FlashRecord.h
src/main.c
CMSIS
_htmresc
LICENSE_SLA0048.md
linker.ld
NGUON_THU_VIEN.md
SPL
```

```text
Flash/Flash.h:55:Flash_StatusType Flash_Init(const Flash_ConfigType *Config);
Flash/Flash.h:75:Flash_StatusType Flash_ReadWords(uint32_t Address,
FlashRecord/FlashRecord.h:53:FlashRecord_StatusType FlashRecord_Decode(const uint32_t *Words,
```

```text
21:static Flash_ConfigType ActiveConfig;
22:static uint8_t IsInitialized;
76:    ActiveConfig = *Config; /* Copy: caller không phải giữ con trỏ sau Init. */
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Driver đọc lại &FlashConfig mỗi lần đọc. → **Thực tế:** nó giữ bản copy trong ActiveConfig.
- **Hiểu sai:** Init OK nghĩa là vùng đó đã cấp cho cấu hình. → **Thực tế:** Init chỉ kiểm Flash vật lý; linker mới dành vùng.
- **Hiểu sai:** Gộp hai enum status thành một. → **Thực tế:** chúng là kết quả của hai tầng khác nhau.

## Tự kiểm tra

1. **FlashRecord.c có biết địa chỉ 0x0800FC00 không?** Đáp án: Không; nó chỉ xử lý ba word trong RAM.
2. **Flash_Init lưu Config bằng cách nào?** Đáp án: copy nội dung struct vào ActiveConfig.
3. **Init lần hai bị lỗi thì ReadWords trả gì?** Đáp án: FLASH_NOT_INITIALIZED.

## Tóm tắt

- Ba module, ba trách nhiệm.
- Config được copy.
- Linker và Init bảo đảm hai việc khác nhau.

## Đọc tiếp

Chương 04 – Đọc source C theo đúng thứ tự chương trình chạy

Dựa trên Bài 16 – Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng
