---
status: ai-draft
---
# Chương 01 – USART xử lý frame, CPU xử lý byte

> Bạn sẽ học: một byte thành frame 8N1 trên dây ra sao, và DR, RXNE, TXE, TC nghĩa là gì · Cần biết trước: Bài 12 · Đầu vào → Công cụ → Đầu ra: byte 0x2A, baud 115200 → shell, awk → thứ tự bit, 8,68 µs/bit, 11.520 byte/s

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ở Bài 12, CPU tự đổi GPIO cho từng bit. USART làm việc đó bằng phần cứng; CPU chỉ đưa byte vào và lấy byte ra. Cần biết cờ nào báo điều gì.

## Khái niệm cần nắm

- UART bất đồng bộ không có dây clock. Hai đầu thống nhất baud và định dạng frame.
- **8N1**: START mức LOW, 8 bit dữ liệu LSB trước, STOP mức HIGH. Khi rảnh, TX ở HIGH.
- 0x2A = 00101010; trên dây đi theo thứ tự 0, 1, 0, 1, 0, 1, 0, 0. Bit giống nhau liền nhau không có cạnh; bộ nhận đọc theo thời điểm lấy mẫu.
- 115200 baud: 1 bit khoảng 8,68 µs; 1 frame 10 bit khoảng 86,81 µs; tối đa 11.520 byte/s khi phát liên tục.
- Bài dùng chế độ bất đồng bộ, không dùng chân CK. CPU không vào ngắt ở từng bit.
- Ghi `DR` là đưa byte vào đường phát; đọc `DR` là lấy byte từ đường nhận. Cùng địa chỉ nhưng hai chức năng khác nhau, không phải một FIFO chung.

| Cờ | Ý nghĩa |
|---|---|
| `RXNE` | Bộ đệm nhận có dữ liệu chưa đọc |
| `TXE` | Bộ đệm phát nhận được byte tiếp; bộ dịch có thể vẫn đang phát |
| `TC` | Bộ đệm phát trống và frame cuối đã phát xong |

- Chờ TXE là đủ để giao byte tiếp. Muốn biết dữ liệu đã ra hết dây thì chờ TC.

## Thực hành từng bước

### Bước 1 – Thứ tự bit của 0x2A trên dây

```bash
b=0x2A; s=""; for i in 0 1 2 3 4 5 6 7; do s="$s$(( (b >> i) & 1 )) "; done; echo "0x2A LSB-first: $s"
```

### Bước 2 – Thời gian bit và frame ở 115200 baud

```bash
awk "BEGIN { printf \"1 bit = %.2f us, 1 frame 8N1 = %.2f us, toi da %d byte/s\\n\", 1e6 / 115200, 10 * 1e6 / 115200, 115200 / 10 }"
```

## Ví dụ output thật

```text
0x2A LSB-first: 0 1 0 1 0 1 0 0
```

```text
1 bit = 8.68 us, 1 frame 8N1 = 86.81 us, toi da 11520 byte/s
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bit cao nhất đi trước. → **Thực tế:** UART gửi LSB trước.
- **Hiểu sai:** Đọc và ghi DR dùng chung một ô nhớ. → **Thực tế:** cùng địa chỉ nhưng là hai đường nhận và phát khác nhau.
- **Hiểu sai:** TXE = 1 nghĩa là đã phát xong. → **Thực tế:** bộ dịch có thể vẫn đang phát; TC mới báo xong.
- **Hiểu sai:** 115200 baud là 115200 byte/s. → **Thực tế:** với 8N1 là tối đa 11.520 byte/s.

## Tự kiểm tra

1. **Một frame 8N1 có bao nhiêu bit?** Đáp án: mười bit: START, tám bit dữ liệu, STOP.
2. **Khi nào dùng TC thay vì TXE?** Đáp án: khi cần biết toàn bộ dữ liệu đã ra dây.
3. **Một frame 8N1 ở 115200 baud dài khoảng bao lâu?** Đáp án: khoảng 86,81 µs.

## Tóm tắt

- Frame 8N1, LSB trước.
- DR đọc là RX, ghi là TX.
- TXE để giao byte, TC để biết đã phát xong.

## Đọc tiếp

Chương 02 – Cấu hình nào làm USART1 hoạt động?

Dựa trên Bài 13 – USART phần cứng: từ byte nhận đến IRQ, Ring Buffer và DMA TX
