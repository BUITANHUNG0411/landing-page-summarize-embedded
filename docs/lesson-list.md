# The 24 lessons (used to build `course.json`)

Lesson titles stay Vietnamese: they are reader-facing content. The short title is used on roadmap cards; the full title comes from the original course material.

| id | Group | Short title | Full title |
|---|---|---|---|
| bai01 | foundation | ST-Link và SWD | ST-Link, SWD và quan sát STM32F103 |
| bai02 | foundation | Từ C đến ELF và BIN | Từ mã C đến ELF và BIN |
| bai03 | foundation | Bộ nhớ và stack | Bộ nhớ, lời gọi hàm và stack |
| bai04 | foundation | Startup | Startup: CPU làm gì trước main? |
| bai05 | foundation | GDB và Fault | Tìm nguyên nhân HardFault và UsageFault bằng GDB |
| bai06 | foundation | GPIO bằng thanh ghi | Từ thanh ghi GPIO đến API bằng C |
| bai07 | peripherals | GPIO với SPL | Dùng STM32F10x SPL để điều khiển GPIO |
| bai08 | peripherals | RCC và Clock Tree | RCC và Clock Tree |
| bai09 | peripherals | EXTI, NVIC, SysTick | Ngắt ngoài EXTI, NVIC và SysTick |
| bai10 | peripherals | Timer và PWM | Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6 |
| bai11 | peripherals | ADC và DMA | Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM |
| bai12 | peripherals | UART phần mềm | UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt |
| bai13 | peripherals | USART phần cứng | USART phần cứng: từ byte nhận đến IRQ, Ring Buffer và DMA TX |
| bai14 | peripherals | SPI | SPI: cạnh clock, trao đổi byte và hai cách triển khai |
| bai15 | peripherals | I²C | I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL |
| bai16 | peripherals | Flash nội bộ | Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng |
| bai17 | vehicle-bus | LIN lý thuyết | LIN lý thuyết: cấu trúc frame, PID, DATA và checksum |
| bai18 | vehicle-bus | Thư viện LIN | Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave |
| bai19 | vehicle-bus | CAN lý thuyết | CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh |
| bai20 | vehicle-bus | CAN với SPL | Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU |
| bai21 | vehicle-bus | CAN FD | CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao |
| bai22 | vehicle-bus | FlexRay lý thuyết | FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian |
| bai23 | vehicle-bus | FlexRay phần mềm | FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103 |
| bai24 | capstone | Đồ án hai ECU | Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN |

In `course.json`: `title` is the full title and `shortTitle` is the short title.

Group labels shown to the reader: `foundation` → "Nền tảng", `peripherals` → "Ngoại vi", `vehicle-bus` → "Mạng xe LIN/CAN/FlexRay", `capstone` → "Đồ án".
