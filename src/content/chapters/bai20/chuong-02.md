---
status: ai-draft
---
# Chương 02 – TỪ LỆNH GỬI ĐẾN MỘT FRAME THỰC SỰ ĐƯỢC PHÁT

> Bạn sẽ học: ba TX mailbox, vòng đời TXRQ → RQCP → TXOK, NART và ABOM, ưu tiên nội bộ TXFP và arbitration giữa các ECU · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: CanTxMsg 0x180 / 80 25 → gdb-multiarch, shell, grep → cấu trúc mailbox, giá trị TIR, thứ tự phát

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi Engine gọi lệnh gửi, bus có thể đang bận. CPU không tự làm arbitration, CRC, retry trên GPIO; nó giao cho phần cứng qua mailbox. Phải đọc đúng cờ để biết frame đã thật sự phát thành công hay chưa.

## Khái niệm cần nắm

- **Ba TX mailbox** là ba bộ thanh ghi giữ ba thông điệp chờ; không phải ba mạng CAN. Cả ba dùng chung CAN1 và một transceiver.

| Thanh ghi | Lưu gì | Frame Engine |
|---|---|---|
| CAN_TIxR (TIR) | STD/EXT ID, IDE, RTR, TXRQ | StdId 0x180, IDE 0, RTR 0 |
| CAN_TDTxR (TDTR) | DLC, trường thời gian khi TTCM | DLC 2 |
| CAN_TDLxR (TDLR) | DATA0..DATA3 | 80, 25 |
| CAN_TDHxR (TDHR) | DATA4..DATA7 | không dùng |
| CAN_TSR | TME, RQCP, TXOK, ALST, TERR, ABRQ | Hoàn tất hay thất bại |

- Ghi `TXRQ = 1` chỉ là đề nghị truyền. `CAN_Transmit()` trả số mailbox 0–2 hoặc `CAN_TxStatus_NoMailBox`; chưa phải kết quả ACK.
- Ba mailbox đều bận: lần gửi thứ tư nhận `NoMailBox`, không có nghĩa "đã xếp hàng". Firmware không có TX queue tổng quát.
- `g_can_tracked_tx_mailbox` chỉ theo dõi một yêu cầu: giới hạn của ví dụ, không phải của bxCAN. `0xFF` là "không còn mailbox đang theo dõi".

| Cờ | Hiểu đúng | Sai lầm thường gặp |
|---|---|---|
| TME | Mailbox có thể nhận yêu cầu mới | Nhầm thành receiver đã nhận dữ liệu |
| TXRQ | Phần mềm đã yêu cầu phát | Nhầm thành bus đã có SOF |
| RQCP | Một yêu cầu đã có kết quả | Nhầm luôn là TXOK |
| TXOK | Frame hoàn tất thành công theo controller | Nhầm thành Cluster đã cập nhật màn hình |
| ALST | Đã gặp arbitration lost | Gọi đó là Bit Error |
| TERR | Có lỗi truyền | Đồng nhất mọi lỗi với thiếu ACK |
| ABRQ | Phần mềm yêu cầu hủy | Tưởng hủy chắc chắn tức thì |

- `CAN_NART = DISABLE`: cho phép tự phát lại. `ENABLE`: No Automatic Retransmission. `CAN_ABOM` phục vụ phục hồi Bus-Off, không phải "gửi lại ngay".
- **TXFP** (CAN_MCR) chọn mailbox nội bộ: 0 theo identifier, 1 theo thứ tự yêu cầu. Ví dụ MB0 0x280, MB1 0x180, MB2 0x080: TXFP 0 → MB2 trước; TXFP 1 → MB0 trước. Mọi firmware dùng `TXFP = DISABLE`.
- Giữa các ECU: arbitration bit trên dây. ABS 0x080 thắng EPS 0x120 ở ID8; Engine 0x180 cũng nhường ABS. Frame đã bắt đầu không bị cắt ngang.
- Arbitration Lost là bình thường; Bit Error là phát một mức đọc mức không được phép ngoài ngoại lệ; cùng ID khác payload gây lỗi ở vùng dữ liệu.
- `07_arbitration`: PB0 kích hai Blue Pill gần đồng thời. Hai TXOK không chứng minh đã tranh quyền; cần analyzer.
- Bằng chứng theo tầng: `CAN1->MCR.TXFP` (chính sách một bxCAN), `CAN1->TSR` (kết quả mailbox), analyzer (mức trên dây).

## Thực hành từng bước

### Bước 1 – Cấu trúc CanTxMsg và một TX mailbox

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
gdb-multiarch -q -nx -batch -ex "ptype CanTxMsg" -ex "ptype CAN_TxMailBox_TypeDef" output/02_tx_rx_polling/ecu_a/Og/firmware.elf
```

### Bước 2 – Giá trị TIR, TDTR, TDLR của frame Engine

```bash
printf "TIR  = 0x%08X (STID << 21 | TXRQ)\nTDTR = 0x%08X (DLC)\nTDLR = 0x%08X (DATA1 << 8 | DATA0)\n" $(( 0x180 << 21 | 1 )) 2 $(( 0x25 << 8 | 0x80 ))
```

**Kết quả mong đợi:** ID 0x180 nằm ở bit 31..21; bit 0 là TXRQ.

### Bước 3 – Ứng dụng kiểm kết quả mailbox

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "CAN_Transmit\(|CAN_TransmitStatus\(|CAN_TxStatus_(Ok|Pending|NoMailBox)" examples/02_tx_rx_polling/ecu_a.c | sed "s/  */ /g"
```

### Bước 4 – Thứ tự chọn mailbox theo TXFP

```bash
echo "TXFP=0 (theo ID):     $(printf "%s\n" "MB2 0x080" "MB1 0x180" "MB0 0x280" | sort -k2 | tr "\n" " ")"; echo "TXFP=1 (theo yeu cau): MB0 0x280 MB1 0x180 MB2 0x080"
```

**Kết quả mong đợi:** TXFP 0: MB2 trước; TXFP 1: MB0 trước.

### Bước 5 – Arbitration giữa ABS, EPS, Engine

```bash
bits(){ v=$(( $1 )); n=$2; s=""; for ((i=n-1;i>=0;i--)); do s="$s$(( (v>>i)&1 ))"; done; echo $s; }
frame(){ L="0$(bits $1 11)000$(bits 2 4)$(bits $2 8)$(bits $3 8)"; crc=0
 for ((k=0;k<${#L};k++)); do b=${L:k:1}; fb=$(( b ^ ((crc>>14)&1) )); crc=$(( (crc<<1) & 0x7FFF )); [ $fb -eq 1 ] && crc=$(( crc ^ 0x4599 )); done
 S="$L$(bits $crc 15)"; n=0; run=0; last=x
 for ((k=0;k<${#S};k++)); do b=${S:k:1}; if [ "$b" = "$last" ]; then run=$((run+1)); else run=1; last=$b; fi; if [ $run -eq 5 ]; then n=$((n+1)); last=$(( 1 - b )); run=1; fi; done
 printf "ID 0x%03X DATA %02X %02X: CRC15 0x%04X, %d stuff bit, %d bit-time, %d us\n" $1 $2 $3 $crc $n $((63+n)) $(( (63+n)*4 )); }
for id in 0x080 0x120 0x180; do echo "$id: $(bits $id 11)"; done; a=0x080; for b in 0x120 0x180; do for ((i=10;i>=0;i--)); do x=$(( (a>>i)&1 )); y=$(( (b>>i)&1 )); [ $x -ne $y ] && { echo "0x080 vs $b: khac o ID$i, bus = $(( x & y ))"; break; }; done; done
```

**Kết quả mong đợi:** ABS thắng EPS ở ID8, thắng Engine ở ID8.

### Bước 6 – NART, ABOM của firmware thường và firmware lỗi ACK

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "CAN_NART =|CAN_ABOM =|CAN_TXFP =" examples/02_tx_rx_polling/ecu_a.c examples/11_ack_busoff/ecu_a.c | sed "s/  */ /g"
```

## Ví dụ output thật

```text
type = struct {
    uint32_t StdId;
    uint32_t ExtId;
    uint8_t IDE;
    uint8_t RTR;
    uint8_t DLC;
    uint8_t Data[8];
}
type = struct {
    volatile uint32_t TIR;
    volatile uint32_t TDTR;
    volatile uint32_t TDLR;
    volatile uint32_t TDHR;
}
```

```text
TIR  = 0x30000001 (STID << 21 | TXRQ)
TDTR = 0x00000002 (DLC)
TDLR = 0x00002580 (DATA1 << 8 | DATA0)
```

```text
155: * CAN_Transmit() chỉ cấp mailbox, không báo đã ACK.
159: * CAN_Transmit() chỉ cấp mailbox; TXOK mới là hoàn tất giao thức. */
163: CAN_TransmitStatus(CAN1, (uint8_t)g_can_tracked_tx_mailbox);
164: if (tx_status != CAN_TxStatus_Pending)
166: if (tx_status == CAN_TxStatus_Ok)
182: * TXRQ được SPL đặt bên trong CAN_Transmit(); trả mailbox chưa phải TXOK.
191: const uint8_t tx_mailbox = CAN_Transmit(CAN1, &tx_frame);
193: if (tx_mailbox == CAN_TxStatus_NoMailBox)
```

```text
TXFP=0 (theo ID):     MB2 0x080 MB1 0x180 MB0 0x280 
TXFP=1 (theo yeu cau): MB0 0x280 MB1 0x180 MB2 0x080
```

```text
0x080: 00010000000
0x120: 00100100000
0x180: 00110000000
0x080 vs 0x120: khac o ID8, bus = 0
0x080 vs 0x180: khac o ID8, bus = 0
```

```text
examples/02_tx_rx_polling/ecu_a.c:122: CAN_InitStructure.CAN_NART = DISABLE;
examples/02_tx_rx_polling/ecu_a.c:123: CAN_InitStructure.CAN_ABOM = ENABLE;
examples/02_tx_rx_polling/ecu_a.c:125: CAN_InitStructure.CAN_TXFP = DISABLE;
examples/11_ack_busoff/ecu_a.c:128: CAN_InitStructure.CAN_NART = ENABLE;
examples/11_ack_busoff/ecu_a.c:129: CAN_InitStructure.CAN_ABOM = DISABLE;
examples/11_ack_busoff/ecu_a.c:131: CAN_InitStructure.CAN_TXFP = DISABLE;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** CAN_Transmit() trả số mailbox nghĩa là frame đã phát thành công. → **Thực tế:** chỉ là mailbox đã nhận yêu cầu; phải đợi TXOK.
- **Hiểu sai:** RQCP luôn là TXOK. → **Thực tế:** RQCP báo một yêu cầu đã có kết quả; cần đọc TXOK, ALST, TERR.
- **Hiểu sai:** ALST là Bit Error. → **Thực tế:** thua arbitration là hoạt động bình thường.
- **Hiểu sai:** MB0 luôn phát trước MB1. → **Thực tế:** scheduler chọn theo ID hoặc thứ tự yêu cầu, tùy TXFP.
- **Hiểu sai:** NoMailBox nghĩa là đã lưu vào hàng đợi chờ. → **Thực tế:** controller không nhận yêu cầu mới; ứng dụng tự quyết định.

## Tự kiểm tra

1. **CAN_NART = ENABLE nghĩa là gì?** Đáp án: không tự động truyền lại (No Automatic Retransmission).
2. **Ba mailbox MB0 0x280, MB1 0x180, MB2 0x080 với TXFP = 0 thì mailbox nào được xét trước?** Đáp án: MB2 (ID 0x080).
3. **Hai Blue Pill cùng TXOK có chứng minh đã xảy ra tranh quyền không?** Đáp án: Không; cần analyzer thấy hai SOF cùng lúc và bit node thua.
4. **Vì sao không tăng bộ đếm thành công ngay sau CAN_Transmit()?** Đáp án: vì lúc đó frame có thể còn pending hoặc sau đó thiếu ACK.

## Tóm tắt

- Mailbox nhận yêu cầu, chưa phải phát xong.
- TXFP là ưu tiên nội bộ; arbitration là ưu tiên trên dây.
- Đọc TSR đúng lúc.

## Đọc tiếp

Chương 03 – ECU CLUSTER NHẬN, LỌC VÀ XỬ LÝ FRAME

Dựa trên Bài 20 – Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU
