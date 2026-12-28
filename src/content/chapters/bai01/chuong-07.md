---
status: ai-draft
---
# Chương 07 – Xử lý lỗi

> Bạn sẽ học: xử lý lỗi theo từng lớp – lệnh, USB, probe, MCU, tệp cấu hình, cổng 3333, đọc bộ nhớ, phép thử LED – và cách dừng giữa phiên · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: máy chưa cắm ST-Link → openocd, gdb-multiarch, lsof → thông báo lỗi thật

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ghi nguyên văn thông báo lỗi và chỉ đổi một yếu tố mỗi lần thì mới biết nguyên nhân. Đổi dây thì rút nguồn trước.

## Khái niệm cần nắm

- **Không tìm thấy lệnh**: `command not found` hoặc `The term ... is not recognized` → kiểm PATH; Windows mở PowerShell mới; Linux dùng đúng tên `gdb-multiarch`.
- **Máy không nhận ST-Link**: kiểm cáp dữ liệu, cổng USB; Windows xem Device Manager và driver STSW-LINK009. Xử lý lớp USB trước khi đổi cấu hình MCU.
- **Thấy USB nhưng OpenOCD không mở được probe**: đóng IDE, utility, server khác đang giữ ST-Link; nhiều probe thì chọn đúng serial. Linux: dùng rule udev đi kèm gói OpenOCD và nhóm người dùng, không mặc định chạy bằng root.
- **Mở được ST-Link nhưng không nhận MCU**: kiểm 3V3–GND, GND chung, SWDIO/SWCLK, tiếp xúc, đúng pinout; rồi mới thử `adapter speed 100`. Firmware có thể cấu hình lại chân gỡ lỗi hoặc vào chế độ tiết kiệm năng lượng; không thay ID MCU hay bỏ xác minh ID để ép kết nối.
- **Không tìm thấy tệp cấu hình**: dùng script đi kèm đúng bộ cài; Windows giữ nguyên thư mục giải nén; `-s` trỏ tới thư mục chứa `interface` và `target`. Không ghép script nhiều phiên bản.
- **Connection refused, cổng bận**: kiểm cửa sổ A còn chạy; xem phiên giữ cổng bằng `lsof -nP -iTCP:3333 -sTCP:LISTEN` (Windows: `Get-NetTCPConnection -LocalPort 3333 -State Listen`). Không dừng tiến trình chưa xác định.
- **Không đọc được bộ nhớ, MCU reset**: kiểm địa chỉ, độ rộng, trạng thái target; sau reset giá trị cũ không còn đại diện. Gặp bảo vệ đọc thì dừng: gỡ bảo vệ có thể xóa dữ liệu.
- **LED không đổi**: đúng LED PC13, CPU đang dừng, đủ bước chuẩn bị, đúng địa chỉ và mặt nạ. Lệnh báo lỗi thì không ghi tiếp; đóng công cụ, cấp lại nguồn, làm lại từ đầu.

| Tình huống | Cách kết thúc |
|---|---|
| Chưa kết nối GDB | Giữ thông báo lỗi; đóng OpenOCD nếu còn chạy |
| GDB còn kết nối, chưa rõ trạng thái CPU | Dừng phép thử, giữ kết quả, đóng công cụ; không resume/reset theo phỏng đoán |
| Đã ghi RCC/GPIO hoặc mất kết nối trong phép thử LED | Đóng công cụ, khởi động lại board trước phiên mới |

## Thực hành từng bước

### Bước 1 – OpenOCD khi không có probe

```bash
timeout 15 openocd -f interface/stlink.cfg -f target/stm32f1x.cfg 2>&1 | grep -E "Error|Warn"; echo "exit ${PIPESTATUS[0]}"
```

**Kết quả mong đợi:** `Error: open failed`: lớp USB/probe, chưa tới MCU.

### Bước 2 – Giảm tốc độ không sửa được việc thiếu probe

```bash
timeout 15 openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c "adapter speed 100" 2>&1 | grep -E "Error"; echo "exit ${PIPESTATUS[0]}"
```

### Bước 3 – GDB khi cửa sổ A không chạy

```bash
timeout 20 gdb-multiarch -q -nx -batch -ex "set tcp auto-retry off" -ex "target extended-remote 127.0.0.1:3333" 2>&1 | tail -1
```

**Kết quả mong đợi:** Connection refused.

### Bước 4 – Ai đang giữ cổng 3333

```bash
lsof -nP -iTCP:3333 -sTCP:LISTEN || echo "khong co tien trinh nao nghe cong 3333"
```

## Ví dụ output thật

```text
Warn : DEPRECATED: auto-selecting transport "swd (dapdirect)". Use 'transport select swd' to suppress this message.
Error: open failed
exit 1
```

```text
Error: open failed
exit 1
```

```text
could not connect: Connection refused.
```

```text
khong co tien trinh nao nghe cong 3333
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Kết nối chập chờn thì giảm tốc độ trước. → **Thực tế:** kiểm nguồn và dây trước; giảm tốc độ không sửa được nối nhầm chân hay thiếu GND.
- **Hiểu sai:** Chạy OpenOCD bằng root cho nhanh. → **Thực tế:** dùng rule udev và nhóm người dùng.
- **Hiểu sai:** Gặp bảo vệ đọc thì gỡ ra để đọc tiếp. → **Thực tế:** dừng; gỡ bảo vệ có thể xóa dữ liệu và không thuộc bài này.
- **Hiểu sai:** Cổng 3333 bận thì dừng ngay tiến trình đang giữ. → **Thực tế:** không dừng tiến trình chưa xác định.

## Tự kiểm tra

1. **`Error: open failed` khi chạy OpenOCD thuộc lớp nào?** Đáp án: lớp USB và probe; OpenOCD chưa mở được ST-Link nên chưa tới MCU.
2. **GDB báo Connection refused thì kiểm gì trước?** Đáp án: kiểm cửa sổ A còn chạy và đang chờ cổng 3333.
3. **Khi nào mới thử adapter speed 100?** Đáp án: sau khi đã xác nhận nguồn và dây đúng mà kết nối vẫn chập chờn.
4. **Lệnh báo lỗi giữa phép thử LED thì làm gì?** Đáp án: không ghi tiếp; đóng GDB, đóng OpenOCD, ngắt và cấp lại nguồn rồi làm lại từ đầu.

## Tóm tắt

- Ghi nguyên văn lỗi, đổi một yếu tố mỗi lần.
- Đi từ lớp USB tới MCU.
- Không đoán khi kết thúc phiên lỗi.

## Đọc tiếp

Chương 08 – Câu hỏi tự kiểm tra

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
