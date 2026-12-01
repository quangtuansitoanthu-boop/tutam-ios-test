---
title: Sửa trình soạn thảo bài viết WYSIWYG
date: 2026-08-28
summary: "Thay textarea ký hiệu bằng rich-text editor giữ selection, lưu an toàn và tương thích nội dung cũ."
---

# Sửa trình soạn thảo bài viết WYSIWYG

## What happened

Editor bài viết dùng textarea nên B/I/U chỉ chèn token, còn font và cỡ chữ chỉ đổi cách hiển thị toàn ô. Selection bị mất khi toolbar nhận focus và định dạng không giống trình soạn thảo văn bản.

## Decision

Dùng contenteditable WYSIWYG trong ArticleContentEditor, giữ hợp đồng content dạng chuỗi và chuyển nội dung cũ sang HTML trực quan khi mở. Mọi HTML lưu/preview đi qua sanitizer; style chỉ cho phép color, font-size, font-family đã biết và text-align.

## Verification

Svelte check và production build pass. Core suite pass 496 tests. Playwright pass 6/6 admin editor/CRUD và 17/17 reader/books. Không đổi API, schema, RBAC hoặc media contract.

## Next steps

Chưa commit, push hoặc deploy; chờ người dùng quyết định bước Git tiếp theo.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
