---
status: ai-draft
---
# Chương 08 – Một dòng thời gian, hai node và ba biến bitmask

> Bạn sẽ học: Active, Lost, Before trong CanBus_Arbitrate, vì sao duyệt node hai lần mỗi bit, và hai node cùng ID · Cần biết trước: Chương 07 · Đầu vào → Công cụ → Đầu ra: hai ID → shell, grep → Active từng bit, dòng code loại node

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Biết B thắng chưa đủ. Phải thấy vì sao từ lúc A thua, A biến khỏi tập node đang phát.

## Khái niệm cần nắm

| Node | Bit trong Active | Mask |
|---|---|---|
| ECU A = Ids[0] | Bit 0 | 0x01 |
| ECU B = Ids[1] | Bit 1 | 0x02 |

- Cả hai còn phát: Active = 0x03. Đây là biến RAM của mô phỏng, không phải bit trên dây.
- ID10, ID9: Lost = 0, Active vẫn 0x03. ID8: A gửi 1 thấy 0 → Lost = 0x01.
- `Active = (uint8_t)(Before & (uint8_t)~Lost);` → 00000011 & 11111110 = 00000010 = 0x02.
- Lần duyệt 1: tìm mức bus từ các node còn tranh. Lần duyệt 2: đánh dấu node phát 1 mà thấy 0. Loại trước khi biết mức bus sẽ loại sai.
- `Arbitration.Bits[0..10]` lưu 11 bước phân xử, chưa có stuffing. `Session.Bus.Bits[]` là toàn bộ bit trên dây SOF → intermission. Không dùng lẫn chỉ số.
- Hai node cùng 0x080: không ai bị loại; RemainingMask = 0x03, WinnerId = UINT16_MAX: chưa xác định được một node thắng duy nhất từ ID.

## Thực hành từng bước

### Bước 1 – Mô phỏng Active qua 11 bit

```bash
ids=(0x120 0x080); act=3; for ((i=10;i>=0;i--)); do bus=1; for n in 0 1; do if [ $(( (act>>n)&1 )) -eq 1 ] && [ $(( (ids[n]>>i)&1 )) -eq 0 ]; then bus=0; fi; done; lost=0; for n in 0 1; do if [ $(( (act>>n)&1 )) -eq 1 ] && [ $(( (ids[n]>>i)&1 )) -eq 1 ] && [ $bus -eq 0 ]; then lost=$(( lost | (1<<n) )); fi; done; act=$(( act & ~lost & 0xFF )); printf "ID%-2d bus=%d Lost=0x%02X Active=0x%02X\n" $i $bus $lost $act; done
```

**Kết quả mong đợi:** ID8 có Lost = 0x01, từ đó Active = 0x02.

### Bước 2 – Dòng loại node trong CanBus.c

```bash
cd ~/Github_Project/learning-stm32/Bai_19_CAN_Ly_Thuyet/project
grep -n "Before & (uint8_t)~Lost" CanBus/CanBus.c
```

## Ví dụ output thật

```text
ID10 bus=0 Lost=0x00 Active=0x03
ID9  bus=0 Lost=0x00 Active=0x03
ID8  bus=0 Lost=0x01 Active=0x02
ID7  bus=1 Lost=0x00 Active=0x02
ID6  bus=0 Lost=0x00 Active=0x02
ID5  bus=0 Lost=0x00 Active=0x02
ID4  bus=0 Lost=0x00 Active=0x02
ID3  bus=0 Lost=0x00 Active=0x02
ID2  bus=0 Lost=0x00 Active=0x02
ID1  bus=0 Lost=0x00 Active=0x02
ID0  bus=0 Lost=0x00 Active=0x02
```

```text
60:        Active = (uint8_t)(Before & (uint8_t)~Lost);
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Active là chuỗi bit trên CAN_H, CAN_L. → **Thực tế:** là biến RAM nhớ node nào chưa bị loại.
- **Hiểu sai:** Có thể loại node ngay khi duyệt lần đầu. → **Thực tế:** phải biết mức bus chung trước.
- **Hiểu sai:** Cùng ID thì node sau thắng. → **Thực tế:** chưa phân xử được từ ID; WinnerId = UINT16_MAX.

## Tự kiểm tra

1. **Sau bit ID8, Active bằng bao nhiêu?** Đáp án: Active = 0x02, chỉ còn B.
2. **Biểu thức nào bỏ node đã thua khỏi Active?** Đáp án: Before & ~Lost.
3. **Hai node cùng ID thì RemainingMask là gì?** Đáp án: RemainingMask = 0x03, còn cả hai node.

## Tóm tắt

- Active nhớ ai còn tranh.
- Biết bus trước, loại sau.
- Cùng ID thì chưa có người thắng.

## Đọc tiếp

Chương 09 – Từ hai byte RPM tới một Classical CAN Data Frame hoàn chỉnh

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
