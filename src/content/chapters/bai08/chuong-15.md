---
status: ai-draft
---
# Chương 15 – Bước 1–2: quan sát Startup, khởi tạo LED

> Bạn sẽ học: main.c lưu clock sau Startup vào struct trong RAM, rồi khởi tạo LED PC13 · Cần biết trước: Chương 14, Bài 07 · Đầu vào → Công cụ → Đầu ra: main.c, firmware.elf → sed, nm, gdb-multiarch (không cần board) → bốn struct trong .bss, dòng 88 có mã máy

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trước khi đổi clock, chương trình ghi lại trạng thái do SystemInit để lại. Sau đó mới có cái để so sánh.

## Khái niệm cần nắm

- main.c là file ứng dụng duy nhất. CMSIS, SPL, Startup, Linker kế thừa Bài 07.
- Enum `ClockStageType` đặt tên mốc; `ClockErrorType` đặt tên lỗi.
- Bốn struct `StartupClocks`, `HsiClocks`, `PllClocks`, `DividedClocks` nằm trong RAM, lưu kết quả từng mốc.
- `RCC_GetClocksFreq(&HsiClocks)`: `&` lấy địa chỉ struct; hàm tính tần số từ RCC_CFGR và ghi vào struct.
- Các struct không phải thanh ghi, không phải thiết bị đo.
- `volatile` buộc compiler giữ truy cập `ClockStage`, `ClockError`; không biến chúng thành thanh ghi, không bảo đảm nguyên tử.
- Dòng 86–88: cập nhật SystemCoreClock, lưu StartupClocks, gán mốc STARTUP.
- Dòng 94–99: bật clock GPIOC, ghi ODR13 = 1 trước, rồi đặt PC13 output push-pull 2 MHz. LED Blue Pill active-low: 0 sáng, 1 tắt.
- Tốc độ GPIO 2 MHz là đặc tính ngõ ra, không phải clock CPU.

## Thực hành từng bước

### Bước 1 – Đọc đoạn code Bước 1–2

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
make
sed -n 86,99p src/main.c
```

### Bước 2 – Tìm các biến trạng thái trong ELF

```bash
arm-none-eabi-nm -n -S output/gnu/Og/firmware.elf | grep -E "Clocks$|ClockStage|ClockError|D SystemCoreClock"
```

**Kết quả mong đợi:** bốn struct 0x14 byte (5 × 4 byte) và hai biến 1 byte nằm ở vùng B (.bss) từ 0x20000004; SystemCoreClock ở D (.data).

### Bước 3 – Kiểm tra dòng breakpoint 88 trên ELF

GDB đọc ELF, không cần board.

```bash
gdb-multiarch -q -nx -batch -ex "ptype StartupClocks" -ex "info line src/main.c:88" output/gnu/Og/firmware.elf
```

## Cần mạch – tạm bỏ qua

- `thbreak src/main.c:88`, `continue`, rồi `p StartupClocks`, `p SystemCoreClock`, `x/wx 0x40021000`, `x/wx 0x40021004`, `x/wx 0x40022000`, `x/wx 0x40021018`.
- **Kết quả mong đợi** (giáo trình, trên board): StartupClocks = 72/72/36/72/36 MHz; SystemCoreClock = 72000000; CR = 0x03039F83; CFGR = 0x001D040A; ACR = 0x32; RCC_APB2ENR = 0x00000000, mask 0x600 cho 0. Chưa chạy trên board.

## Ví dụ output thật

```text
08000174 0000001c t StopOnClockError
20000000 00000004 D SystemCoreClock
20000004 00000014 B DividedClocks
20000018 00000014 B PllClocks
2000002c 00000014 B HsiClocks
20000040 00000014 B StartupClocks
20000054 00000001 B ClockError
20000055 00000001 B ClockStage
```

```text
type = struct {
    uint32_t SYSCLK_Frequency;
    uint32_t HCLK_Frequency;
    uint32_t PCLK1_Frequency;
    uint32_t PCLK2_Frequency;
    uint32_t ADCCLK_Frequency;
}
Line 88 of "src/main.c" starts at address 0x800019e <main+14> and ends at 0x80001a4 <main+20>.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** StartupClocks là phép đo tần số. → **Thực tế:** là kết quả tính từ RCC_CFGR và hằng oscillator.
- **Hiểu sai:** volatile biến ClockStage thành thanh ghi. → **Thực tế:** nó chỉ buộc compiler giữ các truy cập.
- **Hiểu sai:** GPIO_Speed_2MHz là tốc độ CPU. → **Thực tế:** là đặc tính mạch ngõ ra.
- **Hiểu sai:** Dừng ở dòng 88 thì ClockStage đã cập nhật. → **Thực tế:** dòng gán chưa chạy; phải thực thi nó trước khi đọc.

## Tự kiểm tra

1. **Mỗi struct clock có mấy trường?** Đáp án: năm trường: SYSCLK, HCLK, PCLK1, PCLK2, ADCCLK.
2. **Vì sao ghi ODR13 = 1 trước khi đặt PC13 là output?** Đáp án: để LED active-low tắt ngay khi chân thành output.
3. **ADCCLK 36 MHz trong StartupClocks có nghĩa ADC đang chạy không?** Đáp án: Không; ADC1EN và ADC2EN vẫn bằng 0.

## Tóm tắt

- Lưu clock Startup trước khi đổi.
- Struct trong RAM, không phải thanh ghi.
- Ghi ODR trước rồi mới bật output.

## Đọc tiếp

Chương 16 – Bước 3–4: chuyển về HSI 8 MHz.

Dựa trên Bài 08 – RCC và Clock Tree
