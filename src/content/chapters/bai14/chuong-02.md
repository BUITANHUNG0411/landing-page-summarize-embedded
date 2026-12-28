---
status: ai-draft
---
# Chương 02 – CPOL và CPHA xác định cạnh nào?

> Bạn sẽ học: bốn mode SPI, cạnh leading và trailing, cạnh lấy mẫu · Cần biết trước: Chương 01 · Đầu vào → Công cụ → Đầu ra: cặp CPOL, CPHA → shell, grep → bảng bốn mode

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Hai đầu cùng tần số nhưng khác cạnh lấy mẫu vẫn nhận sai. Mode phải khớp.

## Khái niệm cần nắm

- **CPOL** chọn mức nghỉ của SCK. **Leading** là cạnh rời mức nghỉ; **trailing** là cạnh trở lại mức nghỉ. Leading không phải lúc nào cũng là cạnh lên.
- **CPHA = 0**: lấy mẫu ở leading; bit đầu phải có trước cạnh đó. **CPHA = 1**: dịch ở leading, lấy mẫu ở trailing.

| Mode | CPOL | CPHA | Idle | Cạnh lấy mẫu |
|---|---:|---:|---|---|
| 0 | 0 | 0 | LOW | Rising |
| 1 | 0 | 1 | LOW | Falling |
| 2 | 1 | 0 | HIGH | Falling |
| 3 | 1 | 1 | HIGH | Rising |

- Hai đầu phải thống nhất mode và bit order. Dữ liệu phải thỏa setup và hold quanh cạnh lấy mẫu theo datasheet slave.
- Khác UART (lấy mẫu theo baud sau START), SPI lấy mẫu theo cạnh clock trên dây.
- Trong SpiSoftware, CPHA = Mode & 1.

## Thực hành từng bước

### Bước 1 – Suy cạnh lấy mẫu từ CPOL và CPHA

```bash
for m in 0 1 2 3; do cpol=$(( m >> 1 )); cpha=$(( m & 1 )); if [ $cpol -eq 0 ]; then idle=LOW; else idle=HIGH; fi; if [ $(( cpol ^ cpha )) -eq 0 ]; then e=rising; else e=falling; fi; echo "mode $m: CPOL=$cpol CPHA=$cpha idle=$idle lay mau $e"; done
```

**Kết quả mong đợi:** khớp bảng bốn mode ở trên.

### Bước 2 – Mode trong SpiTypes.h

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
grep -nE "SPI_MODE_[0-3]" SpiSoftware/SpiTypes.h
```

## Ví dụ output thật

```text
mode 0: CPOL=0 CPHA=0 idle=LOW lay mau rising
mode 1: CPOL=0 CPHA=1 idle=LOW lay mau falling
mode 2: CPOL=1 CPHA=0 idle=HIGH lay mau falling
mode 3: CPOL=1 CPHA=1 idle=HIGH lay mau rising
```

```text
24:    SPI_MODE_0 = 0, /**< Nghỉ LOW; lấy mẫu cạnh lên. */
25:    SPI_MODE_1,     /**< Nghỉ LOW; lấy mẫu cạnh xuống. */
26:    SPI_MODE_2,     /**< Nghỉ HIGH; lấy mẫu cạnh xuống. */
27:    SPI_MODE_3      /**< Nghỉ HIGH; lấy mẫu cạnh lên. */
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Leading luôn là cạnh lên. → **Thực tế:** CPOL = 1 thì leading là cạnh xuống.
- **Hiểu sai:** Cùng tần số SCK là đủ. → **Thực tế:** còn phải cùng mode và bit order.
- **Hiểu sai:** CPHA = 1 lấy mẫu ở cạnh đầu. → **Thực tế:** CPHA = 1 lấy mẫu ở trailing.

## Tự kiểm tra

1. **Mode 2 nghỉ ở mức nào và lấy mẫu cạnh nào?** Đáp án: nghỉ HIGH, lấy mẫu cạnh xuống.
2. **CPHA = 0 nghĩa là gì?** Đáp án: lấy mẫu ở cạnh leading; bit đầu phải sẵn trước cạnh đó.
3. **Ngoài mode, điều gì quyết định nhận đúng quanh cạnh lấy mẫu?** Đáp án: setup time và hold time theo datasheet slave.

## Tóm tắt

- CPOL chọn mức nghỉ.
- CPHA chọn leading hay trailing.
- Hai đầu phải cùng mode.

## Đọc tiếp

Chương 03 – Vì sao trao đổi đúng byte vẫn chưa đủ để đọc một cảm biến?

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai
