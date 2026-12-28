---
status: ai-draft
---
# Chương 13 – Hai tình huống gỡ lỗi dễ nhầm: timeout và dữ liệu cũ

> Bạn sẽ học: vì sao mỗi lần chờ byte có deadline riêng, gap không phải ACK, và vì sao GDB vẫn thấy dữ liệu cũ sau lỗi · Cần biết trước: Chương 08, Chương 11 · Đầu vào → Công cụ → Đầu ra: giá trị CYCCNT minh họa → shell → deadline, checksum lỗi

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai tình huống này rất dễ đọc sai khi gỡ lỗi: tưởng timeout cho cả frame, tưởng dữ liệu trong RAM là mẫu mới.

## Khái niệm cần nắm

- 72 MHz, TimeoutUs 15000: mỗi lần chờ có 1.080.000 chu kỳ. `Lin_WaitRx()` lấy `Start = Lin_Now()` ở đầu mỗi lời gọi.
- Số CYCCNT trong bảng là minh họa thuật toán, không phải số đo GDB.

| Thời điểm | Chờ byte A | Chờ byte B |
|---|---|---|
| Bắt đầu | CYCCNT = 500.000 | 620.000 |
| Deadline | 1.580.000 | 1.700.000 |
| Byte đến | 620.000 | 900.000 |
| Kết quả | LIN_OK | LIN_OK |

- `Lin_FinishBus()` lưu `LastFrameEnd`; `Lin_WaitMasterGap()` so với GapTicks = 360.000. LastFrameEnd 2.000.000 → header kế không sớm hơn 2.360.000.

| Cơ chế | Mốc bắt đầu | Mục đích |
|---|---|---|
| TimeoutUs | Mỗi lời gọi chờ | Phát hiện byte, BREAK, TX, echo không đến kịp |
| InterFrameGapUs | LastFrameEnd | Không tạo header quá sớm |
| Reply[1] ví dụ 03 | Ứng dụng slave | Báo kết quả ứng dụng, không phải ACK |

- LastFrameEnd là lúc phần mềm chạy Lin_FinishBus, không phải cạnh điện cuối trên dây.
- Frame trước `88 FF 53` CS 0x91 hợp lệ; frame mới `88 FE 53` CS 0x91 sai (cần 0x92). Lin_MasterRequest trả LIN_CHECKSUM_ERROR, cache `LinState.Received` vẫn `88 FF 53`, `Lin_GetReceivedFrame` có thể vẫn LIN_OK.
- Phân biệt cũ và mới: kiểm mã trả về của Lin_MasterRequest trước tiên; cần freshness thì ứng dụng tự quản lý timestamp hoặc counter.

## Thực hành từng bước

### Bước 1 – Deadline của hai lần chờ

```bash
t=$(( 15000 * 72 )); for s in 500000 620000; do echo "bat dau $s -> deadline $(( s + t ))"; done; echo "gap: $(( 2000000 + 5000 * 72 ))"
```

**Kết quả mong đợi:** 1.580.000, 1.700.000; 2.360.000.

### Bước 2 – Checksum của frame lỗi

```bash
pid(){ i=$(( $1 )); p0=$(( ((i>>0)^(i>>1)^(i>>2)^(i>>4)) & 1 )); p1=$(( (~((i>>1)^(i>>3)^(i>>4)^(i>>5))) & 1 )); printf "0x%02X" $(( i | (p0<<6) | (p1<<7) )); }; cs(){ s=0; for b in "$@"; do s=$(( s + b )); [ $s -gt 255 ] && s=$(( s - 255 )); done; printf "0x%02X" $(( ~s & 0xFF )); }; p=$(pid 0x12); echo "88 FF 53 -> $(cs $p 0x88 0xFF 0x53)"; echo "88 FE 53 -> $(cs $p 0x88 0xFE 0x53) (nhan 0x91)"
```

**Kết quả mong đợi:** 0x91 và 0x92: frame mới sai checksum.

### Bước 3 – Start mới ở mỗi lần Lin_WaitRx

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
awk "/^static Lin_StatusType Lin_WaitRx/,/^}/" Lin/Lin.c | grep -n "Lin_Now"
```

## Ví dụ output thật

```text
bat dau 500000 -> deadline 1580000
bat dau 620000 -> deadline 1700000
gap: 2360000
```

```text
88 FF 53 -> 0x91
88 FE 53 -> 0x92 (nhan 0x91)
```

```text
3:    const uint32_t Start = Lin_Now();
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** 15 ms là giới hạn cả Lin_MasterRequest. → **Thực tế:** mỗi lần Lin_WaitRx có Start mới.
- **Hiểu sai:** LastFrameEnd là cạnh điện cuối trên dây. → **Thực tế:** là lúc phần mềm chạy Lin_FinishBus.
- **Hiểu sai:** GDB thấy -120 sau lỗi là giao dịch mới thành công. → **Thực tế:** đó là cache của lần hợp lệ trước.
- **Hiểu sai:** Lin_GetReceivedFrame trả LIN_OK là lần truyền gần nhất thành công. → **Thực tế:** nó chỉ lấy cache.

## Tự kiểm tra

1. **Lần chờ bắt đầu ở CYCCNT 620.000 có deadline nào?** Đáp án: deadline 1.700.000.
2. **Checksum đúng cho DATA 88 FE 53 với PID 0x92 là bao nhiêu?** Đáp án: checksum 0x92.
3. **Phân biệt dữ liệu cũ và mới thế nào?** Đáp án: kiểm mã trả về của Lin_MasterRequest; cần thì tự thêm timestamp hoặc counter.

## Tóm tắt

- Timeout theo từng lần chờ.
- Gap đếm từ LastFrameEnd.
- Kiểm mã trả về trước khi tin cache.

## Đọc tiếp

Chương 14 – Ranh giới sử dụng và tài liệu đối chiếu

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
