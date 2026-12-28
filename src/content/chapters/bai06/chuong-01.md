---
status: ai-draft
---
# Chương 01 – Chuẩn bị và thư mục làm việc

> Bạn sẽ học: mạch LED active-low ở PC13, cây thư mục project và cách kiểm công cụ · Cần biết trước: Bài 01–05 · Đầu vào → Công cụ → Đầu ra: project Bài 06 → ls, --version → đủ tệp và công cụ

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Bài này đi từ ghi thanh ghi bằng tay tới API C. Trước hết cần đúng thư mục, đủ tệp và đủ công cụ.

## Khái niệm cần nắm

- **LED active-low ở PC13**: LED nối từ nguồn qua điện trở xuống PC13. PC13 LOW thì LED sáng, HIGH thì tắt. Kiểm board của bạn vì có biến thể mạch.
- PC13–PC15 có giới hạn dòng riêng; bài chỉ dùng LED có sẵn.
- **Output 2 MHz** là tốc độ GPIO, không phải tín hiệu nhấp nháy 2 MHz. Nhịp nháy do `App_Delay` quyết định.
- Cây project: `src/` (main.c, System.c, Rcc.c, Gpio.c, Board_Config.c), `include/` (header và `Stm32f103_Registers.h`), `startup/startup_stm32f103.s`, `linker/stm32f103c8.ld`.
- Không cần Makefile. Mọi đường dẫn tính từ thư mục `project`.
- Trên Linux dùng `gdb-multiarch` thay `arm-none-eabi-gdb`.
- Firmware chỉ hỗ trợ GPIOA, B, C, output push-pull 2 MHz; không dùng HAL hay SPL.

## Thực hành từng bước

### Bước 1 – Vào project và kiểm tệp

```bash
cd ~/Github_Project/learning-stm32/Bai_06_GPIO_API/project
ls src/main.c include/Gpio.h startup/startup_stm32f103.s linker/stm32f103c8.ld
```

### Bước 2 – Kiểm công cụ

```bash
arm-none-eabi-gcc --version | head -1
gdb-multiarch --version | head -1
openocd --version
```

**Kết quả mong đợi:** mỗi lệnh in được phiên bản; `ls` tìm đủ bốn tệp.

## Cần mạch – tạm bỏ qua

Board Blue Pill, ST-Link, SWD như Bài 01; BOOT0 = 0, GND chung. `openocd --version` chỉ kiểm phần mềm, chưa kiểm kết nối board.

## Ví dụ output thật

```text
include/Gpio.h
linker/stm32f103c8.ld
src/main.c
startup/startup_stm32f103.s
```

```text
arm-none-eabi-gcc (Fedora 15.2.0-5.fc45) 15.2.0
GNU gdb (Fedora Linux) 18.1-1.fc45
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** PC13 HIGH thì LED sáng. → **Thực tế:** LED active-low: LOW mới sáng.
- **Hiểu sai:** Output 2 MHz làm LED nháy 2 MHz. → **Thực tế:** 2 MHz là tốc độ chuyển mức của GPIO.
- **Hiểu sai:** Cần Makefile để build. → **Thực tế:** bài build bằng từng lệnh gcc.
- **Hiểu sai:** Mọi Blue Pill nối LED giống nhau. → **Thực tế:** có biến thể; kiểm mạch thật.
- **Hiểu sai:** openocd --version là đã kết nối board. → **Thực tế:** chỉ là kiểm phần mềm.

## Tự kiểm tra

1. **PC13 ở mức nào thì LED sáng?** Đáp án: mức LOW.
2. **Output 2 MHz nghĩa là gì?** Đáp án: tốc độ GPIO, không phải tần số nháy.
3. **File nào chứa địa chỉ thanh ghi?** Đáp án: include/Stm32f103_Registers.h.
4. **Trên Linux dùng debugger nào?** Đáp án: gdb-multiarch.
5. **Bài này có dùng HAL hay SPL không?** Đáp án: Không.

## Tóm tắt

- LED PC13 active-low.
- Project gồm src, include, startup, linker.
- Build bằng lệnh tay.
- Kiểm đủ công cụ trước khi bắt đầu.

## Đọc tiếp

Chương 02: build project có sẵn.

Dựa trên Bài 06 – Từ thanh ghi GPIO đến API bằng C
