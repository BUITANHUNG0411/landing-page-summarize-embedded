---
status: ai-draft
---
# Chương 04 – P02 — DMA chuyển packet vào USART TX

> Bạn sẽ học: DMA1 Channel 4 chép packet vào USART1 DR, và vì sao DMA TC chưa phải frame cuối đã phát xong · Cần biết trước: Chương 03, Bài 11 · Đầu vào → Công cụ → Đầu ra: P02 → objdump, nm, gdb-multiarch (không cần board) → packet 7 byte trong .data, vector IRQ14, bốn trạng thái

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ở P01, CPU vẫn chờ TXE cho từng byte. DMA làm thay các lần ghi DR; USART vẫn tự tạo START, data, STOP.

## Khái niệm cần nắm

- Packet: 0x55, 0xA5, 0x01, 0x02, 0x03, 0x0D, 0x0A. Mảng static không const nằm ở SRAM qua `.data`; phải giữ hợp lệ suốt giao dịch.
- DMA1 Channel 4 nối với request USART1_TX. Bật `CR3.DMAT` thì mỗi lần bộ phát cần dữ liệu, DMA chép một byte vào DR, tăng địa chỉ bộ nhớ, giảm CNDTR.

| Trường | Giá trị | Vai trò |
|---|---|---|
| CMAR | địa chỉ g_packet | Nguồn |
| CPAR | địa chỉ USART1 DR | Đích cố định |
| CNDTR | 7 | Số lần chuyển, mỗi lần 1 byte |
| DIR | Memory → peripheral | Hướng |
| MINC / PINC | Bật / tắt | Đi qua packet, luôn ghi DR |
| MSIZE / PSIZE | Byte / byte | Độ rộng |
| Mode | Normal | Một giao dịch hữu hạn |
| TCIE / TEIE | Bật | Báo xong hoặc lỗi |

- CNDTR = 5 thì chỉ chuyển 5 byte đầu. Đặt lớn hơn vùng hợp lệ có thể đọc ra ngoài buffer.
- `DMA_StartPacket()` chỉ chạy khi IDLE: tắt kênh, xóa pending, nạp lại CNDTR, xóa USART TC, đặt ACTIVE, rồi bật kênh.
- IRQ DMA: TE được ưu tiên (tắt kênh, ERROR); TC thì tắt kênh và chuyển WAIT_USART_TC. Handler không chờ bộ phát.
- **DMA TC** đặt khi lần ghi cuối vào DR xong; byte cuối có thể còn trong bộ dịch. **USART TC** mới báo frame cuối đã phát xong.
- Bốn trạng thái: IDLE, ACTIVE, WAIT_USART_TC, ERROR. ERROR không tự phục hồi; reset để khởi tạo lại.
- SysTick 1 ms tăng `g_milliseconds`. Phép trừ unsigned vẫn đúng qua wrap. Khoảng cách start ít nhất 1000 ms; không phải lịch chính xác tuyệt đối.
- 7 frame 8N1 = 70 bit, khoảng 607,64 µs ở 115200 baud (tính toán).
- `g_packetsStarted`, `g_dmaTcCount`, `g_usartTcCount` đếm ba sự kiện ở ba tầng khác nhau. P02 không có timeout.

## Thực hành từng bước

### Bước 1 – Build P02 và xem packet trong .data

```bash
cd ~/Github_Project/learning-stm32/Bai_13_USART_Hardware/project/project02
make
arm-none-eabi-objdump -s -j .data output/gnu/Og/firmware.elf | tail -1; arm-none-eabi-nm -S output/gnu/Og/firmware.elf | grep " g_packet$"
```

**Kết quả mong đợi:** 7 byte đầu của `.data` là `55 a5 01 02 03 0d 0a`.

### Bước 2 – Đoạn cấu hình DMA

```bash
sed -n 95,106p src/main.c | sed "s/^ *//"
```

### Bước 3 – Vector IRQ14 của DMA1 Channel 4

IRQ14 nằm ở offset 0x40 + 14 × 4 = 0x78.

```bash
arm-none-eabi-nm output/gnu/Og/firmware.elf | grep -E "DMA1_Channel4_IRQHandler|SysTick_Handler"; arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000000+0x40+14*4)) --stop-address=$((0x08000000+0x40+14*4+4)) output/gnu/Og/firmware.elf | tail -1
```

### Bước 4 – Thời gian 7 frame và các trạng thái

```bash
awk "BEGIN { printf \"7 frame = %d bit = %.2f us\\n\", 70, 70 * 1e6 / 115200 }"; gdb-multiarch -q -nx -batch -ex "ptype g_txState" output/gnu/Og/firmware.elf
```

### Bước 5 – Kích thước ba mức tối ưu

```bash
make matrix
```

## Ví dụ output thật

```text
 20000000 55a50102 030d0a00 00a24a04           U.........J.    
20000000 00000007 d g_packet
```

```text
DMA_InitStructure.DMA_PeripheralBaseAddr = (uint32_t)&USART1->DR;
DMA_InitStructure.DMA_MemoryBaseAddr = (uint32_t)g_packet;
DMA_InitStructure.DMA_DIR = DMA_DIR_PeripheralDST;
DMA_InitStructure.DMA_BufferSize = PACKET_LENGTH;
DMA_InitStructure.DMA_PeripheralInc = DMA_PeripheralInc_Disable;
DMA_InitStructure.DMA_MemoryInc = DMA_MemoryInc_Enable;
DMA_InitStructure.DMA_PeripheralDataSize = DMA_PeripheralDataSize_Byte;
DMA_InitStructure.DMA_MemoryDataSize = DMA_MemoryDataSize_Byte;
DMA_InitStructure.DMA_Mode = DMA_Mode_Normal;
DMA_InitStructure.DMA_Priority = DMA_Priority_Medium;
DMA_InitStructure.DMA_M2M = DMA_M2M_Disable;
DMA_Init(DMA1_Channel4, &DMA_InitStructure);
```

```text
08000330 T DMA1_Channel4_IRQHandler
08000320 T SysTick_Handler
 8000078 31030008                             1...
```

```text
7 frame = 70 bit = 607.64 us
type = volatile enum {
    DMA_TX_IDLE = 0,
    DMA_TX_ACTIVE = 1,
    DMA_TX_WAIT_USART_TC = 2,
    DMA_TX_ERROR = 3
}
```

`arm-none-eabi-size` bản -Og, rồi dòng size của -O0 và -Os:

```text
   text	   data	    bss	    dec	    hex	filename
   2716	     12	     32	   2760	    ac8	output/gnu/Og/firmware.elf
   4304	     12	     32	   4348	   10fc	output/gnu/O0/firmware.elf
   2272	     12	     32	   2316	    90c	output/gnu/Os/firmware.elf
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** DMA phát bit UART. → **Thực tế:** DMA chỉ chép byte vào DR; USART tạo frame.
- **Hiểu sai:** DMA TC là packet đã ra hết dây. → **Thực tế:** phải chờ USART TC cho frame cuối.
- **Hiểu sai:** CNDTR đếm số bit đã phát. → **Thực tế:** CNDTR là số lần chuyển còn lại.
- **Hiểu sai:** Sửa packet khi DMA đang chạy cũng được. → **Thực tế:** không sửa nguồn và các thanh ghi kênh khi kênh còn bật.

## Tự kiểm tra

1. **DMA1 kênh nào phục vụ USART1_TX?** Đáp án: Channel 4.
2. **Sau DMA TC, chương trình chờ gì trước khi về IDLE?** Đáp án: cờ TC của USART1.
3. **Bảy frame 8N1 ở 115200 baud dài khoảng bao lâu?** Đáp án: khoảng 607,64 µs.
4. **Vì sao TE được kiểm tra trước TC trong handler?** Đáp án: lỗi được ưu tiên; kênh tắt và trạng thái giữ ERROR.

## Tóm tắt

- DMA chép byte, USART tạo frame.
- DMA TC khác USART TC.
- Bốn trạng thái, không timeout, ERROR chờ reset.

## Đọc tiếp

Bài 14: SPI: cạnh clock, trao đổi byte và hai cách triển khai.

Dựa trên Bài 13 – USART phần cứng: từ byte nhận đến IRQ, Ring Buffer và DMA TX
