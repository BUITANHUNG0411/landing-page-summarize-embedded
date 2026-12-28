---
status: ai-draft
---
# Chương 07 – Vì sao ID 0x080 thắng ID 0x120?

> Bạn sẽ học: viết ID đủ 11 bit, so từ ID10 xuống ID0 và vì sao node thua không được giành lại · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: ID 0x120, 0x080 → shell → nhị phân 11 bit, bit quyết định

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Câu "ID nhỏ ưu tiên cao" chỉ là cách rút gọn. Cơ chế thật là so từng bit từ trọng số lớn.

## Khái niệm cần nắm

- 0x120 = 288 = 2⁸ + 2⁵; 0x080 = 128 = 2⁷.

| Bit | A (0x120) | B (0x080) | Bus | Quyết định |
|---|---:|---:|---:|---|
| ID10 | 0 | 0 | 0 | Tiếp tục |
| ID9 | 0 | 0 | 0 | Tiếp tục |
| ID8 | 1 | 0 | 0 | A nhường |
| ID7 | đã nhường | 1 | 1 | Chỉ B |
| ID6…ID0 | không phát | theo B | theo B | B xong ID |

- ID8 là bit đầu tiên khác nhau; A thua ngay, không đợi hết 11 bit.
- Bit 7 của A là 0 nhưng A đã thua ở bit 8, không được phát tiếp. Cho A phát sẽ mô phỏng sai.
- Frame đầy đủ còn có RTR, SRR, IDE. `CanBus_Arbitrate()` chỉ xét 11 bit ID.
- ID ưu tiên cao không chen ngang frame đang truyền; phải đợi bus rảnh.

## Thực hành từng bước

### Bước 1 – Hai ID dạng 11 bit

```bash
bits(){ v=$(( $1 )); n=$2; s=""; for ((i=n-1;i>=0;i--)); do s="$s$(( (v>>i)&1 ))"; done; echo $s; }; echo "A 0x120: $(bits 0x120 11)"; echo "B 0x080: $(bits 0x080 11)"
```

**Kết quả mong đợi:** 00100100000 và 00010000000.

### Bước 2 – Tìm bit đầu tiên khác nhau

```bash
a=0x120; b=0x080; for ((i=10;i>=0;i--)); do x=$(( (a>>i)&1 )); y=$(( (b>>i)&1 )); if [ $x -ne $y ]; then echo "ID$i: A=$x B=$y -> bus $(( x & y ))"; break; fi; done
```

**Kết quả mong đợi:** ID8: A = 1, B = 0, bus 0.

## Ví dụ output thật

```text
A 0x120: 00100100000
B 0x080: 00010000000
```

```text
ID8: A=1 B=0 -> bus 0
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** So sánh sau khi gửi hết 11 bit. → **Thực tế:** node thua ngay ở bit đầu tiên khác nhau.
- **Hiểu sai:** A có thể giành lại ở bit 7. → **Thực tế:** A đã nhường ở bit 8, không phát tiếp ID.
- **Hiểu sai:** ID ưu tiên cao có thể cắt ngang frame đang chạy. → **Thực tế:** phải đợi bus rảnh.

## Tự kiểm tra

1. **Bit đầu tiên khác nhau giữa 0x120 và 0x080 là bit nào?** Đáp án: bit ID8.
2. **Standard ID dài bao nhiêu bit?** Đáp án: 11 bit, từ ID10 đến ID0.
3. **ID 0x080 có cắt ngang frame 0x120 đang truyền không?** Đáp án: Không; phải đợi bus rảnh.

## Tóm tắt

- So từ ID10 xuống.
- Bit khác đầu tiên quyết định.
- Thua là dừng phát ID.

## Đọc tiếp

Chương 08 – Một dòng thời gian, hai node và ba biến bitmask

Dựa trên Bài 19 – CAN lý thuyết: từ ECU đến một frame truyền nhận hoàn chỉnh
