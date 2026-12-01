---
title: "Tu Tập article preview pixel parity"
description: "Đưa màn hình xem trước bài và mục lục SvelteKit về đúng hình học legacy tại 1914×863, không đổi luồng dữ liệu hay hành vi tu tập."
status: completed
priority: P1
branch: "worktree/sveltekit-full-rewrite"
tags: [frontend, sveltekit, visual-parity, accessibility]
blockedBy: []
blocks: [260731-2259-sveltekit-full-rewrite]
created: "2026-08-02"
createdBy: "ck:plan"
source: skill
---

# Pixel parity cho preview bài Tu Tập

## Kết quả

Khớp ảnh oracle `3828×1726` (`1914×863 @2x`) cho topbar, tiêu đề, thẻ bắt đầu và mục lục. `tutam-old/tu-tap.html` là oracle CSS/markup; giữ semantic Svelte tốt hơn legacy và toàn bộ data loading/race guards hiện tại.

## Chênh lệch đã kiểm toán

| Vùng | Rewrite cần khóa | Oracle legacy |
|---|---|---|
| Offset trang | `.tt-page` có `padding-top:74px`; nếu áp dụng ở preview, wrap trôi từ `y=58` xuống `y=132` | `#screenRead` tự dành đúng `58px` topbar |
| Cụm phải topbar | host auth ẩn `0×0` vẫn ăn thêm flex gap `12px`: theme/logo ở `x=1808/1856` | theme/logo ở `x=1820/1868`; logo cách phải `16px` |
| Khung nội dung | Giữ CSS port hiện có; không redesign | wrap `720px`, inner `680px`, padding `28px 20px 120px` |
| TOC | Semantic `<button>` được giữ; bỏ spacing không có trong oracle nếu làm dịch nội dung sau TOC | header `47.39px`, mỗi dòng `55px`, hint `37.59px` |

## Phạm vi file

- `src/routes/tu-tap/+page.svelte`: neutralize page padding chỉ khi `screen === 'preview'`; không sửa fetch/state.
- `src/lib/components/practice/reader/PracticePreview.svelte`: khóa legacy CSS contract, dark/reduced-motion/focus; không đổi callback.
- `src/lib/components/layout/SiteHeader.svelte` và `src/lib/styles/master-shell.css`: loại flex footprint của auth host nhưng vẫn mount overlay/session listener.
- `tests/e2e/tu-tap.spec.ts`: fixture API chỉ trong test, geometry, keyboard và screenshot validation.

## Phases

| Phase | Name | Status |
|---|---|---|
| 1 | [Đồng bộ preview và xác minh pixel parity](./phase-01-ng-b-preview-v-x-c-minh-pixel-parity.md) | Completed |

## Dependencies

- Chặn parity/cutover của `260731-2259-sveltekit-full-rewrite`.
- Không phụ thuộc chức năng vào plan reader khác. Không parallel-edit `+page.svelte`/`tu-tap.spec.ts` với parity Tu Tập khác.

## Acceptance tổng

- [x] Topbar `58px`; wrap `x597 y58 w720`; inner `680px`; start `y≈261 h≈162`; TOC cách start `10px`.
- [x] Empty auth host ra khỏi flex flow; cụm theme/logo không còn lệch trái `12px`.
- [x] Không thêm dữ liệu giả vào production; capture chờ API + `document.fonts.ready`.
- [x] Back, start confirmation, chapter loading/retry, theme, focus và responsive behavior giữ nguyên.
- [x] Request sequence, stale-response guards, cache-first TOC rồi Worker refresh giữ nguyên; focused tests pass.

## Câu hỏi chưa giải quyết

Không có.
