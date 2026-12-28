---
status: ai-draft
---
# Chương 02 – Hai tốc độ trong một frame: tại sao lại hợp lý?

> Bạn sẽ học: vì sao arbitration phải chậm, DATA được nhanh, và BRS làm gì · Cần biết trước: chương 01 · Đầu vào → Công cụ → Đầu ra: 500 kbit/s và 2 Mbit/s → awk → độ dài một bit

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tăng tốc cả bus thì arbitration hỏng. CAN FD chỉ tăng tốc ở phần mà một node phát duy nhất.

## Khái niệm cần nắm

- Khi tranh quyền, nhiều node cùng đặt mức lên dây. Node phát recessive phải kịp thấy node khác kéo dominant trước sample point. Tín hiệu đi qua transceiver và dây cần thời gian.
- Khi một node đã thắng, chỉ node đó phát DATA. Ràng buộc nhiều transmitter không còn, nên có thể chọn bit timing nhanh hơn, nếu topology và transceiver cho phép.

| Pha | Bit rate | Một bit |
|---|---:|---:|
| Nominal / arbitration | 500 kbit/s | 2 µs |
| Data | 2 Mbit/s | 0,5 µs |

- **BRS** (Bit Rate Switch): recessive (1) cho phép chuyển sang data timing; dominant (0) giữ nominal. BRS không chứa con số 2 Mbit/s; các node phải được cấu hình trước.
- `FDF=1, BRS=0` vẫn là frame CAN FD, vẫn mang được 64 byte, nhưng chỉ một tốc độ.
- Cuối frame phải về nominal: ở **ACK slot**, nhiều receiver có thể cùng kéo dominant. Việc chuyển về nominal diễn ra ở **CRC delimiter**.

## Thực hành từng bước

### Bước 1 – Tính độ dài một bit ở hai tốc độ

```bash
awk "BEGIN {printf \"%.1f us %.1f us\n\", 1e6/500000, 1e6/2000000}"
```

**Kết quả mong đợi:** 2,0 µs và 0,5 µs. Trong 2 µs, pha data mang được bốn bit.

## Ví dụ output thật

```text
2.0 us 0.5 us
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Arbitration chậm vì CAN yếu. → **Thực tế:** nhiều node phải kịp thấy mức của nhau trước sample point.
- **Hiểu sai:** Pha DATA không cần quan tâm trễ lan truyền. → **Thực tế:** receiver vẫn cần sample point đúng và tín hiệu đủ tốt.
- **Hiểu sai:** BRS chứa giá trị bit rate. → **Thực tế:** BRS chỉ cho phép chuyển; tốc độ cấu hình từ trước.
- **Hiểu sai:** Mọi frame CAN FD đều chạy hai tốc độ. → **Thực tế:** FDF=1, BRS=0 chỉ dùng một tốc độ.
- **Hiểu sai:** ACK vẫn ở data rate. → **Thực tế:** frame về nominal ở CRC delimiter, trước ACK.

## Tự kiểm tra

1. **Một bit ở 500 kbit/s dài bao nhiêu?** Đáp án: 2 µs.
2. **BRS recessive nghĩa là gì?** Đáp án: cho phép chuyển sang data timing.
3. **Vì sao ACK phải ở nominal rate?** Đáp án: nhiều receiver có thể cùng kéo dominant ở ACK slot.
4. **Frame FDF=1, BRS=0 là loại gì?** Đáp án: vẫn là CAN FD, nhưng chỉ một tốc độ.
5. **Bit nào là điểm chuyển về nominal?** Đáp án: CRC delimiter.

## Tóm tắt

- Arbitration cần chậm vì nhiều node cùng phát.
- DATA chỉ một node phát nên có thể nhanh hơn.
- BRS bật hoặc tắt việc chuyển tốc độ.
- Về nominal ở CRC delimiter, trước ACK.

## Đọc tiếp

Chương 03: cấu trúc một frame CAN FD.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
