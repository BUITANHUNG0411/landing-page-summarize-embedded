---
status: ai-draft
---
# Chương 03 – Đọc toàn bộ source `main.c`

> Bạn sẽ học: main.c tính PSC từ clock thật, bật clock, cấu hình PA0, TIM2, PWM1 và đổi duty qua một biến RAM · Cần biết trước: Chương 02, Bài 07 · Đầu vào → Công cụ → Đầu ra: main.c, SPL → grep, nm → hàm SPL, mã chế độ, biến GDB đọc được

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mỗi API trong main.c kết thúc bằng một lệnh ghi `TIMx->…`. Biết API ghi gì thì đọc GDB mới hiểu.

## Khái niệm cần nắm

- Một project duy nhất; code ứng dụng nằm cả trong `main.c`. SPL, CMSIS, startup, linker giữ nguyên. `project/tools/` có script backup và nạp.
- **Nhóm 1 – clock**: `SystemCoreClockUpdate()`, `RCC_GetClocksFreq()` tính tần số từ RCC (không đo). Bit 10 của CFGR (`RCC_CFGR_PPRE1_2`) bằng 0 thì TIM2CLK = PCLK1, khác 0 thì 2 × PCLK1.
- Kiểm tra TIM2CLK chia hết cho 1 MHz; divider = 72, PSC = 71, ARR = 999. Sai thì `StopOnPwmError()` ghi mã lỗi và lặp mãi, chưa bật GPIO hay TIM2.
- **Nhóm 2**: bật IOPAEN (bit 2, APB2ENR) và TIM2EN (bit 0, APB1ENR). Bật clock bus khác với bật bộ đếm.
- PA0: `GPIO_Mode_AF_PP`, 2 MHz → nibble thấp GPIOA_CRL = 0xA (MODE0 = 10, CNF0 = 10). TIM2_CH1 → PA0 là ánh xạ mặc định, không cần AFIO remap.
- `TIM_TimeBaseInit()` ghi CR1, ARR, PSC rồi ghi EGR để nạp PSC ngay. `TIM_ClockDivision` (CKD) **không** phải PSC.
- **Nhóm 3**: `TIM_OC1Init()` với PWM1 (OC1M = 110), CC1E = 1, CC1P = 0, CCR1 = 500. CCMR1 byte thấp 0x60; bật preload thành 0x68.
- `TIM_OC1PreloadConfig`, `TIM_ARRPreloadConfig`, `TIM_GenerateEvent`, `TIM_ClearFlag`, rồi `TIM_Cmd(TIM2, ENABLE)`. Board mẫu: CR1 = 0x81, CCMR1 = 0x68, CCER = 0x01.
- Không bật ngắt TIM2; UIF chỉ là cờ.
- **Nhóm 4**: vòng lặp chép `RequestedDutyPercent` vào biến cục bộ. > 100 thì `PwmError = DUTY`, giữ CCR1 cũ. Hợp lệ và khác cũ thì `TIM_SetCompare1()` ghi CCR1. Gửi lại giá trị hợp lệ sẽ xóa lỗi.
- `volatile` buộc compiler truy cập biến thật; không đồng bộ với UEV.
- Khối `#ifdef PWM_PAD_PROBE` không được biên dịch trong bản mặc định.

## Thực hành từng bước

### Bước 1 – Tìm các hàm SPL được gọi

Chạy từ thư mục bài (cha của `project`).

```bash
cd ~/Github_Project/learning-stm32/Bai_10_Timer_PWM_Va_Input_Capture/project/..
grep -nE '^void TIM_(TimeBaseInit|OC1Init|OC1PreloadConfig|ARRPreloadConfig|GenerateEvent|SetCompare1)\(' project/platform/SPL/src/stm32f10x_tim.c
```

### Bước 2 – Xem mã của các tham số

```bash
cd ~/Github_Project/learning-stm32/Bai_10_Timer_PWM_Va_Input_Capture/project
grep -nE "define (TIM_OCMode_PWM1|TIM_OCPreload_Enable|TIM_OutputState_Enable|TIM_OCPolarity_High) " platform/SPL/inc/stm32f10x_tim.h; grep -nE "define (RCC_APB1Periph_TIM2|RCC_APB2Periph_GPIOA) " platform/SPL/inc/stm32f10x_rcc.h; grep -nE "define  RCC_CFGR_PPRE1_2 " platform/CMSIS/DeviceSupport/stm32f10x.h
```

**Kết quả mong đợi:** PWM1 = 0x60, preload = 0x08, output enable = 0x01, active-high = 0x00; TIM2 = bit 0, GPIOA = 0x04; PPRE1_2 = 0x400 (bit 10).

### Bước 3 – Build và xem các biến GDB sẽ đọc

```bash
make OPT=-Og all
arm-none-eabi-nm -n -S output/gnu/Og/firmware.elf | grep -E " [BD] [A-Z][a-z]" | grep -v SystemCoreClock
```

**Kết quả mong đợi:** hai biến duty khởi tạo nằm ở D (.data); các biến kết quả và PwmError ở B (.bss).

### Bước 4 – Tính nibble PA0 và PSC

```bash
c=0x4444444A; n=$(( c & 15 )); echo "PA0 nibble = $n: MODE0=$(( n & 3 )) CNF0=$(( n >> 2 ))"; echo "divider = $(( 72000000 / 1000000 )), PSC = $(( 72000000 / 1000000 - 1 ))"
```

## Ví dụ output thật

```text
225:void TIM_TimeBaseInit(TIM_TypeDef* TIMx, TIM_TimeBaseInitTypeDef* TIM_TimeBaseInitStruct)
278:void TIM_OC1Init(TIM_TypeDef* TIMx, TIM_OCInitTypeDef* TIM_OCInitStruct)
908:void TIM_GenerateEvent(TIM_TypeDef* TIMx, uint16_t TIM_EventSource)
1408:void TIM_ARRPreloadConfig(TIM_TypeDef* TIMx, FunctionalState NewState)
1508:void TIM_OC1PreloadConfig(TIM_TypeDef* TIMx, uint16_t TIM_OCPreload)
2291:void TIM_SetCompare1(TIM_TypeDef* TIMx, uint16_t Compare1)
```

```text
291:#define TIM_OCMode_PWM1                    ((uint16_t)0x0060)
380:#define TIM_OCPolarity_High                ((uint16_t)0x0000)
405:#define TIM_OutputState_Enable             ((uint16_t)0x0001)
873:#define TIM_OCPreload_Enable               ((uint16_t)0x0008)
497:#define RCC_APB2Periph_GPIOA             ((uint32_t)0x00000004)
527:#define RCC_APB1Periph_TIM2              ((uint32_t)0x00000001)
1742:#define  RCC_CFGR_PPRE1_2                    ((uint32_t)0x00000400)        /*!< Bit 2 */
```

```text
20000000 00000002 D ConfiguredDutyPercent
20000002 00000002 D RequestedDutyPercent
20000008 00000002 B TimerCompare
2000000a 00000002 B TimerAutoReload
2000000c 00000002 B TimerPrescaler
20000010 00000004 B CounterClockHz
20000014 00000004 B TimerClockHz
20000018 00000001 B PwmError
```

```text
PA0 nibble = 10: MODE0=2 CNF0=2
divider = 72, PSC = 71
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** TIM_TimeBaseStructInit cấu hình timer. → **Thực tế:** nó chỉ điền mặc định cho struct trong RAM; TIM_TimeBaseInit mới ghi thanh ghi.
- **Hiểu sai:** TIM_ClockDivision chia clock cho CNT. → **Thực tế:** CKD dùng cho bộ lọc số và dead-time, không phải PSC.
- **Hiểu sai:** GPIO_Speed_2MHz là tần số PWM. → **Thực tế:** là tốc độ mạch ngõ ra.
- **Hiểu sai:** Yêu cầu 101% sẽ bị cắt về 100%. → **Thực tế:** bị từ chối; CCR1 giữ giá trị cũ và PwmError = DUTY.

## Tự kiểm tra

1. **Nếu dùng PCLK1 36 MHz thay TIM2CLK, PSC thành bao nhiêu?** Đáp án: PSC = 35, PWM ra 2 kHz.
2. **Sau khi bật preload, CCMR1 byte thấp đổi từ 0x60 thành gì?** Đáp án: thành 0x68 (thêm OC1PE bit 3).
3. **Hàm nào thật sự đặt CR1.CEN?** Đáp án: TIM_Cmd(TIM2, ENABLE).
4. **Gửi 101% rồi gửi lại 75% thì PwmError ra sao?** Đáp án: về NONE; CCR1 được ghi 750 nếu khác giá trị cũ.

## Tóm tắt

- Tính PSC từ clock thật.
- Bật clock, cấu hình PA0, base, kênh, preload, rồi CEN.
- Đổi duty qua RAM; 101% bị từ chối.

## Đọc tiếp

Chương 04 – Thực hành trên STM32 thật: Terminal A/B và GDB.

Dựa trên Bài 10 – Tạo và điều chỉnh PWM bằng TIM2 trên STM32F103C8T6
