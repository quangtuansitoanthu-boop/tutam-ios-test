# Kế hoạch parity “Xem nhiều nhất”

## Trạng thái

- Mục tiêu: khôi phục icon mắt, số lượt xem và thứ tự phổ biến của SvelteKit theo đúng legacy production.
- Phạm vi: widget sidebar trên trang thư viện; không thay đổi schema, API công khai hay production runtime.
- Baseline: `https://quangtu.vn` tại viewport desktop 1440px và legacy `renderPopular()`.

## Bằng chứng parity

- Production xếp theo lượt xem giảm dần; nếu bằng nhau, bài `nổi bật` đứng trước; giới hạn 10 bài.
- Hai hạng đầu dùng trạng thái `.top` màu vàng.
- Badge nằm trong cùng hàng với thể loại: `👁 314`; không thêm chữ “lượt xem”.
- Badge chỉ hiện khi số lượt xem `> 0`, đúng legacy; bài chưa có lượt xem vẫn giữ layout thể loại ổn định.
- Kích thước production: `.pop-item` padding 8px, gap 11px; `.pop-list` gap 10px; hàng metadata gap 6px; badge font 10px, padding 1px 7px, radius 10px.

## File liên quan

- `src/routes/+page.server.ts`: tải `luot_xem` một lần, map `bai_viet_id → so_luot`, gắn vào article.
- `src/lib/components/library/article.ts`: duy trì contract `viewCount?: number`.
- `src/lib/components/library/LibrarySidebar.svelte`: sort, top state và markup `.pop-views`.
- `src/lib/styles/library.css`: tái tạo spacing, màu và badge của legacy; giữ focus/hover của button semantic.
- `src/scripts/main-application.js`, `src/styles/main.css`: nguồn tham chiếu, không sửa cho rewrite parity này.
- `tests/component/library/library-components.test.ts`: contract render/order.
- `tests/e2e/library.spec.ts`: hành vi thực tế với dữ liệu lượt xem.

## Các pha triển khai

1. Dữ liệu: bulk-fetch bảng lượt xem cùng SSR load; chuẩn hóa giá trị thiếu/không hợp lệ về 0; không tạo N+1 request.
2. Component: sort immutable theo `viewCount DESC`, rồi `featured DESC`; giới hạn 10; render badge sau nhãn thể loại khi count dương.
3. Visual: dùng class `pop-copy`, flex metadata và token hiện có; badge thường dùng `bg3/muted`, top 2 dùng `gold-muted/gold`.
4. Accessibility: giữ `<button type="button">`, full-row hit target, cursor pointer, hover và focus-visible; icon trang trí không làm nhiễu accessible name.
5. Validation: component → SSR loader → E2E desktop → responsive/build.

## Kiểm thử

- Component: article 138 lượt phải đứng trước article 38 lượt dù không `featured`; HTML chứa `.pop-views` và `👁 138`.
- Component: hai bài cùng lượt xem dùng `featured` làm tie-break; chỉ 10 bài đầu được render.
- Component: count 0/undefined không render badge rỗng hoặc `NaN`.
- Server: mock `baiviet` + `luot_xem`, xác nhận map đúng ID, fallback 0 khi endpoint view lỗi.
- E2E: seed lượt xem khác nhau, xác nhận thứ tự DOM, badge và click vẫn mở đúng reader.
- Quality gates: `npm run check:sveltekit`, focused Vitest, focused Playwright library suite, `npm run build:sveltekit`.

## Tiêu chí pixel/UX

- Tại 1440px, hàng phổ biến khớp production về padding/gap/font/badge; số không đẩy tiêu đề hay hạng lệch trục.
- Badge nằm ngay sau thể loại, không xuống hàng khi còn đủ chỗ; tiêu đề dài wrap tự nhiên, container `min-width: 0`.
- Hover chỉ đổi nền sang `--gold-light`, không gây layout shift; focus keyboard nhìn thấy rõ.
- Tại 1024px không overflow sidebar; tại `<=900px` hành vi collapse hiện hữu không bị thay đổi.
- Màu badge đạt đúng token light/dark hiện có và hai hạng đầu có phân cấp vàng như production.

## Rủi ro và rollback

- Dữ liệu view endpoint lỗi: giữ trang hoạt động với count 0; không chặn danh sách bài viết.
- Dữ liệu dạng chuỗi/âm: chuẩn hóa số hữu hạn không âm trước sort/render.
- Rollback: bỏ map `viewCount`, markup badge và CSS mới; không cần rollback D1.

## Câu hỏi chưa giải quyết

- Không có; semantics ẩn badge ở 0 đã được xác minh trực tiếp từ legacy production.
