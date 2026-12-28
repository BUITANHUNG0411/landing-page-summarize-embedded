---
status: ai-draft
---
# Chương 04 – TỪ HAI ECU ĐẾN MỘT MẠNG CÓ DEADLINE

> Bạn sẽ học: ACK của CAN khác phản hồi ứng dụng, bốn frame của mạng mẫu, bus load, thứ tự phát khi bốn ECU cùng sẵn sàng, blocking và dữ liệu stale · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: bốn frame, chu kỳ → bash, grep → CRC15, bit-time, tải 6,936 %, bảng stale

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Có TXOK và frame trong FIFO vẫn chưa nói ứng dụng bên nhận đã xử lý. Khi mạng có nhiều thông điệp, câu hỏi còn là có nhận đúng hạn hay không.

## Khái niệm cần nắm

- ACK nằm **bên trong** Data Frame 0x180; không cho biết ECU nào ACK. TXOK không đồng nghĩa "Cluster đã hiển thị RPM".
- Phản hồi ứng dụng của bài: Cluster phát Data Frame mới `0x280 / AC 01` khi một frame RPM mới vượt kiểm tra IDE Standard, RTR Data, ID 0x180, DLC 2.
- `06_bidirectional/ecu_b.c` dùng `g_valid_rpm_frame_count` (chỉ tăng khi hợp lệ), không dùng `g_can_rx_frame_count`. Ba frame A đúng, B DLC 3, C Remote: bộ đếm thô +3, bộ đếm hợp lệ +1.
- Nhiều frame hợp lệ đến nhanh có thể gộp vào một phản hồi: demo, không phải giao thức một-đối-một có sequence number.
- `ecu_a.c` kiểm từng frame 0x280 ngay trong vòng `CAN_Receive()`.

| Thứ tự | Ai | Sự kiện | Ý nghĩa |
|---:|---|---|---|
| 1 | Engine | Yêu cầu gửi 0x180 / 80 25 | Mailbox được nạp |
| 2 | CAN bus | Data Frame có ACK | Xác nhận tầng liên kết |
| 3 | Cluster | Filter → FIFO → giải mã | Ứng dụng biết 2400 rpm |
| 4 | Cluster | Phát 0x280 / AC 01 | Phản hồi ứng dụng |
| 5 | Engine | Nhận và kiểm 0x280 | Xác nhận cấp cao hơn |

- Bốn frame, cùng DLC 2 nhưng số stuff bit khác nhau (3, 4, 4, 6).
- Tải lý thuyết: 100 × 66 + 100 × 67 + 50 × 67 + 10 × 69 = 17.340 bit-time/s → 6,936 % ở 250 kbit/s. Không phải tải đo.
- `10_periodic_bus_load/ecu_a.c` chỉ phát RPM (10 ms) và heartbeat (100 ms), ước lượng 63 bit/frame chưa stuffing; `g_bus_load_permille_estimate` không đo 6,936 %.
- Bốn ECU sẵn sàng lúc t = 0: ABS 0–268 µs, EPS 268–536, Engine 536–800, Heartbeat 800–1076 µs.
- Heartbeat bắt đầu 1 µs trước khi ABS yêu cầu: ABS chờ khoảng 275 µs. Đó là **blocking**, khác thua arbitration.
- Bus load và response-time analysis là hai bài toán khác nhau.
- Stale: Cluster đánh dấu RPM hết hạn sau 50 ms không có RPM hợp lệ mới, heartbeat sau 250 ms. Hai cờ khởi tạo bằng 1. Không cập nhật mốc khi frame sai DLC hoặc RTR.

## Thực hành từng bước

### Bước 1 – Bốn frame của mạng mẫu

```bash
bits(){ v=$(( $1 )); n=$2; s=""; for ((i=n-1;i>=0;i--)); do s="$s$(( (v>>i)&1 ))"; done; echo $s; }
frame(){ L="0$(bits $1 11)000$(bits 2 4)$(bits $2 8)$(bits $3 8)"; crc=0
 for ((k=0;k<${#L};k++)); do b=${L:k:1}; fb=$(( b ^ ((crc>>14)&1) )); crc=$(( (crc<<1) & 0x7FFF )); [ $fb -eq 1 ] && crc=$(( crc ^ 0x4599 )); done
 S="$L$(bits $crc 15)"; n=0; run=0; last=x
 for ((k=0;k<${#S};k++)); do b=${S:k:1}; if [ "$b" = "$last" ]; then run=$((run+1)); else run=1; last=$b; fi; if [ $run -eq 5 ]; then n=$((n+1)); last=$(( 1 - b )); run=1; fi; done
 printf "ID 0x%03X DATA %02X %02X: CRC15 0x%04X, %d stuff bit, %d bit-time, %d us\n" $1 $2 $3 $crc $n $((63+n)) $(( (63+n)*4 )); }
frame 0x180 0x80 0x25; frame 0x080 0x01 0x00; frame 0x120 0x10 0x00; frame 0x280 0x01 0x00
```

**Kết quả mong đợi:** 0x71CD/3, 0x786D/4, 0x4490/4, 0x1F85/6; 66, 67, 67, 69 bit-time.

### Bước 2 – Tải bus lý thuyết

```bash
n=$(( 100*66 + 100*67 + 50*67 + 10*69 )); awk -v n=$n "BEGIN { printf \"%d bit-time/s, tai = %.3f %%\\n\", n, n / 250000 * 100 }"; echo "uoc luong cua 10_periodic: $(( 110 * 63 * 1000 / 250000 )) permille"
```

**Kết quả mong đợi:** 17.340 bit-time/s, 6,936 %.

### Bước 3 – Lịch bốn ECU từ t = 0

```bash
t=0; for m in "ABS 268" "EPS 268" "Engine 264" "Heartbeat 276"; do set -- $m; echo "$1: $t -> $(( t + $2 )) us"; t=$(( t + $2 )); done
```

**Kết quả mong đợi:** Heartbeat xong ở 1076 µs.

### Bước 4 – Bảng stale với mốc RPM 20 ms, heartbeat 100 ms

```bash
for now in 120 349 350; do r=$(( now - 20 )); h=$(( now - 100 )); echo "t=$now ms: tuoi RPM $r, tuoi HB $h, RPM stale $(( r >= 50 )), HB stale $(( h >= 250 ))"; done
```

**Kết quả mong đợi:** 350 ms: cả hai stale.

### Bước 5 – Điều kiện frame RPM hợp lệ và phản hồi AC 01

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "StdId == 0x(180|280)u|Data\[[01]\] == 0x|\+\+g_(valid_rpm_frame|app_reply)_count" examples/06_bidirectional/ecu_[ab].c | sed "s/  */ /g"
```

### Bước 6 – Chu kỳ phát và timeout trong 10_periodic_bus_load

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "\) >= (10|100|50|250)u\)" examples/10_periodic_bus_load/ecu_[ab].c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
ID 0x180 DATA 80 25: CRC15 0x71CD, 3 stuff bit, 66 bit-time, 264 us
ID 0x080 DATA 01 00: CRC15 0x786D, 4 stuff bit, 67 bit-time, 268 us
ID 0x120 DATA 10 00: CRC15 0x4490, 4 stuff bit, 67 bit-time, 268 us
ID 0x280 DATA 01 00: CRC15 0x1F85, 6 stuff bit, 69 bit-time, 276 us
```

```text
17340 bit-time/s, tai = 6.936 %
uoc luong cua 10_periodic: 27 permille
```

```text
ABS: 0 -> 268 us
EPS: 268 -> 536 us
Engine: 536 -> 800 us
Heartbeat: 800 -> 1076 us
```

```text
t=120 ms: tuoi RPM 100, tuoi HB 20, RPM stale 1, HB stale 0
t=349 ms: tuoi RPM 329, tuoi HB 249, RPM stale 1, HB stale 0
t=350 ms: tuoi RPM 330, tuoi HB 250, RPM stale 1, HB stale 1
```

```text
examples/06_bidirectional/ecu_a.c:226: (frame.StdId == 0x280u) && (frame.DLC == 2u) &&
examples/06_bidirectional/ecu_a.c:227: (frame.Data[0] == 0xACu) &&
examples/06_bidirectional/ecu_a.c:228: (frame.Data[1] == 0x01u))
examples/06_bidirectional/ecu_a.c:230: ++g_app_reply_count;
examples/06_bidirectional/ecu_a.c:234: (frame.StdId == 0x180u) && (frame.DLC == 2u))
examples/06_bidirectional/ecu_b.c:202: (frame.StdId == 0x180u) && (frame.DLC == 2u))
examples/06_bidirectional/ecu_b.c:208: ++g_valid_rpm_frame_count;
```

```text
examples/10_periodic_bus_load/ecu_a.c:187: if ((g_uptime_ms - last_rpm_request_ms) >= 10u)
examples/10_periodic_bus_load/ecu_a.c:215: else if ((g_uptime_ms - last_heartbeat_request_ms) >= 100u)
examples/10_periodic_bus_load/ecu_b.c:189: if ((g_uptime_ms - g_last_rpm_rx_time_ms) >= 50u)
examples/10_periodic_bus_load/ecu_b.c:195: if ((g_uptime_ms - g_last_heartbeat_rx_time_ms) >= 250u)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** TXOK nghĩa là Cluster đã hiển thị RPM. → **Thực tế:** TXOK chỉ ở tầng controller; ứng dụng có thể chưa đọc FIFO.
- **Hiểu sai:** Bus load chỉ 6,936 % nên mọi frame đều đúng hạn. → **Thực tế:** bus load và response-time analysis là hai bài toán khác nhau.
- **Hiểu sai:** ID ưu tiên cao không bao giờ phải chờ. → **Thực tế:** frame ưu tiên thấp đã bắt đầu thì không bị cắt ngang (blocking).
- **Hiểu sai:** g_engine_rpm còn 2400 nghĩa là dữ liệu còn mới. → **Thực tế:** phải xem tuổi dữ liệu và cờ stale.
- **Hiểu sai:** Remote Frame là phản hồi 0x280 của ứng dụng. → **Thực tế:** Remote Frame không mang DATA và không tự trả lời.

## Tự kiểm tra

1. **Tải lý thuyết của bốn thông điệp ở 250 kbit/s là bao nhiêu?** Đáp án: 17.340 bit-time/s, tức 6,936 %.
2. **Bốn ECU cùng sẵn sàng lúc t = 0, heartbeat hoàn tất lúc nào?** Đáp án: ở 1076 µs.
3. **Vì sao Cluster dùng g_valid_rpm_frame_count chứ không dùng g_can_rx_frame_count?** Đáp án: vì bộ đếm thô tăng cả với frame sai DLC hoặc Remote Frame.
4. **Mốc RPM cuối 20 ms, timeout 50 ms: lúc 70 ms RPM có stale không?** Đáp án: Có; khoảng cách 50 ms thỏa điều kiện ≥ 50.

## Tóm tắt

- ACK khác phản hồi ứng dụng.
- Tải thấp không bảo đảm deadline.
- Mỗi luồng dữ liệu có timeout riêng.

## Đọc tiếp

Chương 05 – KHI ĐƯỜNG BUS KHÔNG CÒN HOẠT ĐỘNG BÌNH THƯỜNG

Dựa trên Bài 20 – Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU
