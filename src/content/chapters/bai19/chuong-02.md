---
status: ai-draft
---
# Chương 02 – Từ vi điều khiển đến một bus chung

> Bạn sẽ học: CAN controller khác transceiver, đường TXD và RXD, acceptance filter và cách nối SN65HVD230 · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: source project → grep → xác nhận source không cấu hình bxCAN

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

MCU có CAN controller chưa đủ để nối vào dây CAN. Hiểu hai thành phần giúp biết vì sao đường đọc ngược RXD quan trọng.

## Khái niệm cần nắm

- Mỗi ECU có transceiver (CAN PHY) riêng, cùng chia sẻ cặp dây trunk CAN_H, CAN_L.
- Mọi node thấy frame trên bus. **Acceptance filter** chỉ quyết định frame nào vào bộ đệm cho ứng dụng; node vẫn thấy bit và có thể ACK frame hợp lệ dù không dùng.
- **CAN controller** (bxCAN trên STM32F103): tạo, đọc bit giao thức, theo dõi thời gian bit, phát hiện mất quyền phân xử. Không tạo điện áp trên cáp.
- **Transceiver**: TXD logic → CAN_H, CAN_L; bus → RXD logic.
- `Controller A → TXD → transceiver A → CAN_H/CAN_L`, và `CAN_H/CAN_L → transceiver A → RXD → controller A`. Đọc ngược khi đang phát là điều kiện để phân xử.
- Tranh quyền: A = EPS (0x120), B = ABS (0x080). Truyền nhận frame đầy đủ: A = động cơ (0x180), B = cụm đồng hồ.
- Ví dụ SN65HVD230 3,3 V: pin 1 D/TXD, pin 4 R/RXD, pin 7 CANH, pin 6 CANL, pin 3 VCC, pin 2 GND, pin 8 RS, pin 5 Vref. bxCAN không remap: PA12 = CAN_TX, PA11 = CAN_RX. RS nối GND: high-speed mode.
- PA12 → D/TXD, R/RXD → PA11; VCC 3,3 V có tụ 100 nF; GND STM32 và transceiver chung; 120 Ω chỉ ở đầu trunk.
- Không nối GPIO thẳng vào CAN_H, CAN_L. Sơ đồ là nguyên lý, chưa có ESD, EMC, connector.

## Thực hành từng bước

### Bước 1 – Source mô phỏng có cấu hình bxCAN hay GPIO không

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -rlE "CAN_Init|GPIO_Init|RCC_APB1PeriphClockCmd" src CanBus CanFrame CanSession CanTime runtime || echo "khong co tep nao goi CAN_Init, GPIO_Init"
```

**Kết quả mong đợi:** không tệp nào: project chỉ mô phỏng trong SRAM.

## Ví dụ output thật

```text
khong co tep nao goi CAN_Init, GPIO_Init
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Node không nhận frame thì không thấy bit trên bus. → **Thực tế:** mọi node thấy bit; filter chỉ chọn frame cho ứng dụng.
- **Hiểu sai:** bxCAN tạo trực tiếp điện áp CAN_H, CAN_L. → **Thực tế:** transceiver làm việc đó.
- **Hiểu sai:** Mỗi ECU cần một điện trở 120 Ω. → **Thực tế:** chỉ hai đầu trunk.
- **Hiểu sai:** Có thể nối GPIO thẳng vào dây CAN. → **Thực tế:** phải qua transceiver; nối thẳng có thể hỏng phần cứng.

## Tự kiểm tra

1. **Chân nào của STM32F103 là CAN_TX khi không remap?** Đáp án: PA12 (CAN_RX là PA11).
2. **Vì sao controller cần đọc RXD khi đang phát?** Đáp án: để so bit định phát với mức bus thật, phục vụ phân xử.
3. **Acceptance filter quyết định điều gì?** Đáp án: frame nào được chuyển vào bộ đệm nhận cho ứng dụng.

## Tóm tắt

- Controller lo giao thức, transceiver lo điện.
- Mọi node thấy mọi frame.
- Project này chỉ mô phỏng, không chạm bxCAN.

## Đọc tiếp

Chương 03 – Hai dây CAN tạo ra bit 0 và bit 1 như thế nào?

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
