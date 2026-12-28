---
status: ai-draft
---
# Chương 11 – Tài liệu tham chiếu

> Bạn sẽ học: tài liệu nào để đối chiếu từng phần của bài · Cần biết trước: Chương 01–10 · Đầu vào → Công cụ → Đầu ra: project → grep → các mục errata được nhắc trong source

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Errata và reference manual là nơi kiểm khi source làm điều trông lạ, như giữ SCL bằng GPIO.

## Khái niệm cần nắm

- **ST RM0008 Rev 21, chương 26**: ngoại vi I2C, DR, thanh ghi dịch, cờ, tác dụng phụ khi đọc, ghi.
- **ST AN2824**: các luồng master polling; dùng cùng errata.
- **ST ES096**: mục 2.8.1, 2.8.2 cho chuỗi nhận; 2.8.4 cho START không tiến triển. Kiểm đúng part và revision.
- **NXP UM10204**: giao thức, vai trò ACK, NACK, đặc tính điện, chọn pull-up.

## Thực hành từng bước

### Bước 1 – Chỗ source nhắc ES096

```bash
cd ~/Github_Project/learning-stm32/Bai_15_I2C/project/I2C_Hardware
grep -n "ES096" Master/main.c Slave/main.c | sed "s#^\(.\{110\}\).*#\1…#"
```

## Ví dụ output thật

```text
Master/main.c:237:                     * ES096 2.8.1: giữ SCL trong chuỗi xóa ADDR/ACK/STOP. */
Master/main.c:297:                        /* ES096 2.8.2: STOP → đọc N-1 trước khi nhả SCL. */
Master/main.c:479:                    /* ES096 2.8.4: START không tiến triển, không tạo START→STOP rỗng.
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Workaround giữ SCL là thói quen viết code. → **Thực tế:** nó theo ES096 của STM32F103.
- **Hiểu sai:** Errata đúng cho mọi revision. → **Thực tế:** phải kiểm đúng part và revision.
- **Hiểu sai:** Hình trong bài là waveform đo. → **Thực tế:** chúng mô tả logic.

## Tự kiểm tra

1. **Chọn pull-up tra tài liệu nào?** Đáp án: NXP UM10204, phần đặc tính điện.
2. **Mục ES096 nào nói về chuỗi nhận?** Đáp án: mục 2.8.1 và 2.8.2.
3. **Cờ và tác dụng phụ của I2C tra ở đâu?** Đáp án: RM0008 Rev 21, chương 26.

## Tóm tắt

- RM0008 cho thanh ghi.
- ES096 cho errata.
- UM10204 cho giao thức và điện.

## Đọc tiếp

Bài 16: Flash nội bộ STM32F103: từ ô nhớ không mất dữ liệu đến một cấu hình được kiểm chứng.

Dựa trên Bài 15 – I²C hardware: hai STM32 ghi và đọc dữ liệu bằng SPL
