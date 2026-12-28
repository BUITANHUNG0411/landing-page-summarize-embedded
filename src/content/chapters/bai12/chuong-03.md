---
status: ai-draft
---
# Chương 03 – Kiến trúc code, Config và API

> Bạn sẽ học: cây project, vì sao Config là static const ở ứng dụng, các trường Config TX và RX, thứ tự Init và bảng API public · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: project → find, grep, gdb-multiarch → cây tệp, Config ECU A/B, mã trả về

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đọc kiến trúc trước khi đọc từng dòng giúp biết hàm nào là hợp đồng công khai, biến nào là trạng thái nội bộ, và ứng dụng phải giữ gì.

## Khái niệm cần nắm

- `src/main.c` là ứng dụng TX mặc định; `examples/ecu_a_main.c`, `examples/ecu_b_main.c` là hai firmware thực hành; `UartSoftware/` là thư viện chung; `platform/` chứa CMSIS, SPL, startup, linker.
- `.h` công khai hợp đồng, `.c` giữ trạng thái và hàm nội bộ. Một thư viện driver, không sao chép thành hai driver.
- Config sống suốt chương trình: `static const Uart_ConfigType UartConfig` ở ứng dụng. Thư viện chỉ giữ địa chỉ trong `static const Uart_ConfigType *UartConfigPtr`.
- `const Uart_ConfigType *`: không sửa nội dung qua con trỏ; con trỏ vẫn đổi được khi Init lại sau DeInit. Không nhầm với `* const`. Không truyền địa chỉ biến tự động.

| Trường | Ý nghĩa |
|---|---|
| TxMode, RxMode | UART_DIRECTION_ENABLED/DISABLED |
| TxPort, TxPin | Chân phát |
| RxPort, RxPin | Chân nhận, pin 10–15 trong profile này |
| BaudRate | Baud, không đổi clock hệ thống |
| DataBits, Parity, StopBits | Format phải thống nhất hai ECU |
| IrqPriority | Ưu tiên TIM2 |
| RxIrqPriority | Ưu tiên TIM3, EXTI15_10; full-duplex phải preempt được TX |
| RxCallback | NULL hoặc hàm ngắn, chạy trong ISR |

- STM32F103C8 LQFP48: GPIOC chỉ có PC13–PC15. Driver không tự giải quyết xung đột chân.
- Init: từ chối NULL và đã Init → kiểm hướng, chân, enum, baud, grouping → tính clock, PSC/ARR (RX 1,5 stop tính riêng 4×) → gán `UartConfigPtr` → TX: clock, latch HIGH trước khi output, timer, NVIC → RX: pull-up, AFIO, EXTI falling, timer, NVIC → khởi tạo ring và thống kê.
- Tắt RX thì không chiếm TIM3, EXTI15_10; chỉ RX thì không chiếm TIM2.

| API | Giá trị cần hiểu |
|---|---|
| UartSoftware_Init | OK là driver sẵn sàng |
| UartSoftware_SendData | OK là đã chấp nhận, chưa truyền xong |
| UartSoftware_IsBusy | TX còn truyền; không đo bit thật |
| UartSoftware_GetState | UNINIT, IDLE, BUSY, ERROR |
| UartSoftware_ReadData | Non-blocking, NO_DATA khi FIFO trống |
| UartSoftware_Available | 0–15 frame chờ |
| UartSoftware_GetRxState, GetRxStats | Trạng thái và lỗi RX |
| UartSoftware_GetTiming, GetRxTiming | PSC/ARR danh định TIM2, TIM3 |
| UartSoftware_DeInit | Từ chối khi đang xử lý frame |

## Thực hành từng bước

### Bước 1 – Cây tệp của project (bỏ qua CMSIS, SPL)

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
find . -path ./output -prune -o -type f -print | grep -vE "platform/(CMSIS|SPL)" | sort
```

### Bước 2 – Config của ECU A và ECU B

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
grep -nE "\.(TxMode|RxMode|TxPin|RxPin|BaudRate|Parity|StopBits|IrqPriority|RxIrqPriority|RxCallback) *=" examples/ecu_[ab]_main.c | sed "s/  */ /g; s/examples\///"
```

**Kết quả mong đợi:** A chỉ TX PA9; B chỉ RX PA10, RxIrqPriority 1, có callback.

### Bước 3 – Mã trả về và trạng thái của driver

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
make dual-build >/dev/null 2>&1; gdb-multiarch -q -nx -batch -ex "ptype Uart_ReturnType" -ex "ptype Uart_StateType" output/gnu/Og_ecuA/firmware.elf | tr -s " \n" " " | sed "s/type = /\n/g; s/UART_RETURN_//g; s/UART_STATE_//g"; echo; gdb-multiarch -q -nx -batch -ex "info address UartConfigPtr" output/gnu/Og_ecuA/firmware.elf
```

**Kết quả mong đợi:** mã trả về 0..10, trạng thái 0..3.

## Ví dụ output thật

```text
./examples/ecu_a_main.c
./examples/ecu_b_main.c
./.gitignore
./Makefile
./platform/linker.ld
./src/main.c
./UartSoftware/UartSoftware.c
./UartSoftware/UartSoftware.h
```

```text
ecu_a_main.c:17: .TxMode = UART_DIRECTION_ENABLED,
ecu_a_main.c:18: .RxMode = UART_DIRECTION_DISABLED,
ecu_a_main.c:20: .TxPin = GPIO_Pin_9,
ecu_a_main.c:21: .BaudRate = ECU_A_BAUD,
ecu_a_main.c:23: .Parity = UART_PARITY_NONE,
ecu_a_main.c:24: .StopBits = UART_STOP_BITS_1,
ecu_a_main.c:25: .IrqPriority = 2U
ecu_b_main.c:26: .RxCallback = EcuB_OnRxData,
ecu_b_main.c:27: .TxMode = UART_DIRECTION_DISABLED,
ecu_b_main.c:28: .RxMode = UART_DIRECTION_ENABLED,
ecu_b_main.c:30: .TxPin = 0U,
ecu_b_main.c:32: .RxPin = GPIO_Pin_10,
ecu_b_main.c:33: .RxIrqPriority = 1U,
ecu_b_main.c:34: .BaudRate = ECU_B_BAUD,
ecu_b_main.c:36: .Parity = UART_PARITY_NONE,
ecu_b_main.c:37: .StopBits = UART_STOP_BITS_1,
ecu_b_main.c:38: .IrqPriority = 2U
```

```text

enum { OK = 0, NULL_POINTER = 1, INVALID_CONFIG = 2, NOT_INITIALIZED = 3, ALREADY_INITIALIZED = 4, BUSY = 5, DATA_OUT_OF_RANGE = 6, TIMING_UNSUPPORTED = 7, TX_DISABLED = 8, RX_DISABLED = 9, NO_DATA = 10 } 
enum { UNINIT = 0, IDLE = 1, BUSY = 2, ERROR = 3 } 
Symbol "UartConfigPtr" is static storage at address 0x20000084.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Thư viện sao chép Config vào bộ nhớ riêng. → **Thực tế:** chỉ giữ địa chỉ; object Config phải sống suốt thời gian đã Init.
- **Hiểu sai:** `static const Uart_ConfigType *P` và `* const P` như nhau. → **Thực tế:** dạng sau cố định con trỏ, không hợp với Init sau DeInit.
- **Hiểu sai:** SendData trả OK là frame đã phát xong. → **Thực tế:** OK chỉ là đã chấp nhận.
- **Hiểu sai:** Số ưu tiên nhỏ hơn tự bảo đảm preemption. → **Thực tế:** còn tùy priority grouping của ứng dụng.

## Tự kiểm tra

1. **UartSoftware_Available() trả tối đa bao nhiêu?** Đáp án: 15 frame chờ đọc.
2. **UART_RETURN_TIMING_UNSUPPORTED có giá trị bao nhiêu?** Đáp án: UART_RETURN_TIMING_UNSUPPORTED = 7.
3. **ECU B chỉ nhận thì có chiếm TIM2 không?** Đáp án: Không; chỉ RX thì không cần TIM2.
4. **Vì sao gán UartConfigPtr sau các bước kiểm tra?** Đáp án: để Init thất bại không để lại con trỏ tới cấu hình chưa hợp lệ.

## Tóm tắt

- Config ở ứng dụng, driver giữ con trỏ.
- TX và RX bật tắt độc lập.
- OK của SendData chỉ là đã chấp nhận.

## Đọc tiếp

Chương 04 – Đọc source TX/RX theo thứ tự chương trình chạy

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
