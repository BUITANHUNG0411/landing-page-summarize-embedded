---
status: ai-draft
---
# Chương 06 – Thời gian, trạng thái mạng và khả năng phục hồi

> Bạn sẽ học: vì sao một bản tin chưa chứng minh kết nối, bốn trạng thái mạng, Epoch khi ECU khởi động lại, số đếm quay vòng và phép trừ unsigned, lỗi transport khác lỗi nghiệp vụ · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: state_transitions.csv → shell → tuổi dữ liệu qua tràn 32 bit, counter modulo 256, số chuyển trạng thái mỗi ECU

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Thông tin đến từ quá khứ không chắc phản ánh hiện tại. Phải biết dữ liệu còn mới không, thuộc phiên nào, và hệ thống phục hồi theo đường nào sau khi mất liên lạc hoặc reset.

## Khái niệm cần nắm

- ECU A theo dõi COMMAND và HEARTBEAT của B; ECU B theo dõi STATUS và HEARTBEAT của A. **Heartbeat mới nhưng command stale vẫn không đủ để điều khiển.**
- Command phát ở 0, 50, 100, 150 ms: mất frame 50 ms nhưng 100 ms vẫn tới thì tuổi lệnh chưa vượt 150 ms. Ngừng phát từ 0 thì khoảng 150 ms ECU A mới xử lý stale.
- Bốn trạng thái: `WAIT_PEER` (chưa từng đủ dữ liệu), `NORMAL`, `RECOVERING` (peer có dấu hiệu sống nhưng chưa đủ đồng bộ), `COMM_LOST` (từng hoạt động, nay cả heartbeat và dữ liệu nghiệp vụ quá hạn).

| ECU | Từ | Sự kiện / Guard | Sang | Action |
|---|---|---|---|---|
| A | WAIT_PEER | HB + COMMAND cùng ClusterEpoch, mới | NORMAL | Có thể tính duty |
| A | NORMAL | Command stale, HB còn mới | RECOVERING | Fallback; CONTROL_UNAVAILABLE |
| A | NORMAL | HB stale, command còn mới | RECOVERING | Fallback |
| A | NORMAL | Cả HB và command stale | COMM_LOST | Fallback |
| A | COMM_LOST | Heartbeat mới | RECOVERING | Chờ command mới |
| A | RECOVERING | HB + command hợp lệ | NORMAL | Bật theo sensor/mode hợp lệ |
| B | WAIT_PEER | HB + STATUS hợp lệ, khớp Seq | NORMAL | Hiển thị Applied |
| B | NORMAL | Nút đổi Command.Sequence | RECOVERING | Applied = STALE |
| B | NORMAL | HB hoặc status riêng lẻ stale | RECOVERING | Applied = STALE |
| B | NORMAL | Cả HB và status stale | COMM_LOST | Applied = STALE |
| B | COMM_LOST | Heartbeat A mới | RECOVERING | Chờ STATUS đúng BodyEpoch |
| B | RECOVERING | STATUS mới đúng Epoch/Seq/flags | NORMAL | Xác nhận ProgrammedDuty |

- Chính sách sensor nằm ngoài máy trạng thái mạng.
- **Epoch**: sequence 8-bit không đủ để biết lệnh thuộc lần khởi động nào. Heartbeat mang `sender_epoch`; command mang `cluster_epoch`; status mang `BodyEpoch` và `AppliedCommandEpoch`. Epoch đổi → vô hiệu dữ liệu cũ, đồng bộ lại. Starter: `TrainingBodyEpoch = 53` (0x35), `TrainingClusterEpoch = 25` (0x19); đổi Config giữa các lần nạp thử có kiểm soát. Epoch 8-bit vẫn có thể trùng.
- Counter quay 255 → 0 không tự làm sai; nhận lại cùng counter trong cùng Epoch **không** gia hạn deadline.
- Tuổi dữ liệu: `elapsed = (uint32_t)(NowMs - LastValidMs)`, đúng qua tràn modulo 2^32; timeout dưới 2^31 ms. Không dùng `NowMs >= LastValidMs + TimeoutMs`.
- `SysTickHz = 1000` → 1 ms mỗi tick; đổi SysTick phải đổi đồng nhất mọi timestamp, timeout.
- Phục hồi: COMMAND dừng, HEARTBEAT còn → tới 150 ms thì fallback, CONTROL_UNAVAILABLE, RECOVERING. Command trở lại đúng ClusterEpoch và heartbeat hợp lệ mới về NORMAL; frame bất kỳ (FAULT cũ, heartbeat sai version) không mở khóa điều khiển.
- Lỗi transport (mailbox, ESR, bus-off) thuộc main; lỗi nghiệp vụ (command stale, sensor invalid) thuộc BodyControl. Ưu tiên mã FAULT: `CAN_TRANSPORT > SENSOR_INVALID > COMMUNICATION > NONE`. Không chờ `CAN_Transmit()` mãi.

## Thực hành từng bước

### Bước 1 – Tuổi dữ liệu qua tràn uint32

```bash
M=0xFFFFFFFF; last=4294967200; now=4294967290; t=150; echo "elapsed unsigned = $(( (now - last) & M )) ms -> $([ $(( (now - last) & M )) -ge $t ] && echo stale || echo con moi)"; echo "so sanh ngay: last + timeout tran thanh $(( (last + t) & M )) -> now >= $(( (last + t) & M )) la $([ $now -ge $(( (last + t) & M )) ] && echo "stale (SAI)" || echo "con moi")"; now=60; echo "now = 60 sau khi tran: elapsed = $(( (now - last) & M )) ms"
```

**Kết quả mong đợi:** elapsed 90 ms còn mới; so sánh cộng bị tràn báo stale sai.

### Bước 2 – Heartbeat counter modulo 256 và frame trùng

```bash
old=254; for c in 255 0 1 1; do d=$(( (c - old) & 0xFF )); [ $d -ne 0 ] && r="tien trien moi, gia han deadline" || r="trung lap, khong gia han"; echo "counter $old -> $c: $r"; old=$c; done
```

### Bước 3 – Tuổi command khi phát dừng từ t = 0

```bash
for t in 0 50 100 140 150 200; do a=$(( t - 0 )); echo "t = $t ms: tuoi command $a ms -> $([ $a -ge 150 ] && echo "stale, fallback" || echo "con moi")"; done
```

**Kết quả mong đợi:** stale từ 150 ms.

### Bước 4 – Số chuyển trạng thái trong spec

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
cut -d, -f1 spec/state_transitions.csv | sed 1d | sort | uniq -c; echo "control_decisions: $(( $(wc -l < spec/control_decisions.csv) - 1 )) dong"
```

## Ví dụ output thật

```text
elapsed unsigned = 90 ms -> con moi
so sanh ngay: last + timeout tran thanh 54 -> now >= 54 la stale (SAI)
now = 60 sau khi tran: elapsed = 156 ms
```

```text
counter 254 -> 255: tien trien moi, gia han deadline
counter 255 -> 0: tien trien moi, gia han deadline
counter 0 -> 1: tien trien moi, gia han deadline
counter 1 -> 1: trung lap, khong gia han
```

```text
t = 0 ms: tuoi command 0 ms -> con moi
t = 50 ms: tuoi command 50 ms -> con moi
t = 100 ms: tuoi command 100 ms -> con moi
t = 140 ms: tuoi command 140 ms -> con moi
t = 150 ms: tuoi command 150 ms -> stale, fallback
t = 200 ms: tuoi command 200 ms -> stale, fallback
```

```text
     10 BODY
      1 BOTH
      8 CLUSTER
control_decisions: 8 dong
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nhận một frame bất kỳ là peer đã về bình thường. → **Thực tế:** phải có heartbeat và dữ liệu nghiệp vụ mới, đúng phiên.
- **Hiểu sai:** Counter 0 nhỏ hơn 255 nghĩa là frame cũ. → **Thực tế:** phải xét modulo; chỉ frame trùng mới không tạo tiến triển.
- **Hiểu sai:** So sánh `NowMs >= Last + Timeout` là đủ. → **Thực tế:** phép cộng có thể tràn; dùng hiệu unsigned.
- **Hiểu sai:** Epoch 8-bit phát hiện mọi lần reset. → **Thực tế:** có thể trùng qua reset; đó là giới hạn cần công bố.
- **Hiểu sai:** BodyControl tự biết bus-off. → **Thực tế:** lỗi transport thuộc phần SPL trong main.

## Tự kiểm tra

1. **ECU A ở NORMAL, command stale nhưng heartbeat còn mới thì sang trạng thái nào?** Đáp án: sang RECOVERING, duty fallback, STATUS có CONTROL_UNAVAILABLE.
2. **Vì sao STATUS mang cả BodyEpoch và AppliedCommandEpoch?** Đáp án: để B loại status của phiên A cũ và đối chiếu với lệnh của chính B trong phiên hiện hành.
3. **Heartbeat Epoch 25, counter 255 rồi tới counter 0 có hợp lệ không?** Đáp án: Có; đó là quay vòng modulo 256, một tiến triển mới.
4. **Mã FAULT nào được ưu tiên cao nhất?** Đáp án: CAN_TRANSPORT, rồi SENSOR_INVALID, COMMUNICATION, NONE.

## Tóm tắt

- Dữ liệu cần mới và đúng phiên.
- Tuổi = hiệu unsigned.
- Counter trùng không gia hạn deadline.

## Đọc tiếp

Chương 07 – Kiến trúc phần mềm, Config và hợp đồng API

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
