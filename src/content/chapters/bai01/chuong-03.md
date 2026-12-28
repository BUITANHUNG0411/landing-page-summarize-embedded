---
status: ai-draft
---
# Chương 03 – Đấu nối phần cứng

> Bạn sẽ học: xác định chân ST-Link mini theo nhãn, đầu SWD của Blue Pill, đấu bốn dây, đo 3,3 V, kiểm máy nhận ST-Link và kiểm kết nối bằng một lệnh OpenOCD · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: máy tính chưa cắm ST-Link → lsusb, openocd → thông báo khi thiếu probe

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần lớn lỗi buổi đầu là dây: nhầm SWCLK với SWDIO, thiếu GND, nối 5 V vào 3V3. Đấu theo tên tín hiệu và đo điện áp trước khi chạy lệnh.

## Khái niệm cần nắm

- Rút USB và ngắt nguồn board trước khi đấu dây. Mẫu minh họa: ST-Link/V2 mini (tài liệu AZ-Delivery), đầu 2 × 5 chân; ST-LINK/V2 chính thức có đầu cắm khác.

| Cặp trên nhãn | Chân lẻ | Chân chẵn |
|---|---|---|
| 1–2 | 1: RST | **2: SWCLK** |
| 3–4 | 3: SWIM | **4: SWDIO** |
| 5–6 | 5: GND | **6: GND** |
| 7–8 | 7: 3.3V | **8: 3.3V** |
| 9–10 | 9: 5V | 10: 5V |

- Với đúng mẫu này dùng chân **2, 4, 6, 8**. Không dùng SWIM thay SWDIO (SWIM cho STM8). Xác định chân theo nhãn và số, không nhớ "hàng trên, hàng dưới".
- Blue Pill: USB bên trái, đầu SWD bên phải, mặt linh kiện lên; trên mẫu minh họa bốn chân từ trên xuống là **GND → SWCLK → SWDIO → 3V3**. LED PWR là nguồn; LED PC13 mới là LED điều khiển.

| ST-Link mini | Blue Pill |
|---|---|
| 2: SWCLK | SWCLK / PA14 |
| 4: SWDIO | SWDIO / PA13 |
| 6: GND | GND |
| 8: 3.3V, đầu ra nguồn | 3V3 |

- Không nối 5 V từ chân 9, 10 vào 3V3. Giữ nguyên jumper BOOT0/BOOT1. Không cắm thêm USB hay nguồn ngoài vào Blue Pill trong cấu hình chính.
- LED nguồn sáng không thay phép đo 3V3–GND trên Blue Pill.
- Kiểm máy nhận ST-Link: Windows Device Manager, macOS `system_profiler SPUSBDataType`, Linux `lsusb`.
- Lệnh kiểm một lần: `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c "init; mdw 0xE000ED00 1; shutdown"` – `init` khởi tạo, `mdw` đọc một word, `shutdown` đóng OpenOCD.

## Thực hành từng bước

### Bước 1 – Máy tính có thấy ST-Link trên USB không

```bash
lsusb | grep -i "st-link" || echo "chua thay ST-Link tren USB"
```

**Kết quả mong đợi:** khi chưa cắm probe thì không thấy.

### Bước 2 – Lệnh kiểm kết nối một lần khi chưa có probe

```bash
timeout 15 openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c "init; mdw 0xE000ED00 1; shutdown" 2>&1 | grep -E "Error|Warn"; echo "exit ${PIPESTATUS[0]}"
```

**Kết quả mong đợi:** khi thiếu probe: `Error: open failed`.

## Cần mạch – tạm bỏ qua

- Khi cả hai thiết bị chưa có nguồn, cắm bốn dây theo bảng; kiểm lại theo tên tín hiệu ở cả hai đầu, nhất là SWCLK và SWDIO.
- Cắm USB ST-Link; đo DC, que đen GND, que đỏ 3V3 của Blue Pill. Kết quả mong đợi (course): gần 3,3 V và ổn định; 0 V, lệch nhiều hay dao động thì rút USB và kiểm lại.
- `lsusb` thấy ST-Link. Rồi chạy `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg -c "init; mdw 0xE000ED00 1; shutdown"`. Kết quả mong đợi (course): dòng tương tự `0xe000ed00: 411fc231`, rồi `shutdown command invoked` và về dấu nhắc.
- Chưa chạy trên board.

## Ví dụ output thật

```text
chua thay ST-Link tren USB
```

```text
Warn : DEPRECATED: auto-selecting transport "swd (dapdirect)". Use 'transport select swd' to suppress this message.
Error: open failed
exit 1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Dùng chân SWIM thay SWDIO. → **Thực tế:** SWIM phục vụ STM8.
- **Hiểu sai:** Đoán chân theo màu dây hoặc theo hàng trên, hàng dưới. → **Thực tế:** đối chiếu số và tên tín hiệu của đúng mẫu; lật thiết bị là đổi hướng nhìn.
- **Hiểu sai:** LED nguồn sáng là board đủ 3,3 V. → **Thực tế:** phải đo 3V3–GND trên Blue Pill.
- **Hiểu sai:** Nhầm LED PWR với LED PC13. → **Thực tế:** LED PWR gắn với nguồn; LED PC13 mới là LED điều khiển.

## Tự kiểm tra

1. **Vì sao phải đối chiếu đúng nhãn mini thay vì nhớ hàng chân trên/dưới?** Đáp án: Mẫu mini có thể đổi thứ tự chân; lật thiết bị cũng đổi hướng nhìn. Đối chiếu số và tên tín hiệu của đúng mẫu.
2. **Với mẫu mini của bài dùng những chân nào?** Đáp án: chân 2 (SWCLK), 4 (SWDIO), 6 (GND), 8 (3.3V).
3. **SWDIO nối vào chân nào của Blue Pill?** Đáp án: chân SWDIO, tức PA13.
4. **Kết quả đạt của lệnh kiểm một lần trông thế nào?** Đáp án: có dữ liệu CPUID tương tự 0xe000ed00: 411fc231, không lỗi truy cập, rồi về dấu nhắc.

## Tóm tắt

- Đấu theo tên tín hiệu, khi chưa có nguồn.
- Đo 3V3–GND trên board.
- USB nhận probe rồi mới đọc CPUID.

## Đọc tiếp

Chương 04 – Thực hành trên hai cửa sổ lệnh

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
