---
title: Redesign editor chương theo trải nghiệm Word-like
date: 2026-08-28
summary: "Thay editor token thô bằng WYSIWYG an toàn, thống nhất toolbar gọn và giữ nguyên nội dung legacy khi chưa chỉnh sửa."
---

# Redesign editor chương theo trải nghiệm Word-like

## What happened

ChapterComposer dùng textarea nên tác giả nhìn thấy trực tiếp các token như `**...**` và `{align:center|...}`. Toolbar bài viết và toolbar chương cũng có nhịp, kích thước và cách nhóm lệnh khác nhau, khiến trải nghiệm không giống trình soạn thảo văn bản.

## Decision

Hiển thị nội dung chương mixed-format dưới dạng HTML đã sanitize trong `contenteditable`, nhưng giữ nguyên chuỗi nguồn cho đến input thật đầu tiên. Sau khi người dùng chỉnh sửa, editor lưu HTML đã sanitize; reader tiếp tục đọc được cả legacy markup lẫn HTML. Hai editor dùng chung ngôn ngữ toolbar một dòng 52px, control 44px và nền giấy ấm.

## Verification

`npm run test:core` pass 472 tests cùng Svelte check và production build. Hai luồng Playwright trọng yếu pass 2/2, gồm paste rich text an toàn và mở/đóng chương legacy rồi lưu mà payload vẫn byte-identical. `git diff --check` pass; review cuối không còn finding Critical hoặc Important.

## Next steps

Chưa commit, push hoặc deploy; chờ người dùng quyết định bước Git tiếp theo.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
