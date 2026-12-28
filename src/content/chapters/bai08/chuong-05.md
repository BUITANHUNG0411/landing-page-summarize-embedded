---
status: ai-draft
---
# Chương 05 – SYSCLK mux và SW/SWS

> Bạn sẽ học: SW là yêu cầu, SWS là trạng thái thật, và vì sao so sai mã thì vòng chờ sai · Cần biết trước: Chương 04 · Đầu vào → Công cụ → Đầu ra: stm32f10x_rcc.h, stm32f10x.h → grep, shell → SW PLL 0x02, SWS PLL 0x08

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Ghi "chọn PLL" chưa có nghĩa phần cứng đã chuyển. Phải đọc lại trạng thái. Đọc sai vị trí bit thì vòng chờ không bao giờ đúng.

## Khái niệm cần nắm

- **Clock mux** chọn một nguồn đưa ra SYSCLK.
- `SW[1:0]` trong RCC_CFGR: yêu cầu của phần mềm.
- `SWS[3:2]`: phần cứng báo nguồn đang dùng thật.
- Mã: 00 = HSI, 01 = HSE, 10 = PLL. SW = 11 không được phép.
- Chỉ chuyển khi nguồn đích sẵn sàng. Xác nhận SWS rồi mới tắt nguồn cũ.
- `RCC_SYSCLKConfig(RCC_SYSCLKSource_PLLCLK)` nhận mã 0x02.
- `RCC_GetSYSCLKSource()` trả SWS **chưa dịch**: PLL là 0x08 (`RCC_CFGR_SWS_PLL`). So nó với 0x02 là sai.

## Thực hành từng bước

### Bước 1 – So hai hằng số

```bash
cd ~/Github_Project/learning-stm32/Bai_08_RCC_Clock_Tree/project
grep -n "define RCC_SYSCLKSource_PLLCLK " platform/SPL/inc/stm32f10x_rcc.h; grep -n "define  RCC_CFGR_SWS_HSI \|define  RCC_CFGR_SWS_PLL " platform/CMSIS/DeviceSupport/stm32f10x.h
```

### Bước 2 – Dịch SWS về bit 0

```bash
echo "SW PLL = $(( 0x02 )), SWS PLL (chua dich) = $(( 0x08 )), SWS PLL dich ve bit 0 = $(( 0x08 >> 2 ))"
```

**Kết quả mong đợi:** 0x08 dịch phải 2 bit được 2, cùng mã 10 với SW.

## Ví dụ output thật

```text
290:#define RCC_SYSCLKSource_PLLCLK          ((uint32_t)0x00000002)
1717:#define  RCC_CFGR_SWS_HSI                    ((uint32_t)0x00000000)        /*!< HSI oscillator used as system clock */
1719:#define  RCC_CFGR_SWS_PLL                    ((uint32_t)0x00000008)        /*!< PLL used as system clock */
```

```text
SW PLL = 2, SWS PLL (chua dich) = 8, SWS PLL dich ve bit 0 = 2
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Ghi SW = 10 là CPU đã chạy PLL. → **Thực tế:** phải chờ SWS = 10.
- **Hiểu sai:** So `RCC_GetSYSCLKSource()` với `RCC_SYSCLKSource_PLLCLK`. → **Thực tế:** hàm trả 0x08, phải so với `RCC_CFGR_SWS_PLL`.
- **Hiểu sai:** Tắt nguồn cũ ngay sau khi ghi SW. → **Thực tế:** chỉ tắt sau khi SWS xác nhận nguồn mới.

## Tự kiểm tra

1. **SW và SWS nằm ở bit nào?** Đáp án: SW ở bit 1:0, SWS ở bit 3:2 của RCC_CFGR.
2. **RCC_GetSYSCLKSource trả gì khi đang chạy PLL?** Đáp án: 0x08, tức RCC_CFGR_SWS_PLL.
3. **Mã 01 của SWS nghĩa là gì?** Đáp án: HSE đang cấp SYSCLK.

## Tóm tắt

- SW là yêu cầu, SWS là sự thật.
- Đọc SWS đúng vị trí bit.
- Chờ SWS rồi mới tắt nguồn cũ.

## Đọc tiếp

Chương 06 – Clock Tree tổng thể.

Dựa trên Bài 08 – RCC và Clock Tree
