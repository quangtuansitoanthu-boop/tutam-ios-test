# BÁO CÁO TỔNG RÀ SOÁT ĐIỂM NGHẼN VÀ LỖI TIỀM ẨN TRÊN ANDROID APP (TU TẬP)
> **Mã tài liệu**: `docs/android-audit-bottlenecks-and-bugs.md`  
> **Phiên bản ứng dụng**: 1.2.19 (versionCode: 22)  
> **Nền tảng**: Capacitor 7 + SvelteKit 2 (adapter-static SPA) + Android (API 24 - 36)  
> **Mục tiêu**: Bàn giao tài liệu kiểm toán chi tiết cho Codex tiến hành khắc phục chính xác, triệt để.

## Đối chiếu với source và tài liệu chính thức — Codex, 25–26/10/2026

Các mục I–IV bên dưới là nhận định và đề xuất ban đầu của Antigravity, **không phải tất cả đều là lỗi đã được chứng minh**. Dùng bảng đối chiếu này trước khi áp dụng các đề xuất cũ; đặc biệt không hạ SDK hoặc gỡ quyền báo thức theo suy đoán.

| Mục | Kết quả đối chiếu và xử lý |
|---|---|
| 1 | API 36 là Android 16 ổn định, không phải preview. Giữ compile/target 36; cập nhật AGP hiện có từ 8.7.2 lên 8.9.2, phù hợp mức tối thiểu 8.9.1 và wrapper Gradle 8.11.1. Không đổi Capacitor hay thư viện đăng nhập. |
| 2 | Báo cáo nhầm `SCHEDULE_EXACT_ALARM` với `USE_EXACT_ALARM`. Giữ quyền special-access hiện có, chỉ xin khi người dùng chọn và giữ fallback inexact; không tự làm lịch nhắc đã lưu kém chính xác. |
| 3 | Listener bấm thông báo đã có trong root layout. Bổ sung phần còn thiếu `appUrlOpen` và `getLaunchUrl`; dùng một owner `native-app-links.ts` cho cả URL và thông báo, kiểm tra đích nội bộ, giữ query/hash cũ, xử lý cold/warm và cleanup. |
| 4 | Người dùng đã chọn tiếp tục cả nhạc và đồng hồ khi khóa màn hình. Đã dùng lease trên player root/Media3 service hiện có cho nhạc bundled Android, với sleep timer native và đối chiếu clock theo thời gian còn lại; không tạo player/service thứ hai hoặc tính nhạc thiền thành pháp thoại. Pause/Resume và hủy chuẩn bị có xử lý lifecycle. Web/iOS giữ HTML fallback; đồng hồ thiền dùng wall time khi OS sleep. Bằng chứng thêm `backgroundActiveSeconds` tùy chọn, giữ ý nghĩa foreground/hidden cũ. Lời kết phát khi app hiện lại. Cần test khóa màn hình trên máy thật; test APK native đã compile nhưng emulator hiện không nhận install. |
| 5 | Chưa có crash trace hoặc phép đo chứng minh hai Activity gây crash. Source đã giữ artwork index qua recreation, dọn handler và dùng weak reference. Giữ kiến trúc/mốc chờ hiện có; không tự rút timeout hoặc refactor màn khởi động. Còn cần kiểm thử cold/warm/rotation trên thiết bị. |
| 6 | Xác nhận handler custom thiếu origin guard và luôn trả 200. Đã giới hạn theo host/scheme của bridge và chuyển request `Range` về `BridgeWebViewClient`/`WebViewLocalServer` của Capacitor 7, nơi có xử lý 206. Giữ MIME AAC và các asset đang dùng. |
| 7 | Plugin `@codetrix-studio/capacitor-google-auth` đang cài tự khai báo `play-services-auth:18.1.0`. Chưa có bằng chứng lỗi code 10 do phiên bản này; không tự nâng SDK đăng nhập ngoài contract plugin. |
| 8 | Xác nhận manifest đã merge trước sửa không có VIBRATE. Đã thêm normal permission, không có popup xin quyền mới. |
| 9 | Đã thêm `adjustResize` cho MainActivity. Cần kiểm tra IME thật, nhất là edge-to-edge; cấu hình này không chứng minh mọi form trên mọi máy đều hết bị che. |
| 10 | `CapacitorCookieManager.put()` gọi `setCookie()`, và `setCookie()` đã gọi `flush()`. Session được giữ trong cookie/memory, không lưu token vào localStorage như báo cáo mô tả. Không thêm bridge flush trùng. |
| 11 | Xác nhận ảnh cũ 512×512 có nền đục, 304.456 byte. Đổi các owner thông báo sang vector đơn sắc trong suốt `ic_notification_small.xml` 24dp, 496 byte. Giữ PNG cũ chưa xóa; không khẳng định giảm kích thước AAB bằng toàn bộ dung lượng PNG. |
| 12 | Thêm `backup_rules.xml` và `data_extraction_rules.xml`: loại cookie WebView cùng sidecar/Network khỏi backup/transfer; giữ Local Storage, IndexedDB, bản nháp/offline và `allowBackup`. Cloud backup Android 12+ chỉ bật khi có khả năng mã hóa. Không clear dữ liệu đang có. |

Nguồn chính thức: [Android 16 ổn định](https://developer.android.com/latest-updates), [mức AGP tối thiểu cho API 36](https://developer.android.com/build/releases/about-agp#api-level-support), [phân biệt hai quyền exact alarm](https://developer.android.com/develop/background-work/services/alarms), [quy tắc backup](https://developer.android.com/identity/data/autobackup). Đối chiếu implementation Capacitor/Google Auth trực tiếp từ phiên bản trong `node_modules`.

Kiểm tra đã chạy: baseline các test cấu hình và thiền nền thất bại đúng thiếu sót trước sửa; sau sửa các test focused đạt. Core cuối (gồm guard điều hướng và lỗi decoder native) đạt đầy đủ: check 0 lỗi/105 cảnh báo, build Cloudflare, 1.207 unit test đạt/1 skip có sẵn và các suite còn lại. E2E Việt/Anh mobile/desktop đạt 2/2, có đoạn hidden 10 phút, đủ 15 phút/ba chuông/toàn bộ lời kết. Service test bổ sung kiểm BG completion/replay/budget repository đạt. Native compile/unit/merged manifest và APK instrumentation với AGP 8.9.2 đạt. Resource runner đã ghi 3 assertion test đạt nhưng UTP thu kết quả lỗi; không coi Gradle connected task là pass. Test service BG thực chưa chạy được vì emulator không nhận install. Build static và sync Android/iOS đạt, SHA-256 1.277 tài nguyên mỗi nền tảng khớp. Windows không có CocoaPods/Xcode nên chưa xác minh build/runtime iOS. npm test và npm run build:mobile cuối đều exit 0; E2E chạy lại trên static cuối đạt 2/2.

Ngân sách dữ liệu: wrapper đăng ký listener/parse URL/cleanup không fetch, không refresh session hoặc invalidate Query, đã kiểm `fetch = 0` bằng mock. Điều hướng hợp lệ dùng nguyên owner route đích; số request/SQL của route không được coi là 0 chỉ vì wrapper không fetch. Ví dụ Tu Tập ưu tiên catalog bundled native (hit: 0 HTTP/D1 mới; bundle/cache miss: dùng GET catalog hiện có). Giữ SQL/schema, phân quyền API, outbox và storage keys; evidence JSON bổ sung field `backgroundActiveSeconds` tùy chọn, giữ nghĩa field cũ. Nhạc thiền không thêm HTTP polling hoặc ghi nhận pháp thoại giả; chuyển từ pháp thoại sang thiền vẫn lưu vị trí cũ bằng owner hiện có. Test completion + replay đo được 3 lượt đọc repository và 1 ghi bằng mock; không suy ra rows D1 từ số đó. Rows thực và tổng request cold launch chưa đo trên thiết bị/production.

Chưa deploy hoặc tạo AAB mới trong đợt sửa này. Backend tương thích cần cập nhật trước khi phát hành client để cộng thời gian thiền nền vào tiến độ server; backend cũ vẫn xử lý phần foreground. Không coi các artifact AAB cũ là đã chứa các sửa đổi ở bảng trên.

---

## I. TỔNG QUAN HIỆN TRẠNG (EXECUTIVE SUMMARY)

Ứng dụng Android **Tu tập** (`vn.quangtu.tutam`) được xây dựng trên nền tảng lai (hybrid) tích hợp sâu giữa WebView SvelteKit (Svelte 5 Runes) và các dịch vụ bản địa (Native Services: Media3 ExoPlayer, AlarmManager, TextToSpeech, MediaStore, LocalNotifications).

Qua quá trình rà soát toàn diện từ cấu hình Gradle, Android Manifest, mã nguồn Java native đến các lớp cầu nối (bridge) và giao diện client trên Android, hệ thống ghi nhận **12 điểm nghẽn và lỗi tiềm ẩn** được phân loại theo 4 mức độ:
- **Mức độ 1 - Khẩn cấp / Chặn phát hành (Critical - Release Blocker)**: 3 lỗi
- **Mức độ 2 - Nghiêm trọng / Trải nghiệm & Vòng đời (High - UX & Stability)**: 4 lỗi
- **Mức độ 3 - Trung bình / Hiệu năng & I/O (Medium - Performance & I/O)**: 3 lỗi
- **Mức độ 4 - Nhỏ / Tối ưu hoá & Đa dạng thiết bị (Low - Polish & Compat)**: 2 lỗi

---

## II. BẢNG TỔNG HỢP DANH MỤC LỖI & PHÂN CẤP ƯU TIÊN

| STT | Vấn đề / Lỗi tiềm ẩn | Phạm vi ảnh hưởng | Mức độ | Trạng thái |
|:---:|:---|:---|:---:|:---:|
| **1** | Cấu hình `targetSdkVersion = 36` (Android 16 preview) gây cảnh báo AGP & nguy cơ Google Play từ chối | [variables.gradle](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/variables.gradle#L4) | **CRITICAL** | Chờ sửa |
| **2** | Khai báo `SCHEDULE_EXACT_ALARM` vi phạm chính sách Google Play nếu không phải app Báo thức/Lịch | [AndroidManifest.xml](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L118) | **CRITICAL** | Chờ sửa |
| **3** | Thiếu hoàn toàn listener xử lý Deep Link (`appUrlOpen`) và Notification click (`localNotificationActionPerformed`) | [src/routes/+layout.svelte](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/routes/+layout.svelte#L83-L120) | **CRITICAL** | Chờ sửa |
| **4** | Nhạc thiền & tiếng chuông xả thiền bị tắt phụt lập tức khi người dùng bấm khoá màn hình | [practice-audio.ts](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/browser/practice-audio.ts#L98-L100) | **HIGH** | Chờ sửa |
| **5** | Kiến trúc 2 Activity (`StartupActivity` + `MainActivity`) gây trễ khởi động, flicker và nguy cơ crash khi xoay máy | [StartupActivity.java](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/StartupActivity.java#L4-L41) | **HIGH** | Chờ sửa |
| **6** | `shouldInterceptRequest` can thiệp cả URL bên ngoài, thiếu hỗ trợ HTTP 206 Partial Content cho media | [MainActivity.java](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/MainActivity.java#L157-L179) | **HIGH** | Chờ sửa |
| **7** | Ép buộc thư viện Google Play Services Auth phiên bản cổ đại (`play-services-auth:18.1.0` từ năm 2020) | [build.gradle](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/build.gradle#L27) | **HIGH** | Chờ sửa |
| **8** | Thiếu quyền `android.permission.VIBRATE` khiến toàn bộ rung haptic feedback bị vô hiệu hóa trên Android | [AndroidManifest.xml](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L109-L122) | **MEDIUM** | Chờ sửa |
| **9** | Thiếu cấu hình `android:windowSoftInputMode="adjustResize"` khiến bàn phím ảo che khuất ô nhập liệu | [AndroidManifest.xml](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L57-L62) | **MEDIUM** | Chờ sửa |
| **10** | Thiếu gọi `CookieManager.flush()` sau đăng nhập khiến phiên đăng nhập dễ bị mất khi app bị vuốt tắt | [native-auth.ts](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/browser/native-auth.ts#L129-L135) | **MEDIUM** | Chờ sửa |
| **11** | File icon thông báo `ic_notification.png` có kích thước quá lớn (~304 KB) và thiếu phiên bản đa mật độ | [res/drawable/ic_notification.png](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/res/drawable/ic_notification.png) | **LOW** | Chờ sửa |
| **12** | `android:allowBackup="true"` thiếu quy tắc loại trừ (`dataExtractionRules`) bảo vệ dữ liệu cá nhân | [AndroidManifest.xml](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L19) | **LOW** | Chờ sửa |

---

## III. CHI TIẾT TỪNG VẤN ĐỀ, NGUYÊN NHÂN & HƯỚNG DẪN KHẮC PHỤC

### 1. Cấu hình `targetSdkVersion = 36` (Android 16 Developer Preview)
- **Vị trí**: [android/variables.gradle (dòng 3-4)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/variables.gradle#L3-L4)
- **Hiện tượng**:
  ```groovy
  compileSdkVersion = 36
  targetSdkVersion = 36
  ```
  Khi biên dịch Gradle xuất hiện cảnh báo:
  `WARNING: We recommend using a newer Android Gradle plugin to use compileSdk = 36. This Android Gradle plugin (8.7.2) was tested up to compileSdk = 35.`
- **Nguyên nhân gốc rễ**:
  API 36 là phiên bản xem trước (Developer Preview/Beta) của Android 16 (Baklava). AGP 8.7.2 chỉ hỗ trợ chính thức tối đa API 35 (Android 15). Google Play Console không chấp nhận upload bản phát hành chính thức (Production Track) nếu nhắm vào SDK Preview.
- **Tác động**: Nguy cơ bị từ chối ngay ở bước tải AAB lên Google Play Console; có thể gặp hành vi không ổn định của hệ điều hành do các API thay đổi ngầm.
- **Hướng dẫn Codex fix**:
  - Đặt lại `compileSdkVersion = 35` và `targetSdkVersion = 35` trong [variables.gradle](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/variables.gradle) (đây là mốc chuẩn bắt buộc của Google Play cho năm 2025/2026).

---

### 2. Khai báo quyền `SCHEDULE_EXACT_ALARM` vi phạm chính sách Google Play
- **Vị trí**: [android/app/src/main/AndroidManifest.xml (dòng 118)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L118)
- **Hiện tượng**:
  `<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />`
- **Nguyên nhân gốc rễ**:
  Từ Android 13/14 trở đi, Google Play kiểm soát gắt gao quyền đặt báo thức chính xác từng giây (`SCHEDULE_EXACT_ALARM`). Chỉ có 2 loại ứng dụng được duyệt tự động: Ứng dụng Báo thức (Alarm Clock) và Ứng dụng Lịch chuyên dụng (Calendar App). Các ứng dụng khác sẽ bị từ chối nếu không chứng minh được tính năng cốt lõi.
  Trong khi đó, [ReminderScheduler.java](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/reminders/ReminderScheduler.java#L75-L81) đã lập trình sẵn cơ chế fallback an toàn:
  ```java
  boolean exact = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms();
  if (exact) {
      try { alarms.setExactAndAllowWhileIdle(...); }
      catch (SecurityException revoked) { exact = false; }
  }
  if (!exact) alarms.setAndAllowWhileIdle(...);
  ```
- **Tác động**: Khi nộp ứng dụng lên Google Play, ứng dụng sẽ bị treo xét duyệt hoặc bị từ chối bản cập nhật (Policy Rejection) với yêu cầu gỡ bỏ quyền hoặc nộp video giải trình tính năng cốt lõi.
- **Hướng dẫn Codex fix**:
  - Gỡ bỏ thẻ `<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />` khỏi `AndroidManifest.xml` (hoặc chuyển sang dạng optional/runtime xin cấp qua cài đặt hệ thống `ACTION_REQUEST_SCHEDULE_EXACT_ALARM` mà không khai báo cứng, hoặc dựa trên `setAndAllowWhileIdle` chuẩn cho thông báo ngày vía/lễ).

---

### 3. Thiếu hoàn toàn listener Deep Link (`appUrlOpen`) và Notification Click (`localNotificationActionPerformed`)
- **Vị trí**:
  - Khai báo schema: [AndroidManifest.xml (dòng 64-70)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L64-L70)
  - Khởi tạo app: [src/routes/+layout.svelte (dòng 83-120)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/routes/+layout.svelte#L83-L120)
- **Hiện tượng**:
  - `AndroidManifest.xml` khai báo scheme `vn.quangtu.tutam://` để hứng callback OAuth/ngân hàng và liên kết bài viết/kinh sách.
  - `ReminderScheduler.java` và `native-notifications.ts` đẩy thông báo chứa `target` URL (ví dụ: mở bài kinh, mở lịch âm).
  - Tuy nhiên, trong toàn bộ mã nguồn `src/`, **hoàn toàn không có** `App.addListener('appUrlOpen', ...)` hay `LocalNotifications.addListener('localNotificationActionPerformed', ...)`.
- **Nguyên nhân gốc rễ**: Lớp xử lý điều hướng chỉ mới đón nhận sự kiện nút Back (`native-back-button.ts`), bỏ sót việc lắng nghe sự kiện mở URL và sự kiện tương tác thông báo từ Capacitor.
- **Tác động**:
  - Người dùng bấm vào thông báo nhắc vía/lễ trên khay hệ thống: App mở lên nhưng chỉ đứng ở màn hình cũ hoặc trang chủ, **không nhảy đến nội dung được nhắc**.
  - Người dùng bấm vào deep link chia sẻ bài viết dạng `vn.quangtu.tutam://...`: App mở lên nhưng **không mở bài viết**.
- **Hướng dẫn Codex fix**:
  - Tạo module `src/lib/browser/native-app-links.ts` (hoặc tích hợp trong `+layout.svelte`):
    - Đăng ký `App.addListener('appUrlOpen', (data) => { ... goto(path); })`.
    - Đăng ký `LocalNotifications.addListener('localNotificationActionPerformed', (action) => { ... goto(action.notification.extra?.target); })`.
    - Xử lý tương thích với SvelteKit client router (`goto()`).

---

### 4. Nhạc thiền & tiếng chuông xả thiền bị tắt ngay khi khoá màn hình
- **Vị trí**: [src/lib/browser/practice-audio.ts (dòng 98-104)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/browser/practice-audio.ts#L98-L104)
- **Hiện tượng**:
  ```typescript
  function syncHiddenState(): void {
    if (document.visibilityState === 'hidden') stopAll();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', syncHiddenState);
  }
  ```
- **Nguyên nhân gốc rễ**:
  Trình phát nhạc thiền sử dụng thẻ HTML5 `<audio>` trong WebView và gắn listener `visibilitychange` để ép dừng khi trang bị ẩn. Khi người dùng bấm nút nguồn để tắt màn hình máy, `document.visibilityState` lập tức chuyển thành `'hidden'` -> hàm `stopAll()` được gọi và dừng toàn bộ nhạc thiền, tiếng mõ, chuông xả thiền.
- **Tác động thực tế**:
  Phật tử ngồi thiền thường bật bài thiền 15-45 phút và tắt màn hình để điện thoại không phát sáng gây xao lãng và không hao pin. Hành vi tự tắt nhạc khi tắt màn hình phá hỏng hoàn toàn trải nghiệm hành thiền của người dùng.
- **Hướng dẫn Codex fix**:
  - Không ngắt âm thanh thiền khi `document.visibilityState === 'hidden'` nếu đang trong phiên hành thiền (`isPracticing === true`).
  - Sử dụng cơ chế phát âm thanh bền bỉ qua `DharmaPlaybackService` (nếu có thể gộp) hoặc giữ Screen WakeLock / Background playback khi phiên thiền đang đếm giờ.

---

### 5. Kiến trúc 2 Activity kẹp đôi (`StartupActivity` + `MainActivity`)
- **Vị trí**:
  - [StartupActivity.java (dòng 4-41)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/StartupActivity.java#L4-L41)
  - [MainActivity.java (dòng 26-72)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/MainActivity.java#L26-L72)
  - [AndroidManifest.xml (dòng 46-63)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L46-L63)
- **Hiện tượng**:
  - `StartupActivity` là launcher, khởi tạo và hiển thị tấm tranh lịch.
  - Sau 100ms, nó khởi chạy `MainActivity`.
  - `MainActivity` mở lên, lại tự tạo một `StartupArtworkView` thứ hai đè lên WebView, rồi chờ SvelteKit báo `StartupScreen.ready()` mới mờ dần (`alpha 0`) và gọi `StartupActivity.finishBehindMain()`.
  - `MainActivity` đặt timeout cứu hộ lên tới **15.000 ms (15 giây)** (`startupHandler.postDelayed(startupTimeout, 15000)`).
- **Nguyên nhân & Điểm nghẽn**:
  1. `StartupActivity` không khai báo `android:configChanges`. Nếu người dùng xoay điện thoại trong lúc mở app, Activity bị huỷ và tái tạo lại.
  2. Việc chuyển tiếp Activity (`startActivity(MainActivity)`) làm tăng đáng kể TTI (Time-to-Interactive) của app, tạo nguy cơ chớp giật màn hình giữa 2 Activity.
  3. Nếu người dùng bấm phím Home ngay lúc app đang mở, `postDelayed(..., 100)` trong `StartupActivity` vẫn kích hoạt `startActivity(MainActivity)` từ nền -> bị hệ điều hành Android 10+ chặn với log: `Background activity start blocked`.
  4. Nếu có lỗi JS nhỏ hoặc tài nguyên tải chậm, timeout 15 giây là quá dài, khiến người dùng nghĩ ứng dụng bị treo ("đơ app").
- **Hướng dẫn Codex fix**:
  - Rút ngắn timeout an toàn của màn hình khởi động xuống tối đa **3.500 ms** (thay vì 15.000 ms).
  - Tối ưu hoá luồng Startup: Cân nhắc gom logic hiển thị tranh khởi động vào thẳng `MainActivity` thông qua Android 12 `SplashScreen` API hoặc `ViewStub`/lớp phủ duy nhất trong `MainActivity`, xoá bỏ sự cồng kềnh của `StartupActivity`.

---

### 6. `shouldInterceptRequest` can thiệp cả URL bên ngoài & thiếu hỗ trợ HTTP 206 Partial Content
- **Vị trí**: [MainActivity.java (dòng 157-179)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/MainActivity.java#L157-L179)
- **Hiện tượng**:
  ```java
  @Override
  public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
      Uri url = request.getUrl();
      if (url != null) {
          String path = url.getPath();
          if (path != null) {
              if (path.startsWith("/assets/") || path.startsWith("/covers/") ...) {
                  try {
                      String cleanPath = path.startsWith("/") ? path.substring(1) : path;
                      String assetPath = "public/" + cleanPath;
                      InputStream is = getAssets().open(assetPath);
                      ...
                      return new WebResourceResponse(mimeType, encoding, 200, "OK", responseHeaders, is);
                  } catch (Exception ignored) { }
              }
          }
      }
      return super.shouldInterceptRequest(view, request);
  }
  ```
- **Nguyên nhân gốc rễ**:
  1. **Không kiểm tra Host**: Mã nguồn chỉ kiểm tra `path.startsWith(...)` mà không kiểm tra xem URL đó có phải thuộc `localhost` (hoặc `androidScheme`) hay không. Do đó, bất kỳ tài nguyên bên thứ ba nào (như `https://facebook.com/images/...` hay `https://quangtu.vn/assets/...`) đều bị cố nạp từ thư mục APK assets -> gây ra ngoại lệ `FileNotFoundException` và bị nuốt âm thầm, làm nghẽn luồng I/O của WebView.
  2. **Thiếu hỗ trợ HTTP 206 Partial Content**: Đối với các tệp âm thanh/video cục bộ (`.m4a`, `.mp3`, `.mp4`), Chromium WebView thường gửi header `Range: bytes=...`. Việc luôn trả về mã `200 OK` với stream thường khiến WebView không thể tua (seek) được, tính thời lượng ra `Infinity`/`NaN`, hoặc phát lặp lại bị giật/lỗi `MEDIA_ERR_SRC_NOT_SUPPORTED`.
- **Tác động**: Làm chậm tốc độ tải trang khi có tài nguyên ngoài; làm hỏng tính năng tua hoặc phát lặp âm thanh/video cục bộ trong WebView.
- **Hướng dẫn Codex fix**:
  - Thêm điều kiện kiểm tra Host: chỉ chặn các request có host là `localhost` hoặc `127.0.0.1` (`url.getHost() != null && (url.getHost().equals("localhost") || url.getHost().equals("127.0.0.1"))`).
  - Để Capacitor's `WebViewAssetLoader` mặc định xử lý tài nguyên tĩnh cục bộ (vì Capacitor 7 đã có sẵn cơ chế phân đoạn tệp và hỗ trợ range requests cho assets).

---

### 7. Ép buộc thư viện Google Play Services Auth phiên bản cổ đại (`play-services-auth:18.1.0`)
- **Vị trí**: [android/build.gradle (dòng 25-29)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/build.gradle#L25-L29)
- **Hiện tượng**:
  ```groovy
  allprojects {
      configurations.all {
          resolutionStrategy {
              force 'com.google.android.gms:play-services-auth:18.1.0'
          }
      }
  }
  ```
- **Nguyên nhân gốc rễ**:
  Quy tắc `force` được đưa vào để giải quyết xung đột dependency trước đây, nhưng phiên bản `18.1.0` được phát hành từ **tháng 7/2020** (hơn 6 năm trước). Phiên bản này sử dụng API cũ của Google Sign-In và không hoàn toàn tương thích với các tiêu chuẩn bảo mật của Android 14/15/16.
- **Tác động**:
  - Hạ cấp toàn bộ các module phụ thuộc dùng chung Play Services Auth.
  - Dễ gặp lỗi `DEVELOPER_ERROR (code 10)` hoặc lỗi popup chọn tài khoản Google không hiển thị đúng trên các thiết bị Android đời mới (Android 14, 15).
- **Hướng dẫn Codex fix**:
  - Nâng cấp phiên bản phụ thuộc lên bản tương thích hiện đại (ví dụ `21.2.0` hoặc phiên bản khuyến nghị mới nhất của `@codetrix-studio/capacitor-google-auth`) và kiểm thử lại luồng đăng nhập native Google.

---

### 8. Thiếu quyền `android.permission.VIBRATE`
- **Vị trí**: [android/app/src/main/AndroidManifest.xml](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L109-L122)
- **Hiện tượng**:
  Ứng dụng có module [haptics.ts](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/utils/haptics.ts#L9-L38) sử dụng `navigator.vibrate(...)` để tạo cảm giác xúc giác khi bấm chuông, gõ mõ, lần tràng hạt, bấm chuyển tab. Trong [ReminderScheduler.java](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/reminders/ReminderScheduler.java#L116) cũng thiết lập rung thông báo `builder.setVibrate(...)`.
  Tuy nhiên, trong `AndroidManifest.xml` **HOÀN TOÀN KHÔNG CÓ** dòng:
  `<uses-permission android:name="android.permission.VIBRATE" />`
- **Nguyên nhân gốc rễ**: Quên khai báo quyền VIBRATE trong tệp Manifest.
- **Tác động**:
  Trên hầu hết các thiết bị Android từ phiên bản 8 đến 15, các lệnh gọi `navigator.vibrate()` trong WebView đều bị hệ thống âm thầm chặn đứng nếu Manifest thiếu quyền. Hậu quả là toàn bộ phản hồi rung xúc giác (haptic feedback) được thiết kế cho tính năng lần hạt chuỗi, lễ Phật, gõ mõ đều bị liệt hoàn toàn.
- **Hướng dẫn Codex fix**:
  - Thêm `<uses-permission android:name="android.permission.VIBRATE" />` vào `AndroidManifest.xml` (đây là quyền thông thường - Normal Permission, được hệ thống cấp tự động khi cài app, không cần popup hỏi người dùng).

---

### 9. Thiếu cấu hình `android:windowSoftInputMode="adjustResize"`
- **Vị trí**: [android/app/src/main/AndroidManifest.xml (dòng 57-63)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L57-L63)
- **Hiện tượng**:
  Activity `MainActivity` không định nghĩa thuộc tính `android:windowSoftInputMode`.
- **Nguyên nhân gốc rễ**: Khi không cấu hình, Android mặc định dùng `adjustUnspecified` hoặc `adjustPan`. Kết hợp với giao diện tràn viền (Edge-to-Edge) và WebView, bàn phím ảo sẽ bật lên đè trực tiếp lên ô nhập liệu thay vì thu nhỏ viewport để cuộn trường nhập lên trên.
- **Tác động**: Khi người dùng gõ tìm kiếm bài pháp, nhập lời tri ân, ghi chép tu tập, tạo sự kiện kỷ niệm hoặc viết nhật ký, bàn phím ảo che mất toàn bộ ô nhập văn bản và nút "Lưu/Gửi", người dùng không thấy được chữ mình đang gõ.
- **Hướng dẫn Codex fix**:
  - Thêm `android:windowSoftInputMode="adjustResize"` vào thẻ `<activity android:name=".MainActivity" ...>`.

---

### 10. Thiếu gọi `CookieManager.flush()` sau đăng nhập native
- **Vị trí**:
  - [src/lib/browser/native-auth.ts (dòng 129-135)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/browser/native-auth.ts#L129-L135)
  - [MainActivity.java (dòng 102-108)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/MainActivity.java#L102-L108)
- **Hiện tượng**:
  Sau khi người dùng đăng nhập bằng Google hoặc Facebook trên ứng dụng native, phiên đăng nhập được xác thực và máy chủ trả về session cookie. Ứng dụng ghi nhận phiên vào `localStorage` và cookie của WebKit. Tuy nhiên không hề có thao tác gọi đồng bộ `flush()` cookie xuống bộ nhớ flash.
- **Nguyên nhân gốc rễ**: Android WebView lưu trữ cookie trong RAM và chỉ ghi không đồng bộ (asynchronous) xuống đĩa sau khoảng 30 giây hoặc khi tiến trình nhàn rỗi.
- **Tác động**: Nếu người dùng vừa đăng nhập thành công xong và vuốt tắt ứng dụng ngay lập tức trong màn hình Đa nhiệm (Recent Tasks), cookie phiên chưa kịp ghi xuống đĩa sẽ bị mất hoàn toàn. Khi mở lại app, người dùng bị văng về trạng thái chưa đăng nhập.
- **Hướng dẫn Codex fix**:
  - Thêm hàm hỗ trợ gọi `android.webkit.CookieManager.getInstance().flush()` trong native bridge hoặc sau khi `verifyNativeLogin` hoàn tất.

---

### 11. Icon thông báo `ic_notification.png` có dung lượng quá lớn (~304 KB)
- **Vị trí**: [android/app/src/main/res/drawable/ic_notification.png](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/res/drawable/ic_notification.png)
- **Hiện tượng**:
  File icon thông báo `ic_notification.png` nằm trong `res/drawable/` với dung lượng lên đến **304.456 bytes (~304 KB)**. Không có các phiên bản chia theo mật độ điểm ảnh (`drawable-mdpi`, `drawable-hdpi`, `drawable-xhdpi`, ...).
- **Nguyên nhân gốc rễ**: Sử dụng một bức ảnh bitmap độ phân giải cao thay vì tệp Vector Drawable chuẩn Android.
- **Tác động**:
  - Tiêu tốn CPU và RAM của hệ thống mỗi khi giải mã ảnh để đưa lên thanh thông báo (Status Bar).
  - Nếu icon không phải là ảnh đồ hoạ đơn sắc trắng trên nền trong suốt (monochrome alpha), Android từ Android 7 trở lên sẽ tự động chuyển toàn bộ icon thành một khối hộp màu trắng đục ("White Square of Death").
- **Hướng dẫn Codex fix**:
  - Thay thế bằng một Vector Drawable XML gọn nhẹ (`ic_notification.xml`) chuẩn (kích thước vài KB), vẽ biểu tượng hoa sen bằng màu trắng `#FFFFFF` trên nền trong suốt.

---

### 12. `android:allowBackup="true"` thiếu quy tắc bảo vệ dữ liệu cá nhân
- **Vị trí**: [android/app/src/main/AndroidManifest.xml (dòng 19)](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml#L19)
- **Hiện tượng**:
  `<application android:allowBackup="true" ...>`
- **Nguyên nhân gốc rễ**:
  Cho phép sao lưu tự động nhưng không khai báo `android:dataExtractionRules` (Android 12+) hay `android:fullBackupContent` để loại trừ các tệp nhạy cảm (như SharedPreferences chứa lịch tu, database offline, token đăng nhập).
- **Tác động**: Dữ liệu riêng tư của người dùng có thể bị trích xuất qua `adb backup` hoặc khi sao lưu đám mây không mã hoá.
- **Hướng dẫn Codex fix**:
  - Hoặc đặt `android:allowBackup="false"`, hoặc tạo tệp quy tắc loại trừ `res/xml/data_extraction_rules.xml` để bảo vệ các vùng dữ liệu phiên đăng nhập.

---

## IV. BƯỚC HÀNH ĐỘNG DÀNH CHO CODEX KHI THỰC HIỆN FIX

Khi Codex tiến hành sửa lỗi, hãy tuân thủ nghiêm ngặt các bước sau theo thứ tự:

1. **Bước 1 - Cấu hình Native & Manifest (Mục 1, 2, 8, 9, 12)**:
   - Sửa [variables.gradle](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/variables.gradle): chuyển `compileSdkVersion` & `targetSdkVersion` về `35`.
   - Sửa [AndroidManifest.xml](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/AndroidManifest.xml):
     - Gỡ bỏ `SCHEDULE_EXACT_ALARM`.
     - Thêm `<uses-permission android:name="android.permission.VIBRATE" />`.
     - Thêm `android:windowSoftInputMode="adjustResize"` vào `MainActivity`.
     - Đặt `android:allowBackup="false"`.

2. **Bước 2 - Sửa Java Native Logic (Mục 5, 6, 7, 10, 11)**:
   - Sửa [MainActivity.java](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/app/src/main/java/vn/quangtu/tutam/MainActivity.java):
     - Thêm kiểm tra host trong `shouldInterceptRequest` để không chặn URL bên ngoài.
     - Rút ngắn timeout màn hình startup xuống 3.5 giây.
     - Bổ sung lệnh gọi `CookieManager.getInstance().flush()`.
   - Cập nhật dependency `play-services-auth` trong [build.gradle](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/android/build.gradle).
   - Tối ưu `ic_notification` thành vector XML hoặc icon chuẩn nhẹ.

3. **Bước 3 - Sửa Web Client & Lifecycle (Mục 3, 4)**:
   - Trong `src/`: bổ sung listener `App.addListener('appUrlOpen')` và `LocalNotifications.addListener('localNotificationActionPerformed')`.
   - Trong [practice-audio.ts](file:///d:/CA%20NHAN/A.WEB_HP/tutam-mobile/src/lib/browser/practice-audio.ts): không ngắt nhạc thiền khi tắt màn hình nếu phiên hành thiền đang hoạt động.

4. **Bước 4 - Xác minh & Kiểm thử hoàn tất**:
   - Chạy `npm run check` đảm bảo TypeScript không lỗi.
   - Chạy `$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"; cd android; .\gradlew.bat compileDebugJavaWithJavac` xác nhận native biên dịch thành công 100%.
   - Chạy `npx vitest run --config tests/unit/vitest.config.ts native-` đảm bảo toàn bộ unit test native đều pass.
