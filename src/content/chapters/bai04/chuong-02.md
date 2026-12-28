---
status: ai-draft
---
# Chương 02 – Đọc chương trình và dự đoán trạng thái

> Bạn sẽ học: main.c kiểm tra gì, ba công việc build, nạp và startup khác nhau ra sao · Cần biết trước: chương 01 · Đầu vào → Công cụ → Đầu ra: main.c → đọc source → bảng trạng thái dự đoán

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn cần biết giá trị đúng của từng biến ở từng thời điểm. Khi bước qua startup, bạn so giá trị thật với dự đoán này.

## Khái niệm cần nắm

- **Data**: có giá trị đầu `0x2468ACE0`, thuộc .data.
- **Zero, DataOk, BssOk, Count**: không có giá trị đầu, thuộc .bss, bắt đầu bằng 0.
- main ghi DataOk = 1 nếu Data đúng, BssOk = 1 nếu Zero bằng 0. Count tăng khi cả hai cờ bằng 1.

| Thời điểm | Data | Zero | DataOk/BssOk | Count |
|---|---|---|---|---|
| CPU dừng trước copy/clear | giá trị SRAM bất kỳ | bất kỳ | bất kỳ | bất kỳ |
| Startup xong, trước main | 0x2468ACE0 | 0 | 0/0 | 0 |
| main qua hai câu if | giữ nguyên | giữ nguyên | 1/1 | 0 |
| Watchpoint Count đầu tiên | giữ nguyên | giữ nguyên | 1/1 | 1 |

| Công việc | Ai làm | Kết quả |
|---|---|---|
| Build và link | Compiler, linker trên máy tính | Object và ELF có địa chỉ |
| Nạp | GDB qua OpenOCD và ST-Link | Ghi ảnh vào Flash |
| Startup | CPU trên MCU | Copy .data, xóa .bss, gọi main |

- `LDR` trong assembly là lệnh đọc bộ nhớ. `load` trong GDB là lệnh nạp firmware. Hai việc khác nhau.

## Thực hành từng bước

### Bước 1 – Đọc main.c

```bash
cd ~/Github_Project/learning-stm32/Bai_04_Startup/project
nl -ba src/main.c
```

Tìm `DATA_INIT_VALUE`, năm biến toàn cục, hai câu if và vòng while. Ghi lại số dòng của câu `if ((DataOk == 1U) && (BssOk == 1U))` (dòng 49): chương 10 sẽ đặt breakpoint ở đó.

**Kết quả mong đợi:** tự điền được bảng thời điểm ở trên.

### Bước 2 – Dự đoán điều gì chứng minh startup

- Chỉ thấy Data đúng sau reset chưa đủ: SRAM có thể còn giá trị từ lần chạy trước.
- Cách chắc chắn: ghi giá trị sai vào SRAM trước startup, rồi xem startup sửa lại. Chương 08 và 09 làm việc này.

## Ví dụ output thật

```text
     1	/**
     2	 * @file    main.c
     3	 * @brief   Kiểm tra .data và .bss sau khi startup khởi tạo bộ nhớ.
```

Ba dòng đầu của `nl -ba src/main.c`. Các dòng khác bạn tự đọc trên máy.

## Lỗi hiểu thường gặp

- **Hiểu sai:** Nạp Flash là đã copy Data vào SRAM. → **Thực tế:** CPU phải chạy startup để copy.
- **Hiểu sai:** Biến không có giá trị đầu chứa rác khi vào main. → **Thực tế:** startup xóa .bss về 0 trước main.
- **Hiểu sai:** Hai câu if sửa Data và Zero. → **Thực tế:** chúng chỉ ghi DataOk và BssOk.
- **Hiểu sai:** LDR và load là một. → **Thực tế:** LDR là lệnh CPU; load là lệnh GDB để nạp.
- **Hiểu sai:** volatile làm biến an toàn giữa các ngữ cảnh. → **Thực tế:** volatile chỉ giữ các lần truy cập.
- **Hiểu sai:** Data đúng sau reset là đã chứng minh copy chạy. → **Thực tế:** phải đặt giá trị sai trước rồi xem nó được sửa.

## Tự kiểm tra

1. **Giá trị đầu của Data là gì?** Đáp án: 0x2468ACE0.
2. **Khi vừa vào main, DataOk bằng bao nhiêu?** Đáp án: bằng 0; hai câu if chưa chạy.
3. **Ai copy Data từ Flash sang SRAM?** Đáp án: CPU, khi chạy startup.
4. **Count tăng khi nào?** Đáp án: khi DataOk và BssOk cùng bằng 1.
5. **Vì sao chỉ đọc Zero = 0 sau reset chưa đủ?** Đáp án: SRAM có thể đã bằng 0 từ trước; cần đặt giá trị sai rồi xem startup xóa.

## Tóm tắt

- Một biến .data, bốn biến .bss.
- Build, nạp, startup là ba công việc khác nhau.
- Startup chuẩn bị biến trước main.
- Đặt giá trị sai trước để chứng minh startup làm việc.

## Đọc tiếp

Chương 03: reset, alias Flash và bảng vector.

Dựa trên Bài 04 – Startup: CPU làm gì trước main?
