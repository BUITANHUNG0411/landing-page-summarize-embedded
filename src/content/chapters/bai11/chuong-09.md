---
status: ai-draft
---
# Chương 09 – Thực hành — Bước 5: Đóng băng buffer, quan sát và đánh giá

> Bạn sẽ học: yêu cầu firmware dừng ADC, DMA và chép snapshot ổn định · Cần biết trước: Chương 08 · Đầu vào → Công cụ → Đầu ra: main.c, firmware.elf → grep, gdb-multiarch (không cần board) → trình tự trong FreezeAndSnapshot, địa chỉ biến

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mảng đang chạy có thể lẫn hai vòng ghi. Snapshot cho một bản sao không còn thay đổi để đánh giá.

## Khái niệm cần nắm

- Khi CPU halt: `set variable FreezeRequest = 1`, rồi `continue`. Main mới thấy yêu cầu khi CPU chạy.
- `FreezeAndSnapshot()` chặn IRQ DMA, dừng ADC và DMA, kiểm tra lỗi TE và `AdcError`, rồi mới chép.
- Kỳ vọng: `AdcState = ADC_STATE_FROZEN`, `AdcError = ADC_ERROR_NONE`, bit EN của CCR1 đã xóa.
- `DmaRemainingAtFreeze` cho biết CNDTR lúc dừng, giúp suy ra vị trí DMA; không tự sắp ring thành chuỗi thời gian.
- Snapshot không đổi cho tới khi reset MCU.
- Ví dụ của giáo trình trên board: AdcClockHz = 12000000, DmaHalfCount = 47343, DmaFullCount = 47342, DmaErrorCount = 0, mã quanh 1950. Đó là bằng chứng vận chuyển mẫu, chưa phải phép đo điện áp.

## Thực hành từng bước

### Bước 1 – Xem trình tự trong FreezeAndSnapshot

Số dòng trong output đếm từ dòng 212 của main.c.

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
sed -n 212,246p src/main.c | grep -nE "NVIC|DMA_Cmd|ADC_Cmd|ADC_SoftwareStartConvCmd|DMA_GetFlagStatus|DmaRemainingAtFreeze|AdcSnapshot|AdcState ="
```

### Bước 2 – Địa chỉ biến và giá trị khởi tạo

```bash
gdb-multiarch -q -nx -batch -ex "info address FreezeRequest" -ex "info address AdcSnapshot" -ex "p DmaRemainingAtFreeze" output/gnu/Og/firmware.elf
```

**Kết quả mong đợi:** `DmaRemainingAtFreeze` khởi tạo bằng 16 (giá trị .data trong ELF).

## Cần mạch – tạm bỏ qua

- Khi CPU halt: `set variable FreezeRequest = 1`, `continue`, chờ, Ctrl+C.
- Đọc `p AdcState`, `p AdcError`, `p DmaRemainingAtFreeze`, `x/16uh &AdcSnapshot`, `x/wx 0x40020008`.
- **Kết quả mong đợi:** FROZEN, NONE, bit EN (bit 0) của CCR1 bằng 0. Chưa chạy trên board.

## Ví dụ output thật

```text
5:    NVIC_DisableIRQ(DMA1_Channel1_IRQn);
6:    ADC_Cmd(ADC1, DISABLE);
7:    DMA_Cmd(DMA1_Channel1, DISABLE);
11:    if (DMA_GetFlagStatus(DMA1_FLAG_TE1) != RESET)
21:    DmaRemainingAtFreeze = DMA_GetCurrDataCounter(DMA1_Channel1);
24:        AdcSnapshot[Index] = AdcSamples[Index];
26:    AdcState = ADC_STATE_FROZEN;
```

```text
Symbol "FreezeRequest" is static storage at address 0x2000000c.
Symbol "AdcSnapshot" is static storage at address 0x20000024.
$1 = 16
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Đặt FreezeRequest là snapshot có ngay. → **Thực tế:** phải cho CPU chạy để main xử lý yêu cầu.
- **Hiểu sai:** DmaRemainingAtFreeze sắp xếp mẫu theo thời gian. → **Thực tế:** nó chỉ giúp suy ra vị trí DMA lúc dừng.
- **Hiểu sai:** Mã quanh 1950 là điện áp đã đo chính xác. → **Thực tế:** chưa đo PA0 và VREF+ nên chưa suy ra sai số.

## Tự kiểm tra

1. **Sau khi đóng băng, AdcState phải bằng gì?** Đáp án: ADC_STATE_FROZEN, nếu không có lỗi.
2. **Muốn có đợt mẫu mới sau snapshot thì làm gì?** Đáp án: reset MCU.
3. **Có lỗi TE khi đóng băng thì sao?** Đáp án: trạng thái giữ ERROR, không công bố snapshot hợp lệ.

## Tóm tắt

- FreezeRequest rồi cho CPU chạy.
- Snapshot cố định tới khi reset.
- Vận chuyển mẫu đúng chưa phải đo điện áp đúng.

## Đọc tiếp

Chương 10 – Thực hành — Bước 6: Đo điện áp với nguồn xác nhận.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
