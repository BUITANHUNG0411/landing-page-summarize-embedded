---
status: ai-draft
---
# Chương 01 – Tại sao không viết hết FlexRay trong `main.c`?

> Bạn sẽ học: vì sao project tách hai module FlexRayFrame và FlexRaySoftware, và mỗi module cố ý không làm gì · Cần biết trước: Bài 22 · Đầu vào → Công cụ → Đầu ra: project Bài 23 → make all-matrix → 15 ELF cho 5 example × 3 mức tối ưu

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Nếu mọi thứ nằm trong một hàm (đọc RPM, ghép Header, tính CRC, xét slot, cấu hình TIM2), Cluster muốn dùng CRC lại phải chép code. Thuật toán lịch còn dính vào timer. Bài này tách **dữ liệu**, **giao thức** và **lịch** ra.

## Khái niệm cần nắm

| Thành phần | Nhận vào | Làm | Cố ý không làm |
|---|---|---|---|
| `FlexRayFrame` | Frame, channel, TSS | Kiểm giá trị, tính CRC, mã hóa và giải mã byte, packed bits | Không đọc RCC, GPIO, TIM2, slot |
| `FlexRaySoftware` | Config, request, một tick mỗi lần AdvanceTick | Giữ request, cycle, slot, snapshot, sync monitor | Không cấu hình TIM2, RCC, NVIC; không phát bit |
| `examples/*/main.c` | RPM, Config, nguồn tick | Gọi API, lưu biến cho GDB; ví dụ 05 cấu hình TIM2 | Không đụng state private |

- Phụ thuộc **một chiều**: `FlexRaySoftware.h` include `FlexRayFrame.h`. Codec không biết STM32, có thể test trên host.
- Đổi sang Channel B: chỉ đổi seed và Config. Đổi sang TIM2: chỉ đổi **nguồn tick** trong application.
- Đây là **software model**, không phải controller FlexRay. Blue Pill không có ngoại vi FlexRay.
- `RequestFrame()` OK nghĩa là đã nhận request. `ScheduledFrames` tăng nghĩa là đã cấp slot trong mô hình. Không có bước phát vật lý.
- Mỗi lần build, Makefile chọn **một** `examples/<tên>/main.c` và link hai module.

## Thực hành từng bước

### Bước 1 – Xem cây thư mục

```bash
cd ~/Github_Project/learning-stm32/Bai_23_FlexRay_Software/project
ls FlexRayFrame FlexRaySoftware examples
```

### Bước 2 – Build toàn bộ ma trận

```bash
make all-matrix > ../matrix.log 2>&1; echo matrix exit $?; grep -ciE "warning:|error:" ../matrix.log; find output -name firmware.elf | wc -l; find output -name firmware.bin | wc -l
```

- `make all-matrix`: build 5 example ở `-O0`, `-Og`, `-Os`.
- `grep -ciE "warning:|error:"`: đếm dòng cảnh báo hoặc lỗi thật.
- `find ... | wc -l`: đếm số ELF và BIN.

**Kết quả mong đợi:** exit 0, 0 cảnh báo, 15 ELF, 15 BIN.

## Ví dụ output thật

```text
matrix exit 0
0
15
15
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Viết hết trong main là đơn giản hơn. → **Thực tế:** CRC bị chép lại và lịch dính vào timer.
- **Hiểu sai:** FlexRayFrame cần STM32. → **Thực tế:** codec là C thuần, chạy được trên host.
- **Hiểu sai:** Scheduler cấu hình TIM2. → **Thực tế:** chỉ application ví dụ 05 sở hữu TIM2.
- **Hiểu sai:** ScheduledFrames tăng là đã phát lên bus. → **Thực tế:** chỉ là đã cấp slot trong mô hình.
- **Hiểu sai:** Build 15 cấu hình là firmware chạy đúng trên board. → **Thực tế:** chỉ chứng minh biên dịch và liên kết.

## Tự kiểm tra

1. **Module nào tính CRC?** Đáp án: FlexRayFrame.
2. **Module nào giữ cycle và slot?** Đáp án: FlexRaySoftware.
3. **Phụ thuộc giữa hai module theo chiều nào?** Đáp án: FlexRaySoftware dùng FlexRayFrame, không có chiều ngược lại.
4. **Muốn đổi sang TIM2 thì sửa chỗ nào?** Đáp án: chỉ nguồn tick trong application.
5. **make all-matrix tạo bao nhiêu ELF?** Đáp án: tạo 15 ELF, 5 example × 3 mức.

## Tóm tắt

- Hai module: codec và scheduler.
- Codec không biết phần cứng.
- Application sở hữu timer.
- 15 cấu hình build sạch.

## Đọc tiếp

Chương 02: một API phải hứa điều gì.

Dựa trên Bài 23 – FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103
