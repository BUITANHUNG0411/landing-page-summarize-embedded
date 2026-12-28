---
status: ai-draft
---
# Chương 06 – Master publish và slave publish khác nhau ở đâu?

> Bạn sẽ học: chuỗi gọi trong Lin_MasterPublish, Lin_MasterRequest và vì sao Lin_SetPublishedData không phát gì · Cần biết trước: Chương 05 · Đầu vào → Công cụ → Đầu ra: ví dụ 01, 02 → grep, shell → lời gọi API, checksum 0xDE

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một node chỉ được phát response khi nó là publisher của ID. Slave không bao giờ tự tạo header.

## Khái niệm cần nắm

- Ví dụ 01, master: `{0x20u, 1u, LIN_CHECKSUM_ENHANCED, LIN_FRAME_PUBLISH}`; gọi `Lin_MasterPublish(0x20u, Command, 1u)` với Command[0] = 0x01.
- Bên trong: kiểm Ready, Role, ID, DataLength, Busy → `Lin_WaitMasterGap()` → `Lin_ResetRx()` → `Lin_SendHeader()` (BREAK, SYNC 0x55, PID 0x20) → `Lin_SendResponse()` (DATA 0x01, CS 0xDE) → `Lin_FinishBus()`.
- SR.TC chỉ phản ánh USART master đã phát xong, không phải ACK từ slave.
- Ví dụ 02, master: `{0x12u, 3u, LIN_CHECKSUM_ENHANCED, LIN_FRAME_SUBSCRIBE}`; gọi `Lin_MasterRequest(0x12u, &Frame)`: phát header PID 0x92 rồi chờ bốn byte.
- Slave thấy ID 0x12 là PUBLISH và đã có dữ liệu từ `Lin_SetPublishedData()`, mới phát DATA và checksum.
- `Lin_SetPublishedData()` **không gọi USART**: chỉ copy payload vào buffer private, bật `PublishReady`.

## Thực hành từng bước

### Bước 1 – Lời gọi API trong ví dụ 01 và 02

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
grep -nE "Lin_(MasterPublish|MasterRequest|SetPublishedData)\(" examples/01_master_transmit/*.c examples/02_slave_transmit/*.c | sed "s/  */ /g"
```

### Bước 2 – Checksum của ví dụ 01

```bash
cs(){ s=0; for b in "$@"; do s=$(( s + b )); [ $s -gt 255 ] && s=$(( s - 255 )); done; printf "0x%02X" $(( ~s & 0xFF )); }; echo "CS $(cs 0x20 0x01)"
```

**Kết quả mong đợi:** 0x20 + 0x01 = 0x21, đảo bit thành 0xDE.

### Bước 3 – Lin_SetPublishedData có gọi USART không

```bash
cd ~/Github_Project/learning-stm32/Bai_18_LIN_Thu_Vien/project
awk "/^Lin_StatusType Lin_SetPublishedData/,/^}/" Lin/Lin.c | grep -cE "USART_SendData|Lin_WriteByte"
```

**Kết quả mong đợi:** 0: hàm không phát byte nào.

## Ví dụ output thật

```text
examples/01_master_transmit/master.c:39: LastStatus = Lin_MasterPublish(0x20u, Command, sizeof(Command));
examples/02_slave_transmit/master.c:41: LastStatus = Lin_MasterRequest(0x12u, &Frame);
examples/02_slave_transmit/slave.c:57: LastStatus = Lin_SetPublishedData(0x12u, Payload.Data, Payload.Length);
```

```text
CS 0xDE
```

```text
0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Slave gọi Lin_SetPublishedData là dữ liệu lên bus ngay. → **Thực tế:** chỉ copy vào RAM, chờ header của master.
- **Hiểu sai:** Slave có thể tự tạo header khi có dữ liệu mới. → **Thực tế:** chỉ master tạo header.
- **Hiểu sai:** SR.TC là ACK của slave. → **Thực tế:** chỉ là USART cục bộ phát xong.

## Tự kiểm tra

1. **Lin_MasterPublish gọi hàm nào để phát BREAK, SYNC, PID?** Đáp án: Lin_SendHeader().
2. **Checksum enhanced của ID 0x20 với DATA 0x01 là bao nhiêu?** Đáp án: checksum 0xDE.
3. **Lin_SetPublishedData làm gì?** Đáp án: copy payload vào buffer private và bật PublishReady, không phát byte.

## Tóm tắt

- Master publish: header + response.
- Master request: header, chờ slave.
- Nạp dữ liệu khác phát dữ liệu.

## Đọc tiếp

Chương 07 – Echo: phân biệt byte mình vừa phát với DATA từ node kia

Dựa trên Bài 18 – Thư viện LIN trên STM32F103: từ tín hiệu điện đến master/slave
