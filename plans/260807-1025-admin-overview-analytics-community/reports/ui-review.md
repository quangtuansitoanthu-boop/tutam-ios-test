# UI review — Admin overview, analytics, community

## Kết luận

Hướng đã duyệt phù hợp hệ thống hiện tại, sẵn sàng triển khai. Giữ Be Vietnam Pro, palette kem–nâu–vàng, `1240px` container, sidebar/drawer hiện có. Không thêm chart/icon package. Dashboard chỉ tóm tắt + deep link; dữ liệu chi tiết thuộc `/admin/analytics` và `/admin/community`.

## Hệ phân cấp chung

- Mỗi route: đúng một `h1`; panel bên trong dùng `h2`; eyebrow hiện có chỉ làm nhãn phụ.
- Header trang dùng cùng anatomy: eyebrow, `h1`, mô tả ngắn; bên phải là “Cập nhật …” + nút “Làm mới”. Không thêm hero trang trí.
- Một surface chia ô bằng divider tốt hơn nhiều card rời. Dùng `--card`, `--border2`, `--shadow`, radius `14px`; dùng `--gold-light` cho vùng nhấn nhẹ.
- Giữ page rhythm hiện tại: desktop `28px` gutter / `22px` gap; mobile `14px` / `16px`. Số dùng `font-variant-numeric: tabular-nums` và `Intl.*`.
- Sidebar nhóm `Tổng quan`: `Bảng điều khiển`, `Phân tích truy cập`, `Hoạt động cộng đồng`. Chỉ Admin thấy. Thêm icon inline SVG cùng stroke `1.8` vào `AdminNavIcon`; không kéo thư viện icon.
- `AdminShell` thêm title cho hai route. Trên `<=520px`, dành đủ chiều rộng để title không bị ellipsis vô nghĩa; có thể hiển thị “Phân tích” / “Cộng đồng” trong topbar, sidebar và `h1` vẫn giữ nhãn đầy đủ.

## Tái sử dụng component

| Primitive | Quyết định |
|---|---|
| `AdminShell`, `AdminSidebar`, `AdminNavIcon` | Giữ nguyên drawer, scrim, `inert`, focus trap, Escape, body lock; chỉ thêm route/title/icon. |
| Header/refresh hiện trong `AdminDashboard` | Tách thành header đọc-only dùng cho cả ba trang; refresh giữ dữ liệu cũ khi lỗi, có trạng thái live. |
| `TrafficSummary` | Tổng quát thành metric strip nhận danh sách 3–4 metric; không sao chép markup KPI theo route. |
| `TrafficChart` | Tổng quát thành inline-SVG time-series có `preview` và `full`; `preview` dùng dashboard, `full` dùng analytics. Không dependency mới. |
| `OnlineVisitorsTable` | Chuyển quyền sở hữu sang community; dashboard không render bảng đầy đủ. Giữ semantic table + mobile card reflow. |
| Surface/header/table CSS | Tách phần dùng chung khỏi `admin-dashboard.css` thành admin overview primitives; analytics/community chỉ thêm layout riêng. Tránh ba bộ selector card/table giống nhau. |

## `/admin` — dashboard gọn

Mục tiêu: trong 5–10 giây biết traffic, cộng đồng, nội dung, hệ thống có ổn không; sau đó đi tới trang chuyên sâu.

Desktop, grid 12 cột:

1. Header + refresh, full width.
2. Một metric strip full width: `Khách hôm nay`, `Đang online`, `Thành viên`, `Nội dung`. Mỗi ô gồm label, số, unit; không lặp “tháng/năm” chi tiết.
3. Analytics preview `7/12`: mini trend 14 ngày, một câu insight, link `Xem phân tích truy cập`. Không data table trong preview.
4. Rail `5/12`: community preview trên (online + thành viên + link), system preview dưới (3 trạng thái có text + icon/dot, link tới cài đặt nếu phù hợp).
5. Inventory full width: ba row `Sách & bài viết`, `Pháp thoại`, `Tu tập`; mỗi row một số chính, tối đa hai số phụ, deep link. Bỏ cấu trúc ba card × ba dòng hiện tại.

Không giữ trên dashboard: full online table, full traffic table, source/top-page/device/region breakdown, practice ranking. Không tạo CTA ghi dữ liệu; đây vẫn là bề mặt read-only.

## `/admin/analytics` — một trang cuộn

Thứ tự cố định, bám plan:

1. Header + refresh + nhãn phạm vi thời gian rõ. Không trộn KPI khác phạm vi mà không ghi nhãn.
2. Metric strip 4 ô: khách duy nhất, lượt xem trang, phiên, trang/phiên theo contract thực.
3. Full time-series: tối đa hai series `Khách duy nhất` và `Lượt xem trang`; line solid/dashed + direct legend, không phân biệt chỉ bằng màu. Giữ text insight và `<details>` data table.
4. `Nguồn & nội dung`: desktop `5/12` source breakdown dạng horizontal bars/list, `7/12` top pages table. Chỉ label nguồn đã sanitize và path/title thân thiện; không raw referrer URL.
5. `Thiết bị & khu vực`: responsive grid các panel device, browser, OS, region. Dùng ranked list/horizontal bars, không donut/pie hoặc bản đồ. Region thiếu metadata có empty state riêng, không render `0%` giả.

Thêm nav anchor gọn ngay dưới header: `Tổng quan`, `Nguồn & nội dung`, `Thiết bị & khu vực`; link thật, wrap trên mobile, section có `scroll-margin-top` theo sticky topbar. Không dùng tabs vì tất cả nội dung phải tồn tại trên cùng trang.

## `/admin/community` — online + xếp hạng

Thứ tự:

1. Header + refresh; ghi rõ cửa sổ online `120 giây` và thời điểm cập nhật.
2. Metric strip 4 ô: tổng online, khách, thành viên Google, nội bộ Admin/CTV. Mỗi ô có text role; màu không là tín hiệu duy nhất.
3. Full online activity table. Cột đề xuất: `Tài khoản`, `Loại`, `Thiết bị`, `Đang xem`, `Hoạt động cuối`. Hiện tại header `Khu vực` đang chứa `currentPath`; phải đổi thành `Đang xem`, hoặc thêm cột khu vực riêng chỉ khi DTO có aggregate an toàn.
4. Practice ranking: heading + mô tả cách xếp hạng; period links `Tuần`, `Tháng`, `Năm` dùng query param (`?period=week|month|year`) để deep-link/back hoạt động đúng.
5. Desktop ranking table: `Hạng`, `Thành viên`, `Ngày tu tập`, `Streak`, `Lần ghi nhận`, `Tổng theo loại`. Không có cột “tổng điểm”. Totals-by-type luôn kèm đơn vị/loại; không cộng niệm Phật, lạy, thời gian thành một số.

Top 3 chỉ nhấn nền `--gold-light` + số hạng; tránh podium/competition animation. Mobile chuyển mỗi row ranking thành card-row: tên + hạng ở đầu, active days/streak là số chính, totals-by-type ở dòng phụ hoặc `<details>`. Guest không xuất hiện; không render practice note.

## Responsive

- Giữ shell breakpoint `900px`: desktop sidebar → mobile drawer. Không thay interaction đã kiểm chứng.
- Thêm `container-type: inline-size` cho page wrapper. Viewport `1024px` chỉ còn khoảng `776px` sau sidebar; viewport media query hiện tại chuyển layout quá muộn.
- Gợi ý container queries: `>=960px` dùng 12 cột; `640–959px` dùng 2 cột/6 cột; `<640px` một cột. Mọi grid dùng `minmax(0, 1fr)`.
- Chart dùng `viewBox`, giảm tick trên mobile, không tạo horizontal scroll. Table chi tiết có wrapper; online/ranking ưu tiên card-row mobile thay vì bảng quá rộng.
- Anchor nav analytics wrap thành 2 dòng, không horizontal swipe. Touch target link/button tối thiểu `44×44px`.
- Kiểm tra 320, 390, 768, 1024, 1440; đặc biệt 1024 có sidebar và landscape mobile.

## Accessibility và states

- Giữ skip link tới `#admin-content`, visible `:focus-visible`, semantic link cho navigation, button cho refresh.
- Khi route đổi, đưa focus tới `h1` hoặc `#admin-content`; không chỉ đổi text topbar.
- Refresh: container `aria-busy`, status `aria-live="polite"`; disabled chỉ trong lúc request. Lỗi giữ dữ liệu cũ + nút thử lại.
- Mỗi chart: một accessible name + text summary; SVG point không tạo hàng chục tab stop. Full chart luôn có bảng dữ liệu tương đương. Nếu tooltip được thêm, phải mở bằng focus/tap, không hover-only.
- Tables có caption, `scope="col"`, mobile `data-label`; empty/loading/error nằm trong đúng panel. Loading sau SSR navigation dùng skeleton đúng hình, không spinner toàn trang.
- Status dot luôn đi cùng text. Two-series chart thêm dash/label ngoài màu. Motion chỉ transform/opacity và tắt trong `prefers-reduced-motion`.
- Contrast: sidebar group label hiện `rgba(255,255,255,.44)` trên `--brown-dark` khoảng `3.88:1`, thấp cho text 10px; tăng tối thiểu gần `.54` hoặc token đạt `4.5:1`. Không dùng `--gold` làm chữ nhỏ trên card trắng (`~2.66:1`); tiếp tục dùng `--brown`/`--admin-accent-text`. `--muted` light cũng không phù hợp body text nhỏ trên nền kem.

## Checklist bàn giao UI

- Dashboard không còn full online/traffic tables; deep links rõ tới hai route mới.
- Light/dark: border, chart line/grid, status, focus ring đều còn phân biệt.
- Mobile drawer: đủ 3 overview links, active state đúng, Tab trap/Escape/focus restore không regression.
- Analytics anchor links và community period links phản ánh URL; browser back giữ trạng thái.
- Screenshot desktop/mobile cho cả ba route; thêm kiểm tra 1024px vì sidebar làm giảm content width.

## Unresolved questions

Không có blocker UI. Analytics time range phải lấy từ contract thực và ghi nhãn nhất quán; geography thiếu dữ liệu dùng empty state như plan.
