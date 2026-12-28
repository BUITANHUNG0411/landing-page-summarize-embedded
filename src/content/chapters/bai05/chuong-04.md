---
status: ai-draft
---
# Chương 04 – CPU lưu gì trên stack?

> Bạn sẽ học: tám word exception frame và giá trị EXC_RETURN trong LR · Cần biết trước: Bài 03 chương 04 · Đầu vào → Công cụ → Đầu ra: lý thuyết frame → bảng offset → cách tìm stacked PC

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

PC trong handler chỉ cho biết bạn đang ở handler. Lệnh gây lỗi nằm trong **stacked PC**, một word CPU đã cất lên stack. Bạn cần biết nó ở offset nào.

## Khái niệm cần nắm

Tám word CPU cất trước khi chạy lệnh đầu của handler (Thread mode, MSP):

| Offset | Nội dung |
|---|---|
| +0x00 | R0 |
| +0x04 | R1 |
| +0x08 | R2 |
| +0x0C | R3 |
| +0x10 | R12 |
| +0x14 | LR của chương trình bị ngắt |
| +0x18 | PC được lưu (stacked PC) |
| +0x1C | xPSR được lưu |

- Ví dụ: frame bắt đầu ở 0x20004FC0 thì stacked PC ở 0x20004FD8.
- Tám word chiếm 32 byte. CPU có thể chèn thêm một word để căn chỉnh; bit 9 của xPSR đã lưu cho biết điều đó.

| EXC_RETURN trong LR | Ý nghĩa |
|---|---|
| 0xFFFFFFF9 | Về Thread mode, frame trên MSP (bài này) |
| 0xFFFFFFFD | Về Thread mode, frame trên PSP |
| 0xFFFFFFF1 | Về Handler mode, frame trên MSP |

- LR ở đầu handler là EXC_RETURN, không phải LR cũ. LR cũ nằm ở +0x14.
- Khi handler gọi Fault_Save, lệnh BL ghi đè LR. Prologue cũng làm SP giảm. Vì vậy phải đọc SP và LR **ngay ở lệnh đầu** của handler.
- `hbreak *HardFault_Handler`: dấu `*` nghĩa là dừng đúng địa chỉ lệnh đầu, trước prologue.

## Thực hành từng bước

### Bước 1 – Tính offset bằng tay

```bash
printf "0x%X\n" $((0x20004FC0 + 0x18))
```

**Kết quả mong đợi:** `0x20004FD8`, đúng ví dụ trong giáo trình.

### Bước 2 – Ghi nhớ thứ tự đọc

- Dừng ở lệnh đầu handler.
- Kiểm tra LR = 0xFFFFFFF9.
- Lấy SP làm địa chỉ frame.
- Đọc word tại frame + 24 để có stacked PC.

## Ví dụ output thật

```text
0x20004FD8
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PC trong handler là lệnh gây lỗi. → **Thực tế:** lệnh gây lỗi là stacked PC ở frame + 0x18.
- **Hiểu sai:** LR ở đầu handler là địa chỉ trả về bình thường. → **Thực tế:** đó là mã EXC_RETURN.
- **Hiểu sai:** Đọc SP ở Fault_Save cũng được. → **Thực tế:** prologue đã làm SP giảm; offset sẽ sai.
- **Hiểu sai:** Frame luôn đúng 32 byte. → **Thực tế:** có thể có thêm một word căn chỉnh.
- **Hiểu sai:** Breakpoint theo dòng source dừng trước prologue. → **Thực tế:** dùng hbreak *địa_chỉ để dừng ở lệnh đầu.

## Tự kiểm tra

1. **Stacked PC ở offset nào?** Đáp án: +0x18, tức word thứ bảy.
2. **Frame ở 0x20004FC0 thì stacked PC ở đâu?** Đáp án: tại 0x20004FD8.
3. **LR = 0xFFFFFFF9 nghĩa là gì?** Đáp án: về Thread mode, frame trên MSP.
4. **LR cũ của chương trình nằm ở đâu?** Đáp án: trong frame, ở offset +0x14.
5. **Vì sao phải dừng trước prologue?** Đáp án: prologue đổi SP và BL đổi LR.

## Tóm tắt

- CPU cất tám word trước khi chạy handler.
- Stacked PC ở frame + 0x18.
- LR ở đầu handler là EXC_RETURN.
- Đọc SP và LR ở lệnh đầu handler.

## Đọc tiếp

Chương 05: đọc SCB và các phép toán bit trong source.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
