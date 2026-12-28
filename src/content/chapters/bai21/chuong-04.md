---
status: ai-draft
---
# Chương 04 – DLC vẫn bốn bit: vì sao nhận được 64 byte?

> Bạn sẽ học: bảng ánh xạ DLC của CAN FD và vì sao 30 byte cần padding · Cần biết trước: chương 03 · Đầu vào → Công cụ → Đầu ra: 32 byte DATA → bc, shell → DLC 13 = 1101, 256 bit

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Receiver phải biết DATA dài bao nhiêu để tìm đúng ranh giới DATA và CRC. Hiểu sai DLC là giải mã sai cả frame.

## Khái niệm cần nắm

| DLC | Nhị phân | Độ dài DATA |
|---:|---|---:|
| 0–8 | 0000 tới 1000 | 0–8 byte |
| 9 | 1001 | 12 byte |
| 10 | 1010 | 16 byte |
| 11 | 1011 | 20 byte |
| 12 | 1100 | 24 byte |
| **13** | **1101** | **32 byte** |
| 14 | 1110 | 48 byte |
| 15 | 1111 | 64 byte |

- Bốn bit vẫn chỉ có 16 mã. CAN FD giữ 0–8 như cũ và gán bảy mã còn lại cho các mốc lớn hơn.
- DLC 13 nghĩa là 32 byte, không phải 13 byte.
- Không có DLC cho mọi độ dài từ 9 đến 64.
- **30 byte**: chọn DLC 13 (32 byte) và thêm 2 byte padding. Controller không biết đâu là padding; độ dài có nghĩa phải do ứng dụng hoặc giao thức trên quy định.
- Bản tin lớn hơn 64 byte vẫn cần ISO-TP hoặc giao thức phân mảnh khác.

```text
DATA thực trên bus: [30 byte có nghĩa] [2 byte padding]
DLC:              1101  ->  32 byte
Ứng dụng Cluster:  phải biết độ dài hữu ích chỉ là 30 byte
```

- Trong source: `CanFdFrame_DlcToLength()` và `CanFdFrame_LengthToDlc()` làm hai chiều. LengthToDlc không tự padding: 30 byte không có DLC riêng.

## Thực hành từng bước

### Bước 1 – Số bit DATA và mã DLC

```bash
echo $(( 32 * 8 )) bit; echo "obase=2; 13" | bc
```

**Kết quả mong đợi:** 256 bit DATA; DLC 13 = `1101`.

### Bước 2 – Tìm hai hàm DLC

```bash
cd ~/Github_Project/learning-stm32/Bai_21_CAN_FD_Software/project
grep -n "CanFdFrame_DlcToLength\|CanFdFrame_LengthToDlc" CanFdFrame/CanFdFrame.h
```

## Ví dụ output thật

```text
256 bit
1101
```

```text
128:uint8_t CanFdFrame_DlcToLength(uint8_t Dlc);
137:CanFd_FrameReturnType CanFdFrame_LengthToDlc(uint8_t Length,
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** DLC 13 là 13 byte. → **Thực tế:** trong CAN FD, DLC 13 là 32 byte.
- **Hiểu sai:** CAN FD mở rộng DLC lên nhiều bit hơn. → **Thực tế:** vẫn bốn bit, chỉ đổi bảng ánh xạ.
- **Hiểu sai:** Controller tự biết byte nào là padding. → **Thực tế:** ứng dụng phải quy định độ dài có nghĩa.
- **Hiểu sai:** CAN FD bỏ hẳn nhu cầu ISO-TP. → **Thực tế:** bản tin trên 64 byte vẫn cần phân mảnh.
- **Hiểu sai:** Chọn DLC lớn nhất luôn tốt nhất. → **Thực tế:** frame dài chiếm bus lâu hơn, ảnh hưởng thông điệp khác.

## Tự kiểm tra

1. **DLC cho 32 byte là bao nhiêu?** Đáp án: 13, tức 1101.
2. **DLC 15 nghĩa là bao nhiêu byte?** Đáp án: 64 byte.
3. **Gửi 30 byte thì chọn DLC nào?** Đáp án: 13, thêm 2 byte padding.
4. **Ai biết độ dài có nghĩa của 30 byte?** Đáp án: ứng dụng hoặc giao thức phía trên.
5. **32 byte DATA là bao nhiêu bit?** Đáp án: 256 bit.

## Tóm tắt

- DLC vẫn bốn bit.
- 9–15 là các mốc 12 đến 64 byte.
- 32 byte dùng DLC 13.
- Padding do ứng dụng quy định.

## Đọc tiếp

Chương 05: bit timing khi chuyển tốc độ.

Dựa trên Bài 21 – CAN FD: từ giới hạn của Classical CAN đến cơ chế truyền dữ liệu tốc độ cao
