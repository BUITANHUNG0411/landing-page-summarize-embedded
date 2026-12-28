---
status: ai-draft
---
# Chương 01 – Hệ thống gỡ lỗi qua SWD

> Bạn sẽ học: vai trò của GDB, OpenOCD và ST-Link, hai tín hiệu SWD, VTref khác đầu ra 3,3 V, địa chỉ khác giá trị, word và halfword · Cần biết trước: không · Đầu vào → Công cụ → Đầu ra: địa chỉ, word mẫu → printf → địa chỉ các word liền nhau, byte little-endian

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi cắm dây, cần biết mỗi công cụ làm gì trong chuỗi máy tính → ST-Link → MCU, để khi lỗi biết lỗi nằm ở lớp nào.

## Khái niệm cần nắm

| Thành phần | Vai trò |
|---|---|
| GDB hỗ trợ ARM | Nhận lệnh của người dùng và hiển thị kết quả |
| OpenOCD | Cung cấp GDB server và điều khiển thiết bị gỡ lỗi |
| ST-Link | Giao tiếp USB với máy tính và SWD với MCU |
| STM32F103 | Chứa CPU, bộ nhớ và ngoại vi cần truy cập |

- GDB và OpenOCD trao đổi qua TCP trên cùng máy. OpenOCD gọi MCU là **target**; ST-Link là **debug probe**.
- Máy tính nhận ST-Link qua USB **chưa chứng minh** đã kết nối được MCU: còn cần nguồn, GND chung, dây SWD đúng. Phép đọc CPUID dùng để kiểm đường tới MCU.
- SWD có hai tín hiệu chính: **SWDIO** (dữ liệu hai chiều) và **SWCLK** (xung nhịp). GND chung tạo mốc điện áp.
- **VTref** là đầu vào nhận điện áp tham chiếu từ board, khác đầu ra nguồn 3,3 V. **NRST** điều khiển reset. Mẫu mini của bài dùng đầu ra 3,3 V để cấp nguồn và không nối reset.
- CPU thực thi lệnh; Flash giữ firmware qua mất nguồn; SRAM chứa dữ liệu khi có điện. PC là vị trí lệnh, SP là con trỏ ngăn xếp.
- **Địa chỉ** là vị trí truy cập; **giá trị** là dữ liệu tại đó. Word 32 bit = 4 byte; halfword 16 bit = 2 byte. Địa chỉ tăng theo byte nên hai word liền nhau cách 4.
- STM32F103 little-endian: word `0x20005000` nằm trong bốn byte theo địa chỉ tăng là `00 50 00 20`.

## Thực hành từng bước

### Bước 1 – Địa chỉ của bốn word liền nhau từ 0x20000000

```bash
for i in 0 1 2 3; do printf "word %d tai 0x%08X\n" $i $(( 0x20000000 + 4 * i )); done
```

**Kết quả mong đợi:** cách nhau 4.

### Bước 2 – Byte của một word theo thứ tự địa chỉ tăng

```bash
v=0x20005000; for i in 0 1 2 3; do printf "dia chi +%d: %02X\n" $i $(( (v >> (8 * i)) & 0xFF )); done
```

**Kết quả mong đợi:** 00 50 00 20.

### Bước 3 – Số hex sang thập phân

```bash
printf "0x10 = %d, 0x40 = %d, 1 KiB = %d byte, 1 << 4 = 0x%X\n" 0x10 0x40 1024 $(( 1 << 4 ))
```

## Ví dụ output thật

```text
word 0 tai 0x20000000
word 1 tai 0x20000004
word 2 tai 0x20000008
word 3 tai 0x2000000C
```

```text
dia chi +0: 00
dia chi +1: 50
dia chi +2: 00
dia chi +3: 20
```

```text
0x10 = 16, 0x40 = 64, 1 KiB = 1024 byte, 1 << 4 = 0x10
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Máy tính thấy ST-Link qua USB là SWD đã chạy. → **Thực tế:** cần nguồn, dây đúng và một phép truy cập MCU thành công, chẳng hạn đọc CPUID.
- **Hiểu sai:** VTref là chân cấp nguồn 3,3 V. → **Thực tế:** VTref là đầu vào tham chiếu điện áp; đầu ra 3,3 V mới dùng để cấp nguồn nếu probe hỗ trợ.
- **Hiểu sai:** Hai word liền nhau cách nhau 1 địa chỉ. → **Thực tế:** địa chỉ tăng theo byte nên cách nhau 4.

## Tự kiểm tra

1. **OpenOCD gọi MCU đang truy cập là gì?** Đáp án: là target; ST-Link là debug probe.
2. **SWD dùng hai tín hiệu chính nào?** Đáp án: SWDIO truyền dữ liệu hai chiều và SWCLK cấp xung nhịp.
3. **Một word có bao nhiêu byte?** Đáp án: một word 32 bit bằng 4 byte.
4. **Word 0x20005000 nằm trong bộ nhớ theo thứ tự byte nào?** Đáp án: theo thứ tự 00 50 00 20 khi địa chỉ tăng (little-endian).

## Tóm tắt

- GDB ↔ OpenOCD ↔ ST-Link ↔ MCU.
- USB nhận probe chưa phải SWD chạy.
- Địa chỉ khác giá trị; word = 4 byte.

## Đọc tiếp

Chương 02 – Chuẩn bị công cụ

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
