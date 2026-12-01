# Kế Hoạch Nâng Cấp Hiệu Năng & Tương Tác Native Như Rust / Kotlin (TuTam Mobile)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nâng cấp kiến trúc runtime, dữ liệu cục bộ, cử chỉ tương tác và tích hợp động cơ Rust/Wasm để TuTam Mobile đạt tốc độ phản hồi tức thì (<5ms), khởi động siêu tốc (<500ms), 120fps ProMotion mượt mà và cảm giác xúc giác/chạm vuốt chuẩn native như một ứng dụng viết hoàn toàn bằng Rust hoặc Kotlin (Android Jetpack Compose).

**Architecture:** 
- **Tầng Giao diện & Tương tác (UI/UX):** Zero-latency touch, spring micro-press physics, Native Micro-Haptics Bridge (Taptic Engine / Android Vibrator), cử chỉ Edge-Swipe Back & Android 14+ Predictive Back, View Transitions API mượt mà, và `content-visibility: auto` cho danh sách lớn.
- **Tầng Runtime & Khởi động (Engine):** Pre-warming Chromium/WebKit, tinh chỉnh WebSettings (Hardware acceleration, offscreen pre-raster, in-memory asset cache trong `shouldInterceptRequest`), loại bỏ 750ms artificial delay ở chuỗi Activity Android.
- **Tầng Dữ liệu Cục bộ (Offline-First Data):** Chuyển dịch toàn bộ lưu trữ từ `localStorage` (vốn đồng bộ, chặn main-thread) sang IndexedDB/OPFS bất đồng bộ, Persistent TanStack Query cache, chiến lược Stale-While-Revalidate (SWR) không giật layout.
- **Tầng Động cơ Tính toán Nặng (Rust Core / WebAssembly):** Crate Rust `tutam-core` biên dịch ra Wasm (chạy trong Web Worker) và Native C-FFI cho: (1) Tính toán lịch âm thiên văn chính xác cao, (2) Tìm kiếm toàn văn offline siêu tốc (<3ms trên 50,000 dòng kinh văn), (3) Động cơ DSP tổng hợp âm thanh chuông mõ vật lý không tốn CPU.

**Tech Stack:** Svelte 5 Runes, Capacitor 7, Rust (Wasm via `wasm-pack` & Native C-FFI), Web Workers, IndexedDB, Android Native (Java/Kotlin), iOS Native (Swift).

---

## Global Constraints

- **Bảo vệ `tutam-main`:** Tuyệt đối không can thiệp, sửa đổi hay gây ảnh hưởng trực tiếp/gián tiếp đến thư mục `tutam-main`.
- **Ngân sách Backend:** Tăng **0 request HTTP, 0 câu SQL D1, 0 rows đọc/ghi**. Mọi tối ưu hóa tập trung ở phía thiết bị (Client, Compositor, Native Bridge, Rust/Wasm).
- **Quy chuẩn Thiết kế:** Kế thừa hệ thống token tại `src/lib/styles/tokens.css`, `getdesign.md`, đảm bảo touch target >= 44x44px, safe area insets, không hardcode màu sắc/kích thước.
- **Đa nền tảng (Web, Android, iOS):** Mọi tính năng native đều phải có web fallback an toàn. Không làm gãy SSR Web hoặc bản đóng gói tĩnh Capacitor.
- **Hoạt động khi `quangtu.vn` hết hạn:** App đã cài phải mở và dùng ngay các chức năng offline cùng dữ liệu có sẵn trên máy. Khi có Internet, các luồng online phải chạy qua `workers.dev` mà người dùng không cần cài lại app. Đưa yêu cầu này vào tiêu chí nghiệm thu phát hành.

---

## Ưu tiên P0 · Hoạt động offline và dự phòng khi mất tên miền

- [ ] **Offline:** Trên Android/iOS, mở app từ trạng thái process đã dừng khi mất mạng hoặc DNS/TLS của `quangtu.vn` lỗi. Đọc nội dung đã đóng gói hoặc tải xuống, phát nội dung offline và ghi nhận công phu theo khả năng hiện có. Startup, đọc dữ liệu cục bộ và ghi outbox không chờ probe mạng. Giữ dữ liệu đã tải, tiến độ và hàng đợi đồng bộ của bản app đã cài.
- [ ] **Online khi mất tên miền:** Xác minh endpoint đã khai báo `https://quangtu-web.quangtu-ansitoanthu.workers.dev` phục vụ trực tiếp web, API và các tuyến nội dung cần thiết, không chuyển hướng về `quangtu.vn`. Worker truy cập D1/R2 qua bindings hiện có và giữ kiểm tra phiên, quyền và CSRF. App không mang token quản trị Cloudflare hoặc khóa R2. Web dùng URL dự phòng khi URL cũ không còn phân giải.
- [ ] **Rà phụ thuộc theo luồng:** Bắt đầu từ `native-backend-origin.ts`, `native-api.ts`, `native-auth.ts` và `english-pack.ts`. Kiểm tra app đã lưu origin cũ, cookie theo host, đăng nhập mới/đăng nhập lại, OAuth callback của từng nhà cung cấp, ảnh bìa, PDF, audio, gói tải offline, deep link và đồng bộ. Đăng ký và thử callback độc lập với tên miền chính trước khi chốt phát hành. Nếu cookie cũ thuộc host đã mất, thiết lập lại phiên qua origin dự phòng và tiếp tục dùng kho dữ liệu của đúng tài khoản.
- [ ] **Chi phí và tính nhất quán:** Mục tiêu tăng 0 HTTP trong luồng bình thường và offline, 0 SQL và 0 dòng D1 cho cùng nghiệp vụ. Khi mất tên miền, đo riêng số probe/retry, dùng chung lựa chọn origin giữa các request và tránh thử lặp vô hạn. Với ghi dữ liệu có kết quả chưa rõ, chỉ thử lại theo contract idempotency hiện có để tránh ghi trùng.
- [ ] **Nghiệm thu:** Chặn toàn bộ `quangtu.vn` và tên miền con trong môi trường thử, giả lập cả lỗi DNS/TLS và tình huống tên miền cũ trả trang đỗ. Thử riêng mất Internet hoàn toàn và có Internet qua Worker. Kiểm tra cold start, cập nhật từ bản cũ, nội dung đã tải và tải mới, đăng nhập, đổi tài khoản, đồng bộ và khôi phục kết nối trên Android/iOS, cùng truy cập web bằng URL dự phòng. Kiểm tra lại endpoint sau mỗi lần deploy. Thực hiện các kiểm tra có ghi dữ liệu trong môi trường được phép, theo quy tắc bảo vệ backend dùng chung.

Nguồn đối chiếu [định tuyến workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) và [bindings Cloudflare](https://developers.cloudflare.com/workers/wrangler/configuration/).

### Rà và cấu hình dashboard bằng Computer Use

Người dùng cho biết đã đăng nhập Cloudflare, Google Console và App Store Connect. Khi triển khai, có thể dùng skill Computer Use với phiên trình duyệt hiện có để rà và chỉnh cấu hình trong phạm vi được giao. Xác nhận đúng tài khoản, project và môi trường trước khi lưu. Ghi lại mục cấu hình, giá trị trước/sau và cách hoàn tác, tránh lưu thông tin bí mật vào nhật ký. Nếu thay đổi tác động đến backend dùng chung với `tutam-main`, nêu cụ thể tài nguyên và ảnh hưởng rồi xin xác nhận theo AGENTS.md.

- [ ] **Cloudflare Dashboard:** Kiểm tra Workers & Pages → Worker của Tu Tập → Domains & Routes. Đối chiếu tuyến `workers.dev` và bindings D1/R2 với cấu hình Wrangler của môi trường tương ứng. Nếu cần bật tuyến dự phòng, kiểm tra cấu hình deploy giữ được tuyến qua lần phát hành sau. Thử mở web, API và nội dung qua Worker khi chặn tên miền chính. [Tài liệu Cloudflare](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [ ] **Google Cloud Console → Google Auth Platform:** Xác định OAuth client mà web, Android và iOS thực sự dùng. Kiểm tra Authorized domains, JavaScript origins và redirect URI chính xác của client web khi luồng đó yêu cầu. Xác minh Google chấp nhận hostname dự phòng và yêu cầu xác minh domain trước khi chốt callback. Thử đăng nhập trên từng nền tảng với tên miền chính bị chặn. [Chính sách OAuth của Google](https://developers.google.com/identity/protocols/oauth2/policies) · [Cấu hình OAuth web](https://developers.google.com/identity/protocols/oauth2/web-server)
- [ ] **Apple Developer → Certificates, Identifiers & Profiles → Identifiers:** Dùng đúng Team, Primary App ID và Services ID để kiểm tra domain và Return URL cho Sign in with Apple trên web. Xác minh hostname dự phòng được chấp nhận, thử callback và kiểm tra người dùng quay lại đúng tài khoản cũ. Kiểm tra riêng luồng Apple native trên iOS. App Store Connect dùng để đối chiếu app phát hành và các URL phụ thuộc nếu có. [Cấu hình Sign in with Apple](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web)
- [ ] **Chốt khả năng đăng nhập dự phòng:** Nếu Google hoặc Apple không chấp nhận hostname `workers.dev` cho luồng cần dùng, ghi rõ luồng bị chặn và đưa phương án callback trên tên miền độc lập đã xác minh vào kế hoạch. Kiểm thử đăng nhập đầu cuối trước khi công nhận tính năng dự phòng đạt yêu cầu.

---

## Review Focus

1. **Touch Responsiveness & Haptics:** Phản hồi xúc giác phải đồng bộ chính xác với nhịp gõ mõ/thỉnh chuông, không có độ trễ trên cả iOS và Android; không gây đơ giao diện khi gõ liên tục.
2. **Back Navigation & Edge Swipes:** Cử chỉ vuốt cạnh quay lại (Edge-Swipe) không được xung đột với thao tác cuộn ngang của thẻ bài, slider tràng hạt hoặc trình đọc PDF.
3. **Data Migration Safety:** Khi chuyển đổi từ `localStorage` sang IndexedDB, dữ liệu bookmarks, lịch sử tu tập và outbox của người dùng hiện tại phải được migrate tự động 100%, không bị mất mát hay reset.
4. **Cold Start Stability:** Việc pre-warm WebView và loại bỏ artificial delay không được gây hiện tượng chớp trắng (white flash) hoặc render dở dang trước khi Svelte 5 sẵn sàng.
5. **Wasm Worker Graceful Degradation:** Nếu thiết bị cũ không hỗ trợ WebAssembly hoặc SharedArrayBuffer, hệ thống phải tự động fallback về JS engine hiện có một cách êm ái.

---

## Chi Tiết Các Giai Đoạn & Nhiệm Vụ Triển Khai

### Phase 1: Tương Tác Giao Diện Chuẩn Native (Touch, Gestures, Haptics & 120fps)

#### Task 1.1: Triệt tiêu độ trễ chạm & Tạo hiệu ứng nảy đàn hồi (Spring Micro-Press)
**Files:**
- Modify: `src/lib/styles/global.css`
- Modify: `src/lib/styles/tokens.css`
- Test: `tests/unit/browser/interaction-touch.test.ts`

- [ ] Thêm quy tắc toàn cục `touch-action: manipulation;` cho tất cả các thẻ tương tác (`button`, `a`, `[role="button"]`, `input`, `.tt-card`, v.v.) nhằm loại bỏ độ trễ 300ms double-tap zoom.
- [ ] Bổ sung các tokens easing vật lý đàn hồi trong `tokens.css`:
  ```css
  --spring-press: cubic-bezier(0.2, 0, 0, 1);
  --spring-release: cubic-bezier(0.34, 1.56, 0.64, 1);
  ```
- [ ] Áp dụng hiệu ứng co giãn nhẹ `transform: scale(0.965)` khi `:active` trên các nút bấm, thẻ kinh, thẻ pháp thoại với thời gian chuyển động 75ms.
- [ ] Chạy kiểm thử xác nhận class và token tương tác hoạt động đúng.

#### Task 1.2: Xây dựng Động cơ Micro-Haptics Native Đa Nền Tảng
**Files:**
- Create: `src/lib/browser/native-haptics.ts`
- Modify: `src/lib/utils/haptics.ts`
- Modify: `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java`
- Modify: `ios/App/App/TuTapBridgeViewController.swift`
- Modify: `src/lib/components/practice/LePhatScreen.svelte`
- Modify: `src/lib/components/practice/RosaryScreen.svelte`
- Modify: `src/lib/components/practice/MeditationScreen.svelte`
- Test: `tests/unit/browser/native-haptics.test.ts`

- [ ] Thiết kế 5 mức độ phản hồi xúc giác chuẩn hóa: `selection` (tick nhẹ), `light` (tap nút/thẻ), `medium` (gõ mõ, thỉnh chuông), `success` (hoàn thành thời kinh), `warning` (cảnh báo).
- [ ] Triển khai Native Bridge cho Haptics:
  - iOS: Sử dụng `UISelectionFeedbackGenerator`, `UIImpactFeedbackGenerator(style: .light/.medium)`, `UINotificationFeedbackGenerator`.
  - Android: Sử dụng `Vibrator.vibrate(VibrationEffect.createPredefined(EFFECT_CLICK))` hoặc `HapticFeedbackConstants`.
  - Web: Fallback về `navigator.vibrate([10])` khi chạy trên trình duyệt web di động.
- [ ] Tích hợp Micro-Haptics vào:
  - Lễ Phật: Xung nhẹ khi ghi nhận một lạy.
  - Tràng Hạt: Xung `tick` cơ học giòn giã khi ngón tay trượt qua từng hạt.
  - Thiền Định / Chuông Mõ: Rung xúc giác đồng bộ chính xác với khoảnh khắc chuông/mõ phát ra tiếng.

#### Task 1.3: Cử chỉ Vuốt Cạnh Quay Lại (Edge-Swipe Back) & Android 14+ Predictive Back
**Files:**
- Create: `src/lib/browser/edge-swipe-navigation.ts`
- Modify: `android/app/src/main/AndroidManifest.xml`
- Modify: `ios/App/App/TuTapBridgeViewController.swift`
- Modify: `src/routes/+layout.svelte`
- Test: `tests/unit/browser/edge-swipe-navigation.test.ts`

- [ ] Bật `android:enableOnBackInvokedCallback="true"` trong `AndroidManifest.xml` để hỗ trợ Predictive Back gesture trên Android 13+.
- [ ] Bật `webView.allowsBackForwardNavigationGestures = true` trong `TuTapBridgeViewController.swift` trên iOS.
- [ ] Viết bộ nhận diện cử chỉ `edge-swipe-navigation.ts`:
  - Lắng nghe sự kiện `touchstart` ở rìa màn hình (`clientX < 24px`).
  - Nếu người dùng kéo sang phải với vận tốc > 0.3px/ms hoặc khoảng cách > 72px:
    - Nếu có Modal/Sheet đang mở: Kích hoạt đóng modal/sheet.
    - Nếu đang ở Reader: Quay về thư viện/danh mục.
    - Nếu ở trang con: Gọi `history.back()`.
- [ ] Tích hợp View Transitions API (`onNavigate` trong SvelteKit) để chuyển trang mượt mà không chớp mắt (Fade/Slide 150ms).

#### Task 1.4: Tối ưu Tốc Độ 60/120fps ProMotion & Virtual Rendering
**Files:**
- Create: `src/lib/browser/virtual-list.ts`
- Modify: `src/lib/styles/interaction-performance.css`
- Modify: `src/routes/(app)/kinh-sach/+page.svelte`
- Modify: `src/routes/(app)/phap-thoai/+page.svelte`
- Test: `tests/unit/browser/virtual-list.test.ts`

- [ ] Áp dụng `content-visibility: auto; contain-intrinsic-size: auto 120px;` lên danh sách bài viết, thẻ kinh, thẻ album để WebView bỏ qua layout/paint cho các phần tử ngoài viewport.
- [ ] Đảm bảo 100% các hoạt ảnh trượt (Bottom Sheet, Mini Player, Tràng hạt) chỉ dùng `transform: translate3d(0, y, 0)` và `opacity`, bật GPU layer (`will-change: transform`).
- [ ] Cung cấp action Svelte `virtualList` siêu nhẹ cho các danh sách kinh kệ dài hàng nghìn câu, chỉ render các dòng trong tầm nhìn màn hình.

---

### Phase 2: Tối Ưu Khởi Động & Runtime (Startup & Engine Tuning)

#### Task 2.1: Triệt tiêu Độ Trễ Nhân Tạo trong Chuỗi Khởi Động Android
**Files:**
- Modify: `android/app/src/main/java/vn/quangtu/tutam/StartupActivity.java`
- Modify: `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java`
- Test: Kiểm tra log khởi động thực tế qua `adb logcat`

- [ ] Loại bỏ khoảng chờ 100ms cưỡng bức trong `StartupActivity.java`.
- [ ] Giảm ngưỡng giữ màn hình khởi động tối thiểu từ 650ms xuống mức tự nhiên (ngay khi Svelte 5 gửi tín hiệu `finishStartupScreen()`).
- [ ] Tối ưu hóa việc chuyển giao Activity để tránh repaint 2 lần đối với `StartupArtworkView`.

#### Task 2.2: Tinh chỉnh WebSettings, Hardware Acceleration & In-Memory Cache
**Files:**
- Modify: `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java`
- Modify: `ios/App/App/TuTapBridgeViewController.swift`

- [ ] Bật `settings.setOffscreenPreRaster(true)` trên Android để compositor rasterize trước trang nội dung, cuộn mượt tuyệt đối.
- [ ] Bật `webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)` trên Android.
- [ ] Xây dựng bộ nhớ đệm In-Memory LruCache (~5MB) trong `BridgeWebViewClient.shouldInterceptRequest`: Đọc sẵn byte của `index.html`, CSS tokens, core JS chunks vào RAM, tránh disk I/O qua `AssetManager.open()` trong giai đoạn khởi động găng.
- [ ] Khởi tạo sớm `WKProcessPool` tĩnh trên iOS `AppDelegate.swift` để WebView spawn tiến trình WebContent nhanh hơn 200ms.

---

### Phase 3: Kiến Trúc Dữ Liệu Cục Bộ Siêu Tốc (Offline-First Data & SWR)

#### Task 3.1: Chuyển Dịch từ `localStorage` sang Async IndexedDB Store
**Files:**
- Create: `src/lib/browser/idb-storage.ts`
- Modify: `src/lib/browser/storage.ts`
- Modify: `src/lib/browser/principal-storage.ts`
- Modify: `src/lib/browser/practice-session-outbox.ts`
- Test: `tests/unit/browser/idb-storage.test.ts`
- Test: `tests/unit/browser/storage-migration.test.ts`

- [ ] Viết module `idb-storage.ts` siêu nhẹ thuần IndexedDB (không phụ thuộc thư viện ngoài), hỗ trợ Promise async đọc/ghi không chặn Main Thread.
- [ ] Viết cơ chế Migration tự động: Khi app khởi động, đọc toàn bộ key từ `localStorage`, ghi sang IndexedDB và đánh dấu cờ hoàn tất; xóa dữ liệu cũ khỏi `localStorage` để giải phóng dung lượng 5MB.
- [ ] Chuyển đổi `bookmarks`, `practiceLogs`, `listenedHistory`, và `outbox` sang async IDB storage.

#### Task 3.2: Tích Hợp Persistent Cache cho TanStack Query & Cơ Chế SWR
**Files:**
- Create: `src/lib/browser/query-persister.ts`
- Modify: `src/lib/browser/server-state.ts`
- Modify: `src/routes/+layout.svelte`
- Test: `tests/unit/browser/query-persister.test.ts`

- [ ] Triển khai bộ lưu trữ persister IndexedDB cho TanStack Query.
- [ ] Khi mở app: Nạp tức thì snapshot từ local cache vào Svelte 5 `$state.raw` (<5ms), giao diện hiển thị ngay lập tức không spinner.
- [ ] Revalidate ngầm: Gửi delta update với Cloudflare Workers theo mốc thời gian `since` để cập nhật dữ liệu mới mà không gây giật layout (zero layout shift).

---

### Phase 4: Động Cơ Rust Core & WebAssembly (Wasm Engine)

#### Task 4.1: Xây dựng Crate Rust `tutam-core` & Module Thiên Văn Lịch Âm
**Files:**
- Create: `crates/tutam-core/Cargo.toml`
- Create: `crates/tutam-core/src/lib.rs`
- Create: `crates/tutam-core/src/astronomy.rs`
- Create: `src/lib/browser/workers/astronomy-worker.ts`
- Test: `tests/unit/browser/astronomy-wasm.test.ts`

- [ ] Thiết lập crate Rust `tutam-core` hỗ trợ compile đa mục tiêu: `wasm32-unknown-unknown` (cho Web/WebView) và `cdylib` (cho Android JNI `.so` và iOS `.a`).
- [ ] Chuyển đổi thuật toán thiên văn Jean Meeus / Hồ Ngọc Đức sang Rust thuần với tối ưu hóa tính toán ma trận và đa thức không cấp phát bộ nhớ động (zero heap allocation).
- [ ] Đóng gói Wasm module và tích hợp vào Web Worker để tính toán lịch âm, tiết khí, hoàng đạo cực nhanh (<0.5ms) mà không tốn tài nguyên main UI thread.

#### Task 4.2: Động Cơ Tìm Kiếm Toàn Văn Offline (Rust Wasm Full-Text Search)
**Files:**
- Create: `crates/tutam-core/src/search.rs`
- Create: `src/lib/browser/workers/search-worker.ts`
- Modify: `src/lib/domain/vietnamese-search.ts`
- Test: `tests/unit/browser/search-wasm.test.ts`

- [ ] Xây dựng bộ chỉ mục Inverted Index & Trigram Index bằng Rust, tích hợp bảng tra cứu loại bỏ dấu tiếng Việt cấp độ byte (UTF-8 binary lookup).
- [ ] Chạy tìm kiếm trong Web Worker chuyên dụng: Khi người dùng gõ phím, Worker thực hiện tìm kiếm trên 50,000 dòng kinh văn và trả về kết quả trong <3ms.
- [ ] Giữ nguyên API của `vietnamese-search.ts` làm fallback nếu trình duyệt không hỗ trợ Wasm.

#### Task 4.3: Động Cơ Tổng Hợp Âm Thanh Vật Lý Rust SIMD (Chuông, Mõ, Khánh)
**Files:**
- Create: `crates/tutam-core/src/dsp.rs`
- Create: `src/lib/browser/audio/wasm-audio-worklet.ts`
- Modify: `android/app/src/main/java/vn/quangtu/tutam/audio/PracticeSounds.java`
- Test: `tests/unit/browser/sound-dsp.test.ts`

- [ ] Viết module Rust `dsp.rs`: Mô hình hóa âm học vật lý (physical modeling) và cộng hưởng âm sắc (additive synthesis) cho chuông bát, khánh, chuông gia trì và tiếng mõ. Tận dụng tập lệnh vector SIMD (ARM Neon / Wasm SIMD).
- [ ] Web: Tích hợp qua Wasm AudioWorklet Processor, xử lý âm thanh thời gian thực với độ trễ < 5ms.
- [ ] Android: Biên dịch thư viện native C/Rust `.so`, gọi qua JNI từ `PracticeSounds.java` thay thế cho vòng lặp Java thô hiện tại, giảm 85% mức tiêu thụ CPU.

---

## Lộ Trình Triển Khai Khuyến Nghị (Milestones)

**Cập nhật triển khai 13/11/2026.** Đã sửa trong checkout mobile các tuyến dự phòng cho đăng nhập native, Google web, PDF, ảnh bìa, gói tiếng Anh và script chuẩn bị gói offline. Đăng nhập Facebook đã bỏ khỏi giao diện người dùng. Đã thay khoảng chờ cố định của splash Android bằng mốc vẽ và tín hiệu sẵn sàng, đồng thời tái sử dụng PCM cho chuông và khánh. Nghiệm thu thiết bị và thử đăng nhập Google qua Worker vẫn cần thực hiện.

Sau khi [bản xem trước tương tác](../../design-previews/native-performance-interactions.html) được duyệt, đã thêm phản hồi nhấn cho tràng hạt và thẻ Kinh sách, haptics native cho tràng hạt, vuốt cạnh iOS và tối ưu render thẻ Pháp thoại. Tìm kiếm Pháp thoại chuẩn hóa metadata một lần khi danh sách album đổi. [Bản xem trước đăng nhập lại](../../design-previews/native-session-recovery.html) chờ duyệt riêng. Các mục 2.2, 3 và 4 cần đo trên thiết bị trước khi chọn thay đổi. Duy trì contract lưu trữ đồng bộ của outbox cho đến khi thử nghiệm migration có kiểm tra gián đoạn và hoàn tác. Các chỉ tiêu độ trễ, FPS và CPU trong bản đề xuất cần so với baseline thực tế.

1. **Tuần 1 - Nền tảng Tương tác & Khởi động Tức thì (Phase 1 & Phase 2.1)**:
   - Triệt tiêu 300ms delay, thêm spring micro-press, tích hợp native micro-haptics cho chuông mõ/tràng hạt.
   - Thêm cử chỉ vuốt cạnh Back, bật Predictive Back trên Android.
   - Loại bỏ artificial delay 750ms trong `MainActivity`/`StartupActivity`.
2. **Tuần 2 - Dữ liệu Cục bộ Siêu Tốc & Tối ưu WebView (Phase 2.2 & Phase 3)**:
   - Di chuyển sang IndexedDB không chặn main-thread, migrate an toàn dữ liệu người dùng.
   - Bật persistent cache cho TanStack Query (SWR không layout shift).
   - Bật Hardware Layer, offscreen pre-raster và in-memory asset cache trong `MainActivity.java`.
3. **Tuần 3 - Động cơ Rust Wasm Siêu Tốc (Phase 4)**:
   - Khởi tạo crate `tutam-core`, đưa bộ tính toán lịch âm và tìm kiếm toàn văn sang Rust/Wasm chạy trong Worker.
   - Nghiên cứu tích hợp Rust SIMD DSP cho chuông mõ âm học.
