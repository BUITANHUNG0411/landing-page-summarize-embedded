---
status: ai-draft
---
# Chương 05 – Nhận header rồi chọn publisher theo bảng ID

> Bạn sẽ học: kiểm PID, tra bảng Frames và ba Mode PUBLISH, SUBSCRIBE, IGNORE · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: bảng Frames của bốn ví dụ → shell, grep → PID, Mode trên từng ECU

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mode mô tả vai trò của từng ECU đối với một ID. Hai ECU phải dùng chung một bảng frame thống nhất.

## Khái niệm cần nắm

- Sau BREAK, `Lin_ReceiveHeader()` chờ SYNC 0x55, đọc PID, gọi `Lin_CheckPid()`. PID 0x92: sáu bit thấp là ID 0x12, hai bit trên là parity. PID đúng parity chưa có nghĩa response đúng checksum.
- `Lin_SlaveProcess()` gọi `Lin_FindFrame()` tra `Frames[]` private để biết length, checksum model, Mode.

| Mode trên ECU này | Khi gặp header có ID đã đăng ký |
|---|---|
| LIN_FRAME_PUBLISH | Có payload trong RAM thì phát DATA và checksum |
| LIN_FRAME_SUBSCRIBE | Nhận đủ DATA, checksum, chỉ công bố khi đúng |
| LIN_FRAME_IGNORE | Bỏ qua |

- Ví dụ 02: master gắn 0x12 với SUBSCRIBE, slave gắn với PUBLISH. Không mâu thuẫn.
- Hai ECU hiểu độ dài khác nhau cho cùng ID sẽ lệch dữ liệu, sai checksum hoặc timeout.

## Thực hành từng bước

### Bước 1 – PID của các ID trong bài

```bash
pid(){ i=$(( $1 )); p0=$(( ((i>>0)^(i>>1)^(i>>2)^(i>>4)) & 1 )); p1=$(( (~((i>>1)^(i>>3)^(i>>4)^(i>>5))) & 1 )); printf "0x%02X" $(( i | (p0<<6) | (p1<<7) )); }; for i in 0x12 0x20 0x21 0x22; do echo "ID $i -> PID $(pid $i)"; done
```

**Kết quả mong đợi:** 0x92, 0x20, 0x61, 0xE2.

### Bước 2 – Mode của ID 0x12 trên hai ECU ví dụ 02

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "LIN_FRAME_(PUBLISH|SUBSCRIBE)" examples/02_slave_transmit/*.c | sed "s/  */ /g"
```

### Bước 3 – Bảng frame hai ECU ví dụ 04

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "0x[0-9a-f]+u, [0-9]u, LIN_CHECKSUM" examples/04_multiple_frames/*.c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
ID 0x12 -> PID 0x92
ID 0x20 -> PID 0x20
ID 0x21 -> PID 0x61
ID 0x22 -> PID 0xE2
```

```text
examples/02_slave_transmit/master.c:12: LIN_FRAME_SUBSCRIBE } };
examples/02_slave_transmit/slave.c:14: LIN_FRAME_PUBLISH } };
```

```text
examples/04_multiple_frames/master.c:12: { 0x22u, 2u, LIN_CHECKSUM_CLASSIC, LIN_FRAME_PUBLISH },
examples/04_multiple_frames/master.c:13: { 0x12u, 3u, LIN_CHECKSUM_ENHANCED, LIN_FRAME_SUBSCRIBE }
examples/04_multiple_frames/slave.c:13: { 0x22u, 2u, LIN_CHECKSUM_CLASSIC, LIN_FRAME_SUBSCRIBE },
examples/04_multiple_frames/slave.c:14: { 0x12u, 3u, LIN_CHECKSUM_ENHANCED, LIN_FRAME_PUBLISH }
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Mode phải giống nhau trên mọi node. → **Thực tế:** Mode là vai trò của từng ECU với ID đó.
- **Hiểu sai:** PID đúng parity là frame hợp lệ. → **Thực tế:** còn phải qua checksum của response.
- **Hiểu sai:** Độ dài DATA đọc được từ PID. → **Thực tế:** tra theo bảng Frames đã thỏa thuận.

## Tự kiểm tra

1. **PID của ID 0x21 là gì?** Đáp án: PID = 0x61.
2. **Ở ví dụ 02, slave gắn ID 0x12 với Mode nào?** Đáp án: LIN_FRAME_PUBLISH.
3. **Hai ECU khai báo độ dài khác nhau cho cùng ID thì sao?** Đáp án: dữ liệu lệch, gây lỗi checksum hoặc timeout.

## Tóm tắt

- PID mang ID và parity.
- Bảng Frames cho length, checksum, Mode.
- Mode theo từng ECU.

## Đọc tiếp

Chương 06 – Master publish và slave publish khác nhau ở đâu?

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
