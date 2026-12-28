---
status: ai-draft
---
# Chương 06 – A phát 1, B phát 0: không có master thì ai dừng?

> Bạn sẽ học: từng bước của một bit trong vùng arbitration và vì sao node thua không phát error frame · Cần biết trước: Chương 03 · Đầu vào → Công cụ → Đầu ra: bit A và bit B → shell, grep → mức bus, quyết định mỗi node

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

CAN không có master chỉ định ai truyền. Mỗi controller tự so bit định phát với mức bus đọc lại.

## Khái niệm cần nắm

- A chuẩn bị bit 1: TXD recessive, transceiver A không ép bus.
- B chuẩn bị bit 0: TXD dominant, transceiver B tạo chênh lệch.
- Bus chung ổn định ở dominant.
- A gửi 1 nhận 0 → mất quyền. B gửi 0 nhận 0 → tiếp tục.

| Điều quan sát | ECU A | ECU B |
|---|---|---|
| Ý định phát | 1 | 0 |
| RXD báo về | 0 | 0 |
| Khớp không | Không | Có |
| Kết quả | Nhường quyền | Tiếp tục |

- A nhường mà **không phát error frame**: đó là phân xử bình thường. B tiếp tục, không phát lại bit trước. Gọi là *non-destructive bitwise arbitration*.
- B không ra lệnh A dừng; chính controller A tự so sánh.
- "Đọc 0" giả định mức bus đã lan truyền và ổn định trong khoảng lấy mẫu.
- A phát 0, B phát 1 thì A giữ quyền. Cùng mức thì xét bit kế.

## Thực hành từng bước

### Bước 1 – Quyết định của mỗi node theo bit

```bash
for p in "1 0" "0 1" "1 1" "0 0"; do set -- $p; bus=$(( $1 & $2 )); ra=$([ $1 -eq $bus ] && echo tiep || echo nhuong); rb=$([ $2 -eq $bus ] && echo tiep || echo nhuong); echo "A=$1 B=$2 bus=$bus: A $ra, B $rb"; done
```

**Kết quả mong đợi:** A=1, B=0: A nhường, B tiếp.

### Bước 2 – Hàm phân xử trong source

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -n "CanBus_Arbitrate" CanBus/CanBus.h src/main.c
```

## Ví dụ output thật

```text
A=1 B=0 bus=0: A nhuong, B tiep
A=0 B=1 bus=0: A tiep, B nhuong
A=1 B=1 bus=1: A tiep, B tiep
A=0 B=0 bus=0: A tiep, B tiep
```

```text
CanBus/CanBus.h:51:CanBus_StatusType CanBus_Arbitrate(uint16_t IdA,
src/main.c:74:    ArbitrationStatus = CanBus_Arbitrate(0x120u, 0x080u, &Arbitration);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Node thua phát error frame. → **Thực tế:** thua trong vùng arbitration là bình thường, không phải lỗi.
- **Hiểu sai:** B ra lệnh cho A dừng. → **Thực tế:** A tự so bit phát với mức đọc về.
- **Hiểu sai:** ECU tên B luôn ưu tiên hơn. → **Thực tế:** bit đầu tiên khác nhau của ID quyết định.

## Tự kiểm tra

1. **Node thua phân xử có phát error frame không?** Đáp án: Không; đó là phân xử bình thường.
2. **B có phải phát lại các bit trước sau khi A nhường không?** Đáp án: Không; B tiếp tục frame đã bắt đầu.
3. **Hai node cùng phát 1 ở một bit thì sao?** Đáp án: không ai bị loại; xét bit kế tiếp.

## Tóm tắt

- Mỗi node tự so sánh.
- Thua không phải lỗi.
- Frame thắng không bị hỏng.

## Đọc tiếp

Chương 07 – Vì sao ID 0x080 thắng ID 0x120?

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
