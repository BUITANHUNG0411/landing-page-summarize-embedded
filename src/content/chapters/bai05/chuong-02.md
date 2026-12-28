---
status: ai-draft
---
# Chương 02 – Chương trình cần quan sát

> Bạn sẽ học: các biến Mode, Stage, Count, Fault và luồng chạy tới lệnh gây lỗi · Cần biết trước: chương 01 · Đầu vào → Công cụ → Đầu ra: main.c → đọc source → bảng giá trị mong đợi

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trong GDB, bạn sẽ đọc các biến này ở từng điểm dừng. Biết trước ý nghĩa của chúng giúp bạn nhận ra ngay giá trị nào sai.

## Khái niệm cần nắm

| Tên | Giá trị | Khi quan sát |
|---|---|---|
| Mode | NORMAL = 0, HARDFAULT = 1, USAGEFAULT = 2 | Đặt bằng GDB khi dừng ở main |
| Stage | START = 0, RUNNING = 1, BEFORE_FAULT = 2 | Chương trình đã tới đâu |
| Count | Số lượt vòng lặp | Bằng 5 khi gây lỗi lần đầu |
| Fault | Struct 16 trường uint32_t do handler ghi | Đọc khi Fault.Done = 1 |

- **enum** đặt tên cho các giá trị. Kích thước enum do compiler quyết định; dùng `sizeof` trong GDB để kiểm tra.
- **Fault** nằm trong SRAM. Các thanh ghi SCB nằm ở 0xE000EDxx. Fault chỉ là bản sao do C chép lại.
- **volatile** bắt compiler thực hiện mọi lần đọc, ghi. Nó không biến cả struct thành một lần ghi duy nhất. Vì vậy Done được ghi cuối cùng.

Luồng chạy:

- main đặt Stage = 1 rồi tăng Count.
- Mode = 0: không bao giờ gọi Fault_Test.
- Mode = 1 hoặc 2: khi Count đạt 5, gọi Fault_Test.
- Fault_Test xóa hai cờ cũ, bật hoặc tắt UsageFault, đặt Stage = 2, rồi gọi `__builtin_trap()`.
- CPU nhảy vào handler qua vector, không qua lời gọi C. Handler gọi Fault_Save, ghi record rồi đứng yên trong `while (1)`.

## Thực hành từng bước

### Bước 1 – Đọc source

```bash
cd ~/Github_Project/learning-stm32/Bai_05_GDB_Fault/project
nl -ba src/main.c | sed -n "170,200p"
```

Tìm `__builtin_trap()` (dòng 178), `Stage = STAGE_RUNNING;` (dòng 187) và `if (Count >= 5U)` (dòng 195).

**Kết quả mong đợi:** tự điền được bảng ở trên.

## Ví dụ output thật

```text
   178	    __builtin_trap();
```

(một dòng trong output `nl -ba src/main.c | sed -n "170,200p"`)

## Lỗi hiểu thường gặp

- **Hiểu sai:** main gọi HardFault_Handler. → **Thực tế:** CPU lấy địa chỉ handler từ vector khi có exception.
- **Hiểu sai:** Fault.Cfsr là thanh ghi CFSR. → **Thực tế:** đó là bản sao trong SRAM, chép lúc handler chạy.
- **Hiểu sai:** Mỗi enum chiếm 4 byte. → **Thực tế:** compiler quyết định; dùng sizeof để kiểm tra.
- **Hiểu sai:** Handler sửa lỗi rồi quay lại. → **Thực tế:** Fault_Save đứng yên trong while (1).
- **Hiểu sai:** Mode = 1 gây lỗi ngay. → **Thực tế:** chỉ khi Count đạt 5.

## Tự kiểm tra

1. **Mode bằng bao nhiêu để chương trình chạy bình thường?** Đáp án: bằng 0, MODE_NORMAL.
2. **Fault_Test được gọi khi nào?** Đáp án: khi Mode là 1 hoặc 2 và Count đạt 5.
3. **Vì sao Done được ghi cuối cùng?** Đáp án: để biết mọi trường trước đó đã ghi xong.
4. **Fault nằm ở đâu?** Đáp án: trong SRAM, khác các thanh ghi SCB ở 0xE000EDxx.
5. **Ai đưa CPU vào handler?** Đáp án: phần cứng, qua bảng vector.

## Tóm tắt

- Ba chế độ chọn bằng Mode.
- Lỗi xảy ra khi Count đạt 5.
- Handler chép SCB vào Fault rồi đứng yên.
- Done = 1 là dấu hiệu record đã ghi xong.

## Đọc tiếp

Chương 03: từ lệnh gây lỗi tới handler.

Dựa trên Bài 05 – Tìm nguyên nhân HardFault và UsageFault bằng GDB
