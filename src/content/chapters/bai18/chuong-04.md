---
status: ai-draft
---
# Chương 04 – Một byte đi từ chân RXD vào chương trình như thế nào?

> Bạn sẽ học: đường đi của byte SYNC từ USART1 qua ISR, FIFO phần mềm đến foreground, và vì sao FIFO 32 ô chứa 31 sự kiện · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: Lin.c, firmware → grep, shell, objdump → kích thước FIFO, vector USART1

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

STM32F103 không có RX FIFO phần cứng nhiều byte. Thư viện dùng ISR và FIFO phần mềm để không mất byte khi foreground đang bận.

## Khái niệm cần nắm

- USART1 nhận đủ character → byte vào DR, đặt RXNE → CPU chạy `USART1_IRQHandler()` → đọc SR rồi DR → byte hợp lệ, không phải echo thì `Lin_CaptureByte(0x55)` → `Lin_PushRx()` ghi `Queue[Head]` rồi tăng Head.
- ISR không tính checksum hay giải mã.
- Foreground: `Lin_SlaveProcess()` → `Lin_ReceiveHeader()` → `Lin_ReadByte()` → `Lin_WaitRx()` → `Lin_PopRx()` lấy `Queue[Tail]`, tăng Tail; so với 0x55 rồi đọc PID.
- Một core: FIFO không làm hai đoạn chạy song song, chỉ giữ dữ liệu qua lúc chuyển giữa ISR và foreground.
- `LIN_RX_QUEUE_SIZE = 32`. Head == Tail là rỗng; `(Head + 1) & 31 == Tail` là đầy. Sức chứa **31** sự kiện.
- FIFO đầy: `Overflow`; foreground báo `LIN_RX_OVERFLOW`, không công bố frame.
- Tắt ngắt quá lâu vẫn có thể ORE; driver xử lý FE, NE, ORE, PE.
- LBD → `LIN_RX_BREAK`, đặt `BreakGarbagePending`. RXNE hợp lệ → kiểm echo trước rồi `LIN_RX_BYTE`. FE, NE, ORE, PE khác → `LIN_RX_FAULT` hoặc lỗi echo.
- Đọc SR rồi DR là trình tự xóa cờ của STM32F1; không đọc DR thêm để "xóa rác".

## Thực hành từng bước

### Bước 1 – Kích thước FIFO

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "define LIN_RX_QUEUE_(SIZE|MASK)" Lin/Lin.c
```

### Bước 2 – Đếm số ô ghi được trước khi đầy

```bash
h=0; t=0; n=0; while [ $(( (h + 1) & 31 )) -ne $t ]; do h=$(( (h + 1) & 31 )); n=$(( n + 1 )); done; echo "ghi duoc $n su kien"
```

**Kết quả mong đợi:** 31 sự kiện.

### Bước 3 – Vector USART1 (IRQ 37) trong firmware slave ví dụ 02

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
make EXAMPLE=02_slave_transmit ROLE=slave >/dev/null 2>&1; arm-none-eabi-nm output/02_slave_transmit/slave/Og/firmware.elf | grep USART1_IRQHandler; arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000000+0x40+37*4)) --stop-address=$((0x08000000+0x40+38*4)) output/02_slave_transmit/slave/Og/firmware.elf | tail -1
```

**Kết quả mong đợi:** ô vector chứa địa chỉ handler cộng 1 (bit Thumb).

## Ví dụ output thật

```text
41:#define LIN_RX_QUEUE_SIZE 32u
42:#define LIN_RX_QUEUE_MASK (LIN_RX_QUEUE_SIZE - 1u)
```

```text
ghi duoc 31 su kien
```

```text
08000a28 T USART1_IRQHandler
 80000d4 290a0008                             )...
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** FIFO 32 ô chứa được 32 sự kiện. → **Thực tế:** một ô luôn để trống để phân biệt đầy với rỗng; còn 31.
- **Hiểu sai:** Có ngắt là không bao giờ mất byte. → **Thực tế:** tắt ngắt quá lâu vẫn có thể ORE.
- **Hiểu sai:** Đọc DR thêm lần nữa để xóa rác là an toàn. → **Thực tế:** có thể xóa mất SYNC vừa tới.

## Tự kiểm tra

1. **Khi nào FIFO được coi là rỗng?** Đáp án: khi Head bằng Tail.
2. **ISR có tính checksum không?** Đáp án: Không; ISR chỉ đưa sự kiện vào FIFO.
3. **FIFO đầy thì foreground báo gì?** Đáp án: LIN_RX_OVERFLOW.

## Tóm tắt

- ISR ghi Head, foreground đọc Tail.
- 32 ô chứa 31 sự kiện.
- BREAK, byte, lỗi được phân loại riêng.

## Đọc tiếp

Chương 05 – Nhận header rồi chọn publisher theo bảng ID

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
