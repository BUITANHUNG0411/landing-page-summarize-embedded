---
status: ai-draft
---
# Chương 07 – Đặt tất cả vào một LIN frame hoàn chỉnh

> Bạn sẽ học: ghép header và response thành một frame và tính độ dài tối thiểu · Cần biết trước: chương 03–06 · Đầu vào → Công cụ → Đầu ra: các byte 55 92 88 FF 53 91 → awk → frame 74 bit-time

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn đã có mọi byte. Giờ xếp chúng theo đúng thứ tự trên bus và biết frame dài tối thiểu bao lâu.

## Khái niệm cần nắm

```text
HEADER  — master phát
   BREAK | DELIMITER | SYNC=55 | PID=92

RESPONSE — publisher phát
   DATA[0]=88 | DATA[1]=FF | DATA[2]=53 | CHECKSUM=91
```

| Thành phần | Bit-time |
|---|---:|
| BREAK tối thiểu | 13 |
| Delimiter tối thiểu | 1 |
| SYNC | 10 |
| PID | 10 |
| DATA 88, FF, 53 | 30 |
| CHECKSUM 91 | 10 |
| **Tổng tối thiểu** | **74** |

- Một byte 55 đứng riêng chưa phải SYNC. Nó chỉ là SYNC khi đến sau BREAK và delimiter hợp lệ. Byte 92 cũng vậy với PID. Vì thế Bài 18 cần bộ nhận header theo trạng thái.
- Trên bus thật: header trước, response sau. Trong `main.c` Bài 17, `LinSignal_Pack()` chạy trước `LinFrame_CreatePid()`. Không phải lỗi: main chỉ thử phép tính trong RAM.

| Bài | Câu hỏi |
|---|---|
| 17 | Các byte 92 88 FF 53 91 hình thành và được kiểm thế nào? |
| 18 | STM32 và transceiver phát, nhận BREAK, SYNC, PID trên dây ra sao? |
| 19 | Hai ECU phối hợp trao đổi response đúng thời gian và xử lý lỗi thế nào? |

## Thực hành từng bước

### Bước 1 – Đổi 74 bit-time ra thời gian

```bash
awk "BEGIN {printf \"%.3f ms\n\", 74*1000/19200}"
```

**Kết quả mong đợi:** khoảng 3,854 ms ở 19200 bit/s. Đây là giới hạn lý tưởng, không có khoảng nghỉ giữa các byte hay giữa header và response.

## Ví dụ output thật

```text
3.854 ms
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Thấy byte 55 là thấy SYNC. → **Thực tế:** chỉ là SYNC khi đến sau BREAK và delimiter.
- **Hiểu sai:** main.c sai vì tính DATA trước PID. → **Thực tế:** main chỉ tính trong RAM, không phát theo thời gian.
- **Hiểu sai:** Frame luôn dài đúng 3,854 ms. → **Thực tế:** đó là tối thiểu; frame thật có khoảng nghỉ nên dài hơn.
- **Hiểu sai:** Byte đúng trong RAM là frame vật lý đúng. → **Thực tế:** Bài 17 chưa đo frame thật.
- **Hiểu sai:** Checksum nằm trong header. → **Thực tế:** checksum là byte cuối của response.

## Tự kiểm tra

1. **Frame của ví dụ dài tối thiểu bao nhiêu bit-time?** Đáp án: bằng 74 bit-time.
2. **Byte cuối của response là gì?** Đáp án: checksum 0x91.
3. **Vì sao một byte 55 chưa chắc là SYNC?** Đáp án: nó chỉ là SYNC khi đến sau BREAK và delimiter hợp lệ.
4. **Bài nào học phát BREAK trên dây thật?** Đáp án: Bài 18.
5. **Ba byte DATA chiếm bao nhiêu bit-time?** Đáp án: bằng 30 bit-time.

## Tóm tắt

- Header: BREAK, delimiter, 55, 92.
- Response: 88, FF, 53, 91.
- Tối thiểu 74 bit-time, khoảng 3,854 ms.
- Bài 17 tính byte, Bài 18 phát lên dây.

## Đọc tiếp

Chương 08: đọc source và build.

Dựa trên Bài 17 – LIN lý thuyết: cấu trúc frame, PID, DATA và checksum
