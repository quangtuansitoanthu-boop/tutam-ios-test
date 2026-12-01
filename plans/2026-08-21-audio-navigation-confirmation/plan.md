---
title: Xác nhận khi rời Pháp thoại đang phát
description: Bảo vệ điều hướng khi người dùng đang nghe Pháp thoại
status: completed
priority: P1
effort: small
branch: main
tags: [audio, navigation, accessibility]
created: 2026-08-21
---

# Xác nhận khi rời Pháp thoại đang phát

## Trạng thái

Hoàn thành — 100% tiêu chí nghiệm thu đạt.

## Phạm vi

- Chặn điều hướng khỏi `/phap-thoai` khi audio thực sự đang phát.
- Hiện modal xác nhận dùng được bằng chuột, cảm ứng và bàn phím.
- Hủy: giữ nguyên trang và tiếp tục phát.
- Xác nhận: lưu tiến độ qua luồng đóng player hiện có, dừng audio rồi chuyển tới đích.
- Bao phủ menu desktop/mobile và Back/Forward của trình duyệt.

## Ngoài phạm vi

- Không cảnh báo khi audio đang tạm dừng.
- Không cảnh báo khi chỉ đổi tab/cửa sổ trình duyệt mà URL không đổi.
- Không đổi API, database, schema hoặc định dạng lưu tiến độ audio.

## Touchpoints

- `src/lib/components/audio/AudioMiniPlayer.svelte`
- `src/lib/components/practice/dialog/PracticeConfirmDialog.svelte` được tái sử dụng và gia cố accessibility.
- Kiểm thử component/E2E audio liên quan.
- Tài liệu UX/kiến trúc nếu hành vi mới cần ghi nhận.

## Tiêu chí nghiệm thu

1. Đang phát + điều hướng khỏi Pháp thoại → modal xuất hiện và điều hướng bị hoãn.
2. “Tiếp tục nghe” → modal đóng, URL không đổi, audio vẫn phát.
3. “Chuyển chức năng” → modal đóng, player lưu/dừng theo luồng hiện có, điều hướng đúng đích.
4. Audio tạm dừng hoặc điều hướng bên trong Pháp thoại → không hiện modal.
5. Escape tương đương hủy; focus được quản lý và trả về phần tử kích hoạt khi có thể.
6. Svelte check, kiểm thử trọng tâm và production build đều đạt.

## Rollback

Gỡ navigation guard/modal và các kiểm thử mới; controller và hợp đồng lưu audio không thay đổi.

## Xác minh

- Svelte diagnostics: 0 lỗi, 0 cảnh báo.
- Unit/component: 19/19 đạt.
- E2E điều hướng chính, Back và Forward: 18/18 đạt trên 6 cấu hình.
- Same-route E2E: 6/6 đạt.
- Production build: đạt.
- Code review cuối: không còn finding actionable.
