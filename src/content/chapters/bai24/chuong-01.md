---
status: ai-draft
---
# Chương 01 – Từ một đèn LED đến hệ thống hai ECU

> Bạn sẽ học: vì sao chức năng đèn trở thành bài toán hệ thống khi chia cho hai ECU, ranh giới trách nhiệm ECU A và ECU B, vì sao chọn CAN và một lượt điều khiển từ nút tới PWM · Cần biết trước: Bài 20, Bài 23 · Đầu vào → Công cụ → Đầu ra: project starter kit → cut, head → bảng hướng thông điệp, ghi chú starter kit

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một vi điều khiển đọc nút, ADC và ghi PWM trong một vòng lặp là bài toán đơn giản. Khi giao diện và cơ cấu chấp hành nằm ở hai ECU, lệnh phải đi qua kênh truyền, phải được xác nhận, và đầu ra phải về giá trị xác định khi có sự cố.

## Khái niệm cần nắm

- Mô hình: hai STM32F103 nối CAN. **ECU A** (Body Controller) đọc LDR, tạo PWM cho LED. **ECU B** (Instrument Cluster) nhận nút, phát lệnh, hiển thị tình trạng ECU A phản hồi. Chỉ là mạch điện áp thấp, không nối xe thật.
- Sơ đồ điện là **thiết kế tham chiếu**; các số liệu mô phỏng và frame CAN trong course là **ví dụ thiết kế**, không phải nhật ký đo.
- ECU B biết người lái **đã yêu cầu** gì (*Requested*); ECU A biết duty **đã lập trình** (*Applied*). Hiện "Đèn đã bật" ngay khi nhấn ON là sai. `AppliedDutyPercent` không phải phép đo dòng LED.

| Chức năng | ECU A – Body Controller | ECU B – Instrument Cluster |
|---|---|---|
| Đọc LDR, đánh giá mẫu ADC | Chủ sở hữu | Không đọc trực tiếp |
| Quyết định, lập trình PWM | Chủ sở hữu | Không can thiệp timer ECU A |
| Hai nút, lệnh OFF/ON/AUTO | Nhận yêu cầu qua CAN | Chủ sở hữu |
| Giám sát ECU còn lại | Heartbeat, command của B | Heartbeat, status của A |
| Phản hồi | Phát BODY_STATUS, FAULT | Hiển thị requested/applied hoặc chưa xác nhận |
| Khi liên lạc mất hiệu lực | Đưa PWM về fallback | Giữ yêu cầu, đánh dấu xác nhận là cũ |

- ECU sở hữu actuator phải quyết định đầu ra khi mất đường truyền. Fallback của mô hình LED là **0%** – quy ước đồ án, không phải kết luận an toàn cho đèn xe thật.
- CAN: chung bus, nhận diện bằng ID, arbitration, phát hiện lỗi khung, ACK ở tầng liên kết. **ACK không chứng minh** ứng dụng đã xử lý, timer đã cập nhật hay LED đã sáng → có riêng COMMAND, STATUS, HEARTBEAT, FAULT.
- STM32F103 dùng **bxCAN** (Classical CAN). Ngoại vi dùng SPL; codec và thuật toán viết C độc lập SPL.
- Một lượt ON 80%: B lọc cạnh nhấn (debounce) → lệnh mới mang sequence mới → mã hóa payload → A giải mã, kiểm phiên → tính duty, ghi TIM3 → phát BODY_STATUS → B đối chiếu sequence, phiên, tuổi bản tin.

## Thực hành từng bước

### Bước 1 – Ghi chú đầu Makefile của starter kit

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
head -3 Makefile
```

**Kết quả mong đợi:** starter kit cố ý chưa build được.

### Bước 2 – Hướng của từng thông điệp trong ICD

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
cut -d, -f1,2,4 spec/icd.csv | column -t -s,
```

**Kết quả mong đợi:** FAULT, BODY_STATUS, BODY_HEARTBEAT đi A → B; COMMAND và CLUSTER_HEARTBEAT đi B → A.

## Ví dụ output thật

```text
# Bài 24: STARTER KIT cho học viên tự viết hai firmware độc lập.
# Các file .c còn TODO và main.c có #error chủ ý: KHÔNG phải lời giải.
# Chỉ chạy build sau khi học viên hoàn thiện module + main.
```

```text
Message            StdId  Direction
FAULT              0x080  A_to_B
BODY_STATUS        0x100  A_to_B
CLUSTER_COMMAND    0x110  B_to_A
BODY_HEARTBEAT     0x120  A_to_B
CLUSTER_HEARTBEAT  0x121  B_to_A
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** Hiển thị "Đèn đã bật" ngay khi người lái nhấn ON. → **Thực tế:** ECU B phải tách Requested và Applied do ECU A xác nhận.
- **Hiểu sai:** CAN ACK nghĩa là ECU A đã bật đèn. → **Thực tế:** ACK chỉ là xác nhận frame ở tầng CAN.
- **Hiểu sai:** ECU B nên quyết định xử lý lỗi của đèn. → **Thực tế:** khi mất mạng, quyết định của B không tới được A; ECU sở hữu actuator phải tự quyết.
- **Hiểu sai:** Fallback 0% là an toàn cho mọi đèn xe. → **Thực tế:** đó chỉ là quy ước của mô hình LED.

## Tự kiểm tra

1. **Ai sở hữu việc đọc LDR và lập trình PWM?** Đáp án: ECU A (Body Controller).
2. **AppliedDutyPercent có phải dòng LED đo được không?** Đáp án: Không; đó là duty ECU A xác nhận đã lập trình vào timer.
3. **Vì sao có thông điệp STATUS riêng thay vì tin vào ACK?** Đáp án: vì ACK không chứng minh logic nghiệp vụ đã xử lý hay PWM đã cập nhật.
4. **Duty fallback của mô hình là bao nhiêu?** Đáp án: FallbackDutyPercent = 0%.

## Tóm tắt

- Requested khác Applied.
- ECU sở hữu actuator quyết định fallback.
- ACK của CAN không phải xác nhận ứng dụng.

## Đọc tiếp

Chương 02 – Phân tích yêu cầu và những tình huống vận hành

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
