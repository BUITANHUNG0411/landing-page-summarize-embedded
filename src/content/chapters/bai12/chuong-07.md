---
status: ai-draft
---
# Chương 07 – Kiểm thử, chẩn đoán lỗi và tự đánh giá

> Bạn sẽ học: các tầng bằng chứng, chẩn đoán theo triệu chứng, năm bài tập có tiêu chí đạt và đáp án · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: bài tập → shell → frame 0x03 ở 7E1, mốc 8N1.5, chu kỳ khung

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết mình đang chứng minh ở tầng nào giúp không gọi một màn hình PASS host là UART chạy trên silicon, và chỉ đúng nguồn lỗi khi debug.

## Khái niệm cần nắm

| Tầng | Đã làm | Kết luận hợp lệ |
|---|---|---|
| Static check | C, header, link, vector | Build/source contract PASS |
| Native TX | 45 format × 6 data | TX logic trong mock PASS |
| Native RX | 45 format × 6 data, lỗi, FIFO | RX state machine trong mock PASS |
| Host TX → RX | GPIO mock một driver | Loopback mô hình PASS |
| Host async | Hai lịch timer, ±2 % drift, EXTI trễ 0..0,2T | 6750 ca mô hình PASS |
| Mô phỏng hai MCU | Chưa có lượt end-to-end | Không thay hai board thật |
| Silicon hai board | Cần nối thật, đo waveform | CHƯA NGHIỆM THU |

| Triệu chứng | Kiểm trước | Biến, thanh ghi |
|---|---|---|
| TX luôn HIGH | TxMode, SendData lỗi, TIM2 NVIC | UartState, TIM2->DIER, GPIOA->ODR |
| TX luôn LOW | START kẹt, TIM2 không ngắt, IRQ masked | UartTxState, TIM2->SR, PRIMASK |
| RX không có frame | GND, dây, EXTI line, AFIO | EXTI->PR, UartRxState, GPIOA->IDR |
| RX sai data | Baud, format, lệch clock | PSC/ARR, waveform PA9 |
| ParityErrors tăng | Parity không khớp, nhiễu | GetRxStats() |
| FramingErrors tăng | STOP LOW, baud lệch | GetRxStats() + waveform |
| FalseStarts tăng | Glitch quá ngắn | EXTI edges + GPIO |
| BufferOverflows tăng | Main đọc chậm | Available(), BufferOverflows |

- **Bài A**: đổi `ECU_A_TX_FIRST` thành 0x03U; B cũng phải đổi tập byte kỳ vọng, nếu không `EcuB_DataErrors` tăng dù RX decode đúng.
- **Bài B**: 7E1: 0x03 có hai bit 1 → parity EVEN 0; frame 1 + 7 + 1 + 1 = 10T; data không vượt 0x7F; đổi cả A và B.
- **Bài C**: callback gọi sau khi frame đã enqueue; không gọi cho frame bị bỏ khi FIFO đầy.
- **Bài D**: 8N1.5: STOP bắt đầu 9T, kiểm 9,5T và 10,25T; HIGH tới 10T rồi LOW sớm → mẫu 10,25T LOW → `FramingErrors++`, không enqueue.
- **Bài E**: drift timer, EXTI latency, jitter ISR là các đại lượng khác nhau; 6750 ca host không phải ngưỡng silicon.
- Thứ tự xử lý: Init `INVALID_CONFIG` → hướng, chân, enum, pin RX 10..15; `TIMING_UNSUPPORTED` → RCC, PPRE1; A accepted tăng mà B không nhận → TIM2 vector, ODR, GND, EXTI10; callback tăng mà ReceivedFrames của B = 0 → main bị halt hoặc không dequeue.
- **Đúng logic bit không đồng nghĩa đúng timing chân.**

## Thực hành từng bước

### Bước 1 – Bài B: frame 0x03 ở 7E1

```bash
uf(){ d=$(( $1 )); n=$2; s="START=0"; ones=0; for ((i=0;i<n;i++)); do b=$(( (d>>i)&1 )); s="$s D$i=$b"; ones=$((ones+b)); done; case $3 in E) s="$s P=$(( ones & 1 ))";; O) s="$s P=$(( (ones + 1) & 1 ))";; esac; echo "$s STOP=1"; }; uf 0x03 7 E; echo "do dai: $(( 1 + 7 + 1 + 1 ))T"
```

**Kết quả mong đợi:** parity EVEN 0, 10T.

### Bước 2 – Bài D: mốc kiểm của 8N1.5 và frame lỗi

```bash
awk "BEGIN { printf \"STOP 9T..10.5T; mau 9.5T va 10.25T\\n\"; printf \"day HIGH den 10T roi LOW: mau 9.5T = 1, mau 10.25T = 0 -> FramingErrors++\\n\" }"
```

### Bước 3 – Bài A: byte 0x03 thay 0x55 trong ECU A

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
grep -nE "define ECU_A_TX_(FIRST|SECOND)" examples/ecu_a_main.c | sed "s/  */ /g"; uf(){ d=$(( $1 )); n=$2; s="START=0"; ones=0; for ((i=0;i<n;i++)); do b=$(( (d>>i)&1 )); s="$s D$i=$b"; ones=$((ones+b)); done; case $3 in E) s="$s P=$(( ones & 1 ))";; O) s="$s P=$(( (ones + 1) & 1 ))";; esac; echo "$s STOP=1"; }; uf 0x55 8 N; uf 0x03 8 N
```

**Kết quả mong đợi:** hiện tại A phát 0x55 và 0xA5.

## Ví dụ output thật

```text
START=0 D0=1 D1=1 D2=0 D3=0 D4=0 D5=0 D6=0 P=0 STOP=1
do dai: 10T
```

```text
STOP 9T..10.5T; mau 9.5T va 10.25T
day HIGH den 10T roi LOW: mau 9.5T = 1, mau 10.25T = 0 -> FramingErrors++
```

```text
12:#define ECU_A_TX_FIRST (0x55U)
13:#define ECU_A_TX_SECOND (0xA5U)
START=0 D0=1 D1=0 D2=1 D3=0 D4=1 D5=0 D6=1 D7=0 STOP=1
START=0 D0=1 D1=1 D2=0 D3=0 D4=0 D5=0 D6=0 D7=0 STOP=1
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Màn hình PASS host là PASS silicon. → **Thực tế:** không lấy màn hình PASS host làm màn hình PASS silicon.
- **Hiểu sai:** Chỉ sửa byte ở A là đủ cho Bài A. → **Thực tế:** B cũng phải đổi tập byte kỳ vọng, nếu không DataErrors tăng.
- **Hiểu sai:** FramingErrors tăng thì tăng delay mỗi bit. → **Thực tế:** đo waveform, kiểm cấu hình stop và baud hai bên.
- **Hiểu sai:** UART bị lỗi chung chung. → **Thực tế:** phải chỉ ra lỗi thuộc application, driver state, timer/IRQ hay dây, điện áp.

## Tự kiểm tra

1. **Frame 0x03 ở 7E1 dài bao nhiêu bit time?** Đáp án: 10T (1 + 7 + 1 + 1).
2. **Với 8N1.5, RX kiểm STOP ở những mốc nào?** Đáp án: ở 9,5T và 10,25T.
3. **BufferOverflows tăng gợi ý điều gì?** Đáp án: main đọc FIFO không đủ nhanh hoặc callback quá dài.
4. **6750 ca host PASS có phải ngưỡng chịu lệch clock trên silicon không?** Đáp án: Không; đó chỉ là kết quả mô hình host.

## Tóm tắt

- Mỗi tầng bằng chứng một kết luận riêng.
- Chẩn đoán theo triệu chứng, đọc đúng biến.
- Logic bit đúng chưa phải timing chân đúng.

## Đọc tiếp

Bài 13: USART phần cứng: từ byte nhận đến IRQ, Ring Buffer và DMA TX.

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
