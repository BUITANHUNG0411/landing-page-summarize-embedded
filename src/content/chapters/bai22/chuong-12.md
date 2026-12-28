---
status: ai-draft
---
# Chương 12 – Từ lý thuyết quay về source: đọc từng phép tính bằng GDB

> Bạn sẽ học: build project, tìm các biến kết quả và biết giá trị cần thấy trong GDB · Cần biết trước: chương 04–07 · Đầu vào → Công cụ → Đầu ra: main.c, FlexRayClock → make, nm → ELF O0, Og, Os và địa chỉ biến

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Mọi con số đã tính ở các chương trước có một biến trong source. Bạn build firmware và biết cần đọc biến nào.

## Khái niệm cần nắm

- Phép tính lịch nằm ngay trong `main()`. Chỉ phần clock ppm nằm ở `FlexRayClock.c/.h`.

| Thứ tự | Phép tính | Biến mong đợi |
|---:|---|---|
| 1 | 4 × 50, cộng tổng cycle | TotalCycleTicks = 500 |
| 2 | Nhân 10.000 ns/MT | CycleDurationNs = 5000000 |
| 3 | Mốc phân đoạn | StaticEndTick = 200, DynamicEndTick = 400, SymbolEndTick = 420 |
| 4 | Slot ở tick đầu | StaticSlotAtTickZero = 1, DynamicMinislotAtTick200 = 1 |
| 5 | ID 5 trống, ID 6 dài 15 MT | DynamicFrameStartTick = 210, DynamicFrameEndExclusiveTick = 225, LastOccupiedMinislot = 3 |
| 6 | Frame lọt và không lọt | DynamicFrameFits = 1, LateFrameFits = 0 |
| 7 | Bước từ cycle 63, tick 499 | FinalCycleCount = 0, FinalTickInCycle = 0 |

| Kịch bản | Biến | C0 | C1 | C2 | C3 | C4 |
|---|---|---:|---:|---:|---:|---:|
| Không bù | UncorrectedOffsetNs | 0 | 500 | 1000 | 1500 | 2000 |
| Bù offset | OffsetAfterCorrectionNs | — | 0 | 0 | 0 | 0 |
| Bù rate sau C3 | RateScenarioOffsetNs | 0 | 500 | 1000 | 1500 | 1500 |

- Bù offset: `OffsetBeforeCorrectionNs[0..3]` đều +500, `OffsetAfterCorrectionNs[0..3]` đều 0.
- Bù rate: `AppliedRateCorrectionPpm = -100`; C4 vẫn +1.500 ns.
- **Ép kiểu trước phép nhân**: `CycleDurationNs = (uint64_t)TotalCycleTicks * MODEL_MACROTICK_NS;`. 2 × 4294967295 = 8589934590 vượt uint32_t; nhân trước rồi ép thì mất bit cao.

## Thực hành từng bước

### Bước 1 – Build

```bash
cd ~/Github_Project/learning-stm32/Bai_22_FlexRay_Ly_Thuyet/project
make OPT=-Og all
make matrix
```

**Kết quả mong đợi:** `output/O0`, `output/Og`, `output/Os` có firmware.elf. Ba mức tối ưu chỉ kiểm biên dịch.

### Bước 2 – Tìm các biến trong SRAM

```bash
arm-none-eabi-nm -n output/Og/firmware.elf | grep -E " [BDbd] " | grep -vE " _|^2000000[0-3] [bd] " | head -40
```

**Kết quả mong đợi:** các biến kết quả có địa chỉ 0x2000xxxx.

### Bước 3 – Thấy tràn số 32 bit

```bash
echo $(( 2 * 4294967295 )); echo $(( (2 * 4294967295) & 0xFFFFFFFF ))
```

Dòng hai giữ 32 bit thấp, giống kết quả khi nhân trong uint32_t.

## Cần mạch – tạm bỏ qua

- Terminal A: `openocd -f interface/stlink.cfg -f target/stm32f1x.cfg`.
- Terminal B: `gdb-multiarch output/Og/firmware.elf`, rồi `target extended-remote localhost:3333`, `monitor reset halt`, `load`, `monitor reset halt`, `tbreak main`, `continue`.
- `continue` lần nữa, đợi firmware đứng ở `while (1)`, nhấn Ctrl+C rồi `print` từng biến: `AllScenarioChecksPassed`, `ErrorStep`, `ClockResult`, các biến trong hai bảng trên.
- Kết quả mong đợi: `AllScenarioChecksPassed = 1`, `ErrorStep = SCENARIO_NO_ERROR`, các biến đúng bảng. Chưa chạy trên board.
- `load` ghi đè Flash. Chỉ nạp lên board được phép thay firmware.

## Ví dụ output thật

```text
arm-none-eabi-size output/Og/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   3596	      0	    204	   3800	    ed8	output/Og/firmware.elf
```

(trích cuối output `make OPT=-Og all`)

```text
   text	   data	    bss	    dec	    hex	filename
   4820	      0	    208	   5028	   13a4	output/O0/firmware.elf
   text	   data	    bss	    dec	    hex	filename
   3308	      0	    204	   3512	    db8	output/Os/firmware.elf
```

(`make matrix` chỉ in O0 và Os vì bản Og đã build ở lệnh trước)

```text
20000004 b AppliedRateCorrectionPpm
20000008 b RateScenarioOffsetNs
20000030 b OffsetAfterCorrectionNs
20000050 b OffsetBeforeCorrectionNs
20000070 b UncorrectedOffsetNs
20000098 b FinalTickInCycle
2000009c b FinalCycleCount
2000009d b LateFrameFits
2000009e b DynamicFrameFits
200000a0 b LastOccupiedMinislot
200000a4 b DynamicFrameEndExclusiveTick
200000a8 b DynamicFrameStartTick
200000ac b DynamicMinislotAtTick200
200000ae b StaticSlotAtTickZero
200000b0 b SymbolEndTick
200000b4 b DynamicEndTick
200000b8 b StaticEndTick
200000c0 b CycleDurationNs
200000c8 b TotalCycleTicks
```

```text
8589934590
4294967294
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Build ba mức là firmware chạy đúng trên board. → **Thực tế:** chỉ kiểm biên dịch.
- **Hiểu sai:** LastOccupiedMinislot = 3 là đã cấp ba slot. → **Thực tế:** chỉ là vùng thời gian bị chiếm.
- **Hiểu sai:** Sửa rate thì C4 về 0. → **Thực tế:** C4 vẫn +1.500 ns.
- **Hiểu sai:** Ép kiểu sau phép nhân cũng được. → **Thực tế:** bit cao đã mất trước khi ép.
- **Hiểu sai:** volatile là cơ chế đồng bộ. → **Thực tế:** chỉ giữ biến để GDB đọc ở -Og.

## Tự kiểm tra

1. **TotalCycleTicks phải bằng bao nhiêu?** Đáp án: bằng 500.
2. **LateFrameFits phải bằng bao nhiêu?** Đáp án: bằng 0; frame kết thúc ở 411.
3. **AppliedRateCorrectionPpm bằng bao nhiêu?** Đáp án: bằng −100.
4. **Vì sao ép (uint64_t) trước phép nhân?** Đáp án: để phép nhân chạy trong 64 bit, không mất bit cao.
5. **Biến nào cho biết mọi kịch bản đều đúng?** Đáp án: AllScenarioChecksPassed, phải bằng 1.

## Tóm tắt

- Lịch tính trong main, clock trong FlexRayClock.
- make matrix build O0, Og, Os.
- Biến kết quả nằm ở SRAM.
- Đọc bằng GDB cần board; ở đây là giá trị mong đợi.

## Đọc tiếp

Bài 23: FlexRay Software: từ một giá trị RPM đến codec, scheduler và TIM2 trên STM32F103.

Dựa trên Bài 22 – FlexRay: từ deadline của ECU đến một mạng dùng chung thời gian
