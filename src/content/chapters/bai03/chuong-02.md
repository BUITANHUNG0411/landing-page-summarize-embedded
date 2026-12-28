---
status: ai-draft
---
# Chương 02 – Đọc chương trình trước khi chạy

> Bạn sẽ học: đọc hai cách tính tổng và tự tính kết quả · Cần biết trước: hàm, tham số, if/else, while · Đầu vào → Công cụ → Đầu ra: main.c → đọc source, grep → bảng kết quả dự đoán

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bạn cần biết trước chương trình phải ra kết quả gì. Khi debug, bạn so giá trị thật với dự đoán. Nếu không dự đoán trước, bạn không biết giá trị nào là đúng.

## Khái niệm cần nắm

- **Biến toàn cục**: tồn tại suốt chương trình. Ở đây: Data, Zero, InitSum, LoopSum, Count.
- **Biến local**: thuộc một lần gọi hàm. Mỗi lần gọi có bản riêng.
- **Đệ quy**: hàm gọi lại chính nó với mức nhỏ hơn.
- **Điều kiện dừng**: mức 0 không gọi tiếp.
- **volatile**: giữ các lần đọc ghi để quan sát bằng GDB. Không làm biến thành atomic.

| Level | Local (Data = 7) | Đang chờ | Trả về |
|---|---:|---|---:|
| 3 | 10 | tổng của mức 2 | 34 |
| 2 | 9 | tổng của mức 1 | 24 |
| 1 | 8 | tổng của mức 0 | 15 |
| 0 | 7 | cộng Zero = 0 | 7 |

## Thực hành từng bước

### Bước 1 – Tìm các dòng quan trọng

```bash
cd ~/Github_Project/learning-stm32/Bai_03_Memory_Stack/project
grep -n "^volatile\|^uint32_t Sum\|^int main\|Local = Data\|if (Level\|Child = Sum\|Result = Local\|return Result\|InitSum = \|LoopSum = \|Count = Count" src/main.c
```

Có thể đọc cả tệp bằng `nl -ba src/main.c`. Số dòng sẽ dùng lại khi đặt breakpoint.

**Kết quả mong đợi:** thấy năm biến toàn cục, hai hàm và main.

### Bước 2 – Đọc SumRecursive

- Dòng 42: `Local = Data + Level;`. Mỗi lần gọi có Local riêng.
- Dòng 44: nếu Level lớn hơn 0 thì gọi tiếp với Level − 1 (dòng 47).
- Dòng 50: cộng Local với kết quả con.
- Dòng 55: mức 0 cộng Zero và dừng.
- Level = 3 tạo **bốn lời gọi**: mức 3, 2, 1, 0.

### Bước 3 – Đọc SumLoop và main

- SumLoop bắt đầu từ Result = Zero, cộng 7, 8, 9, 10 trong bốn lượt lặp.
- SumLoop chỉ được gọi **một lần**. Bốn lượt lặp không phải bốn lời gọi.
- main gán InitSum ở dòng 96, LoopSum ở dòng 99, rồi tăng Count mãi ở dòng 104.

### Bước 4 – Bảng giá trị theo thời điểm

| Biến | Khi vừa vào main | Khi hai phép tính xong |
|---|---:|---:|
| Data | 7 | 7 |
| Zero | 0 | 0 |
| InitSum | 0 | 34 |
| LoopSum | 0 | 34 |
| Count | 0 | 0 trước lần tăng đầu tiên |

**Kết quả mong đợi:** tự điền được bảng này trước khi chạy GDB.

## Ví dụ output thật

```text
15:volatile uint32_t Data = 7U;
16:volatile uint32_t Zero;
23:volatile uint32_t InitSum;
24:volatile uint32_t LoopSum;
27:volatile uint32_t Count;
35:uint32_t SumRecursive(uint32_t Level)
42:    Local = Data + Level;
44:    if (Level > 0U)
47:        Child = SumRecursive(Level - 1U);
50:        Result = Local + Child;
55:        Result = Local + Zero;
59:    return Result;
68:uint32_t SumLoop(uint32_t Level)
85:    return Result;
93:int main(void)
96:    InitSum = SumRecursive(3U);
99:    LoopSum = SumLoop(3U);
104:        Count = Count + 1U;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Các lời gọi đệ quy dùng chung một biến Local. → **Thực tế:** mỗi lời gọi đang chạy có Local riêng.
- **Hiểu sai:** Level = 3 tạo ba lời gọi. → **Thực tế:** có bốn lời gọi, tính cả mức 0.
- **Hiểu sai:** Bốn lượt lặp của SumLoop là bốn lời gọi hàm. → **Thực tế:** SumLoop chỉ được gọi một lần.
- **Hiểu sai:** volatile làm biến an toàn khi dùng đồng thời. → **Thực tế:** volatile chỉ giữ các truy cập, không làm biến atomic.
- **Hiểu sai:** Local có giá trị ngay khi vào hàm. → **Thực tế:** Local chỉ có giá trị sau dòng 42.
- **Hiểu sai:** InitSum bằng 34 ngay khi đệ quy bắt đầu. → **Thực tế:** InitSum chỉ được gán sau khi lời gọi ngoài cùng trả về.

## Tự kiểm tra

1. **Level = 3 tạo bao nhiêu lời gọi SumRecursive?** Đáp án: bốn, gồm cả mức 0.
2. **Local của lời gọi mức 1 bằng bao nhiêu?** Đáp án: bằng 8.
3. **Mức 2 trả về bao nhiêu?** Đáp án: bằng 24.
4. **SumLoop được gọi mấy lần?** Đáp án: một lần, bên trong có bốn lượt lặp.
5. **Khi vừa vào main, InitSum bằng bao nhiêu?** Đáp án: 0, vì nó thuộc .bss.

## Tóm tắt

- Năm biến toàn cục, hai hàm tính tổng.
- Đệ quy mức 3 có bốn lời gọi, mỗi lời gọi một Local.
- Kết quả trả về lần lượt 7, 15, 24, 34.
- SumLoop cho cùng kết quả 34 với một lời gọi.
- Ghi lại số dòng để đặt breakpoint sau này.

## Đọc tiếp

Chương 03: Flash, SRAM, các thanh ghi và stack frame.

Dựa trên Bài 03 – Bộ nhớ, lời gọi hàm và stack
