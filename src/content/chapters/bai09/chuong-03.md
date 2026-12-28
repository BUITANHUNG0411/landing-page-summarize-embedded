---
status: ai-draft
---
# Chương 03 – Project 01: EXTI và NVIC

> Bạn sẽ học: sáu bước trong main Project 01, cách SPL ghi RCC, EXTI, NVIC, ISR xóa W1C và snapshot biến đếm, build và chuẩn bị quan sát bằng GDB · Cần biết trước: Chương 02 · Đầu vào → Công cụ → Đầu ra: project01 → make, arm-none-eabi-size, gdb-multiarch → firmware 1456 byte, địa chỉ dòng 124, biến đếm

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Đây là chương trình đầu tiên đi trọn đường cạnh PA0 → ISR → main. Build và tra địa chỉ trên máy trước, rồi mới nạp board và tạo ngắt bằng GDB.

## Khái niệm cần nắm

| Bước trong source | Mục đích | Cần phân biệt |
|---|---|---|
| 1. Cấp clock | Mở gate GPIOA, GPIOC, AFIO trên APB2 | Không đổi tần số CPU |
| 2. Khởi tạo LED | Đặt PC13 cao rồi bật output | LED active-low |
| 3. Khởi tạo nút | PA0 input pull-up | Cạnh xuống khi nối GND |
| 4. Chọn tuyến EXTI | Chặn IRQ6, chọn PA0 cho EXTI0, cạnh xuống | AFIO chọn port; EXTI chọn cạnh, mask |
| 5. Bật NVIC | Group 2, xóa pending cũ, đặt ưu tiên, enable IRQ6 | Pending EXTI khác pending NVIC |
| 6. Xử lý snapshot | Đọc biến đếm một lần, cập nhật LED và mốc | ISR có thể chạy xen vào |

- Ba mask GPIOA, GPIOC, AFIO OR thành 0x15 trong APB2ENR. `GPIO_SetBits` ghi BSRR đưa ODR13 lên 1 trước khi đổi PC13 thành output.
- `EXTI_Line0` là mask 1, không phải số 0. `EXTI_Mode_Interrupt` là offset IMR 0; `EXTI_Trigger_Falling` là offset FTSR 0x0C.
- `EXTI_Init()` xóa IMR, EMR, RTSR, FTSR cũ của line rồi đặt mới. Main gọi `NVIC_DisableIRQ` trước khi cấu hình, xóa pending cũ rồi mới enable. Cạnh lúc xóa pending ban đầu có thể bị bỏ qua.
- `NVIC_PriorityGroupConfig()` đặt VECTKEY và PRIGROUP cùng lúc; `NVIC_Init()` tính ưu tiên từ PRIGROUP hiện tại → phải đặt group trước.
- ISR: `EXTI_GetITStatus()` kiểm PR và IMR; `EXTI_ClearITPendingBit()` ghi mask line vào PR; rồi `ExtiInterruptCount++`. Không delay trong ISR.
- `volatile` buộc truy cập, không tạo khóa. Chỉ ISR ghi `ExtiInterruptCount` nên main đọc word 32 bit căn chỉnh là nhất quán.
- Main đọc snapshot `CurrentCount`; số lẻ bật LED, số chẵn tắt LED; rồi `ExtiHandledCount = CurrentCount`. Phải dùng cùng một snapshot; gán từ `ExtiInterruptCount` có thể đánh dấu nhầm giá trị chưa xử lý.
- Bộ đếm ghi số lần ISR phục vụ, không phải hàng đợi cạnh; nút dội có thể sinh nhiều IRQ.
- Firmware ở `output/gnu/Og/`. ELF có thông tin debug; BIN là byte ghi Flash. Giữ ELF và BIN cùng lần build.

## Thực hành từng bước

### Bước 1 – Build Project 01 bản Og

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
make -C project01 clean >/dev/null; make -C project01 OPT=-Og all >/dev/null 2>&1; echo "exit $?"; arm-none-eabi-size project01/output/gnu/Og/firmware.elf; ls -l project01/output/gnu/Og/firmware.bin | awk "{ print \$5, \"byte BIN\" }"
```

**Kết quả mong đợi:** exit 0; BIN 1456 byte trên máy này.

### Bước 2 – Ma trận O0, Og, Os

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
make -C project01 clean >/dev/null; make -C project01 matrix 2>&1 | grep -E "^ +[0-9].*firmware.elf$"
```

### Bước 3 – Mask APB2 và ISR trong ELF

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
printf "AFIO|IOPA|IOPC = 0x%02X\n" $(( 1 | 1<<2 | 1<<4 )); arm-none-eabi-nm -n project01/output/gnu/Og/firmware.elf | grep -E "EXTI0_IRQHandler|main$|Exti"
```

**Kết quả mong đợi:** 0x15; EXTI0_IRQHandler ở 0x08000154.

### Bước 4 – Dòng breakpoint 124 của main

```bash
cd ~/Github_Project/learning-stm32/Bai_09_Ngat_EXTI_NVIC_Va_SysTick/project
cd project01 && gdb-multiarch -q -nx -batch -ex "info line src/main.c:124" -ex "list 124,125" output/gnu/Og/firmware.elf
```

### Bước 5 – Tính LED theo snapshot

```bash
for c in 1 2 3; do [ $(( c & 1 )) -eq 1 ] && l="bat (ODR13=0)" || l="tat (ODR13=1)"; echo "CurrentCount $c -> LED $l"; done
```

**Kết quả mong đợi:** lẻ bật, chẵn tắt.

## Cần mạch – tạm bỏ qua

- `st-info --probe`: board mẫu chip ID 0x0410, Flash 64 KiB, SRAM 20 KiB.
- Sao lưu Flash: `BACKUP_DIR=$(bash tools/flash_lab.sh backup)` (đọc 0x10000 byte hai lần, so sánh, lưu SHA-256); nạp `bash tools/flash_lab.sh flash "$BACKUP_DIR" project01`. Kết quả mong đợi: `PASS: flash readback`.
- OpenOCD: `openocd -f interface/stlink.cfg -c "transport select hla_swd" -f target/stm32f1x.cfg -c "adapter speed 100" -c "reset_config none" -c "bindto 127.0.0.1"`; GDB `target extended-remote localhost:3333`, `monitor reset halt`, `thbreak src/main.c:124`, `continue`.
- Kết quả mong đợi (course) tại dòng 124: GPIOA_CRL nibble PA0 = 8, ODR0 = 1; IMR0 = FTSR0 = 1, RTSR0 = 0; PRIGROUP = 5; byte 0xE000E406 = 0x80.
- Ghi `set {unsigned int}0x40010410 = 1` → PR0 = 1; `thbreak *EXTI0_IRQHandler` → VECTACTIVE = 22, IABR0 bit 6 = 1, LR = 0xFFFFFFF9, Counter chưa tăng.
- Về main: PR0 = 0, ExtiInterruptCount = 1; vòng sau ExtiHandledCount = 1, ODR13 = 0 (LED bật). Vector 0x08000058 = 0x08000155.
- Script `tools/exti_observe.gdb`: tắt IRQ6 (ICER0 = 0x40) rồi SWIER → PR0 và ISPR0 bit 6 set, Counter chưa tăng; mở IMR1 thấy PR & 3 từ 3 thành 2 sau khi ghi PR = 1; đổi pull nội thấy IDR0 1 → 0 → 1.
- Chưa chạy trên board.

## Ví dụ output thật

```text
exit 0
   text	   data	    bss	    dec	    hex	filename
   1456	      0	      8	   1464	    5b8	project01/output/gnu/Og/firmware.elf
1456 byte BIN
```

```text
   2264	      0	      8	   2272	    8e0	output/gnu/O0/firmware.elf
   1456	      0	      8	   1464	    5b8	output/gnu/Og/firmware.elf
   1288	      0	      8	   1296	    510	output/gnu/Os/firmware.elf
```

```text
AFIO|IOPA|IOPC = 0x15
08000154 T EXTI0_IRQHandler
08000174 T main
20000000 B ExtiHandledCount
20000004 B ExtiInterruptCount
```

```text
Line 124 of "src/main.c" starts at address 0x8000228 <main+180> and ends at 0x800022c <main+184>.
124	        CurrentCount = ExtiInterruptCount;
125	        if (CurrentCount != ExtiHandledCount)
```

```text
CurrentCount 1 -> LED bat (ODR13=0)
CurrentCount 2 -> LED tat (ODR13=1)
CurrentCount 3 -> LED bat (ODR13=0)
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** EXTI_Line0 bằng số 0. → **Thực tế:** là mask 1.
- **Hiểu sai:** Gọi NVIC_Init trước NVIC_PriorityGroupConfig vẫn ra cùng byte ưu tiên. → **Thực tế:** NVIC_Init tính theo PRIGROUP hiện tại.
- **Hiểu sai:** ExtiInterruptCount là số lần nhấn nút. → **Thực tế:** là số lần ISR phục vụ; có thể gộp hoặc dội.
- **Hiểu sai:** Gán `ExtiHandledCount = ExtiInterruptCount` cũng đúng. → **Thực tế:** có thể đánh dấu giá trị mới là đã xử lý dù LED chưa cập nhật theo nó.
- **Hiểu sai:** Mở ELF trong GDB là nạp lại chương trình. → **Thực tế:** chỉ cung cấp thông tin debug; nạp bằng công cụ flash.

## Tự kiểm tra

1. **Ba clock GPIOA, GPIOC, AFIO cho mask APB2 bao nhiêu?** Đáp án: 0x15.
2. **ISR làm ba việc gì theo thứ tự?** Đáp án: kiểm PR và IMR, xóa PR0 bằng W1C, rồi tăng ExtiInterruptCount.
3. **Counter tăng từ 0 lên 2 trước khi main đọc thì LED ra sao?** Đáp án: LED có thể giữ tắt vì 2 là số chẵn; không hiển thị từng lần đảo.
4. **Vì sao phải giữ ELF và BIN cùng lần build?** Đáp án: để địa chỉ, dòng C trong GDB khớp với byte đã nạp.

## Tóm tắt

- Sáu bước, mỗi bước một khối phần cứng.
- ISR ngắn, xóa nguồn rồi giao việc cho main.
- Snapshot dùng nhất quán cho cả so sánh và ghi mốc.

## Đọc tiếp

Chương 04 – SysTick và Project 02

Dựa trên Bài 09 – Ngắt ngoài EXTI, NVIC và SysTick
