---
status: ai-draft
---
# Chương 13 – Tự đánh giá và bài tập

> Bạn sẽ học: tự kiểm tra lại toàn bộ bài bằng mười câu hỏi · Cần biết trước: Chương 01–12 · Đầu vào → Công cụ → Đầu ra: firmware.elf → awk, nm → bộ chia ADC, kích thước buffer

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Trả lời được các câu dưới đây nghĩa là bạn hiểu đường dữ liệu, clock, DMA và cách chứng minh một phép đo.

## Khái niệm cần nắm

- VREF+ là đầu thang của ADC; VDDA là nguồn analog của khối ADC; điện áp PA0 là tín hiệu cần đo.
- ADC 12-bit đặt trong DR 16-bit, căn phải.
- DR có địa chỉ cố định; mỗi mẫu cần một ô RAM mới.
- HOST_PASS là kết quả trên máy tính; SILICON_PASS cần bằng chứng trên chip thật.

## Thực hành từng bước

### Bước 1 – Kiểm tra hai câu có số

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
awk "BEGIN { printf \"/2 -> %d MHz, /6 -> %d MHz\\n\", 72 / 2, 72 / 6; printf \"HalfWord: 16 x 2 = %d byte; Word: 16 x 4 = %d byte\\n\", 16 * 2, 16 * 4 }"; arm-none-eabi-nm -S output/gnu/Og/firmware.elf | grep " AdcSamples$"
```

**Kết quả mong đợi:** /2 cho 36 MHz (vượt 14 MHz), /6 cho 12 MHz; buffer `AdcSamples` 0x20 = 32 byte, vừa đúng 16 halfword.

## Ví dụ output thật

```text
/2 -> 36 MHz, /6 -> 12 MHz
HalfWord: 16 x 2 = 32 byte; Word: 16 x 4 = 64 byte
20000044 00000020 B AdcSamples
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Ghi Word thay HalfWord không ảnh hưởng gì. → **Thực tế:** mỗi mẫu chiếm 4 byte, 16 mẫu cần 64 byte, vượt mảng 32 byte.
- **Hiểu sai:** Build qua là đủ gọi SILICON_PASS. → **Thực tế:** build chỉ là bằng chứng trên máy tính.
- **Hiểu sai:** Polling luôn tốt hơn DMA vì đơn giản. → **Thực tế:** polling giữ CPU bận chờ EOC.

## Tự kiểm tra

1. **Giải thích sự khác nhau giữa `VREF+`, `VDDA` và điện áp chân PA0 trong phép đo ADC.** Đáp án: VREF+ là điện áp tham chiếu ứng với mã đầu thang; VDDA là nguồn analog cấp cho ADC; điện áp PA0 là đại lượng cần đo, được so với VREF+.
2. **Vì sao ADC 12-bit dùng 16-bit HalfWord để truyền DMA? Ghi Word thay HalfWord sẽ thay đổi điều gì?** Đáp án: kết quả 12 bit vừa một halfword và khớp mảng uint16_t; dùng Word thì mỗi mẫu chiếm 4 byte, 16 mẫu ghi 64 byte, vượt mảng 32 byte.
3. **Vì sao `DMA_PeripheralInc = Disable` nhưng `DMA_MemoryInc = Enable`?** Đáp án: DR luôn ở một địa chỉ; còn mỗi mẫu phải ghi vào ô RAM kế tiếp.
4. **Với PCLK2 = 72 MHz, tại sao chia 2 là sai? Chia 6 cho ra bao nhiêu?** Đáp án: chia 2 cho 36 MHz, vượt giới hạn 14 MHz; chia 6 cho 12 MHz.
5. **Nếu `CNDTR` giảm đến 0 trong circular, vị trí ghi RAM kế tiếp là đâu?** Đáp án: đầu mảng AdcSamples, vì CNDTR được nạp lại 16.
6. **Khi GDB halt CPU, vì sao `AdcSamples` có thể thay đổi nhưng `DmaHalfCount` không tăng tương ứng?** Đáp án: DMA chạy độc lập với CPU, còn bộ đếm tăng trong ISR cần CPU chạy.
7. **Tại sao `volatile` không tạo ra một snapshot nhiều phần tử nhất quán?** Đáp án: volatile chỉ buộc mỗi truy cập được thực hiện; DMA vẫn có thể ghi xen giữa các lần đọc.
8. **Viết checklist chứng minh một phép đo điện áp thật (nguồn, VREF+, GND, ADC code, DMM, sai số).** Đáp án: nguồn kiểm soát được và chung GND; đo VIN bằng DMM; đo VREF+; lấy mã trung bình từ snapshot không lỗi; quy đổi theo VREF+ đo; ghi chênh lệch so với DMM.
9. **Giải thích ưu/nhược điểm DMA circular và polling ADC theo chi phí CPU, độ trễ và độ phức tạp.** Đáp án: DMA circular gần như không tốn CPU cho việc chép và lấy mẫu liên tục, nhưng phức tạp hơn (ring, ghi đè, snapshot); polling đơn giản nhưng CPU bận chờ EOC cho mỗi mẫu.
10. **Chỉ ra những điều kiện cần có trước khi được gọi là `SILICON_PASS`, khác `HOST_PASS`.** Đáp án: HOST_PASS chỉ là kết quả trên máy (build, phân tích ELF); SILICON_PASS cần chạy trên chip: nạp và readback khớp, GDB thấy ADC và DMA chạy không lỗi, snapshot FROZEN, và phép đo điện áp có nguồn và DMM xác nhận.

## Tóm tắt

- VREF+ quyết định quy đổi.
- HalfWord khớp buffer 16 bit.
- Chip thật mới là SILICON_PASS.

## Đọc tiếp

Chương 14 – Nguồn đối chiếu.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
