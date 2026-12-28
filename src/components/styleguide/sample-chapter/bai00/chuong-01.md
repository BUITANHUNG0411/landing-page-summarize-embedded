---
status: ai-draft
---
# Chương 01 – Tiêu đề chương mẫu

> Đây là tệp mẫu cho trang styleguide, không phải nội dung thật. Trang chương thật hiện nguyên văn tệp hướng dẫn.

## Khái niệm cần nắm

- **Host**: máy chạy công cụ build.
- **Target**: CPU đích, ở đây là Cortex-M3.

| Công cụ | Chức năng |
|---|---|
| arm-none-eabi-gcc | Điều phối build |
| arm-none-eabi-nm | Liệt kê symbol |

## Thực hành từng bước

### Bước 1 – Một lệnh mẫu

```bash
arm-none-eabi-gcc --version
```

`--version` in phiên bản, chưa build.

**Kết quả mong đợi:** lệnh in ra một dòng phiên bản.

**Tự kiểm tra:** một đoạn văn mở đầu bằng chữ đậm này thành khung nổi bật.

## Lỗi hiểu thường gặp

- **Hiểu sai:** câu mẫu người mới hay nghĩ. → **Thực tế:** câu mẫu điều thực sự đúng, có `code` ở giữa.

## Tự kiểm tra

1. **Câu hỏi mẫu?** Đáp án: câu trả lời mẫu, lấy nguyên văn từ tệp.
