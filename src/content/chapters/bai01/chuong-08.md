---
status: ai-draft
---
# Chương 08 – Câu hỏi tự kiểm tra

> Bạn sẽ học: ôn lại toàn bài qua mười câu hỏi của course và tự tính lại các con số trong đáp án · Cần biết trước: Chương 01–07 · Đầu vào → Công cụ → Đầu ra: các câu hỏi có số → printf → 32 byte, 0x0800001C, 65.536 byte, giá trị BSRR

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trả lời được mười câu này là hiểu đủ chuỗi máy tính → ST-Link → MCU để tự quan sát board ở các bài sau.

## Khái niệm cần nắm

- Câu 1–3 kiểm phần kết nối: USB nhận probe chưa đủ, VTref khác đầu ra 3,3 V, đối chiếu nhãn đúng mẫu.
- Câu 4–5 kiểm phần bộ nhớ: số byte của tám word, Flash size.
- Câu 6–7 kiểm phần trạng thái CPU: PC lúc dừng, `halted` sau khi kết nối.
- Câu 8–10 kiểm phần LED: ghi GPIO qua SWD, hai giá trị BSRR, khởi động lại thay vì resume.

## Thực hành từng bước

### Bước 1 – Câu 4: tám word từ 0x08000000

```bash
b=0x08000000; printf "%d byte; word cuoi 0x%08X; byte cuoi 0x%08X\n" $(( 8 * 4 )) $(( b + 28 )) $(( b + 31 ))
```

### Bước 2 – Câu 5: Flash size 0x0040

```bash
echo "$(( 0x0040 )) KiB = $(( 0x0040 * 1024 )) byte"
```

### Bước 3 – Câu 9: hai giá trị BSRR

```bash
for v in 0x00002000 0x20000000; do b=0; while [ $(( v >> b )) -gt 1 ]; do b=$(( b + 1 )); done; [ $b -lt 16 ] && a="dat bit $b" || a="xoa bit $(( b - 16 ))"; echo "$v = 1 << $b: $a"; done
```

**Kết quả mong đợi:** đặt bit 13 (LED tắt), xóa bit 13 (LED sáng).

## Ví dụ output thật

```text
32 byte; word cuoi 0x0800001C; byte cuoi 0x0800001F
```

```text
64 KiB = 65536 byte
```

```text
0x00002000 = 1 << 13: dat bit 13
0x20000000 = 1 << 29: xoa bit 13
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Máy tính nhận ST-Link qua USB là đủ. → **Thực tế:** cần nguồn, dây đúng và một phép truy cập MCU thành công, chẳng hạn đọc CPUID.
- **Hiểu sai:** Resume sau phép thử LED đưa board về như cũ. → **Thực tế:** resume chỉ tiếp tục CPU, không khởi tạo lại clock và GPIO.

## Tự kiểm tra

1. **Máy tính nhận ST-Link qua USB đã đủ chứng minh SWD tới MCU hoạt động chưa?** Đáp án: Chưa. Cần nguồn, dây đúng và một phép truy cập MCU thành công, chẳng hạn đọc CPUID.
2. **VTref khác đầu ra nguồn 3,3 V ở điểm nào?** Đáp án: VTref là đầu vào tham chiếu điện áp; đầu ra 3,3 V dùng để cấp nguồn nếu probe hỗ trợ.
3. **Vì sao phải đối chiếu đúng nhãn mini thay vì nhớ hàng chân trên/dưới?** Đáp án: Mẫu mini có thể đổi thứ tự chân; lật thiết bị cũng đổi hướng nhìn. Đối chiếu số và tên tín hiệu của đúng mẫu.
4. **`mdw 0x08000000 8` đọc bao nhiêu byte? Word cuối bắt đầu ở đâu?** Đáp án: 32 byte; word cuối bắt đầu tại `0x0800001C`, byte cuối là `0x0800001F`.
5. **Flash size bằng `0x0040` tương ứng bao nhiêu KiB và byte?** Đáp án: 64 KiB, tương đương 65.536 byte.
6. **PC khác địa chỉ lệnh của reset handler có đủ kết luận firmware lỗi không?** Đáp án: Không. PC là vị trí đang thực thi ở thời điểm dừng, không nhất thiết bằng điểm bắt đầu chương trình.
7. **CPU báo `halted` ngay sau khi GDB kết nối có chứng minh đã dừng từ trước không?** Đáp án: Không. Cấu hình mặc định có thể halt CPU khi GDB kết nối.
8. **Vì sao LED đổi trạng thái khi CPU vẫn dừng?** Đáp án: OpenOCD ghi thanh ghi GPIO qua SWD; CPU không cần chạy mã blink.
9. **Hai giá trị `0x00002000` và `0x20000000` ghi vào BSRR khác nhau thế nào?** Đáp án: Giá trị thứ nhất đặt bit đầu ra 13, LED tắt; giá trị thứ hai xóa bit đầu ra 13, LED sáng với mạch PC13 của bài.
10. **Vì sao cần cho board khởi động lại sau phép thử LED thay vì chỉ resume?** Đáp án: Phép thử đã thay clock/cấu hình GPIO. Resume chỉ tiếp tục CPU, không khởi tạo lại các thanh ghi đó.

## Tóm tắt

- Kết nối: nguồn, dây, CPUID.
- Bộ nhớ: địa chỉ, word, Flash size.
- LED: ghi GPIO qua SWD, kết thúc bằng khởi động lại.

## Đọc tiếp

Bài 02: Từ mã C đến ELF và BIN.

Dựa trên Bài 01 – ST-Link, SWD và quan sát STM32F103
