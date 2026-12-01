---
title: Hoan thien tinh nhat quan cac tinh nang moi
date: 2026-09-05
summary: "Sửa lỗi editor, đồng bộ và PDF/modal; kiểm chứng 886 bài kiểm thử lõi và 237 bài kiểm thử trình duyệt."
---

# Hoan thien tinh nhat quan cac tinh nang moi

## Diễn biến và nguyên nhân

Đợt rà soát các tính năng mới được thực hiện trong worktree hiện tại, theo phạm vi phase 12 của kế hoạch nâng cấp web. Giữ nguyên thay đổi đang có của người dùng, các hợp đồng phiên đăng nhập/CSRF/RBAC và giới hạn triển khai.

Các lỗi tái hiện đã sửa: editor trì hoãn dữ liệu 120 ms làm mất nội dung khi lưu ngay; line-height không được khôi phục khi mở lại; trạng thái xóa bài nghe bị snapshot tương thích làm sống lại; danh mục PDF offline thiếu metadata và mất trạng thái chỉ đọc khi đổi trang; modal thoát focus; chữ thiếu tương phản; bảng PDF nằm trong vùng toolbar bị cắt hoặc bị nút bình luận che ở màn hình ngang. Dữ liệu editor nay được phát đồng bộ, các phép đọc đồng bộ dùng dữ liệu chuẩn, và PDF offline chỉ dùng bản tải đã kiểm tra theo đúng người dùng. Các panel dùng ranh giới hiển thị và focus thích hợp.

Kiểm tra xóa media từng báo 200 dù đã xóa. Điều tra bằng D1/R2 và request ID xác nhận đó là public cache hit, không phải lỗi tombstone. Request mới với Cache-Control: no-cache trả 404; giữ nguyên chính sách cache/retention và ghi rõ ranh giới này trong tài liệu.

## Kiểm chứng và quyết định

Lượt cuối: 886 kiểm thử lõi trong 125 tệp; typecheck không lỗi, còn 26 cảnh báo CSS editor có sẵn; build thành công. Toàn bộ trình duyệt chọn 248 trường hợp: 237 đạt, 11 bỏ qua có chủ đích theo ma trận cũ, không lỗi và không retry. Sáu kiểm tra trọng tâm đạt, bao gồm đồng bộ vị trí đọc qua hai phiên, orphan trích dẫn sau sửa nguồn, hủy tải PDF đã nhận một phần rồi tải lại/đọc offline, và phản hồi trung thực khi đọc giọng nói PDF không có text. Đã xem 52 ảnh tuyến trang và ảnh trọng tâm sau các sửa cuối. Rà soát độc lập chấp nhận phạm vi local với 9,6/10, không còn phát hiện cần xử lý.

Giữ lại log thất bại, nguyên nhân và bằng chứng sau sửa; không hạ điều kiện kiểm thử để tạo kết quả xanh. Máy chủ và tiến trình kiểm thử do phiên này sở hữu đã dừng, cổng 8787 trống. Tài liệu sở hữu đã đồng bộ với hành vi đã kiểm chứng.

## Giới hạn và việc tiếp theo

Đây là hoàn tất đợt sửa/kiểm chứng local có giới hạn, không phải chứng nhận toàn bộ ma trận thiết bị hay production. Phép đo PDF 50–80 MB trong phase 5 vẫn chưa thực hiện và phải giữ chưa hoàn tất; đây là việc kiểm chứng local/manual, không phải phụ thuộc Meta. Quyền và Graph API Meta live, người biên tập duyệt giáo lý, kiểm chứng thiết bị thật/giọng nói và các trình duyệt khác vẫn chưa được xác nhận. Không commit, push, deploy hoặc chạy migration production.

Bằng chứng: [Báo cáo hành trình](../260904-1259-web-feature-upgrade-facebook-import/reports/feature-journeys-260905.md), [rà soát độc lập](../260904-1259-web-feature-upgrade-facebook-import/reports/code-review-ui-remediation-260905.md), [kế hoạch](../260904-1259-web-feature-upgrade-facebook-import/plan.md).

AgentWiki publish skipped. Nhật ký chỉ lưu local; không đăng ra mạng xã hội.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
