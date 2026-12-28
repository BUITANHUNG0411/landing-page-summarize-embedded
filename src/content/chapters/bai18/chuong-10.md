---
status: ai-draft
---
# Chương 10 – Bốn ví dụ: theo dõi từng lời gọi và từng byte response

> Bạn sẽ học: bốn cặp master, slave và tính tay mọi PID, checksum, payload · Cần biết trước: Chương 06, Chương 09 · Đầu vào → Công cụ → Đầu ra: bốn ví dụ → shell, grep → PID, checksum, byte tín hiệu

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Theo từng byte giúp thấy mỗi lời gọi API tạo ra gì trên dây, và đâu là quy ước của ứng dụng chứ không phải của LIN.

## Khái niệm cần nắm

- Master chạy một lượt rồi `while (1)` để quan sát; slave `while (1)` gọi `Lin_SlaveProcess()` liên tục.
- **Ví dụ 01**: ID 0x20, 1 byte, enhanced. Master `Lin_MasterPublish(0x20u, Command, 1u)` với `{0x01}` → header PID 0x20, response `01 DE`. Slave chỉ khi LIN_OK và LIN_EVENT_FRAME_RECEIVED với ID 0x20 mới gán `ReceivedCommand = 1`, `OutputEnabled = 1` (biến RAM, không điều khiển relay).
- **Ví dụ 02**: ID 0x12, PID 0x92, 3 byte, enhanced. Slave ghi -120 (two's complement 0xFF88) vào bit 0..15, Status 3 vào bit 16..19, Counter 5 vào bit 20..23 → `88 FF 53`. Checksum 0x91 (cộng có end-around carry). Master chỉ đọc tín hiệu sau checksum đúng; -120 là raw, chưa có đơn vị.
- **Ví dụ 03**: hai frame. A: ID 0x20, master publish `01 05`, checksum D9. Giữa A và B slave xử lý: Code 0x01 nhân đôi tham số 5 → `Reply = 0A 01`, `Lin_SetPublishedData(0x21u, …)`, chưa phát. B: master header ID 0x21 PID 0x61, slave phát `0A 01 93`. Code 0x01 là quy ước ví dụ, không phải SID diagnostic.
- **Ví dụ 04**: ID 0x22 PID 0xE2, master publish `A5 5A`, **classic** checksum 0x00; ID 0x12 PID 0x92, slave publish `88 FF 53`, enhanced 0x91. Một vòng Lin_SlaveProcess phục vụ cả hai ID.

## Thực hành từng bước

### Bước 1 – PID và checksum của bốn ví dụ

```bash
pid(){ i=$(( $1 )); p0=$(( ((i>>0)^(i>>1)^(i>>2)^(i>>4)) & 1 )); p1=$(( (~((i>>1)^(i>>3)^(i>>4)^(i>>5))) & 1 )); printf "0x%02X" $(( i | (p0<<6) | (p1<<7) )); }; cs(){ s=0; for b in "$@"; do s=$(( s + b )); [ $s -gt 255 ] && s=$(( s - 255 )); done; printf "0x%02X" $(( ~s & 0xFF )); }; echo "01: PID $(pid 0x20) CS $(cs $(pid 0x20) 0x01)"; echo "02: PID $(pid 0x12) CS $(cs $(pid 0x12) 0x88 0xFF 0x53)"; echo "03A: PID $(pid 0x20) CS $(cs $(pid 0x20) 0x01 0x05)"; echo "03B: PID $(pid 0x21) CS $(cs $(pid 0x21) 0x0A 0x01)"; echo "04A classic: PID $(pid 0x22) CS $(cs 0xA5 0x5A)"
```

**Kết quả mong đợi:** 0xDE, 0x91, 0xD9, 0x93, 0x00.

### Bước 2 – Đóng gói tín hiệu ví dụ 02

```bash
v=$(( -120 & 0xFFFF )); w=$(( v | (3 << 16) | (5 << 20) )); printf "v(-120) = 0x%04X\nDATA = %02X %02X %02X\n" $v $(( w & 0xFF )) $(( (w >> 8) & 0xFF )) $(( (w >> 16) & 0xFF ))
```

**Kết quả mong đợi:** 0xFF88; 88 FF 53.

### Bước 3 – Lời gọi tín hiệu và nạp dữ liệu ở slave ví dụ 02

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "Lin_Signal|Lin_SetPublishedData" examples/02_slave_transmit/slave.c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
01: PID 0x20 CS 0xDE
02: PID 0x92 CS 0x91
03A: PID 0x20 CS 0xD9
03B: PID 0x61 CS 0x93
04A classic: PID 0xE2 CS 0x00
```

```text
v(-120) = 0xFF88
DATA = 88 FF 53
```

```text
45: LastStatus = Lin_SignalWriteSigned(&Payload, 0u, 16u, -120);
49: LastStatus = Lin_SignalWriteUnsigned(&Payload, 16u, 4u, 3u);
53: LastStatus = Lin_SignalWriteUnsigned(&Payload, 20u, 4u, 5u);
57: LastStatus = Lin_SetPublishedData(0x12u, Payload.Data, Payload.Length);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** -120 là nhiệt độ °C. → **Thực tế:** là giá trị raw; source chưa định nghĩa scale, offset.
- **Hiểu sai:** Ví dụ 03 là một frame hỏi đáp. → **Thực tế:** là hai frame LIN riêng; slave không tự phát sau khi xử lý.
- **Hiểu sai:** Classic checksum cũng cộng PID. → **Thực tế:** classic chỉ cộng DATA.
- **Hiểu sai:** OutputEnabled bật relay thật. → **Thực tế:** chỉ là biến RAM.

## Tự kiểm tra

1. **Checksum classic của DATA A5 5A là bao nhiêu?** Đáp án: checksum 0x00 (0xA5 + 0x5A = 0xFF, đảo bit).
2. **Frame B của ví dụ 03 dùng PID nào?** Đáp án: PID 0x61 (ID 0x21).
3. **Byte DATA[2] = 0x53 chứa gì?** Đáp án: Status 3 ở nửa byte thấp, Counter 5 ở nửa byte cao.

## Tóm tắt

- Mọi byte đều tính được bằng tay.
- Classic chỉ DATA, enhanced cộng PID.
- Hỏi đáp ứng dụng cần hai frame.

## Đọc tiếp

Chương 11 – Khi lỗi: dữ liệu nào giữ lại, dữ liệu nào không được dùng?

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
