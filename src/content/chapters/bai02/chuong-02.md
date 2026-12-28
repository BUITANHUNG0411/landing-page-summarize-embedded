---
status: studied
---
# Chương 02 – Đọc source trước khi build

> Bạn sẽ học: giao diện giữa các tệp C, .data/.bss, logic kiểm tra startup · Cần biết trước: C cơ bản và chương 01 · Đầu vào → Công cụ → Đầu ra: source/platform → đọc mã → hiểu luồng chương trình

Môi trường: Linux

Môi trường thực hành: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Chương 01 đã chuẩn bị môi trường build. Bạn cần hiểu vai trò từng tệp và điều kiện để chương trình chạy đúng. Chương 03 sẽ kiểm chứng cách GCC xử lý header và macro.

## Khái niệm cần nắm

### Bảng thuật ngữ của chuỗi build

| Thuật ngữ | Ý nghĩa |
|---|---|
| Driver GCC | Điều phối build; -E, -S, -c chọn điểm dừng |
| Preprocessor | Xử lý include, macro, điều kiện tiền xử lý |
| Compiler | Chuyển C đã tiền xử lý thành assembly |
| Assembler | Chuyển assembly thành object |
| Linker | Giải quyết tham chiếu, bố trí nội dung và địa chỉ |
| Translation unit | Tệp C sau khi xử lý include, macro và chỉ thị tiền xử lý |
| Object (.o) | Mã máy, dữ liệu và thông tin liên kết |
| Symbol | Mục thông tin đại diện cho hàm, biến hoặc địa chỉ |
| Section | Nhóm nội dung trong object/ELF, không phải tệp riêng |

### Thuật ngữ về source và bộ nhớ

- **Declaration**: khai báo tên, kiểu; **definition**: định nghĩa đối tượng hoặc thân hàm. Với một biến dùng chung có liên kết ngoài, chỉ được có một định nghĩa bên ngoài trong chương trình.
- **Header**: giao diện chung; **macro**: tên được thay bằng nội dung tại preprocess.
- **Initializer**: giá trị khởi tạo tại định nghĩa.
- **Flash/SRAM**: Flash giữ ảnh firmware khi mất nguồn; SRAM chứa dữ liệu lúc chạy.
- **.data**: biến ghi được có initializer khác 0 trong project; ảnh khởi tạo ở Flash, biến chạy trong SRAM.
- **.bss**: vùng SRAM dành cho biến tĩnh cần bắt đầu bằng 0; không cần lưu các byte 0 tương ứng trong ảnh Flash.
- **Startup**: mã chuẩn bị bộ nhớ trước main.
- **Linker script**: quy tắc bố trí section và địa chỉ, không phải mã CPU thực thi.
- **Flag**: biến biểu diễn trạng thái, ở đây 1 là đúng, 0 là sai sau kiểm tra.

## Thực hành từng bước

### Bước 1 – Xác định vai trò của năm tệp đầu vào

```bash
ls src/main.c src/Memory.c src/Memory.h
ls platform/startup_stm32f103.S platform/stm32f103c8.ld
```

ls kiểm tra đường dẫn, không cần cờ.

| Tệp | Vai trò |
|---|---|
| src/Memory.h | Macro, kiểu và khai báo dùng chung |
| src/Memory.c | Định nghĩa biến và CheckMemory |
| src/main.c | Gọi kiểm tra và đếm vòng lặp |
| platform/startup_stm32f103.S | Bảng vector, copy .data, zero .bss, gọi main |
| platform/stm32f103c8.ld | Bố trí Flash/SRAM và tạo mốc địa chỉ |

Mối quan hệ giữa các tệp:

```text
Memory.h → main.c, Memory.c (include)
main.c → main.o ──────┐
Memory.c → Memory.o ─┼─ linker + linker script → firmware.elf
startup.S → startup.o┘
```

**Kết quả mong đợi:** đủ năm tệp. Header cung cấp giao diện; linker vẫn cần object chứa định nghĩa. Startup thực thi lúc reset, không phải lúc link. Nếu bỏ Memory.o, linker thiếu định nghĩa CheckMemory và các biến được main.o tham chiếu.

### Bước 2 – Đọc Memory.h: cách các tệp C biết về nhau

```bash
nl -ba src/Memory.h
```

`-ba` đánh số mọi dòng, kể cả dòng trống. Tìm đoạn source:

```c
#ifndef MEMORY_H
#define MEMORY_H
#include <stdint.h>
#define INIT_VALUE (0x1234A55AU)
```

- Include guard (#ifndef, #define, #endif) tránh lặp nội dung trong cùng translation unit. Tên guard không bắt buộc trùng tên tệp.
- uint32_t là kiểu nguyên không dấu đúng 32 bit. U là hậu tố không dấu, không tự quy định 32 bit.
- INIT_VALUE là macro, không tạo vùng nhớ riêng.

```c
extern volatile uint32_t MemorySections_Init;
extern volatile uint32_t MemorySections_Bss;
extern volatile uint32_t DataOk;
extern volatile uint32_t BssOk;

void CheckMemory(void);
```

**extern:** các khai báo này tham chiếu cùng đối tượng định nghĩa ở Memory.c, không tạo bản sao. GCC ≥ 10 mặc định -fno-common. Hai định nghĩa biến toàn cục cùng tên có liên kết ngoài ở hai tệp C sẽ báo lỗi khi link, kể cả không có initializer (tentative definitions).

**volatile:** yêu cầu compiler giữ các truy cập cần thiết theo quy tắc volatile; không tắt mọi tối ưu. Nó không phải khóa đồng bộ, không bảo đảm atomic hay an toàn đa luồng. Ví dụ, Count++ vẫn có thể gồm đọc, cộng, ghi.

**Prototype:** void trước tên hàm nghĩa là không trả giá trị; void trong ngoặc là không tham số. Trong C11, khai báo f() không xác định tham số; từ C23, f() cũng nghĩa là không tham số. Bài dùng -std=c11.

**Kết quả mong đợi:** thấy guard, include, macro, bốn extern và prototype. Phân biệt khai báo với định nghĩa.

### Bước 3 – Đọc Memory.c: biến được đặt ở đâu và kiểm tra thế nào?

```bash
nl -ba src/Memory.c
```

`-ba` đánh số mọi dòng.

```c
volatile uint32_t MemorySections_Init = INIT_VALUE;
volatile uint32_t MemorySections_Bss;
volatile uint32_t DataOk;
volatile uint32_t BssOk;
```

Các biến có thời gian lưu trữ tĩnh. Bố trí và giá trị khởi tạo mong đợi trong project:

| Biến | Section | Trước main |
|---|---|---|
| MemorySections_Init | .data | 0x1234A55A |
| MemorySections_Bss | .bss | 0 |
| DataOk | .bss | 0 |
| BssOk | .bss | 0 |

Startup copy initializer .data từ Flash sang SRAM và zero .bss bằng địa chỉ linker cung cấp. Kiểm chứng section sau build bằng nm, readelf hoặc map.

Logic CheckMemory:

```c
if (MemorySections_Init == INIT_VALUE) {
    DataOk = 1U;
} else {
    DataOk = 0U;
}

if (MemorySections_Bss == 0U) {
    BssOk = 1U;
} else {
    BssOk = 0U;
}
```

Hai phép kiểm tra độc lập, không sửa biến đầu vào. Nếu tự sửa đầu vào, lỗi startup có thể bị che. Quy tắc khởi tạo 0 áp dụng cho biến có thời gian lưu trữ tĩnh, không phải mọi biến cục bộ. .bss chiếm không gian SRAM nhưng không mang bản sao toàn bộ các byte 0 trong ảnh nạp.

Kết quả mong đợi theo logic C:

| .data đúng? | .bss đúng? | DataOk | BssOk |
|---|---|---|---|
| Có | Có | 1 | 1 |
| Có | Không | 1 | 0 |
| Không | Có | 0 | 1 |
| Không | Không | 0 | 0 |

**Tự kiểm tra:** trước CheckMemory, cờ 0 chỉ là trạng thái khởi tạo. Gán BssOk = 1 khi chạy không chuyển biến sang .data.

### Bước 4 – Đọc main.c: sử dụng module kiểm tra

```bash
nl -ba src/main.c
```

`-ba` đánh số mọi dòng. Tìm đoạn:

```c
#include "Memory.h"
volatile uint32_t Count;

int main(void)
{
    CheckMemory();

    while (1)
    {
        if ((DataOk == 1U) && (BssOk == 1U))
        {
            Count = Count + 1U;
        }
    }
}
```

- Count dự kiến thuộc .bss, khởi tạo 0.
- CheckMemory chạy một lần trước while.
- && có short-circuit: DataOk khác 1 thì không cần đọc BssOk.
- Count tăng khi cả hai cờ bằng 1; sau 0xFFFFFFFF quay về 0.
- Count đếm lượt, không đo giây. Tốc độ QEMU không phản ánh chính xác thời gian chạy Blue Pill.

Luồng chạy:

```text
Reset → Startup → main → CheckMemory → while (1)
                                           │
                                      Hai cờ = 1?
                                       Có / Không
                                   Count++ / giữ nguyên
                                           │
                                    Lặp lại điều kiện
```

**Kết quả mong đợi:** khi startup đúng, cả hai cờ bằng 1 và Count tăng. Nếu một cờ khác 1, Count không tăng nhưng vòng lặp vẫn chạy.

## Ví dụ output thật

Chương này chỉ đọc source, output thật bắt đầu từ chương 03.

## Lỗi hiểu thường gặp

- **Hiểu sai:** extern tạo biến riêng ở mỗi tệp. → **Thực tế:** các khai báo tham chiếu cùng đối tượng dùng chung.
- **Hiểu sai:** Dùng biến từ tệp khác không cần khai báo. → **Thực tế:** compiler phải biết tên và kiểu, thường qua header.
- **Hiểu sai:** volatile tắt mọi tối ưu và bảo đảm đồng bộ. → **Thực tế:** chỉ ràng buộc truy cập, không thay khóa hoặc atomic.
- **Hiểu sai:** Guard phải giống tên tệp. → **Thực tế:** tên chỉ cần nhất quán và không xung đột.
- **Hiểu sai:** .data và .bss là tệp riêng. → **Thực tế:** chúng là section.
- **Hiểu sai:** Biến toàn cục không initializer chứa rác trước main. → **Thực tế:** startup phải bảo đảm giá trị ban đầu 0 theo yêu cầu C.
- **Hiểu sai:** Gán BssOk = 1 chuyển nó sang .data. → **Thực tế:** giá trị runtime không đổi section đã bố trí.
- **Hiểu sai:** Count đo giây hoặc CheckMemory chạy liên tục. → **Thực tế:** hàm chạy một lần; Count đếm lượt đủ điều kiện.

## Tự kiểm tra

1. **Vì sao có Memory.h vẫn cần Memory.o khi link?** Đáp án: header cung cấp khai báo, object chứa định nghĩa.
2. **volatile bảo đảm Count++ nguyên tử không?** Đáp án: Không; vẫn có thể gồm đọc, cộng, ghi.
3. **Vì sao MemorySections_Init và MemorySections_Bss thuộc section khác nhau?** Đáp án: một biến cần ảnh khởi tạo khác 0; biến kia cần được zero.
4. **Init sai, Bss bằng 0: hai cờ là gì?** Đáp án: DataOk = 0, BssOk = 1; hai phép kiểm tra độc lập.
5. **Ai trực tiếp copy .data khi reset?** Đáp án: startup, dùng mốc địa chỉ từ linker.

## Tóm tắt

- Header khai báo, Memory.c định nghĩa, main.c sử dụng.
- Extern tham chiếu biến chung; volatile không đồng bộ.
- Linker bố trí bộ nhớ; startup chuẩn bị .data/.bss.
- CheckMemory kiểm tra độc lập, không sửa đầu vào.
- Count chỉ đếm lượt đủ điều kiện.

## Đọc tiếp

Chương 03: tạo main.i, Memory.i; kiểm chứng header và macro sau preprocess.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
