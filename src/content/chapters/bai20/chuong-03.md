---
status: ai-draft
---
# Chương 03 – ECU CLUSTER NHẬN, LỌC VÀ XỬ LÝ FRAME

> Bạn sẽ học: 14 filter bank với scale và mode, tính FR1, FR2 cho ID chính xác, dải ID và list 16 bit, hai RX FIFO sâu ba frame và overrun, polling, IRQ và race với mailbox · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: ID cần nhận → shell, grep, objdump → FR1/FR2, ID khớp, vector IRQ

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi node thấy mọi frame, nhưng Cluster không cần đưa mọi ID vào RAM. Filter chọn frame vào FIFO; FIFO chỉ sâu ba phần tử nên CPU phải lấy ra kịp.

## Khái niệm cần nắm

- ACK và acceptance filter là hai cơ chế khác nhau: node có thể ACK frame hợp lệ dù filter không đưa nó vào FIFO.
- STM32F103 có **14 filter bank (0–13)**, mỗi bank hai thanh ghi 32 bit:

| Scale | Mode | Một bank lọc | Ví dụ |
|---|---|---|---|
| 32 bit | Identifier mask | Một cặp ID + mask | 0x180 chính xác hoặc một dải |
| 32 bit | Identifier list | Hai ID đầy đủ | 0x080, 0x120 |
| 16 bit | Identifier mask | Hai cặp ID/mask 16 bit | Hai nhóm ID ngắn |
| 16 bit | Identifier list | Bốn ID 16 bit | Cluster: 0x080, 0x120, 0x180 và lặp một slot |

- Filter 32 bit không có nghĩa CAN có ID 32 bit; bit thừa dành cho IDE, RTR.
- 32 bit: StdId ở bit 31..21, IDE bit 2, RTR bit 1. ID 0x180 → 0x180 << 21 = 0x30000000; mask (0x7FF << 21) | 0x6 = 0xFFE00006. SPL: IdHigh 0x3000, IdLow 0, MaskIdHigh 0xFFE0, MaskIdLow 0x0006.
- `03_filter_exact`: chỉ 0x180 vào FIFO0; 0x181, 0x280 vẫn đi trên bus, chỉ không vào FIFO của B.
- `04_filter_mask_list`: bank 0 list 32 bit 0x080, 0x120 → FIFO0; bank 1 mask 0x180 / 0x7F0 → 0x180..0x18F vào FIFO1, 0x190 bị loại. FMI là số filter khớp, không phải CAN ID.
- `08_multi_ecu/cluster.c`: bank 0 list 16 bit, slot cuối lặp 0x180; lặp không tạo bản sao trong FIFO. Ứng dụng vẫn kiểm IDE, RTR, DLC.
- Từng có lỗi comment ghi `mask low = 0x0006` trong khi code ghi 0; đã sửa. Phải so comment với thanh ghi cuối.
- **FIFO0, FIFO1** song song, mỗi FIFO giữ tối đa **ba frame**. `FMP0 = 3` là đầy; `FOVR0 = 1` là đã tràn.

| Trạng thái | RFLM = ENABLE (locked) | RFLM = DISABLE (unlocked) |
|---|---|---|
| Trước D | [A,B,C] | [A,B,C] |
| Sau D | [A,B,C]; D bị loại | [A,B,D]; C bị thay |
| FMP0 | 3 | 3 |
| FOVR0 | 1 | 1 |
| CPU đọc tiếp | A → B → C | A → B → D |

- Mọi firmware dùng `CAN_RFLM = DISABLE`; nhánh locked chỉ là phân tích.
- Đọc FIFO: `CAN_MessagePending()` → `CAN_Receive()` (release output mailbox). Kiểm điều kiện **trong mỗi vòng** CAN_Receive, không chỉ frame cuối. DLC < 2 hoặc RTR Remote thì không tin Data[0], Data[1].
- `12_fifo_overrun`: A gửi mỗi 2 ms, B không đọc FIFO 250 ms đầu.
- **Polling**: hỏi `CAN_MessagePending()` trong vòng lặp. **Interrupt** qua NVIC:

| IRQ | Vector | Vai trò |
|---:|---|---|
| 19 | USB_HP_CAN1_TX_IRQHandler | Kết thúc TX mailbox |
| 20 | USB_LP_CAN1_RX0_IRQHandler | FIFO0 có frame |
| 21 | CAN1_RX1_IRQHandler | FIFO1 có frame |
| 22 | CAN1_SCE_IRQHandler | Trạng thái, lỗi, wakeup |

- Ví dụ 05 chỉ dùng ISR TX và RX0. Phải bật `CAN_ITConfig()` và NVIC. ISR RX phải gọi `CAN_Receive()`, nếu không điều kiện ngắt còn đó.
- Race TX: IRQ có thể chạy trước khi CPU lưu số mailbox. `05/ecu_a.c` tắt `CAN_IT_TME` quanh `CAN_Transmit()` và lúc lưu biến. `volatile` không tự giải quyết mọi race.

## Thực hành từng bước

### Bước 1 – Tính FR1, FR2 theo cách SPL ghép

```bash
f32(){ printf "%-26s FR1 = 0x%08X, FR2 = 0x%08X\n" "$1" $(( $2 << 16 | $3 )) $(( $4 << 16 | $5 )); }; f16(){ printf "%-26s FR1 = 0x%08X, FR2 = 0x%08X\n" "$1" $(( $5 << 16 | $3 )) $(( $4 << 16 | $2 )); }; f32 "03 bank0 mask 0x180:" $((0x180<<5)) 0 $((0x7FF<<5)) 6; f32 "04 bank0 list 0x080/0x120:" $((0x080<<5)) 0 $((0x120<<5)) 0; f32 "04 bank1 mask 0x180/0x7F0:" $((0x180<<5)) 0 $((0x7F0<<5)) 6; f16 "08 bank0 list 16 bit:" $((0x180<<5)) $((0x080<<5)) $((0x120<<5)) $((0x180<<5))
```

**Kết quả mong đợi:** 0x30000000 / 0xFFE00006; 0x30000000 / 0xFE000006; 0x30001000 / 0x24003000.

### Bước 2 – ID nào khớp mask 0x180 / 0x7F0

```bash
for id in 0x180 0x181 0x18F 0x190 0x080; do [ $(( (id ^ 0x180) & 0x7F0 )) -eq 0 ] && r="khop -> FIFO1" || r="khong khop"; echo "$id: $r"; done
```

**Kết quả mong đợi:** 0x180, 0x181, 0x18F khớp; 0x190 không.

### Bước 3 – Filter trong 03_filter_exact

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "FilterMode =|FilterScale =|FilterIdHigh =|FilterMaskId(High|Low) =|FIFOAssignment =" examples/03_filter_exact/ecu_b.c | sed "s/  */ /g"
```

### Bước 4 – FIFO ba phần tử khi D đến

```bash
for mode in locked unlocked; do q=(A B C); [ $mode = unlocked ] && q[2]=D; echo "$mode: FIFO = [${q[*]}], FMP0 = ${#q[@]}, FOVR0 = 1"; done
```

**Kết quả mong đợi:** locked giữ A B C; unlocked thành A B D.

### Bước 5 – Vector IRQ 19, 20 trỏ tới ISR nào

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
for n in ecu_a ecu_b; do E=output/05_tx_rx_interrupt/$n/Og/firmware.elf; echo "== $n"; arm-none-eabi-nm $E | grep -E "USB_(HP|LP)_CAN1"; for irq in 19 20; do printf "IRQ %d: " $irq; arm-none-eabi-objdump -s -j .isr_vector --start-address=$((0x08000040+irq*4)) --stop-address=$((0x08000044+irq*4)) $E | tail -1 | cut -c2-19; done; done
```

**Kết quả mong đợi:** chữ T là ISR thật; chữ W là handler mặc định.

### Bước 6 – Khóa ngắt TME quanh CAN_Transmit

```bash
cd ~/Github_Project/learning-stm32/Bai_20_Thuc_Hanh_CAN_SPL/project
grep -nE "CAN_ITConfig" examples/05_tx_rx_interrupt/ecu_a.c examples/05_tx_rx_interrupt/ecu_b.c | sed "s/  */ /g"
```

## Cần mạch – tạm bỏ qua

- Nạp `03_filter_exact/ecu_b`, đọc thanh ghi bank 0 bằng GDB sau `CAN_FilterInit()`. Kết quả mong đợi (course): `FR1 = 0x30000000`, `FR2 = 0xFFE00006`.
- `04_filter_mask_list`: bank 1 `0x30000000 / 0xFE000006`. `08_multi_ecu/cluster`: bank 0 `FR1 = 0x30001000`, `FR2 = 0x24003000`.
- Loopback trên một Blue Pill (course): gửi 0x180, 0x181, 0x280 thì FIFO0 chỉ lưu 0x180; phát 6 frame khi B chưa đọc thì FIFO0 có 3 phần tử, `FOVR0 = 1`, đọc ra 3 frame.
- Bản thử ví dụ 05 ở loopback (course): TX ISR chạy, TX thành công, RX ISR chỉ xử lý ID qua filter.
- Chưa chạy trên board.

## Ví dụ output thật

```text
03 bank0 mask 0x180:       FR1 = 0x30000000, FR2 = 0xFFE00006
04 bank0 list 0x080/0x120: FR1 = 0x10000000, FR2 = 0x24000000
04 bank1 mask 0x180/0x7F0: FR1 = 0x30000000, FR2 = 0xFE000006
08 bank0 list 16 bit:      FR1 = 0x30001000, FR2 = 0x24003000
```

```text
0x180: khop -> FIFO1
0x181: khop -> FIFO1
0x18F: khop -> FIFO1
0x190: khong khop
0x080: khong khop
```

```text
142: CAN_FilterInitStructure.CAN_FilterMode = CAN_FilterMode_IdMask;
143: CAN_FilterInitStructure.CAN_FilterScale = CAN_FilterScale_32bit;
144: CAN_FilterInitStructure.CAN_FilterIdHigh = (uint16_t)(0x180u << 5u);
146: CAN_FilterInitStructure.CAN_FilterMaskIdHigh = (uint16_t)(0x7FFu << 5u);
147: CAN_FilterInitStructure.CAN_FilterMaskIdLow = 0x0006u;
148: CAN_FilterInitStructure.CAN_FilterFIFOAssignment = CAN_FIFO0;
```

```text
locked: FIFO = [A B C], FMP0 = 3, FOVR0 = 1
unlocked: FIFO = [A B D], FMP0 = 3, FOVR0 = 1
```

```text
== ecu_a
08000164 T USB_HP_CAN1_TX_IRQHandler
08000150 W USB_LP_CAN1_RX0_IRQHandler
IRQ 19: 800008c 65010008  
IRQ 20: 8000090 51010008  
== ecu_b
08000150 W USB_HP_CAN1_TX_IRQHandler
08000164 T USB_LP_CAN1_RX0_IRQHandler
IRQ 19: 800008c 51010008  
IRQ 20: 8000090 65010008
```

```text
examples/05_tx_rx_interrupt/ecu_a.c:185: CAN_ITConfig(CAN1, CAN_IT_TME, ENABLE);
examples/05_tx_rx_interrupt/ecu_a.c:207: CAN_ITConfig(CAN1, CAN_IT_TME, DISABLE);
examples/05_tx_rx_interrupt/ecu_a.c:219: CAN_ITConfig(CAN1, CAN_IT_TME, ENABLE);
examples/05_tx_rx_interrupt/ecu_b.c:194: CAN_ITConfig(CAN1, CAN_IT_FMP0, ENABLE);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Filter loại frame nên không cần ACK. → **Thực tế:** ACK là cơ chế thuộc CAN core, không chứng minh ứng dụng lọc và xử lý message. Filter không phải biện pháp chặn một ECU khác phát trên bus.
- **Hiểu sai:** 32-bit filter nghĩa là CAN có identifier 32-bit. → **Thực tế:** Classical CAN dùng ID 11 hoặc 29 bit; bit còn lại cho IDE, RTR.
- **Hiểu sai:** FMP0 = 3 nghĩa là đã mất frame. → **Thực tế:** FIFO đầy chưa chắc mất; FOVR0 = 1 mới là đã tràn.
- **Hiểu sai:** FMI là CAN ID. → **Thực tế:** FMI chỉ cho biết filter nào đã khớp.
- **Hiểu sai:** `volatile` giải quyết mọi race giữa ISR và main. → **Thực tế:** chỉ ngăn compiler bỏ truy cập; chuỗi nhiều bước vẫn cần bảo vệ.

## Tự kiểm tra

1. **FR1, FR2 của filter nhận chính xác Standard Data Frame 0x180 là gì?** Đáp án: FR1 = 0x30000000, FR2 = 0xFFE00006.
2. **Mask 0x7F0 với ID cơ sở 0x180 nhận dải nào?** Đáp án: 0x180 đến 0x18F.
3. **Mỗi RX FIFO của bxCAN sâu bao nhiêu frame?** Đáp án: ba frame.
4. **Với RFLM = DISABLE, FIFO [A,B,C] nhận D thì CPU đọc ra gì?** Đáp án: theo thứ tự A, B, D.
5. **IRQ nào báo FIFO0 có frame?** Đáp án: IRQ 20, USB_LP_CAN1_RX0_IRQHandler.

## Tóm tắt

- Filter chọn frame vào FIFO, không chặn bus.
- FIFO chỉ sâu ba; đầy khác tràn.
- ISR phải rút frame và bảo vệ biến chung.

## Đọc tiếp

Chương 04 – TỪ HAI ECU ĐẾN MỘT MẠNG CÓ DEADLINE

Dựa trên Bài 20 – Classical CAN và bxCAN trên STM32F103: từ một frame đến mạng nhiều ECU
