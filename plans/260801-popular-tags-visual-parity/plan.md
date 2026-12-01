# Parity “Chủ đề phổ biến”

## Mục tiêu

Khôi phục đúng cách xếp hạng, kích thước và hành vi lọc tag của widget SvelteKit theo legacy production.

## Bằng chứng production

- Đếm số lần mỗi tag xuất hiện trong các bài đang hiển thị.
- Xếp theo tần suất giảm dần, giữ thứ tự gặp đầu tiên khi bằng nhau, tối đa 18 tag.
- Cloud dùng flex wrap, gap `6px`.
- Pill dùng font `12px`, padding `4px 10px`, border `1px`, radius `10px` và token màu hiện hữu.

## Thay đổi

- `LibrarySidebar.svelte`: thay unique-list bằng frequency ranking; giữ button semantic và callback lọc.
- `library.css`: scope kích thước lớn hơn cho `.tag-cloud .art-tag`, không ảnh hưởng tag nhỏ trong article card.
- Component test: thứ tự, dedupe và CSS contract.
- E2E: thứ tự, computed style và click lọc bài.
- `docs/design-guidelines.md`: ghi lại contract.

## Tiêu chí hoàn thành

- Computed style local khớp production cho font, line-height, padding, border, radius và màu.
- Tag phổ biến nhất đứng đầu; không lặp tag; tối đa 18.
- Click tag vẫn lọc đúng danh sách.
- Component test, Svelte check, build và library E2E đều pass.

## Rủi ro

- Local chỉ hiển thị tag có trong D1 local; không thêm dữ liệu giả để bắt chước catalog production.
- Rollback chỉ cần bỏ hàm ranking và CSS override; không đổi schema/API.
