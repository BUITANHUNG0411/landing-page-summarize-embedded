---
status: ai-draft
---
# Chương 03 – P01 — Nhận bằng IRQ, giữ trong ring, phát từ main

> Bạn sẽ học: ISR nhận byte và xử lý cờ lỗi, ring buffer 64 ô với head và tail, main echo qua TXE · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: P01 → grep, gdb-multiarch, objdump (không cần board) → cấu trúc ring 72 byte, điều kiện full, lệnh DMB

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Nếu main bận, byte tiếp có thể tới khi byte trước chưa được lấy. ISR lấy byte ngay, ring giữ lại để main xử lý sau.

## Khái niệm cần nắm

- ISR chỉ đọc dữ liệu, đếm lỗi, đưa byte hợp lệ vào ring. Main lấy byte, chờ TXE, ghi DR.
- Ring 64 ô: `head` là ô sẽ ghi, `tail` là ô sẽ đọc. Bằng nhau là rỗng.
- `next = (head + 1) & 63`. Full khi `next(head) == tail`, nên chỉ chứa được 63 byte.
- Full thì Push từ chối byte mới và tăng `dropped` (**drop-new**), giữ thứ tự byte cũ.
- ISR đọc SR một lần, rồi đọc DR. Đọc SR rồi DR là cách xóa ORE, FE, NE, PE trên STM32F1; đọc DR cũng xóa RXNE.
- Có lỗi: tăng counter tương ứng, không Push. Chỉ Push khi không lỗi và RXNE = 1 trong SR đã đọc.
- P01 chỉ bật RXNEIE; RXNEIE cũng cho phép ngắt do ORE. 8N1 không dùng parity.
- Push ghi `data[head]` **trước** khi đổi head; Pop đọc byte **trước** khi đổi tail.
- Chỉ ISR gọi Push, chỉ main gọi Pop. Truy cập halfword là nguyên tử, nhưng cả hàm thì không. `RING_MEMORY_BARRIER()` là lệnh DMB kèm memory clobber; không làm ring an toàn cho nhiều producer.
- `g_echoedBytes` đếm byte đã ghi vào DR, không xác nhận stop bit đã ra PA9.
- **ORE**: byte mới tới khi byte cũ chưa lấy khỏi bộ đệm nhận. **Ring full**: ISR lấy kịp nhưng main tiêu thụ chậm. Ring lớn hơn chỉ hấp thụ được burst hữu hạn.

## Thực hành từng bước

### Bước 1 – Kích thước và cấu trúc ring

```bash
cd ~/Github_Project/learning-stm32/Bai_13_USART_Hardware/project/project01
make
grep -n "RING_BUFFER_SIZE =\|RING_BUFFER_MASK =\|RING_BUFFER_CAPACITY =" inc/RingBuffer.h; gdb-multiarch -q -nx -batch -ex "ptype g_rxRing" -ex "p sizeof(g_rxRing)" output/gnu/Og/firmware.elf
```

**Kết quả mong đợi:** 64 byte dữ liệu + head 2 + tail 2 + dropped 4 = 72 byte.

### Bước 2 – Thử điều kiện full

```bash
for h in 0 62 63; do n=$(( (h + 1) & 63 )); if [ $n -eq 0 ]; then st="full (next == tail)"; else st="con cho"; fi; echo "tail=0 head=$h -> next=$n: $st"; done
```

### Bước 3 – Barrier có thật trong mã máy

```bash
grep -n "RING_MEMORY_BARRIER()" src/RingBuffer.c | head -2; arm-none-eabi-objdump -d output/gnu/Og/firmware.elf | grep -c "dmb"
```

**Kết quả mong đợi:** có ít nhất một lệnh `dmb` trong firmware.

### Bước 4 – Các counter trong RAM

```bash
arm-none-eabi-size output/gnu/Og/firmware.elf; arm-none-eabi-nm -n -S output/gnu/Og/firmware.elf | grep " B g_"
```

## Ví dụ output thật

```text
14:    RING_BUFFER_SIZE = 64u,
15:    RING_BUFFER_MASK = RING_BUFFER_SIZE - 1u,
16:    RING_BUFFER_CAPACITY = RING_BUFFER_SIZE - 1u
type = struct {
    uint8_t data[64];
    volatile uint16_t head;
    volatile uint16_t tail;
    volatile uint32_t dropped;
}
$1 = 72
```

```text
tail=0 head=0 -> next=1: con cho
tail=0 head=62 -> next=63: con cho
tail=0 head=63 -> next=0: full (next == tail)
```

```text
10:#define RING_MEMORY_BARRIER() __asm volatile ("dmb" ::: "memory")
12:#define RING_MEMORY_BARRIER() __atomic_thread_fence(__ATOMIC_SEQ_CST)
3
```

```text
   text	   data	    bss	    dec	    hex	filename
   2156	      4	    100	   2260	    8d4	output/gnu/Og/firmware.elf
20000004 00000004 B g_idleLoops
20000008 00000004 B g_echoedBytes
2000000c 00000004 B g_parityCount
20000010 00000004 B g_noiseCount
20000014 00000004 B g_framingCount
20000018 00000004 B g_overrunCount
2000001c 00000004 B g_irqCount
20000020 00000048 B g_rxRing
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Ring 64 ô chứa được 64 byte. → **Thực tế:** dành một ô để phân biệt full với rỗng, còn 63.
- **Hiểu sai:** Full thì ghi đè byte cũ. → **Thực tế:** P01 từ chối byte mới (drop-new).
- **Hiểu sai:** Ring lớn hơn chống được ORE. → **Thực tế:** ORE xảy ra ở DR trước khi ISR chạy; ring không cứu được.
- **Hiểu sai:** volatile làm cả hàm Push nguyên tử. → **Thực tế:** chỉ từng truy cập; vẫn cần một producer, một consumer và đúng thứ tự.

## Tự kiểm tra

1. **head = 63, tail = 0 thì ring đang thế nào?** Đáp án: đầy với 63 byte; next = 0 trùng tail.
2. **Vì sao Push ghi dữ liệu trước khi cập nhật head?** Đáp án: để consumer không thấy head mới khi byte chưa được ghi.
3. **ORE khác ring full thế nào?** Đáp án: ORE là mất ở bộ đệm nhận vì ISR chậm; ring full là ISR lấy kịp nhưng main tiêu thụ chậm.

## Tóm tắt

- ISR nhận, main xử lý.
- Ring 64 ô, 63 byte dùng được, drop-new.
- Thứ tự ghi và barrier quan trọng.

## Đọc tiếp

Chương 04 – P02 — DMA chuyển packet vào USART TX.

Dựa trên Bài 13 – USART phần cứng: từ byte nhận đến IRQ, Ring Buffer và DMA TX
