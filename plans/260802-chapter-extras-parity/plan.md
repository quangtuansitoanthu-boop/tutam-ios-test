---
title: "Parity phần cuối chương trong ReaderBoundary"
status: completed
scope: staging-only
date: 2026-08-02
---

# Kế hoạch parity phần cuối chương

## Mục tiêu

Khi mở một chương sách trong SvelteKit reader, ẩn `MostViewedArticles`, `CommentsPanel`, FAB và form bình luận đúng như legacy; khi quay về mục lục, các phần này xuất hiện lại. Không đổi API, state chương, điều hướng, bookmark, TTS hay auto-scroll.

## Hiện trạng đã xác minh

- `ReaderBoundary.svelte` đang mount `MostViewedArticles` và `CommentsPanel` ở cả trạng thái `chapterIndex !== null`, trái với legacy.
- `MostViewedArticles.svelte` đã có lọc cùng danh mục, fallback toàn bộ, loại bài hiện tại, xếp theo lượt xem/featured và tối đa 5 bài.
- `CommentsPanel.svelte` đã chứa inline thread, FAB, form, focus khi mở/đóng, Escape, drag, submit và lifecycle theo `articleId`.
- E2E hiện đã mở `Phẩm Một` nhưng chưa khóa việc ẩn related/comments/FAB trong trạng thái chương.
- `tutam-old/src/scripts/main-application.js:2840-2849` là nguồn chuẩn: ẩn related/comments/FAB và đóng form khi mở chương.

## Thay đổi tối thiểu

1. Bọc `MostViewedArticles` và `CommentsPanel` bằng `chapterIndex===null`; unmount component sẽ tự đóng form, hủy request và gỡ listener.
2. Mở rộng `tests/e2e/reader-admin-books.spec.ts`: trong chương xác nhận related/comments/FAB không tồn tại; quay về mục lục xác nhận cả ba xuất hiện lại.
3. Thêm component contract test cho conditional để tránh tái phát.
4. Chỉ sửa CSS cục bộ trong `MostViewedArticles.svelte` hoặc `CommentsPanel.svelte` nếu đo staging lệch legacy: related `32px` top + `24px` padding + border `2px`, header `12px`, item `68px`, rank `36px`; FAB `50×50`, right `16px`, bottom `80px` (`46×46` và safe-area trên mobile); form neo đáy reader, full width, border-top `2px`, mobile nằm trên bottom nav.
5. Không đổi thuật toán related, payload comment, z-index auth, drag bounds, responsive shell hay styles của PDF/reader thường ngoài các selector nêu trên.

## Kiểm thử và staging

- Chạy focused: `npx playwright test tests/e2e/reader-admin-books.spec.ts --config tests/e2e/playwright.config.ts --grep "multi-chapter|comments"`.
- Nếu có CSS change, chạy thêm `npx vitest run --config tests/unit/vitest.config.ts tests/component/reader/reader-phase5.test.ts` và `npm run check:sveltekit`.
- Trên staging, chụp cuối chương ở desktop và 375px; so sánh related, inline comments, FAB đóng/mở, form, safe-area và dark mode; kiểm tra keyboard/focus và reduced motion.

## Tiêu chí hoàn tất

- Trong chương không có related/comments/FAB/form; quay về mục lục chúng hoạt động như trước.
- Không có request/listener/form bình luận còn sót sau khi vào chương.
- Test focused xanh; không có thay đổi runtime nếu parity đã đạt, không deploy production.

## Rủi ro và rollback

- Rủi ro chính là dùng source legacy đã stale làm chuẩn hành vi; khóa contract “hiển thị cuối chương” bằng E2E và bằng ảnh staging đã duyệt.
- Rollback chỉ gồm assertion mới và các delta CSS selector-scoped; không rollback component mounting hiện đang hoạt động.

## Câu hỏi chưa giải quyết

Nguồn production/capture nào xác nhận việc hiển thị extras trong chương, do `tutam-old` hiện ghi rõ hành vi ngược lại?
