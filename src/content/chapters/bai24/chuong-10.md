---
status: ai-draft
---
# Chương 10 – Báo cáo, đánh giá thiết kế và hướng phát triển

> Bạn sẽ học: khi nào hệ thống được xem là hoàn thành, cách đánh giá chất lượng đồ án, những giới hạn cần thừa nhận, các tài liệu cần tra cứu · Cần biết trước: Chương 09 · Đầu vào → Công cụ → Đầu ra: thang điểm, spec → awk, wc → tổng điểm 100, kích thước các bảng đặc tả

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Một video LED đổi độ sáng chưa đủ chứng minh đồ án đáp ứng yêu cầu. Giá trị của đồ án là giải thích và chứng minh vì sao yêu cầu của ECU B được ECU A xử lý đúng, hoặc bị từ chối an toàn.

## Khái niệm cần nắm

- Báo cáo kể theo quan hệ nhân quả: bài toán, tiêu chí chấp nhận → phần cứng, giao thức → Config, API → bằng chứng → giới hạn. Bàn giao: source và Config thật hai ECU, ICD, bảng chuyển trạng thái, sơ đồ đấu dây theo module dùng, traceability, kết quả test có bằng chứng.

| Khía cạnh | Điểm tối đa | Điều cần chứng minh |
|---|---|---|
| Yêu cầu và truy vết | 15 | Phát biểu đo được, test đúng ngữ nghĩa |
| Thiết kế hệ thống và ICD | 15 | Trách nhiệm, pin, CAN ID/DLC, timing nhất quán |
| Kiến trúc phần mềm và API | 20 | Ranh giới hợp lý, Config có chủ sở hữu |
| Hai firmware và tích hợp | 25 | Bằng chứng trên hai ECU, không chỉ loopback |
| Debug, kiểm thử, phân tích lỗi | 20 | Phép thử đúng phạm vi, log, nguyên nhân |
| Báo cáo và bảo vệ thiết kế | 5 | Lựa chọn, giới hạn, cải tiến |

- Thang điểm chỉ để tham khảo, không phải kết quả chấm sẵn.
- Giới hạn: LED điện áp thấp không đại diện mạch công suất đèn ô tô; `AppliedDutyPercent` không đo độ sáng hay dòng tải; Epoch một byte có thể trùng qua reset; CAN chưa có xác thực mật mã; chưa có an toàn chức năng hay security đầy đủ.
- Muốn xác nhận LED vật lý cần đo dòng hoặc ánh sáng; muốn chống frame giả cần cơ chế xác thực; thêm ECU thứ ba phải xét lại bus load, ID, timeout.
- Tra cứu: `spec/icd.csv`; `spec/requirements.csv`, `traceability.csv`, `tests.csv`; `spec/state_transitions.csv`, `control_decisions.csv`; `config/`, `body_ecu/`, `cluster_ecu/`, `protocol/`. Tài liệu ngoài: ST RM0008 (Clock Tree, ADC, TIM, CAN, AFIO), datasheet SN65HVD230 (TI), tài liệu STM32F103 của ST, datasheet module CAN thật được chọn.

## Thực hành từng bước

### Bước 1 – Tổng thang điểm tham khảo

```bash
printf "Yeu cau va truy vet 15\nThiet ke he thong va ICD 15\nKien truc phan mem va API 20\nHai firmware va tich hop 25\nDebug kiem thu phan tich loi 20\nBao cao va bao ve 5\n" | awk "{ s += \$NF; print } END { print \"Tong\", s }"
```

**Kết quả mong đợi:** tổng 100.

### Bước 2 – Các bảng đặc tả cần bàn giao

```bash
cd ~/Github_Project/learning-stm32/Bai_24_Do_An_He_Thong_Hai_ECU/project
for f in spec/*.csv; do printf "%-28s %3d dong du lieu\n" $f $(( $(wc -l < $f) - 1 )); done
```

**Kết quả mong đợi:** 47 yêu cầu, 48 test, 47 truy vết, 19 chuyển trạng thái, 8 quyết định, 5 thông điệp.

## Ví dụ output thật

```text
Yeu cau va truy vet 15
Thiet ke he thong va ICD 15
Kien truc phan mem va API 20
Hai firmware va tich hop 25
Debug kiem thu phan tich loi 20
Bao cao va bao ve 5
Tong 100
```

```text
spec/control_decisions.csv     8 dong du lieu
spec/icd.csv                   5 dong du lieu
spec/requirements.csv         47 dong du lieu
spec/state_transitions.csv    19 dong du lieu
spec/tests.csv                48 dong du lieu
spec/traceability.csv         47 dong du lieu
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** LED đổi độ sáng theo nút là đồ án hoàn thành. → **Thực tế:** phải giải thích được tình huống bình thường, mất dữ liệu, reset và lỗi bằng bằng chứng.
- **Hiểu sai:** Thang 100 điểm là kết quả chấm sẵn. → **Thực tế:** chỉ là thang tham khảo để trao đổi.
- **Hiểu sai:** Các test trong đồ án chứng minh hệ thống an toàn trên ô tô thật. → **Thực tế:** không; mô hình LED, Epoch 8-bit, chưa có an toàn chức năng và security.
- **Hiểu sai:** Có ACK và STATUS là đủ chống frame giả. → **Thực tế:** CAN trong đồ án chưa có xác thực mật mã.

## Tự kiểm tra

1. **Khía cạnh nào có trọng số lớn nhất?** Đáp án: kết quả hai firmware và tích hợp, 25 điểm.
2. **Muốn xác nhận LED vật lý thật sự sáng cần thêm gì?** Đáp án: phần cứng đo dòng hoặc đo ánh sáng.
3. **Vì sao Epoch một byte là giới hạn cần công bố?** Đáp án: vì nó có thể trùng qua các lần reset, nhất là khi mất nguồn.
4. **Thêm ECU thứ ba cần xem lại gì?** Đáp án: bus load, ID, timeout và các quy tắc xác nhận.

## Tóm tắt

- Hoàn thành = có bằng chứng cho từng yêu cầu.
- Thừa nhận giới hạn của mô hình.
- Bàn giao đủ đặc tả, Config, kết quả test.

## Đọc tiếp

Hết khóa học. Ôn lại Bài 01: ST-Link, SWD và quan sát STM32F103 trước khi làm đồ án trên mạch thật.

Dựa trên Bài 24 – Thiết kế hệ thống điều khiển đèn hai ECU qua mạng CAN
