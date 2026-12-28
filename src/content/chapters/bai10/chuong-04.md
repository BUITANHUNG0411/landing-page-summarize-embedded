---
status: ai-draft
---
# Chương 04 – Thực hành trên STM32 thật: Terminal A/B và GDB

> Bạn sẽ học: build, sao lưu, nạp, rồi đọc TIM2 và đổi duty bằng GDB · Cần biết trước: Chương 03, Bài 08 · Đầu vào → Công cụ → Đầu ra: project → make, gdb-multiarch (kiểm tra trên máy), st-flash, OpenOCD (cần board) → firmware 2108 byte, checkpoint dòng 241

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Phần tính toán cần được xác nhận trên chip. Trước khi nạp, phải build đúng bản, sao lưu Flash và biết dòng breakpoint có thật.

## Khái niệm cần nắm

- Nối SWDIO → PA13, SWCLK → PA14, GND chung. BOOT0 = 0. Tháo tải trên PA0; không nối PA0 thẳng vào GND, 3,3 V hay 5 V.
- Đầu dò đo PA0 là tùy chọn; không có máy đo vẫn làm được bằng GDB.
- `make -C project OPT=-Og all` tạo ELF và BIN cùng lần build. `inspect` tạo listing, symbol, section. Các lệnh này không ghi Flash.
- `make -C project matrix` chỉ biên dịch -O0, -Og, -Os; bài debug bằng bản -Og.
- Script `project/tools/flash_lab.sh`: `backup` đọc hai lần 64 KiB và lưu `before.sha256`; `flash <dir> production` kiểm tra rồi ghi, đọc lại so sánh; `restore <dir>` ghi lại bản cũ.
- Terminal A chạy OpenOCD (cổng 3333). Terminal B giữ biến `BACKUP_DIR` và chạy GDB.
- `set variable` chỉ sửa RAM khi CPU halt. Phải `continue` để main đọc và ghi CCR1.

## Thực hành từng bước

### Bước 1 – Kiểm tra công cụ

```bash
for v in "arm-none-eabi-gcc --version" "make --version" "python3 --version" "openocd --version" "gdb-multiarch --version"; do $v 2>&1 | head -1; done; command -v st-info st-flash | sed "s#.*/##"
```

### Bước 2 – Build và xem kích thước BIN

```bash
cd ~/Github_Project/learning-stm32/Bai_10_Timer_PWM_Va_Input_Capture/project
make OPT=-Og all
make OPT=-Og inspect
stat -c "%s byte" output/gnu/Og/firmware.bin
```

**Kết quả mong đợi:** khoảng 2.108 byte (giáo trình ghi 2.108 byte cho GNU -Og).

### Bước 3 – Build ma trận tối ưu

```bash
make matrix
```

### Bước 4 – Xác nhận dòng 241 có mã máy

```bash
gdb-multiarch -q -nx -batch -ex "info line src/main.c:241" output/gnu/Og/firmware.elf; sed -n 241p src/main.c | sed "s/^ *//"
```

## Cần mạch – tạm bỏ qua

- `st-info --probe`: board mẫu báo chipid 0x0410, Flash 65536 B, SRAM 20480 B.
- Từ thư mục bài: `BACKUP_DIR=$(bash project/tools/flash_lab.sh backup)`, rồi `(cd "$BACKUP_DIR" && sha256sum -c before.sha256)`, rồi `bash project/tools/flash_lab.sh flash "$BACKUP_DIR" production`. **Kết quả mong đợi:** `PASS: flash readback ... bytes`.
- Terminal A, trong `project`: `openocd -f interface/stlink.cfg -c "transport select hla_swd" -f target/stm32f1x.cfg -c "adapter speed 100" -c "reset_config none" -c "bindto 127.0.0.1"`. Báo `UNEXPECTED IDCODE` với DPID 0x2ba01477 đã xác nhận thì thêm `-c "set CPUTAPID 0x2ba01477"`.
- Terminal B: `gdb-multiarch -q output/gnu/Og/firmware.elf`, rồi `set pagination off`, `target extended-remote localhost:3333`, `monitor reset halt`, `thbreak main`, `continue`, rồi `thbreak src/main.c:241`, `continue`.
- Checkpoint 2, **kết quả mong đợi** (giáo trình): PwmError = NONE, TimerClockHz = 72000000, CounterClockHz = 1000000, PSC 71, ARR 999, TimerCompare 500, hai biến duty = 50.
- Đọc thanh ghi bằng `x/wx`: GPIOA_CRL 0x4444444A, TIM2_CR1 0x81, CCMR1 0x68, CCER 0x01, PSC 0x47, ARR 0x3E7, CCR1 0x1F4. CNT thay đổi theo lúc dừng.
- Checkpoint 3: `set variable RequestedDutyPercent = 25`, `continue`, chờ, Ctrl+C, đọc lại. **Kết quả mong đợi:** CCR1 = 250 (0xFA), PSC, ARR không đổi. Thử tiếp 50, 75, 0, 100 (CCR1 500, 750, 0, 1000); 101 giữ CCR1 1000 và PwmError = DUTY; 75 lần nữa thì CCR1 750 và hết lỗi.
- Chưa chạy trên board.

## Ví dụ output thật

```text
arm-none-eabi-gcc (Fedora 15.2.0-5.fc45) 15.2.0
GNU Make 4.4.1
Python 3.15.3
Open On-Chip Debugger 0.12.0+dev-snapshot (2026-07-22-00:00)
GNU gdb (Fedora Linux) 18.1-1.fc45
st-info
st-flash
```

```text
   text	   data	    bss	    dec	    hex	filename
   2100	      8	     20	   2128	    850	output/gnu/Og/firmware.elf
inspect OK
2108 byte
```

`make matrix` (dòng size của -O0 và -Os):

```text
   3272	      8	     20	   3300	    ce4	output/gnu/O0/firmware.elf
   1808	      8	     20	   1836	    72c	output/gnu/Os/firmware.elf
```

```text
Line 241 of "src/main.c" starts at address 0x80002aa <main+330> and ends at 0x80002b0 <main+336>.
NewDutyPercent = RequestedDutyPercent;
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** set variable là CCR1 đổi ngay. → **Thực tế:** set variable chỉ sửa RAM; CPU phải chạy để main ghi CCR1.
- **Hiểu sai:** Đọc lệnh ngay sau continue trong cùng một khối GDB. → **Thực tế:** CPU chưa dừng; phải Ctrl+C rồi mới đọc.
- **Hiểu sai:** PASS readback chứng minh có sóng PWM. → **Thực tế:** chỉ chứng minh byte firmware đã ghi đúng.
- **Hiểu sai:** Tạo backup mới sau khi đã nạp PWM. → **Thực tế:** giữ bản backup gốc trước khi nạp.

## Tự kiểm tra

1. **Sau khi gửi 101%, vì sao RequestedDutyPercent khác ConfiguredDutyPercent?** Đáp án: yêu cầu bị từ chối; ConfiguredDutyPercent giữ 100 và CCR1 giữ 1000.
2. **Ở 0% và 100%, máy đo có báo 1 kHz không?** Đáp án: Không; PA0 giữ mức LOW hoặc HIGH liên tục, không có cạnh.
3. **Vì sao không dùng st-flash khi OpenOCD còn chạy?** Đáp án: OpenOCD đang giữ ST-Link; chỉ một công cụ dùng adapter mỗi lúc.

## Tóm tắt

- Build -Og, kiểm tra dòng 241 trước.
- Backup, nạp, đọc lại rồi mới debug.
- Đổi duty bằng RAM, đọc CCR1 sau khi CPU chạy.

## Đọc tiếp

Chương 05 – Kiểm chứng, chẩn đoán và khôi phục.

Dựa trên Bài 10 – Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6
