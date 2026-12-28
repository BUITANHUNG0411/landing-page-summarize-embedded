# Hướng dẫn dùng (cho mình)

> Tệp song sinh: `GUIDE.md` là bản tiếng Anh của trang này. Sửa tệp nào thì sửa luôn tệp kia cho khớp.

## Lần đầu

1. Mở terminal ở thư mục này.
2. Gõ `opencode` (hoặc `claude`).
3. Gõ `/init`. Đọc kế hoạch agent đưa ra, đồng ý thì gõ "ok".
4. Xong thì chạy `npm run dev`, mở http://localhost:4321.

## Hằng ngày

| Muốn làm gì | Gõ |
|---|---|
| Agent tự làm việc tiếp theo trong kế hoạch | `/next` |
| Vừa học xong một phần, đã thả tệp `.md` vào `inbox/` | `/update-lesson` |
| Nhờ agent viết nháp mọi chương của một bài (hiện nhãn "Chưa kiểm duyệt") | `/generate-lesson` + số bài, ví dụ `/generate-lesson 03` |
| Thấy chỗ nào chưa đẹp, chưa ưng | `/fix-ui` + mô tả, ví dụ `/fix-ui phần lộ trình nhìn rối, thẻ sát nhau quá` |
| Có lỗi (trang trắng, lệnh báo đỏ…) | `/fix-bug` + dán lỗi hoặc mô tả |
| Rà lại cả site | `/check` |

Có thể gõ thêm nội dung sau `/next` để giao việc cụ thể, ví dụ `/next làm phần hero trước`.

## Mẹo

- Mỗi phiên một việc. Xong một mốc thì mở phiên mới rồi gõ `/next`; agent đọc `memory/` để biết đang ở đâu.
- Mô tả bằng cảm giác là đủ ("chưa sang", "rối", "chữ khó đọc"). Gửi kèm ảnh chụp màn hình càng tốt.
- Muốn quay lại bản trước: nói "quay lại bản trước", agent sẽ liệt kê các mốc cho mình chọn.
- Xem kế hoạch: `memory/PLAN.md`. Xem đang làm gì: `memory/ACTIVE.md`.
- Muốn đổi luật (ví dụ đổi màu chủ đạo): sửa trong `docs/`, hoặc bảo agent sửa, đừng chỉ nói miệng trong một phiên.
- Site hiện chỉ chạy trên máy. Đã có repo GitHub để sao lưu; agent chỉ push khi mình gõ rõ chữ "push" trong tin nhắn.
- Agent tự làm trong thư mục này, mình không phải duyệt từng lệnh. Nhưng nó vẫn dừng lại hỏi khi gặp: `rm`, `sudo`, `dnf`, `git push`, `git reset --hard`, `git clean`, và mọi thứ nằm ngoài thư mục này. `dd` và `mkfs` thì chặn thẳng. Lệnh `sudo` thì mình tự nhập mật khẩu — không bao giờ lưu mật khẩu ở đâu cả.

## Luật cứng về nội dung chương

Nội dung chương lấy nguyên văn từ tệp hướng dẫn của mình; không viết lại, tóm tắt, gộp hay đổi lệnh. Chỉ thẻ lật và quiz được tách ra, dùng đúng câu chữ trong tệp. Chính tả chỉ được sửa khi mình đồng ý. (Luật này nằm trong mục luật cứng của `AGENTS.md`.)

## Các tệp luật

- `AGENTS.md`: điểm bắt đầu (OpenCode đọc trực tiếp; Claude Code đọc qua `CLAUDE.md`).
- `docs/01-PRD.md`: site có những trang gì.
- `docs/02-DESIGN.md`: màu, chữ, phong cách.
- `docs/03-MOTION.md`: chuyển động.
- `docs/04-TECH.md`: công nghệ, thư mục.
- `docs/05-CONTENT.md`: cách nội dung bài được cập nhật.
- `docs/06-QA.md`: kiểm tra trước khi báo xong.
- `docs/07-GIT.md`: mốc an toàn và quay lại bản cũ.
- `docs/lesson-list.md`: 24 bài và nhóm của từng bài.
- `docs/workflows/`: các quy trình mà lệnh `/` gọi tới.
- `memory/`: kế hoạch, trạng thái, nhật ký quyết định.
