---
status: ai-draft
---
# Chương 14 – Nguồn đối chiếu

> Bạn sẽ học: tài liệu nào dùng để đối chiếu ADC, DMA, RCC, GPIO · Cần biết trước: Chương 13 · Đầu vào → Công cụ → Đầu ra: project → ls → các tệp SPL dùng trong bài

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Khi số liệu trên board khác mong đợi, cần biết tra ở đâu thay vì đoán.

## Khái niệm cần nắm

- **RM0008** của ST: các chương ADC, DMA, RCC, GPIO; địa chỉ và bit của thanh ghi.
- **AN2834** của ST: các yếu tố ảnh hưởng độ chính xác ADC.
- Thư viện CMSIS, SPL trong `project/platform/`: không sửa file của hãng để làm bài.
- Sơ đồ trong giáo trình là minh họa, không thay pinout vật lý hay phép đo.

## Thực hành từng bước

### Bước 1 – Xem các tệp SPL bài dùng

```bash
cd ~/Github_Project/learning-stm32/Bai_11_ADC_Va_DMA/project
ls platform; ls platform/SPL/src | grep -E "adc|dma|rcc|gpio"
```

## Ví dụ output thật

```text
CMSIS
linker.ld
SPL
stm32f10x_adc.c
stm32f10x_dma.c
stm32f10x_gpio.c
stm32f10x_rcc.c
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Sửa SPL cho nhanh khi gặp lỗi. → **Thực tế:** giữ nguyên file của hãng; sửa trong main.c.
- **Hiểu sai:** Sơ đồ trong bài thay được pinout board. → **Thực tế:** luôn đọc pinout thật của board.
- **Hiểu sai:** Độ phân giải 12-bit là độ chính xác. → **Thực tế:** AN2834 liệt kê nhiều nguồn sai số khác.

## Tự kiểm tra

1. **Tra địa chỉ và bit thanh ghi ADC ở đâu?** Đáp án: RM0008, chương ADC.
2. **Tài liệu nào bàn về độ chính xác ADC?** Đáp án: AN2834 của ST.
3. **Có nên sửa file trong platform/ không?** Đáp án: Không; đó là thư viện của hãng.

## Tóm tắt

- RM0008 cho thanh ghi.
- AN2834 cho độ chính xác.
- Không sửa thư viện hãng.

## Đọc tiếp

Bài 12: UART Software: từ điện áp GPIO đến hai STM32 giao tiếp bằng ngắt.

Dựa trên Bài 11 – Đọc ADC liên tục bằng DMA: từ PA0 đến SRAM
