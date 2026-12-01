# Kế hoạch rà soát & sửa lỗi toàn app Android/iOS — 24/11/2026

> **Phạm vi:** tutam-mobile (Web/Android/iOS, Capacitor 7). Không đụng `tutam-main`.
> **Trạng thái:** Chỉ mới **đề xuất**, chưa sửa code. Mọi hạng mục có thay đổi giao diện phải duyệt mockup trước khi code (AGENTS.md mục 3b).
> **Ngân sách dữ liệu:** Toàn bộ hạng mục dưới đây đều ở phía client/UI/test: **0 HTTP API mới, 0 D1, 0 SQL, 0 rows**.

## 1. Bằng chứng đã thu thập (chạy thật 24/11, 19:58–20:02)

| Bộ kiểm tra | Kết quả |
|---|---|
| `npm run check` | ✅ 0 lỗi, 0 cảnh báo |
| `test:unit` | ❌ **8 fail** / 3330 pass (2 file) |
| `test:copying-editor` (component) | ❌ **14 fail** / 343 pass (5 file, sau khi đã sửa Chép kinh) |
| `test:parity`, `pwa`, `auth`, `api`, `server`, `jobs`, `deployment`, `worker` | ✅ Đều pass |
| `build:mobile` (static + cap sync Android/iOS) | ✅ Pass, SHA-256 khớp |
| Cấu hình Capacitor sinh ra (`ios/.../capacitor.config.json`, `android/.../capacitor.config.json`) | ✅ `iosClientId` đã được điền, khớp `capacitor.config.ts` |
| iOS `Info.plist` | ✅ Có `UIBackgroundModes`, `ITSAppUsesNonExemptEncryption`; có `PrivacyInfo.xcprivacy` |

> [!NOTE]
> Working tree đang có **23 file `src/` chưa commit** (NotificationBell, PracticeCatalog, ReaderToolbar, MindfulCommunity, ca-nhan…) từ các phiên trước. Phần lớn test fail bên dưới nằm đúng ở các file này. Ba agent rà soát song song bị lỗi quota (429) nên phần native được kiểm theo cách khoanh vùng, không quét toàn bộ.

> [!WARNING]
> Chưa chạy được trên máy thật/simulator iOS (Windows không có Xcode/CocoaPods). Các mục native đánh dấu “cần thiết bị” chưa được xác minh runtime.

## 2. Danh sách lỗi & đề xuất (theo ưu tiên)

### 🔴 P0 — Lỗi thật trong app (ảnh hưởng người dùng)

| # | Vấn đề | Vị trí | Nguyên nhân gốc | Đề xuất sửa |
|---|---|---|---|---|
| 1 | **Thông báo “Lưu ý nội dung” không bao giờ tự ẩn** sau 10 giây ở Kinh sách/PDF/Pháp thoại; đồng hồ đếm về 0 nhưng hộp vẫn nằm đó, che nội dung trên màn nhỏ | [ContentExperienceNotice.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/shared/ContentExperienceNotice.svelte#L31) | `{#if notice}` không kiểm `remainingSeconds > 0`. 11 test (`pdf-book-format`, `audio-download-session`) fail đúng hành vi “ẩn sau 10 s” | Đổi thành `{#if notice && remainingSeconds > 0}`; viết test RED trước. Không đổi nội dung/i18n |
| 2 | **Deep link khởi động bị phát lại** sau khi WebView tải lại tài liệu (mở lại đúng tool cũ khi người dùng đã sang trang khác), và URL khởi động cũ có thể thắng ý định mới | [native-app-links.ts](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/browser/native-app-links.ts#L36-L55) | Đánh dấu “đã dùng” theo **giá trị URL** (`v2`), trong khi contract test yêu cầu cờ phiên `'1'` và đánh dấu luôn cả getter muộn bị thay thế. 2 test `native-app-links.test.ts` fail | Khôi phục contract: ghi cờ consumed khi đã xử lý (cả khi bị warm event thay thế), giữ quy tắc warm event luôn thắng. Cần test cold/warm trên Android + iOS thật |
| 3 | **Đánh dấu đã đọc thông báo** không phản ánh lên mục cộng đồng trong chuông | [NotificationBell.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/notifications/NotificationBell.svelte#L695) | Sửa đổi chưa commit đổi cấu trúc `.mindful-item`; test dòng 122 không còn tìm thấy phần tử | Đối chiếu diff, giữ class/trạng thái `unread`; nếu đổi chủ đích thì cập nhật test |
| 4 | **Bộ lọc “Thời gian bài chia sẻ”** (Cộng đồng) mất `role="combobox"`/`aria-label` → trình đọc màn hình (TalkBack/VoiceOver) không đọc được | [MindfulCommunity.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/practice/community/MindfulCommunity.svelte) | Diff chưa commit thay control cũ | Khôi phục `aria-label="Thời gian bài chia sẻ"` trên picker mới (dùng `NativeSelectPicker` sẵn có) |

### 🟠 P1 — Hồi quy giao diện / hợp đồng chưa thống nhất

| # | Vấn đề | Vị trí | Đề xuất |
|---|---|---|---|
| 5 | Thanh công cụ đọc sách đổi kích thước/bo góc (36px, `radius-control`, bỏ nút `✕`) → 6 test `reader-phase5` fail | [ReaderToolbar.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/reader/ReaderToolbar.svelte) | **Cần anh/chị quyết:** giữ bản mới (cập nhật test) hay quay về bản production. Lưu ý trên desktop nút còn 36px < 44px; mobile/native đã ép `--touch-target-size` |
| 6 | Bộ đếm Lễ Phật hiển thị `1 / 21 lạy` thay vì `1 lạy` khi lạy tự do | `le-phat-routine.browser.spec.ts:98` | Xác định: chế độ lạy độc lập không có mục tiêu thì không hiện `/ N` |
| 7 | Màu nền giấy trong toolbar hardcode `#fff`, `#f4ecd8`, `#15120d`… | [ReaderToolbar.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/reader/ReaderToolbar.svelte) | Chuyển sang token `--reading-paper-*` như mục `purple` đã làm |
| 8 | Cỡ chữ đồng hồ `11px` hardcode, nhỏ khi tăng cỡ chữ hệ thống | [ContentExperienceNotice.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/components/shared/ContentExperienceNotice.svelte#L48) | Dùng `var(--font-size-meta)` |
| 9 | Nhãn media trong toolbar hardcode tiếng Việt/Anh (`'TẢI VIDEO'`, `'Đã tải đủ'`, `title` không i18n) | ReaderToolbar (khối `mediaInfo`) | Đưa vào `localeStore.t.readerToolbar` |

### 🟡 P2 — Native Android/iOS cần xác minh trên thiết bị

| # | Mục | Ghi chú |
|---|---|---|
| 10 | Bàn phím ảo che ô nhập (Chép kinh, Nhật ký, Đăng nhập) | Android đã `adjustResize` + edge-to-edge tự xử lý; iOS chưa thấy test. Kiểm ở 375px với Gboard/Laban/bàn phím iOS |
| 11 | Gõ tiếng Việt Chép kinh chữ mờ (đã sửa phiên trước) | Cần thử thật Telex/VNI, Gboard, iOS Vietnamese; đặc biệt Enter cuối dòng |
| 12 | Nhạc thiền/pháp thoại khi khóa màn hình | Android dùng Media3; iOS chỉ HTML audio + `UIBackgroundModes` — cần thử khóa máy 10 phút |
| 13 | Quyền thông báo & hộp thoại cập nhật Store xếp hàng, không đè nhau | Đã có logic; kiểm lần cài đầu trên cả 2 nền tảng |
| 14 | Deep link widget/thông báo (liên quan #2) | Kiểm cold start, warm start, xoay màn hình |

### 🟢 P3 — Dọn dẹp quy trình

- Commit/tách nhóm 23 file `src/` đang dở dang theo từng chủ đề trước khi phát hành, để dễ rollback.
- Sau khi xử lý P0–P1: chạy `npm test` (core gate) + `npm run build:mobile`; trước khi lên Store chạy `npm run test:release`.

## 3. Thứ tự thực hiện đề xuất

```mermaid
flowchart LR
  A["P0 #1 Notice tự ẩn"] --> B["P0 #2 Deep link"]
  B --> C["P0 #3-4 Chuông & a11y Cộng đồng"]
  C --> D{"Anh/chị chốt #5 Toolbar"}
  D --> E["P1 #6-9 token/i18n"]
  E --> F["npm test + build:mobile"]
  F --> G["P2 kiểm thiết bị thật"]
```

Mỗi bước theo TDD: viết/khôi phục test RED → sửa tối thiểu → chạy test đúng owner + `npm run check` → `build:mobile`.

## 4. Câu hỏi cần anh/chị quyết

1. **Toolbar đọc sách (#5):** giữ thiết kế mới hay quay về kích thước production cũ?
2. **Bộ đếm Lễ Phật (#6):** lạy tự do có nên hiện mục tiêu `/ 21` không?
3. Có đồng ý cho tôi làm ngay **P0 (#1–#4)** — không đổi giao diện, chỉ sửa hành vi/a11y — không?
