---
status: ai-draft
---
# Chương 03 – Đọc kiến trúc source trước khi chạy

> Bạn sẽ học: main.c chia thành những khối nào, DMA được cấu hình ra sao, calibration và snapshot hoạt động thế nào · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: main.c, firmware.elf → grep, nm, gdb-multiarch (không cần board) → các hàm, cấu hình DMA, biến và enum trạng thái

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần GDB đọc nhiều biến và thanh ghi. Cần biết mỗi khối code ghi gì và biến nào báo trạng thái nào.

## Khái niệm cần nắm

- Chỉ một file ứng dụng `main.c`. SPL, CMSIS trong `platform/` là nguồn ST; `linker.ld` giới hạn Flash 64 KiB, SRAM 20 KiB.

| Khối | Vai trò | Quan sát |
|---|---|---|
| `ConfigureAdcClock()` | Chọn ADCPRE theo RCC | `AdcClockHz`, `RCC->CFGR` |
| `GPIO_Init(GPIOA, …)` | PA0 sang analog input | `GPIOA->CRL` |
| `DMA_Init(DMA1_Channel1, …)` | CPAR, CMAR, CNDTR, CCR | Thanh ghi DMA |
| `ADC_Init()`, `ADC_RegularChannelConfig()` | ADC1 CH0 liên tục, sample time | ADC CR1, CR2, SMPR2, SQR3 |
| `CalibrateAdc()` | Chờ ổn định, hiệu chuẩn có giới hạn | `AdcError` |
| `ADC_SoftwareStartConvCmd()` | Bắt đầu chuyển đổi | `AdcState = RUNNING` |
| `DMA1_Channel1_IRQHandler()` | Đếm HT, TC; phát hiện TE | `DmaHalfCount`, `DmaFullCount` |
| `FreezeAndSnapshot()` | Dừng ngoại vi, chép buffer ổn định | `AdcSnapshot[16]` |

- DMA: CPAR = `&ADC1->DR`, CMAR = `AdcSamples`, chiều ngoại vi → RAM, 16 phần tử, DR không tăng, RAM tăng, HalfWord, Circular.
- DMA được bật **trước** khi ADC bắt đầu, nếu không mẫu đầu có thể tới trước khi DMA sẵn sàng.
- ISR chỉ xóa đúng cờ và tăng bộ đếm, không chép mẫu.
- Calibration: `ADC_Cmd` → vòng NOP ổn định → `ADC_ResetCalibration` → `ADC_StartCalibration`. Hai vòng chờ đếm số lần đọc cờ, không phải ms. Lỗi thì `AdcError` là RESET_CALIBRATION_TIMEOUT hoặc CALIBRATION_TIMEOUT và chương trình dừng.
- Đọc `AdcSamples` khi DMA đang chạy có thể lẫn hai lần ghi. `volatile` không sửa được.
- Snapshot: GDB đặt `FreezeRequest = 1`, cho CPU chạy; main chặn IRQ DMA, dừng ADC, DMA, kiểm tra TE và `AdcError`. Không lỗi thì ghi `DmaRemainingAtFreeze`, chép 16 halfword sang `AdcSnapshot`, `AdcState = FROZEN`. Có lỗi thì giữ ERROR.
- Chỉ số 0 của ring buffer không chắc là mẫu cũ nhất.

## Thực hành từng bước

### Bước 1 – Liệt kê các hàm trong main.c

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
grep -nE "^(static )?(void|int) [A-Za-z0-9_]+\(" src/main.c
```

### Bước 2 – Xem cấu hình DMA

```bash
sed -n 279,289p src/main.c | sed "s/^ *//"
```

### Bước 3 – Build và xem các biến GDB sẽ đọc

```bash
make OPT=-Og all
arm-none-eabi-nm -n -S output/gnu/Og/firmware.elf | grep -E " [BD] [A-Z][a-z]" | grep -v SystemCoreClock
```

**Kết quả mong đợi:** `AdcSamples` và `AdcSnapshot` mỗi mảng 0x20 = 32 byte (16 × 2 byte). `DmaRemainingAtFreeze` nằm ở .data vì khởi tạo bằng 16.

### Bước 4 – Xem các giá trị enum

```bash
gdb-multiarch -q -nx -batch -ex "ptype AdcState" -ex "ptype AdcError" output/gnu/Og/firmware.elf
```

## Ví dụ output thật

```text
70:static void StopOnAdcError(AdcErrorType Error)
90:void DMA1_Channel1_IRQHandler(void)
125:static void ConfigureAdcClock(void)
173:static void CalibrateAdc(void)
212:static void FreezeAndSnapshot(void)
248:int main(void)
```

```text
DMA_InitStructure.DMA_PeripheralBaseAddr = (uint32_t)&ADC1->DR;
DMA_InitStructure.DMA_MemoryBaseAddr = (uint32_t)AdcSamples;
DMA_InitStructure.DMA_DIR = DMA_DIR_PeripheralSRC;
DMA_InitStructure.DMA_BufferSize = ADC_BUFFER_LENGTH;
DMA_InitStructure.DMA_PeripheralInc = DMA_PeripheralInc_Disable;
DMA_InitStructure.DMA_MemoryInc = DMA_MemoryInc_Enable;
DMA_InitStructure.DMA_PeripheralDataSize = DMA_PeripheralDataSize_HalfWord;
DMA_InitStructure.DMA_MemoryDataSize = DMA_MemoryDataSize_HalfWord;
DMA_InitStructure.DMA_Mode = DMA_Mode_Circular;
DMA_InitStructure.DMA_Priority = DMA_Priority_High;
DMA_InitStructure.DMA_M2M = DMA_M2M_Disable;
```

```text
20000000 00000004 D DmaRemainingAtFreeze
20000008 00000001 B AdcState
20000009 00000001 B AdcError
2000000a 00000002 B LastSample
2000000c 00000004 B FreezeRequest
20000010 00000004 B DmaErrorCount
20000014 00000004 B DmaFullCount
20000018 00000004 B DmaHalfCount
2000001c 00000004 B AdcClockDivider
20000020 00000004 B AdcClockHz
20000024 00000020 B AdcSnapshot
20000044 00000020 B AdcSamples
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Bật ADC trước rồi mới bật DMA cũng được. → **Thực tế:** mẫu đầu có thể tới khi DMA chưa sẵn sàng.
- **Hiểu sai:** volatile cho bản sao 16 phần tử nhất quán. → **Thực tế:** DMA vẫn ghi xen giữa; phải dùng FreezeRequest.
- **Hiểu sai:** AdcSamples[0] luôn là mẫu cũ nhất. → **Thực tế:** vị trí phụ thuộc lúc DMA dừng.
- **Hiểu sai:** Vòng chờ calibration tính bằng mili giây. → **Thực tế:** chúng đếm số lần đọc cờ.

## Tự kiểm tra

1. **Vì sao ISR DMA không chép mẫu?** Đáp án: ISR chỉ xóa cờ và đếm; việc chép ổn định do FreezeAndSnapshot làm sau khi dừng ngoại vi.
2. **AdcSamples chiếm bao nhiêu byte?** Đáp án: 32 byte, 16 phần tử mỗi phần tử 2 byte.
3. **Khi nào AdcState thành FROZEN?** Đáp án: khi dừng ADC, DMA xong mà không có lỗi TE hay AdcError, và đã chép snapshot.

## Tóm tắt

- Một main.c, tám khối.
- DMA bật trước ADC.
- Snapshot ổn định qua FreezeRequest.

## Đọc tiếp

Chương 04 – Kiểm tra công cụ trên Linux và Windows.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
