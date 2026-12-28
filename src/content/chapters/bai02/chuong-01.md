---
status: studied
---
# Chương 01 – Chuẩn bị Terminal và thư mục

> Bạn sẽ học: chuẩn bị môi trường build STM32 · Cần biết trước: C cơ bản, cách mở Terminal · Đầu vào → Công cụ → Đầu ra: project → Shell và Arm GNU Toolchain → môi trường build sẵn sàng

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn cần đúng thư mục và toolchain trước khi build firmware STM32. Không cần board thật để biên dịch. Chương 02 sẽ phân tích các tệp đầu vào.

## Khái niệm cần nắm

- **Terminal và shell**: giao diện nhập lệnh và chương trình thực thi lệnh.
- **Đường dẫn**: tuyệt đối tính từ gốc; tương đối tính từ thư mục hiện tại. `~` là thư mục nhà.
- **Host và target**: máy chạy công cụ build và CPU đích (Cortex-M3).
- **Cross-compiler**: chạy trên host nhưng sinh mã trực tiếp cho target.
- **Toolchain**: bộ công cụ tạo và kiểm tra firmware.
- **Firmware**: chương trình dành cho thiết bị nhúng.
- **Exit status**: 0 là thành công; khác 0 báo trạng thái không thành công.

### Bảng tra cứu công cụ

| Công cụ | Chức năng |
|---|---|
| arm-none-eabi-gcc | Điều phối preprocess, compile, assemble, link |
| arm-none-eabi-ld | Liên kết object, bố trí địa chỉ |
| arm-none-eabi-objdump | Xem mã máy, assembly, section |
| arm-none-eabi-readelf | Đọc cấu trúc ELF |
| arm-none-eabi-nm | Liệt kê symbol |
| arm-none-eabi-objcopy | Chuyển định dạng, trích ELF sang BIN |

## Thực hành từng bước

### Bước 1 – Tìm đúng thư mục project

```bash
cd ~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
pwd
ls src/main.c src/Memory.c src/Memory.h
ls platform/startup_stm32f103.S platform/stm32f103c8.ld
```

`cd` chuyển thư mục; `pwd` in vị trí hiện tại; `ls` kiểm tra tệp. Nếu đang ở Bai_02_C_To_ELF, dùng `cd project`. Đường dẫn có khoảng trắng cần đặt trong ngoặc kép, ví dụ `cd "$HOME/đường dẫn/project"`.

**Kết quả mong đợi:** pwd kết thúc bằng project, ls tìm đủ năm tệp. Nếu báo cannot access, kiểm tra lại đường dẫn.

### Bước 2 – Xác minh Arm GNU Toolchain

```bash
arm-none-eabi-gcc --version
arm-none-eabi-ld --version
arm-none-eabi-objdump --version
arm-none-eabi-readelf --version
arm-none-eabi-nm --version
arm-none-eabi-objcopy --version
```

`--version` in phiên bản, chưa build. Tiền tố arm-none-eabi nhắm tới Arm bare-metal. Nếu thiếu công cụ, tìm gói Fedora và kiểm tra PATH:

```bash
dnf search arm-none-eabi
```

**Kết quả mong đợi:** sáu lệnh trả phiên bản. Chưa cần Make, GDB hay QEMU để build.

### Bước 3 – Hiểu đường dẫn source và header

```bash
pwd
ls src/Memory.c platform/stm32f103c8.ld
```

- Shell giải đường dẫn tương đối từ project.
- `#include "Memory.h"` tìm trước cạnh tệp C.
- `#include <stdint.h>` tìm trong đường dẫn include của toolchain.
- `-I thư_mục` thêm đường tìm header; chưa cần trong project này.

**Kết quả mong đợi:** tìm thấy hai tệp. Nếu không, quay lại bước 1.

### Bước 4 – Tạo nơi chứa sản phẩm build

```bash
mkdir -p build/flash
echo $?
```

`-p` tạo thư mục cha nếu thiếu, chấp nhận thư mục đã có. `$?` là trạng thái lệnh ngay trước đó.

```bash
ls -ld build/flash
```

`-l` in chi tiết; `-d` xem chính thư mục.

**Kết quả mong đợi:** mkdir trả 0 và build/flash tồn tại. `-o` chỉ đặt tên đầu ra, không tự tạo thư mục cha.

Chuỗi build: `.c → .i → .s → .o → .elf → .bin`. Linker kết hợp cả startup.o và dùng linker script (.ld).

| Đầu ra dự kiến | Nội dung |
|---|---|
| main.i, Memory.i | C sau preprocess (văn bản) |
| main.s, Memory.s | Assembly (văn bản) |
| main.o, Memory.o, startup.o | Object (nhị phân) |
| firmware.elf | Mã, dữ liệu, địa chỉ, metadata (nhị phân) |
| firmware.map | Báo cáo bố trí bộ nhớ (văn bản) |
| firmware.bin | Ảnh byte trích từ ELF (nhị phân) |

.ld là đầu vào của linker; .map là báo cáo đầu ra.

### Bước 5 – Đọc lệnh nhiều dòng và kiểm tra kết quả

```bash
echo STM32 \
  Blue Pill
echo $?
```

Dấu `\` nối dòng; không thêm dấu cách hay chú thích sau nó.

**Kết quả mong đợi:** STM32 Blue Pill và 0. Sau mỗi lệnh build, kiểm tra trạng thái ngay rồi kiểm tra tệp và nội dung. Dừng nếu có lỗi; đừng dùng tệp cũ.

## Ví dụ output thật

**1. Thư mục và source**

```bash
cd project
pwd
ls src/main.c src/Memory.c src/Memory.h
ls platform/startup_stm32f103.S platform/stm32f103c8.ld
```

```text
~/Github_Project/learning-stm32/Bai_02_C_To_ELF/project
src/main.c  src/Memory.c  src/Memory.h
platform/startup_stm32f103.S  platform/stm32f103c8.ld
```

Đường dẫn đã rút gọn thành ~; đủ năm tệp.

**2. Phiên bản công cụ**

Sáu lệnh --version ở bước 2 (trích dòng đầu):

```text
arm-none-eabi-gcc (Fedora 15.2.0-5.fc45) 15.2.0
GNU ld (Fedora 2.45-5.fc45) 2.45
GNU objdump (Fedora 2.45-5.fc45) 2.45
GNU readelf (Fedora 2.45-5.fc45) 2.45
GNU nm (Fedora 2.45-5.fc45) 2.45
GNU objcopy (Fedora 2.45-5.fc45) 2.45
```

Cả sáu công cụ đều chạy được.

**3. Thư mục đầu ra**

```bash
mkdir -p build/flash
echo $?
```

```text
0
```

mkdir thành công.

```bash
mkdir -p build/flash
ls src/main.c
echo $?
```

```text
src/main.c
0
```

Lần này, 0 là trạng thái của ls.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đứng đâu trong repo cũng build được. → **Thực tế:** đường dẫn tương đối yêu cầu đúng project.
- **Hiểu sai:** mkdir -p lỗi nếu thư mục tồn tại. → **Thực tế:** -p chấp nhận thư mục có sẵn.
- **Hiểu sai:** -o tạo cả thư mục cha. → **Thực tế:** chỉ đặt tên đầu ra.
- **Hiểu sai:** $? phản ánh cả chuỗi lệnh. → **Thực tế:** chỉ phản ánh lệnh gần nhất.
- **Hiểu sai:** trình biên dịch tạo mã x86 trước rồi mới chuyển sang Arm. → **Thực tế:** cross-compiler sinh mã Arm trực tiếp.
- **Hiểu sai:** Mọi đầu ra đều nhị phân. → **Thực tế:** .i, .s, .map là văn bản.
- **Hiểu sai:** Có tệp đầu ra là build thành công. → **Thực tế:** tệp có thể còn từ lần trước.

## Tự kiểm tra

1. **Đang ở Bai_02_C_To_ELF, làm sao để ls src/main.c chạy đúng?** Đáp án: cd project; đường dẫn tính từ thư mục hiện tại.
2. **Vì sao laptop x86 build được STM32?** Đáp án: cross-compiler sinh mã cho Arm.
3. **mkdir -p có xóa thư mục đã có?** Đáp án: Không, chỉ bảo đảm đường dẫn tồn tại.
4. **Lệnh đầu lỗi, ls thành công rồi echo $? ra 0. Lệnh đầu có thành công không?** Đáp án: Không; 0 chỉ thuộc ls.
5. **-o build/flash/main.i có tự tạo build/flash không?** Đáp án: Không; tạo thư mục trước.

## Tóm tắt

- Giữ Terminal ở project; kiểm tra năm tệp.
- Toolchain build mã cho CPU đích.
- Tạo build/flash trước; -o không tạo thư mục cha.
- Phân biệt tệp văn bản và nhị phân.
- Kiểm tra trạng thái và nội dung sau mỗi công đoạn.

## Đọc tiếp

Chương 02: đọc Memory.h, Memory.c, main.c và hiểu mục đích startup.

Dựa trên Bài 02 – Từ mã C đến ELF và BIN
