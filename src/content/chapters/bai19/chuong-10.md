---
status: ai-draft
---
# Chương 10 – Hai ECU không dùng chung đồng hồ: tại sao vẫn đọc đúng bit?

> Bạn sẽ học: chia bit thành time quantum, hard sync tại SOF, trôi pha khi clock lệch, resynchronization với SJW và bit timing bxCAN · Cần biết trước: Chương 09 · Đầu vào → Công cụ → Đầu ra: tq A 200 ns, tq B 204 ns, trễ 400 ns → awk, grep → thời điểm lấy mẫu, bảng trôi pha

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Tín hiệu từ A đến B bị trễ, và oscillator hai ECU không bằng nhau. B phải biết lấy mẫu lúc nào.

## Khái niệm cần nắm

- Mô hình: một bit = 10 tq; tq A = 200 ns → bit 2 µs; trễ A→B 400 ns.
- B không tự biết SOF; B thấy cạnh SOF ở 400 ns và **hard-sync**. B lấy mẫu ở đếm 6: 400 + 6 × 200 = 1600 ns, nằm trong khoảng bit B nhận (400–2400 ns).
- 6/10 = 60 % chỉ là giả định để học; sample point thật do cấu hình bit timing.
- B chậm 2 % (204 ns, cố ý phóng đại): lấy mẫu SOF ở 400 + 6 × 204 = 1624 ns, vẫn đúng. Nhưng mỗi bit B trễ thêm 40 ns = 0,2 tq. Sau 20 bit đã trôi 800 ns: vượt bit.
- **Hard sync** tại SOF khi bus idle. **Resync** trong frame: cạnh 1 → 0 đến muộn thì kéo dài Phase_Seg1; đến sớm thì rút Phase_Seg2. Mỗi lần giới hạn bởi **SJW**.
- Không có cạnh thì không resync được; bit stuffing tạo thêm cạnh.
- Mô hình code: Sync_Seg 1, Prop_Seg 2, Phase_Seg1 3, Phase_Seg2 4 = 10 tq; SampleAtTq = 6; SJW = 1 tq. `CountB = 255` (CAN_TIME_NO_COUNTER) là chưa thấy SOF.

| Kết quả GDB (course) | Không resync | Có resync |
|---|---|---|
| Trạng thái | CAN_SESSION_RX_ERROR | CAN_SESSION_OK |
| Mẫu ngoài bit trong 64 bit đầu | 44 | 0 |
| Kiểm tới CRC delimiter | CAN_FRAME_BAD_FORMAT | CAN_FRAME_OK |
| Dữ liệu | Không hợp lệ | 80 25 → 2400 rpm |

- bxCAN: 36 MHz, prescaler 4, 18 tq → 500 kbit/s; BS1 13, BS2 4 → sample point ≈ 77,8 %. Khác mô hình 10 tq.
- Mô phỏng chỉ thể hiện tác dụng thời gian tương đương, chưa đủ luật chọn cạnh của CAN 2.0, ISO 11898-1.

## Thực hành từng bước

### Bước 1 – Thời điểm lấy mẫu SOF

```bash
echo "cung clock: $(( 400 + 6 * 200 )) ns"; echo "B cham 2%: $(( 400 + 6 * 204 )) ns"
```

**Kết quả mong đợi:** 1600 ns và 1624 ns.

### Bước 2 – Trôi pha khi không resync

```bash
awk "BEGIN { for (n = 0; n <= 20; n += 5) printf \"sau %2d bit: troi %3d ns, mau o %.2f tq\\n\", n, n * 40, 6.12 + n * 0.2 }"
```

**Kết quả mong đợi:** sau 20 bit lấy mẫu ở khoảng 10,12 tq: đã vượt bit.

### Bước 3 – Bit timing bxCAN ví dụ

```bash
awk "BEGIN { printf \"bit rate %d bit/s, sample point %.1f %%\\n\", 36000000 / (4 * 18), (1 + 13) / 18 * 100 }"
```

**Kết quả mong đợi:** 500.000 bit/s, 77,8 %.

### Bước 4 – Cấu hình đồng hồ trong main.c

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -nE "Quantum[AB]_ps|Delay(AB|BA)_ps|EnableResync" src/main.c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
cung clock: 1600 ns
B cham 2%: 1624 ns
```

```text
sau  0 bit: troi   0 ns, mau o 6.12 tq
sau  5 bit: troi 200 ns, mau o 7.12 tq
sau 10 bit: troi 400 ns, mau o 8.12 tq
sau 15 bit: troi 600 ns, mau o 9.12 tq
sau 20 bit: troi 800 ns, mau o 10.12 tq
```

```text
bit rate 500000 bit/s, sample point 77.8 %
```

```text
97: .QuantumA_ps = 200000u, /* 200 ns mỗi lần đếm A. */
98: .QuantumB_ps = 204000u, /* 204 ns mỗi lần đếm B. */
99: .DelayAB_ps = 400000u, /* Sóng A đến B trễ 400 ns. */
106: .EnableResync = 0u
108: .DelayBA_ps = 400000u, /* ACK B về A cũng mất 400 ns. */
128: Config.Clock.EnableResync = 1u;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** B đọc bit ngay khi thấy cạnh. → **Thực tế:** đợi tín hiệu ổn định, lấy mẫu ở sample point.
- **Hiểu sai:** 60 % là sample point khuyến nghị cho STM32F103. → **Thực tế:** chỉ là giả định của mô hình học.
- **Hiểu sai:** Đọc đúng SOF là đọc đúng cả frame. → **Thực tế:** không resync thì pha trôi dần, sau 20 bit đã lệch hẳn.
- **Hiểu sai:** Lệch clock 2 % là mức cho phép. → **Thực tế:** được cố ý phóng đại để dễ thấy.

## Tự kiểm tra

1. **B chậm 2 % lấy mẫu SOF ở thời điểm nào?** Đáp án: 1624 ns (400 + 6 × 204).
2. **SJW giới hạn điều gì?** Đáp án: độ lớn hiệu chỉnh pha mỗi lần resynchronization.
3. **36 MHz, prescaler 4, 18 tq cho bit rate bao nhiêu?** Đáp án: 500.000 bit/s.

## Tóm tắt

- Hard sync ở SOF.
- Resync bù trôi pha, giới hạn SJW.
- Stuffing tạo cạnh để đồng bộ.

## Đọc tiếp

Chương 11 – Project C: A phát một frame, B lấy mẫu rồi mới quyết định ACK

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
