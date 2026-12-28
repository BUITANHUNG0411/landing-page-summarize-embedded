---
status: ai-draft
---
# Chương 04 – Đọc source TX/RX theo thứ tự chương trình chạy

> Bạn sẽ học: TX từ SendData tới từng mức chân qua TIM2, RX từ EXTI qua TIM3 tới FIFO, FIFO khác callback, bộ đếm lỗi và vùng găng PRIMASK · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: UartSoftware.c → grep, shell → danh sách hàm, mốc đổi mức TX 0x03, mốc lấy mẫu 1,5 stop

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Học theo đúng thứ tự chạy (application → state → ngắt → GPIO) giúp hiểu cả frame, không chỉ từng API SPL rời rạc.

## Khái niệm cần nắm

- **TX-1** `UartSoftware_SendData(0x03U)`: kiểm Init, TX bật, không BUSY; kiểm Data không vượt DataBits (9 bit đến 0x1FF); lưu PRIMASK, chặn ngắt; lưu data, reset bit index, state START, BUSY; reset TIM2, xóa UIF cũ, **kéo TX LOW ngay**; bật TIM2, khôi phục PRIMASK.
- **TX-2** TIM2 update mỗi nửa bit: `UartTicksRemaining = 2` để START dài 1T. Mỗi `TIM2_IRQHandler()` xóa UIF rồi gọi `Uart_ProcessHalfTick()`.
- **TX-3** Mỗi data bit 2 half tick. D0 = D1 = 1 không tạo cạnh; tách bit nhờ số lần đếm.
- **TX-4** Parity là XOR của DataBits; STOP giữ 2/3/4 half tick cho 1/1,5/2 stop. Hết stop mới `Uart_FinishFrame()`, dừng TIM2, IDLE.
- **RX-1** Cạnh xuống → `EXTI15_10_IRQHandler()` kiểm line, xóa pending, `Uart_RxStart()`: mask EXTI line, xóa bộ đếm RX, START, reset và bật TIM3.
- **RX-2** Ở 0,5T: đã HIGH → `FalseStarts++`, về IDLE; còn LOW → START hợp lệ.
- **RX-3** Ở tâm D0..Dn đọc `GPIO_ReadInputDataBit()`, ghép vào `UartRxData` (uint16_t).
- **RX-4** Parity sai → bỏ frame. STOP LOW ở tâm stop đầu → `FramingErrors++`. 1,5 stop: kiểm thêm ở 10,25T bằng TIM3 4×, không lấy mẫu đúng 10,5T.
- **RX-5** `Uart_RxCommit()` ghi data, barrier `__DMB()`, rồi mới cập nhật Head. FIFO đầy → `BufferOverflows++`, bỏ frame mới. Dừng TIM3, mở lại EXTI. Callback (nếu có) chạy trong ngữ cảnh TIM3 ISR, phải ngắn.
- FIFO 16 slot, dùng tối đa 15 để phân biệt đầy và rỗng. TIM3 ISR là producer, main là consumer.

| Chỉ số | Tăng khi |
|---|---|
| ReceivedFrames | Frame qua kiểm tra format, kể cả sau đó FIFO đầy |
| ParityErrors | Parity không khớp |
| FramingErrors | STOP LOW tại điểm kiểm |
| FalseStarts | START không còn LOW ở 0,5T |
| BufferOverflows | FIFO không còn slot |

- `ParityErrors = 0` không khẳng định dữ liệu luôn đúng.
- Vùng găng: lưu PRIMASK cũ → tắt ngắt → cập nhật → khôi phục đúng PRIMASK cũ. Không gọi `__enable_irq()` vô điều kiện.
- Bật cả TX, RX: driver kiểm preemption thật của RX so với TX và từ chối cấu hình sai; không tự đổi grouping.

## Thực hành từng bước

### Bước 1 – Các hàm trong UartSoftware.c

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
grep -nE "^[A-Za-z].*(Uart[A-Za-z_]*|IRQHandler)\(" UartSoftware/UartSoftware.c | grep -v ";" | sed "s/(.*//; s/static //" | awk -F: "{ n = split(\$2, a, \" \"); printf \"%s:%s\\n\", \$1, a[n] }" | paste -d" " - - - -
```

### Bước 2 – Mốc đổi mức TX khi gửi 0x03 (8N1)

```bash
d=0x03; prev=1; lv=(0); for ((i=0;i<8;i++)); do lv+=($(( (d>>i)&1 ))); done; lv+=(1); for ((t=0;t<10;t++)); do [ ${lv[t]} -ne $prev ] && echo "t = ${t}T: TX -> ${lv[t]}"; prev=${lv[t]}; done; echo "t = 10T: het frame"
```

**Kết quả mong đợi:** LOW ở 0, HIGH ở 1T, LOW ở 3T, HIGH ở 9T.

### Bước 3 – Mốc kiểm STOP với 1,5 stop bit

```bash
awk "BEGIN { printf \"STOP bat dau 9T, kiem 9.5T va %.2fT (= 9T + 1.25T)\\nkhong lay mau tai 10.5T (canh START frame sau)\\n\", 9 + 1.25 }"
```

**Kết quả mong đợi:** 9,5T và 10,25T.

### Bước 4 – FIFO 16 slot chứa tối đa 15 frame

```bash
cd ~/Github_Project/learning-stm32/Bai_12_UART_Software/project
grep -n "UART_RX_BUFFER_LENGTH (" UartSoftware/UartSoftware.c | sed "s/  */ /g"; n=16; full=0; h=0; t=0; while [ $(( (h + 1) % n )) -ne $t ]; do h=$(( (h + 1) % n )); full=$(( full + 1 )); done; echo "ghi duoc $full frame truoc khi day"; grep -n "__DMB" UartSoftware/UartSoftware.c | sed "s/  */ /g"
```

**Kết quả mong đợi:** 15 frame; __DMB trước khi publish Head.

## Ví dụ output thật

```text
85:Uart_SaveAndDisableIrq 97:Uart_RestoreIrq 110:Uart_GetPortClock 121:Uart_IsSinglePin
130:Uart_IsPackagePin 142:Uart_RxCanPreemptTx 154:Uart_IsConfigValid 198:Uart_GetRxPinSource
205:Uart_GetRxPortSource 215:Uart_GetTimerClock 236:Uart_CalculateTiming 311:Uart_WriteTxLevel
326:Uart_GetParityBit 341:Uart_FinishFrame 352:Uart_ProcessHalfTick 413:TIM2_IRQHandler
427:Uart_RxStart 445:Uart_RxFinish 462:Uart_RxCommit 481:Uart_RxProcessHalfTick
579:EXTI15_10_IRQHandler 593:TIM3_IRQHandler 604:UartSoftware_Init 731:UartSoftware_SendData
766:UartSoftware_GetState 771:UartSoftware_IsBusy 776:UartSoftware_GetTiming 784:UartSoftware_GetRxTiming
793:UartSoftware_ReadData 811:UartSoftware_Available 824:UartSoftware_GetRxStats 840:UartSoftware_GetRxState
845:UartSoftware_DeInit
```

```text
t = 0T: TX -> 0
t = 1T: TX -> 1
t = 3T: TX -> 0
t = 9T: TX -> 1
t = 10T: het frame
```

```text
STOP bat dau 9T, kiem 9.5T va 10.25T (= 9T + 1.25T)
khong lay mau tai 10.5T (canh START frame sau)
```

```text
ghi duoc 15 frame truoc khi day
472: __DMB();
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** SendData chờ phát xong rồi mới trả. → **Thực tế:** chỉ kéo START LOW và bật TIM2; frame chạy trong ISR.
- **Hiểu sai:** Callback thay thế FIFO. → **Thực tế:** callback chỉ thông báo; ReadData vẫn đọc FIFO.
- **Hiểu sai:** Khôi phục vùng găng bằng `__enable_irq()`. → **Thực tế:** phải khôi phục PRIMASK cũ để không phá vùng găng của caller.
- **Hiểu sai:** FIFO đầy thì ghi đè frame cũ. → **Thực tế:** bỏ frame mới và tăng BufferOverflows.
- **Hiểu sai:** Có thể gọi printf hay delay trong callback. → **Thực tế:** callback chạy trong TIM3 ISR, phải ngắn, không chặn.

## Tự kiểm tra

1. **Câu lệnh nào tạo cạnh START và xảy ra trước hay sau TIM2 IRQ đầu tiên?** Đáp án: SendData kéo TX LOW ngay, trước khi bật TIM2, nên trước IRQ đầu tiên.
2. **Gửi 0x03 ở 8N1, TX chuyển HIGH → LOW lần đầu sau START lúc nào?** Đáp án: ở 3T, khi bắt đầu D2.
3. **Vì sao FIFO 16 slot chỉ chứa 15 frame?** Đáp án: chừa một slot trống để phân biệt đầy và rỗng.
4. **Vì sao có __DMB() trước khi cập nhật Head?** Đáp án: để dữ liệu được ghi xong trước khi consumer thấy Head mới.

## Tóm tắt

- TX: SendData → TIM2 → GPIO.
- RX: EXTI → TIM3 → FIFO → ReadData.
- Vùng găng khôi phục PRIMASK cũ.

## Đọc tiếp

Chương 05 – Đi từ source C đến thanh ghi: vì sao UART thật sự chạy?

Dựa trên Bài 12 – UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt
