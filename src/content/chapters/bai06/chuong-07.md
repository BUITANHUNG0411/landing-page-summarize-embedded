---
status: ai-draft
---
# Chương 07 – Đọc Gpio.h và Gpio.c

> Bạn sẽ học: bốn API công khai, thứ tự trong Gpio_Init và output pointer với mã trả về · Cần biết trước: chương 05, 06 · Đầu vào → Công cụ → Đầu ra: Gpio.h, firmware.elf → grep, nm → danh sách API và enum

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Gpio là module dùng nhiều nhất. Bạn cần biết nó kiểm gì trước khi ghi thanh ghi, và vì sao thứ tự trong Gpio_Init lại như vậy.

## Khái niệm cần nắm

- Bốn API: `Gpio_Init`, `Gpio_WritePin`, `Gpio_ReadOutput`, `Gpio_ReadInput`. Helper nội bộ là `static` trong Gpio.c.
- `Gpio_IsValidPin` giới hạn pin 0–15; kiểm **trước** khi dereference hoặc dịch bit.
- `Gpio_WritePin` tạo mask SET hoặc RESET rồi ghi BSRR.
- `Gpio_Init`: kiểm cấu hình, **nạp InitialLevel trước**, chọn CRL hoặc CRH, tính shift, sửa riêng 4 bit, trả kết quả. Nạp mức trước để chân không đổi mức ngoài ý muốn khi thành output.
- `GPIO_SPEED_2MHZ = 0` là giá trị enum của API; nibble trong CRH là 2. Driver đổi enum sang bit.
- **Output pointer**: `Gpio_ReadOutput(Port, Pin, &Level)` trả `Result`; chỉ dùng `Level` khi `Result == GPIO_RESULT_OK`.
- ODR là latch đầu ra; IDR là mức logic đầu vào, không phải số volt.

## Thực hành từng bước

### Bước 1 – Xem API và enum

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
grep -nE "^Gpio_ResultType" include/Gpio.h; grep -nE "GPIO_(MODE|SPEED|LEVEL|RESULT)_[A-Z0-9_]+ *=" include/Gpio.h
```

### Bước 2 – Xem helper static

```bash
grep -nE "^static" src/Gpio.c
```

**Kết quả mong đợi:** bốn API công khai; các helper như `Gpio_GetRegisters`, `Gpio_IsValidPin` là static.

## Cần mạch – tạm bỏ qua

- Trong GDB, sau chương 06: `thbreak Gpio_Init`, `continue`, `print *ConfigPtr`, lưu CRH, `finish`, rồi đọc `($crh_after >> 20) & 0xF` (mong đợi 2), `($crh_after ^ $crh_before) & 0xFF0FFFFF` (mong đợi 0), ODR13 (mong đợi 1 do InitialLevel = HIGH).
- Từ reset CRH 0x44444444 thì sau là 0x44244444. Chưa chạy trên board.

## Ví dụ output thật

```text
75:Gpio_ResultType Gpio_Init(const Gpio_ConfigType *ConfigPtr);
78:Gpio_ResultType Gpio_WritePin(Gpio_PortType Port,
86:Gpio_ResultType Gpio_ReadOutput(Gpio_PortType Port,
91:Gpio_ResultType Gpio_ReadInput(Gpio_PortType Port,
40:    GPIO_MODE_OUTPUT_PUSH_PULL = 0U
45:    GPIO_SPEED_2MHZ = 0U
50:    GPIO_LEVEL_LOW = 0U,
51:    GPIO_LEVEL_HIGH = 1U
56:    GPIO_RESULT_ERROR = 0U,
57:    GPIO_RESULT_OK = 1U
```

```text
9:static volatile Gpio_RegistersType *Gpio_GetRegisters(Gpio_PortType Port)
32:static uint32_t Gpio_IsValidPin(Gpio_PinType Pin)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** GPIO_SPEED_2MHZ = 0 nghĩa là nibble bằng 0. → **Thực tế:** driver đổi enum sang nibble 2.
- **Hiểu sai:** Dùng Level ngay cả khi lỗi. → **Thực tế:** chỉ dùng khi Result là OK.
- **Hiểu sai:** Cấu hình CRH trước rồi mới đặt mức. → **Thực tế:** đặt mức trước để chân không đổi bất ngờ.
- **Hiểu sai:** IDR cho biết điện áp. → **Thực tế:** chỉ là mức logic.
- **Hiểu sai:** Gọi helper static từ main được. → **Thực tế:** static chỉ dùng trong Gpio.c.

## Tự kiểm tra

1. **Gpio_IsValidPin cho phép pin trong khoảng nào?** Đáp án: từ 0 tới 15.
2. **Gpio_Init nạp mức trước hay đổi CRH trước?** Đáp án: nạp mức trước.
3. **GPIO_RESULT_OK có giá trị bao nhiêu?** Đáp án: giá trị 1U.
4. **Khi nào dùng Level của Gpio_ReadOutput?** Đáp án: chỉ khi Result bằng GPIO_RESULT_OK.
5. **ODR và IDR khác nhau thế nào?** Đáp án: ODR là latch đầu ra, IDR là mức đầu vào.

## Tóm tắt

- Bốn API, helper static.
- Kiểm pin trước khi dịch bit.
- Init nạp mức rồi mới đổi mode.
- Đọc Result trước Level.

## Đọc tiếp

Chương 08: Board_Config và main.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
