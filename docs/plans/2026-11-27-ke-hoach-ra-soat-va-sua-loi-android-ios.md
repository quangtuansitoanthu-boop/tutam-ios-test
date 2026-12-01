# Kế hoạch rà soát và xử lý lỗi ứng dụng Android / iOS

**Ngày rà soát:** 27/11/2026 (giờ Việt Nam, `Asia/Ho_Chi_Minh`)  
**Phạm vi rà soát:** Toàn bộ tầng native Android (`android/`), iOS (`ios/`), cấu hình Capacitor (`capacitor.config.ts`, `scripts/build-mobile.mjs`, `scripts/patch-google-auth.mjs`), lớp bridge/lifecycle (`src/lib/browser/`, `src/hooks.client.ts`, `src/app.html`, `src/routes/+layout.svelte`), cùng đối chiếu một số hành vi lõi của Capacitor 7 trong `node_modules/@capacitor/*`.  
**Mục đích:** Tập hợp đầy đủ các lỗi đã xác minh từ mã nguồn và đề xuất hướng sửa tối giản, an toàn cho Codex triển khai theo từng đợt ưu tiên.

**Trạng thái triển khai ngày 28/11 — checkpoint AK97 terminal:** [Mục 7](#7-đối-chiếu-thực-hiện-và-kiểm-chứng) giữ đủ 105 ID/thứ tự/failure cũ. Core 5.332/3 skip/check 0 lỗi/0 cảnh báo/web build PASS, sync/APK cache và Android online503 9/9 giữ bằng chứng tại checkpoint tương ứng. Quote/Audio AF91 đạt; **AH94 CRUD mới đạt riêng 1/0/0 trong 569,234s**, có 4 relaunch/2 kiểm vắng mặt cuối. **AK97 Share mới0/1/0 trong228,067s**: truy vấn đầu14,295s trả sheetCount0/SaveCell chưa hỏi, ảnh cuối native popover/RemoteContainer trống khoảng30s sau tap; chưa xác định nguyên nhân app hay hệ thống, không có cơ sở sửa app. IOS08 AK có typedJSON actualTRUE riêng, AJ unknown giữ lịch sử. Apple Share gate chưa đạt, chưa READY iOS/gate18PASS; không CI đang chạy sau AK terminal. **Đã hiệu chỉnh yêu cầu Chép kinh:** không thêm24KINH; proposal21kinh/migration do hiểu sai đã hủy, không có schema approval. Cần rà đủ từ đầu tới cuối3bộ đang có/current+legacy và UI42đoạn/ranh giới chương; chưa kết luận app hiển thị đầy đủ chỉ từ token nguồn. Giữ Google36 theo quyết định không coi cache là blocker; không tự tạo release chỉ vì cache. Khi chốt iOS phải dùng source WIP mới nhất, không lấy QA head cũ đại diện cho phần mới.

**Bổ sung rà soát tiếp nối lúc 14:55 ngày 28/11/2026:** Xem [Mục 11: Tổng rà soát mở rộng đợt 9 (33 mục mới: `AND-16..24`, `IOS-15..22`, `BRG-10`, `OFF-06..08`, `FEAT-16..20`, `UI-18..24`)](#11-tổng-rà-soát-mở-rộng-đợt-9--android-ios-offline-tính-năng-mới--phát-hành-cập-nhật-1455-ngày-28112026), đã loại trừ toàn bộ 105 mục cũ và `R-01..R-08` đã xử lý.

> **Lưu ý nền tảng kiểm tra tại thời điểm lập kế hoạch:**
> - Đã chạy và đạt tại workspace Windows: `npm run check` (0 errors, 0 warnings), 6 file unit test native (`178 passed`), `npm run test:parity` (`3 files, 22 passed`), `tests/unit/notifications/` (`5 passed`).
> - Chưa chạy trực tiếp trên thiết bị/emulator Android hoặc Simulator/thiết bị iOS thật trong phiên rà soát này.
> - Lưu ý workspace hiện có nhiều thay đổi WIP chưa commit ở `android/`, `ios/`, `src/lib/browser/` — khi sửa không được `reset`/`stash` thay đổi sẵn có của người dùng.

---

## 1. Quy tắc bắt buộc cho Codex khi thực hiện kế hoạch

1. **Đọc trước, sửa sau:** Đọc lại file mục tiêu và toàn bộ caller trước khi sửa; không sửa lan ngoài phạm vi lỗi.
2. **Bảo vệ `tutam-main` & không tự thêm dependency:** Mọi thay đổi chỉ nằm trong `tutam-mobile`. Không tự cài thư viện mới, không đổi `appId` (`vn.quangtu.tutam`), không nâng cấp major version.
3. **Ngân sách D1 & hiệu năng:** Các bản sửa lỗi native/bridge phải giữ **0 request D1 mới**, không tạo vòng lặp fetch/ticker dư thừa.
4. **TDD & Kiểm chứng:** Với lỗi logic JS/TS hoặc Java/Swift có thể unit test, viết test tái hiện lỗi (Red) rồi mới sửa (Green).
5. **Bắt buộc đồng bộ sau sửa lỗi:** Sau khi hoàn thành từng đợt sửa lỗi, chạy:
   - `npm run check`
   - Các test đơn vị/parity/component liên quan (và `npm test` với các thay đổi ở shell/auth/storage/hooks)
   - `npm run build:mobile` (hoặc `npx cap sync`) để đồng bộ mã web vào `android/app/src/main/assets/public/` và `ios/App/App/public/`.
   - Không chạy build đóng gói release (`bundleRelease` / `assembleRelease` / archive IPA) nếu người dùng chưa yêu cầu.

---

## 2. Tổng hợp các khu vực đã kiểm tra sạch (Không sửa nhầm)

- **R8 / ProGuard trên Android (`android/app/proguard-rules.pro`, `android/app/build.gradle`):** Release bật `minifyEnabled true` và `shrinkResources true`, nhưng `node_modules/@capacitor/android/capacitor/proguard-rules.pro` giữ lại `public class * extends com.getcapacitor.Plugin { *; }` và `proguard-rules.pro` của app giữ `@CapacitorPlugin`, `@PluginMethod`, `RuntimeVisibleAnnotations`. Các class plugin tùy biến đều `public` (hoặc `public static` với `ScreenWakeLockPlugin`).
- **Ranh giới `@capacitor/*`:** 100% import `@capacitor/*` và `registerPlugin(...)` nằm trong `src/lib/browser/*.ts`; không có route hoặc component UI nào import trực tiếp `@capacitor/*`.
- **Android-only plugins & Fallback trên iOS:** `StartupScreen`, `PracticeSoundsPlugin`, `DurableReminders` và các hàm Android-only của `AppSystemBars` đều đã có guard `nativePlatform() === 'android'` ở `src/lib/browser/native-startup-screen.ts`, `practice-sound-native.ts`, `practice-reminder-service.ts`, `native-system-bars.ts`.
- **Android Reminders (`ReminderScheduler`, `ReminderReceiver`, `ReminderSchedule`):** Đã dùng `PendingIntent.FLAG_IMMUTABLE`, kiểm tra `canScheduleExactAlarms()` trên API 31+ với fallback `setAndAllowWhileIdle()`, kiểm tra `NotificationManagerCompat.areNotificationsEnabled()`, dùng `AtomicFile` + `synchronized` và `WakeLock` giới hạn 10s.
- **iOS SceneDelegate & App Groups:** `SceneDelegate` đã được triển khai trong `ios/App/App/AppDelegate.swift:15-66`, xử lý đủ 4 shortcut và URL/universal links. Cả `App.entitlements` và `CalendarWidget.entitlements` đều khớp App Group `group.vn.quangtu.tutam.calendar`.
- **Safe Area & Insets Android (`capacitor.config.ts:10`, `MainActivity.java:212-223`, `tokens.css:185-188`):** `adjustMarginsForEdgeToEdge: 'disable'` phối hợp một owner duy nhất ở `MainActivity` áp dụng `systemBars() | displayCutout() | ime()` và đặt `--app-safe-top: 0px` khi `data-native-insets="true"`, không bị cộng inset hai lần cho WebView.

---

## 3. Danh sách lỗi & hướng xử lý theo mức độ ưu tiên

### Đợt 1 — Mức độ High (Sửa trước: Crash, mất chức năng cốt lõi, bảo mật, kẹt màn hình)

#### [AND-01] Widget Pháp thoại Android hủy bind `MediaController` ngay lập tức khi bật phát từ trạng thái cold-start
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:**
  - `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaAudioWidgetProvider.java:204-230`
  - `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaPlaybackService.java:120-162`
- **Nguyên nhân gốc & Tác động:** Khi `DharmaPlaybackService` chưa chạy và người dùng bấm Play/chọn bài từ widget, `onReceive()` bind qua `MediaController.Builder(...).buildAsync()`, gọi `DharmaPlaybackService.active.handleWidgetCommand(intent)` (`player.prepare(); player.play();`), rồi ở `finally` (dòng 228) giải phóng ngay `MediaController.releaseFuture(connection)` và `pending.finish()`. Việc hủy bind ngay lập tức có thể khiến `DharmaPlaybackService` bị hủy trước khi Media3 kịp dựng notification và gọi `startForegroundService()` (hoặc hết cửa sổ miễn trừ FGS từ widget trên Android 12+/API 36), làm bấm Play từ widget bị im lặng.
- **Hướng xử lý cho Codex:**
  1. Phân biệt rõ hai nhóm lệnh widget:
     - Lệnh khởi phát/chuyển bài phát (`toggle` khi chưa phát, `track`, `next`, `prev`, hoặc lúc cần giữ service sống để phát): đảm bảo `DharmaPlaybackService` được khởi động bằng `ContextCompat.startForegroundService(...)` (chỉ khi lệnh thực sự dẫn tới trạng thái phát, giữ nguyên nguyên tắc ở comment dòng 205 là **không** `startForegroundService` cho thao tác `pause`/`timer` khi service chưa chạy), hoặc giữ `MediaController` tới khi `DharmaPlaybackService` xác nhận đã `isPlaying`/promoted foreground hoặc timeout ngắn an toàn.
     - Trong `DharmaPlaybackService.handleWidgetCommand`, nếu nhận lệnh phát từ widget khi được startForegroundService, bảo đảm Media3 notification được kích hoạt hợp lệ, tránh `ForegroundServiceDidNotStartInTimeException`.
  2. Thêm/cập nhật JVM unit test hoặc parity test kiểm tra logic phân nhánh startForegroundService vs bound-only cho `toggle`/`pause`/`sleep` trên `DharmaAudioWidgetProvider`.

#### [AND-02] `DharmaAudioPlugin.connecting` bị kẹt vĩnh viễn nếu `MediaController.buildAsync()` thất bại một lần
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaAudioPlugin.java:59-94`
- **Nguyên nhân gốc & Tác động:** `execute()` chỉ tạo `connecting` khi `connecting == null`. Nếu `connecting.get()` ném ngoại lệ/timeout/hủy, `connecting` không bao giờ được reset về `null`. Toàn bộ các lệnh gọi sau (`setQueue`, `play`, `pause`, `getState`, `peek`, ...) đều gắn listener vào `ListenableFuture` đã hỏng và reject mãi mãi cho tới khi `MainActivity` bị hủy tạo lại.
- **Hướng xử lý cho Codex:**
  1. Khi `connecting.get()` ném ngoại lệ ở listener khởi tạo (dòng 83) hoặc khi gọi `operation.run(...)` gặp lỗi kết nối future (không phải lỗi nghiệp vụ bên trong `operation`), reset `connecting = null` và `controller = null` trên main thread (chỉ reset nếu `connecting` vẫn là instance future vừa lỗi).
  2. Bảo đảm `ticker` không được post lặp nếu kết nối thất bại và dọn `main.removeCallbacks(ticker)` khi `onDestroy()`.
  3. Bổ sung unit test Java (Robolectric hoặc test logic cô lập) cho trường hợp future kết nối lỗi rồi retry thành công ở lần gọi kế tiếp.

#### [AND-03] Lỗ hổng Intent Redirection trong `MainActivity.handleExternalScheme()`
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java:323-353`
- **Nguyên nhân gốc & Tác động:** `Intent.parseUri(rawUrl, Intent.URI_INTENT_SCHEME)` (dòng 331) truyền thẳng `intent` vào `startActivity(intent)` mà không xóa `ComponentName` (`intent.setComponent(null)`), không xóa `selector` (`intent.setSelector(null)`), và không ép `intent.addCategory(Intent.CATEGORY_BROWSABLE)`. Ngoài ra `browser_fallback_url` (dòng 340-345) không kiểm tra scheme `http`/`https` trước khi gọi `startActivity`, và nếu fallback lỗi `ActivityNotFoundException` thì rơi xuống `return false` khiến WebView báo `ERR_UNKNOWN_URL_SCHEME`.
- **Hướng xử lý cho Codex:**
  1. Tách helper sanitize `Intent` (pure/testable bằng JVM JUnit test):
     - Sau `Intent.parseUri(..., Intent.URI_INTENT_SCHEME)`: gọi `intent.addCategory(Intent.CATEGORY_BROWSABLE); intent.setComponent(null); intent.setSelector(null);` (và làm tương tự với `intent.getSelector()` nếu không xóa). Chặn `intent.getPackage()` trỏ về chính `getPackageName()` nếu không phải deep link hợp lệ của app.
     - Với `browser_fallback_url`: parse `Uri`, chỉ chấp nhận scheme `http` hoặc `https` (không rỗng host), bọc `startActivity(fallbackIntent)` trong `try/catch (ActivityNotFoundException)` và trả về `true` để WebView không load `intent://` thô.
  2. Viết JVM unit test kiểm tra sanitizer từ chối component nội bộ, chỉ cho phép fallback `http`/`https`.

#### [AND-04] `WindowInsetsCompat.CONSUMED` chặn bottom inset của `StartupArtworkView` trên Android 7–10 (API 24–29)
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:**
  - `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java:187-188, 212-223`
  - `android/app/src/main/java/vn/quangtu/tutam/StartupArtworkView.java:151-158`
- **Nguyên nhân gốc & Tác động:** `MainActivity.onCreate()` gắn `OnApplyWindowInsetsListener` lên `CapacitorWebView` (con thứ 0 của cây layout) và trả về `WindowInsetsCompat.CONSUMED`. `StartupArtworkView` là view anh em thêm vào `android.R.id.content` sau đó, dựa vào `OnApplyWindowInsetsListener` riêng để đệm `loadingRow` trên thanh điều hướng đáy. Trên API 24–29 (`minSdkVersion = 24`), `ViewGroup.dispatchApplyWindowInsets()` dừng truyền inset cho các view anh em phía sau ngay khi một view trước đó trả về consumed insets, khiến spinner/chữ "Đang tải ứng dụng..." có thể bị thanh navigation bar che khuất.
- **Hướng xử lý cho Codex:**
  1. Không phụ thuộc hoàn toàn vào việc `StartupArtworkView` tự nhận sibling insets sau `WebView`: hoặc gắn inset listener trên view cha (`content`) để chia sẻ/dispatch `WindowInsetsCompat` đúng cách trước khi `WebView` tiêu thụ, hoặc đọc `ViewCompat.getRootWindowInsets(content)` khi attach `StartupArtworkView` (và lắng nghe ở cấp `content`/không nuốt `CONSUMED` trước khi `startupScreen` nhận được insets).
  2. Kiểm chứng hành vi `WebView` không bị cộng inset 2 lần (`--app-safe-top: 0px`) và `StartupArtworkView` nhận đủ `insets.bottom` trên API 24–29 lẫn API 30+.

#### [AND-05] Kẹt màn hình Startup Overlay khi mất window focus & chặn chạm 3s mỗi lần mở lại từ launcher
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java:34-140, 161-169`
- **Nguyên nhân gốc & Tác động:**
  1. `startupFailsafe` (30s) gọi `finishStartupScreen()` đặt `startupReady = true` và gọi `maybeDismissStartupScreen()`. Nhưng `maybeDismissStartupScreen()` (dòng 133) thoát sớm nếu `earliestStartupFadeAt < 0`. Nếu Activity không nhận được window focus (do hộp thoại quyền/overlay/chia màn hình) hoặc `registerFrameCommitCallback` không chạy (để `awaitingStartupFrame = true`), `earliestStartupFadeAt` mãi là `-1` -> failsafe 30s **không thể đóng** màn che startup.
  2. Khi `MainActivity` đang chạy nền và người dùng bấm lại icon app trên launcher, `StartupActivity` gửi `Intent` kèm `EXTRA_INDEX` vào `MainActivity.onNewIntent()` -> `showStartupScreen()` (dòng 166–167). Vì `startupReady` vẫn là `true`, người dùng bị che màn hình bởi `StartupArtworkView` (chặn chạm) đúng 3000 ms dù app đã tải xong.
- **Hướng xử lý cho Codex:**
  1. Tách riêng `startupFailsafe`: failsafe 30s phải gọi thẳng `removeStartupScreen()` (ép gỡ bỏ màn che bất kể `earliestStartupFadeAt` hoặc trạng thái focus) thay vì `finishStartupScreen()`.
  2. Trong `onNewIntent()`, nếu `MainActivity` đã sẵn sàng (`startupReady` đã `true` và WebView đã tải), bỏ qua `showStartupScreen()` (chỉ gọi `StartupActivity.finishBehindMain()` để dọn `StartupActivity`), không hiển thị lại splash 3 giây khi warm resume từ icon launcher. (Hoặc chỉ hiện artwork thoáng qua rồi gỡ ngay nếu thực sự cần che chuyển cảnh, nhưng không áp `STARTUP_MIN_READING_MS = 3000` khi đã warm).

#### [IOS-01] `ImageExportPlugin.shareImage` thiếu `NSPhotoLibraryAddUsageDescription` trong `Info.plist`
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:** `ios/App/App/Info.plist:1-124`, `ios/App/App/TuTapBridgeViewController.swift:573-585`
- **Nguyên nhân gốc & Tác động:** `shareImage` truyền URL file PNG vào `UIActivityViewController` (có sẵn nút **"Save Image" / Lưu hình ảnh** của iOS). `Info.plist` hiện không có key `NSPhotoLibraryAddUsageDescription`. Nếu người dùng bấm "Save Image" trong Share Sheet, iOS sẽ crash ngay lập tức với lỗi TCC privacy violation (`SIGABRT`) và có nguy cơ bị Apple App Store Review từ chối. (Ngoài ra, nếu `<input type="file" accept="image/*">` trong trang Admin được mở trên iOS và người dùng chọn "Take Photo", cần cân nhắc thêm `NSCameraUsageDescription` / `NSPhotoLibraryUsageDescription` nếu hỗ trợ upload ảnh từ iOS).
- **Hướng xử lý cho Codex:**
  1. Bổ sung vào `ios/App/App/Info.plist` key `NSPhotoLibraryAddUsageDescription` với mô tả tiếng Việt/Anh rõ ràng lý do lưu ảnh thẻ/trích dẫn/quẻ vào thư viện ảnh.
  2. Kiểm tra lại `scripts/patch-ios-info-plist.mjs` xem có ghi đè hoặc thiếu key nào không, và kiểm tra trên các luồng chọn tệp của iOS xem có cần `NSCameraUsageDescription` không (nếu tính năng admin upload ảnh có dùng trên iOS thì bổ sung rõ ràng).

#### [IOS-02] Cache audio Pháp thoại offline trên iOS dùng đuôi `.audio` khiến `AVPlayer` không nhận diện được định dạng
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:168-170, 185-189, 200`
- **Nguyên nhân gốc & Tác động:** `cacheURL(_:partial:)` ghi `let fileExtension = isRosaryWave ? ".wav" : ".audio"`. Chỉ file sóng chuỗi hạt giữ `.wav`, còn mọi bài pháp thoại (`.mp3`, `.m4a`, `.aac`) tải qua `cacheChunk` bị lưu thành `<sha256>.audio` và đưa vào `AVPlayerItem(url:)`. Khác với Media3 trên Android (đọc header/magic bytes), `AVURLAsset` / `AVPlayerItem(url:)` trên iOS phụ thuộc vào phần mở rộng của `file://` URL để suy ra `AVFileType`. Đuôi `.audio` khiến `AVPlayer` báo lỗi không phát được các bài pháp thoại đã tải offline trên iOS.
- **Hướng xử lý cho Codex:**
  1. Xác định đuôi file thực từ `key` URL (ví dụ `.mp3`, `.m4a`, `.aac`, `.wav`, `.ogg`, `.caf` theo allowlist phần mở rộng media hợp lệ) hoặc từ `Content-Type` / magic bytes khi ghi cache, thay vì cố định `.audio`.
  2. Với các file `.audio` cũ đã lỡ tải trên thiết bị người dùng (tương thích ngược bản cài cũ): trong `playbackURL(_:)` hoặc khi kiểm tra cache hit, nếu thấy `<hash>.audio` tồn tại thì kiểm tra magic bytes (ID3/`0xFF 0xFB` -> `.mp3`, `ftyp` -> `.m4a`, `RIFF` -> `.wav`) và migrate/rename nguyên tử sang đúng đuôi media (hoặc dùng `AVURLAsset` với `AVURLAssetHTTPHeaderFieldsKey` / symlink/rename hợp lệ) trước khi tạo `AVPlayerItem`.
  3. Cập nhật `tests/unit/audio/native-platform-parity.test.ts` để xác minh iOS không lưu file nhạc pháp thoại dưới đuôi `.audio`.

#### [IOS-03] Annotation `@objc(ScreenWakeLockPlugin)` gắn nhầm lên `DivinationHistoryPlugin`
- **Nền tảng:** iOS | **Mức độ:** High (đang được che bởi `registerPluginInstance`, nhưng sai runtime Obj-C)
- **Vị trí:** `ios/App/App/TuTapBridgeViewController.swift:248-249, 597-600, 648-650`
- **Nguyên nhân gốc & Tác động:** Dòng 597 đặt `@objc(ScreenWakeLockPlugin)` cho class `DivinationHistoryPlugin`, trong khi `ScreenWakeLockPlugin` (dòng 648) không có `@objc(...)`. Ở Obj-C runtime, `NSClassFromString("DivinationHistoryPlugin")` trả về `nil`, còn `NSClassFromString("ScreenWakeLockPlugin")` trả về `DivinationHistoryPlugin`. Nếu Capacitor auto-discovery hoặc bất kỳ bridge lookup nào dùng tên class Obj-C, hai plugin sẽ bị hoán đổi/không hoạt động.
- **Hướng xử lý cho Codex:**
  1. Đổi dòng 597 thành `@objc(DivinationHistoryPlugin)` và thêm `@objc(ScreenWakeLockPlugin)` ngay trên `public class ScreenWakeLockPlugin`.
  2. Bổ sung kiểm tra parity đơn giản trong unit test (đọc source Swift) để đảm bảo mọi `CAPBridgedPlugin` đều có `@objc(<Identifier>)` khớp với `identifier`.

#### [BRG-01] Trên iOS cold-start, `<dialog>` thông báo cập nhật / quyền thông báo đè lên màn hình splash `#app-startup` (3 giây)
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:**
  - `src/app.html:40-43, 85-87, 128`
  - `src/routes/+layout.svelte:166-172, 481-487, 506-510`
  - `src/lib/components/layout/NativeUpdatePrompt.svelte:55-56, 81-82`
  - `src/lib/components/notifications/NotificationPromptModal.svelte:159-162, 229-230`
- **Nguyên nhân gốc & Tác động:** Android ẩn `#app-startup` qua `data-native-startup="true"` (`StartupScreen` native tự vẽ splash), nhưng trên iOS `#app-startup` HTML hiển thị 3000 ms (`z-index: 10000`). Trong lúc đó `NativeUpdatePrompt` kiểm tra ngay lúc mount và `NotificationPromptModal` chạy sau 1800 ms; cả hai dùng `<dialog use:modalDialog>` gọi `dialog.showModal()`, đưa hộp thoại vào HTML **top layer** (nằm **trên** mọi `z-index`, kể cả `10000`). Kết quả là trên iOS, popup cập nhật hoặc xin quyền thông báo nhảy đè lên bức tranh khởi động trước khi splash tắt.
- **Hướng xử lý cho Codex:**
  1. Tạo trạng thái hoặc điều kiện chờ startup cover hoàn tất trong `+layout.svelte` (ví dụ `startupSplashDone` mặc định `true` trên web và Android native startup, trên iOS hoặc khi có `#app-startup` chỉ chuyển `true` sau khi splash gỡ xong / timeout an toàn).
  2. Truyền prop hoặc chặn hiển thị `NativeUpdatePrompt` và `NotificationPromptModal` cho tới khi `startupSplashDone === true` (nhưng vẫn có thể prefetch check `/api/app-version` hoặc trì hoãn mở `<dialog>` tới khi splash vừa tắt xong, không tăng request D1).
  3. Bổ sung unit/component test cho thứ tự: splash ẩn xong -> `NativeUpdatePrompt` (nếu có bản mới) -> `NotificationPromptModal`.

#### [BRG-02] Race condition khi resume app: `NotificationPromptModal` có thể bật trước và chặn `NativeUpdatePrompt`
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:**
  - `src/routes/+layout.svelte:481-487, 506-510`
  - `src/lib/components/notifications/NotificationPromptModal.svelte:164-169, 197-211`
  - `src/lib/components/layout/NativeUpdatePrompt.svelte:38-40, 55-56`
  - `src/lib/browser/native-app-update.ts:106-111`
- **Nguyên nhân gốc & Tác động:** Theo quy chuẩn dự án (`GEMINI.md` mục 5.7), hộp thoại Cập nhật Store phải ưu tiên hiện trước, đóng xong mới tới hộp thoại Quyền thông báo. Nhưng khi quay lại app từ nền (resume), `NotificationPromptModal` bắt sự kiện `document` `'visibilitychange'` đồng bộ và gọi ngay `checkAndPrompt()`, **trước** khi `watchNativeAppUpdates` nhận sự kiện async `'resume'`/`'appStateChange'` từ Capacitor để bật `checking = true` -> `nativeUpdateBlocksPermission = true`. Khi đó `NotificationPromptModal` thấy `blocked === false`, mở lên và đặt `notificationPromptVisible = true`, đảo ngược thứ tự ưu tiên và chặn ngược lại `NativeUpdatePrompt`.
- **Hướng xử lý cho Codex:**
  1. Đồng bộ nguồn sự kiện kích hoạt và/hoặc trạng thái `checking` đồng bộ khi app quay lại foreground:
     - `watchNativeAppUpdates` có thể lắng nghe thêm/hoặc đồng bộ với `visibilitychange` (hoặc `NativeUpdatePrompt` / `startup-notification-prompt.ts` quản lý hàng đợi tuần tự ở một owner chung) sao cho khi app vừa trở lại `visible`/`active` trên native, cờ `nativeUpdateBlocksPermission` được giữ `true` ngay lập tức (hoặc `NotificationPromptModal` đợi một microtask/chu kỳ kiểm tra update native hoàn tất trước khi quyết định mở).
     - Giữ nguyên nguyên tắc 1 request GET `/api/app-version` (không nhân đôi request khi cả `visibilitychange` và `appStateChange`/`resume` cùng bắn — dùng dedupe/cùng `checkOpening()` đang chạy).
  2. Viết unit test mô phỏng sự kiện `visibilitychange` + `resume` / `appStateChange` chứng minh `NativeUpdatePrompt` luôn chiếm quyền trước, và `NotificationPromptModal` chỉ mở sau khi update check xong (không có bản mới hoặc người dùng đã đóng popup cập nhật).

#### [BRG-03] Upload tệp (`body: file`) qua `CapacitorHttp` gửi 0 byte trên Android API 24–25 và rớt body khi `file.type` rỗng trên cả Android & iOS
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:**
  - `android/variables.gradle:2` (`minSdkVersion = 24`)
  - `node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/plugin/util/CapacitorHttpUrlConnection.java:193-197, 212-218`
  - `node_modules/@capacitor/ios/Capacitor/Capacitor/Plugins/CapacitorUrlRequest.swift:174-179, 215-221`
  - `src/lib/components/admin/articles/ArticleAdminModal.svelte:274-289`
  - `src/lib/components/admin/books/ChapterEditor.svelte:317-328`
  - `src/lib/components/audio/audio-admin-editor-helpers.ts:84-95`
- **Nguyên nhân gốc & Tác động:** Các màn quản trị gọi `fetch('/api/media', { method: 'POST', headers: { 'content-type': file.type, ... }, body: file })`. Qua lớp vá `fetch` của `CapacitorHttp`:
  - Trên Android API 24–25 (Android 7.0/7.1), `CapacitorHttpUrlConnection.setRequestBody` giải mã `bodyType.equals("file")` bên trong nhánh `if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)` và không có nhánh pre-Oreo -> gửi 0 byte.
  - Trên cả Android và iOS, nếu trình duyệt/WebView không nhận diện được MIME (`file.type === ""`, hay gặp với `.webp`, `.m4a`, hoặc chọn từ file picker hệ thống), cả Android (`if (contentType == null || contentType.isEmpty()) return;`) và iOS (`if contentType != nil`) đều **bỏ qua không ghi `httpBody`** dù vẫn gửi header `x-content-sha256` của nội dung thật, làm server từ chối/lỗi hash.
- **Hướng xử lý cho Codex:**
  1. Đọc kỹ `node_modules/@capacitor/android/.../CapacitorHttpUrlConnection.java`, `node_modules/@capacitor/ios/.../CapacitorUrlRequest.swift` và `native-bridge.js` để xác nhận định dạng body ổn định trên mọi API level (ví dụ: `FormData`, hoặc `CapacitorHttp.request` với `data` base64/binary, hoặc chuyển qua một helper chung tại `src/lib/browser/media-upload.ts` gọi đúng chuẩn Capacitor trên native + giữ `fetch` raw stream trên web, không trùng lặp logic ở 3 file admin).
  2. Luôn fallback `'content-type': file.type || inferMimeFromFileName(file.name) || 'application/octet-stream'` (khớp allowlist server `/api/media`) để không bao giờ gửi `content-type` rỗng.
  3. Viết unit test cho helper upload ở `src/lib/browser/media-upload.ts` kiểm tra fallback MIME rỗng và luồng native vs web.

#### [BRG-04] `AbortSignal` không hủy được request non-GET đang chạy qua `CapacitorHttp`
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:**
  - `capacitor.config.ts:30-32`
  - `src/lib/browser/native-api.ts:87-115`
  - `src/lib/browser/network-deadline.ts:11-33`
  - `node_modules/@capacitor/ios/Capacitor/Capacitor/assets/native-bridge.js:526-532`
- **Nguyên nhân gốc & Tác động:** Khi `CapacitorHttp` bật, `fetch` với các method non-GET và `fetchNativeJsonMutation()` gọi `CapacitorHttp.request(...)`. Capacitor JS bridge không gắn listener `AbortSignal` vào native HTTP task (chỉ kiểm tra `init.signal?.aborted` trước khi gọi ở dòng 97). Do đó `fetchWithDeadline` hoặc `AbortController` khi unmount/đổi tài khoản không thể hủy request mutation đang chạy; request vẫn chạy ngầm tới hết timeout native 12s, có thể ghi dữ liệu muộn hoặc nạp `Set-Cookie` sau khi người dùng đã hủy/đổi màn hình.
- **Hướng xử lý cho Codex:**
  1. Bọc `fetchNativeJsonMutation` bằng `Promise.race` với `init.signal` abort event để caller không bị treo chờ 12s khi UI đã hủy/timeout (đồng thời gắn request generation / principal guard ở tầng caller để kết quả trả muộn hoặc lỗi muộn bị bỏ qua an toàn; lưu ý `idempotency-key` hiện có vẫn được giữ nguyên để không gửi trùng mutation).
  2. Đối với các request có thể hủy trước khi nhận phản hồi, kiểm tra lại các caller trong `src/lib/browser/` (như `scripture-copying-api.ts`, `native-auth-transport.ts`) đảm bảo không xử lý kết quả hoặc thay đổi state phiên sau khi `signal.aborted` hoặc đổi tài khoản.

---

### Đợt 2 — Mức độ Medium (Lỗi ổn định, vòng đời, offline, âm thanh & widget)

#### [AND-06] `StartupActivity` thiếu `android:configChanges`
- **Vị trí:** `android/app/src/main/AndroidManifest.xml:132-140`; `StartupActivity.java:30-58`
- **Tác động:** Xoay màn hình/đổi kích thước gập máy trong khoảnh khắc trước khi `StartupActivity.finishBehindMain()` chạy sẽ hủy và tạo lại `StartupActivity`, gọi `startActivity(MainActivity)` lần thứ hai.
- **Hướng xử lý:** Thêm `android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"` (giống `MainActivity`) hoặc giữ trạng thái `started` bền vững qua `onSaveInstanceState`.

#### [AND-07] Dereference `getSystemService()` không kiểm tra `null`
- **Vị trí:**
  - `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaAudioPlugin.java:282-287` (`ActivityManager`, `PowerManager`)
  - `android/app/src/main/java/vn/quangtu/tutam/widgets/BuddhistCalendarWidgetProvider.java:500-508` (`AlarmManager`)
- **Hướng xử lý:** Kiểm tra `!= null` trước khi gọi method trên các system service; nếu `null` thì trả giá trị mặc định an toàn / bỏ qua lập lịch thay vì ném `NullPointerException`.

#### [AND-08] `PracticeWidgetProvider` decode toàn bộ sprite atlas tới 11 lần cho mỗi lần cập nhật widget
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/widgets/PracticeWidgetProvider.java:158-172, 204-262`
- **Tác động:** Trên API 31+, mỗi widget ID dựng 5 kích thước `RemoteViews`, decode lại `sac-moc-anh-kim-v1.webp` tới 11 lần đồng bộ trên thread nhận broadcast -> nguy cơ giật lag, OOM hoặc ANR trên máy RAM thấp.
- **Hướng xử lý:** Áp dụng cache bitmap đã cắt/resize (tương tự `BuddhistCalendarWidgetProvider.artwork()`) hoặc decode atlas 1 lần duy nhất cho mỗi lượt `updateAll` rồi trích các icon cần dùng.

#### [AND-09] Thiếu kiểm tra `intent == null` ở Widget Receivers và `getActivity() == null` / `isDestroyed()` ở nhiều Plugin
- **Vị trí:**
  - `BuddhistCalendarWidgetProvider.java:516`, `PracticeWidgetProvider.java:286`, `DharmaAudioWidgetProvider.java:204`
  - `StartupScreenPlugin.java:17, 25`; `AppSystemBarsPlugin.java:27, 45, 51, 76`; `PracticeHapticsPlugin.java:16`; `ExternalLinksPlugin.java:20, 42`; `ImageExportPlugin.java:53, 165`; `ReaderSpeechPlugin.java:205, 208`; `DharmaAudioPlugin.java:290`
- **Hướng xử lý:** Thêm `if (intent == null) return;` đầu `onReceive()`. Với các plugin gọi `getActivity()` (đặc biệt trong `main.post(...)` / `getBridge().execute(...)`), lưu `Activity activity = getActivity();` rồi kiểm tra `if (activity == null || activity.isFinishing() || activity.isDestroyed())` trước khi thao tác UI/Window/Activity và reject/resolve call phù hợp.

#### [AND-10] `ReaderSpeechPlugin` (Android) có thể crash nếu `TextToSpeech.getVoices()` lỗi hoặc `Voice.getLocale()` là `null`
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/ReaderSpeechPlugin.java:139, 168-172`
- **Hướng xử lý:** Bọc `engine.getVoices()` trong `try/catch (RuntimeException)` và kiểm tra `voice != null && voice.getLocale() != null` trong `selectOfflineVoice()`.

#### [AND-11] `PracticeSounds` gọi `MediaPlayer.pause()` / `start()` không bắt `IllegalStateException`
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/audio/PracticeSounds.java:110-119`, `DharmaAudioPlugin.java:67-78`
- **Hướng xử lý:** Bọc các chuyển đổi trạng thái `ambient` (`pause()`, `start()`, `isPlaying()`) trong `try/catch (IllegalStateException)` để không làm sập main thread khi `MediaPlayer` rơi vào trạng thái lỗi bất đồng bộ.

#### [AND-12] `DharmaAudioPlugin` (Android) chạy ticker 1 giây liên tục cả khi pause/idle & xóa file cache trước khi rename
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaAudioPlugin.java:47-49, 82, 274-276`
- **Hướng xử lý:**
  1. Chỉ post `ticker` khi `controller.isPlaying()` (hoặc khi có trạng thái phát/sleep timer đang chạy); dừng `main.removeCallbacks(ticker)` khi `pause`/kết thúc/rời foreground hoặc `handleOnDestroy()`.
  2. Trong `cacheChunk()`, đổi tên nguyên tử an toàn: rename file cũ sang `.bak` (hoặc ghi đè bằng `Files.move(..., REPLACE_EXISTING)` trên API 26+, hoặc backup-rename trên API 24–25) rồi mới xóa bản cũ sau khi `partial.renameTo(target)` thành công.

#### [IOS-04] `DharmaAudioPlugin` (iOS) `widgetFingerprint` bỏ qua `trackDuration()`, khiến Widget hiển thị `0:00`
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:201-212, 279, 800-805`
- **Nguyên nhân gốc & Tác động:** `beginSeek` gọi `publishWidget(force: true)` trước khi `AVPlayerItem.duration` tải xong (`0:00`), làm `widgetSavedAt = Date()`. Vài ms sau khi `.readyToPlay` trả duration thật và gọi `publish()`, `widgetFingerprint` không đổi nên `publishWidget` bỏ qua vì chưa quá 15 giây (hoặc bị đứng mãi ở `0:00` nếu đang pause).
- **Hướng xử lý:** Đưa duration đã làm tròn giây (`Int(trackDuration().rounded())`) vào `widgetFingerprint` để khi metadata duration sẵn sàng, widget tự động cập nhật ngay.

#### [IOS-05] `DharmaAudioPlugin.scheduleWidgetReload` trì hoãn 0.3s khi chạy `AudioPlaybackIntent` ở nền
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:764, 793-798`; `ios/App/Shared/DharmaAudioWidgetIntents.swift:11`
- **Nguyên nhân gốc & Tác động:** `widgetPerform` gọi `publishWidget(force: true)` -> `scheduleWidgetReload()` dùng `DispatchQueue.main.asyncAfter(deadline: .now() + 0.3)`. Khi chạy `AppIntent` từ widget ở nền, iOS có thể suspend tiến trình ngay sau khi `perform()` trả về, khiến `WidgetCenter.shared.reloadTimelines` không kịp chạy.
- **Hướng xử lý:** Khi gọi từ `widgetPerform` (hoặc chế độ immediate), gọi `WidgetCenter.shared.reloadTimelines(...)` trực tiếp ngay sau khi ghi snapshot vào `UserDefaults`, vẫn giữ debounce 0.3s cho các cập nhật liên tục từ player đang chạy foreground.

#### [IOS-06] `ReaderSpeechPlugin` (iOS) thiếu đồng bộ main thread trong `AVSpeechSynthesizerDelegate`
- **Vị trí:** `ios/App/App/ReaderSpeechPlugin.swift:90-102`
- **Hướng xử lý:** Đưa toàn bộ body của `speechSynthesizer(_:didStart:)`, `didFinish`, `didCancel` vào `DispatchQueue.main.async { ... }` để đồng nhất thread với `speak()`, `stop()`, `cancelCurrent()`, tránh data race trên `pending`, `active`, `activeID`.

#### [IOS-07] Gọi `NativeAudioSession.deactivate` quá nhanh giữa các chunk TTS và ngay lúc `.began` interruption
- **Vị trí:** `ios/App/App/ReaderSpeechPlugin.swift:55-56, 75`; `ios/App/App/DharmaAudioPlugin.swift:495-497`; `ios/App/App/NativeAudioSession.swift:16-20`
- **Hướng xử lý:**
  1. Trong `ReaderSpeechPlugin.speak()`, truyền cờ (ví dụ `deactivateAudioSession: false` vào `cancelCurrent()`) khi chuyển thẳng sang câu đọc mới để không gọi `setActive(false)` ngay trước `setActive(true)`.
  2. Trong `DharmaAudioPlugin.interrupted(.began)`, tạm dừng player (`player.pause(); intendedPlaying = false; publish()`) nhưng **không** gọi `NativeAudioSession.deactivate(self)` trong `.began` để iOS vẫn giao sự kiện `.ended` / `.shouldResume` đúng chuẩn.

#### [IOS-08] Thư mục cache audio offline `Application Support/DharmaAudio` chưa loại trừ khỏi iCloud Backup
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:162-171`
- **Tác động:** File audio tải lại được lưu trong `Application Support` bị sao lưu lên iCloud, dễ vi phạm App Store Review Guideline 2.23.
- **Hướng xử lý:** Đặt `isExcludedFromBackup = true` lên thư mục `DharmaAudio` ngay khi tạo trong `cacheURL` (tương tự cách đã làm ở `selectPrincipal`, `saveWidgetRecoveryQueue`, `saveWidgetPosition`).

#### [IOS-09] `DharmaAudioPlugin` (iOS) thiếu observer lỗi giữa chừng (`failedToPlayToEndTime`) và chưa khóa Remote Commands khi lần chuỗi hạt
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:200-217, 504-549`
- **Hướng xử lý:**
  1. Đăng ký thêm `NotificationCenter` cho `AVPlayerItem.failedToPlayToEndTimeNotification` (theo `generation` hiện tại) để cập nhật `errorMessage`, `intendedPlaying = false` và `publish()` nếu luồng mạng đứt sau khi đã `.readyToPlay`.
  2. Trong `command(_:action:)` và `changePlaybackPositionCommand`, đọc `queueID` / `isRosaryPlayback` bên trong `DispatchQueue.main.async` hoặc dùng trạng thái thread-safe, trả `.commandFailed` / `.noActionableNowPlayingItem` khi không hợp lệ, và cập nhật `isEnabled` cho `nextTrackCommand`, `previousTrackCommand`, `skipForwardCommand`, `skipBackwardCommand`, `changePlaybackPositionCommand` theo `!isRosaryPlayback`.

#### [IOS-10] `ImageExportPlugin.shareImage` (iOS) chưa chặn gọi trùng khi mở liên tiếp
- **Vị trí:** `ios/App/App/TuTapBridgeViewController.swift:527-589`
- **Hướng xử lý:** Tương tự `saveImage` (`pendingCall`), giữ trạng thái đang mở `shareCall` (hoặc khóa chống double-tap `isSharing`) để reject `EXPORT_BUSY` khi share sheet trước chưa đóng, tránh rò rỉ thư mục tạm `tu-tap-share-*` và promise không bao giờ settle.

#### [BRG-05] `remoteOrigin` đóng băng trong `src/hooks.client.ts` làm mất cache offline & lọc nội dung iOS sau khi đổi origin fallback
- **Vị trí:** `src/hooks.client.ts:29, 38-47, 92-97`; `src/lib/browser/url-fallback.ts:175, 199`; `src/lib/browser/native-auth.ts:190, 312`
- **Nguyên nhân gốc & Tác động:** `const remoteOrigin = new URL(resolveApiUrl('/api/health')).origin;` chỉ đọc 1 lần khi khởi tạo. Nếu app khởi động ở `https://quangtu.vn` rồi chuyển runtime sang `https://quangtu-web.quangtu-ansitoanthu.workers.dev`, `apiUrlOf()` trả về `null` cho mọi request sang `workers.dev`, vô hiệu hóa cả `withOfflineFallback` lẫn `availableContentResponse`.
- **Hướng xử lý:** Kiểm tra động bằng `NATIVE_BACKEND_ORIGINS.some(o => o === url.origin)` (hoặc đọc `new URL(resolveApiUrl('/api/health')).origin` tại thời điểm request) thay vì đóng băng `remoteOrigin` lúc mount. Bổ sung unit test cho `src/hooks.client.ts` khi đổi `quangtu_active_url` giữa phiên.

#### [BRG-06] Capacitor iOS `HttpRequestHandler` cắt sai `Set-Cookie` chứa dấu phẩy (`Expires=...`) và sync `httpCookieStore` bất đồng bộ
- **Vị trí:** `node_modules/@capacitor/ios/Capacitor/Capacitor/Plugins/HttpRequestHandler.swift:123-139`, `CapacitorCookieManager.swift:129-140`, `src/lib/browser/native-auth-transport.ts:19-20`
- **Nguyên nhân gốc & Tác động:** `CapacitorHttp` trên iOS split header `Set-Cookie` theo dấu `","` làm vỡ ngày `Expires=Tue, 01 Dec ...`, và đẩy cookie vào `WKWebsiteDataStore` bất đồng bộ sau `call.resolve()`. Nếu ngay sau login `fetchNativeJsonMutation` gọi request WebView phụ thuộc cookie hoặc backend trả cookie có `Expires`, cookie có thể lỗi hoặc race.
- **Hướng xử lý:**
  1. Kiểm tra lại toàn bộ response cookie từ backend `/api/auth/native-verify` xem có gửi `Expires` không (`Max-Age` không chứa dấu phẩy an toàn hơn, hoặc nếu giữ `CapacitorCookies` thì cân nhắc patch nhỏ/kiểm thử kỹ trong `scripts/patch-google-auth.mjs` tương tự cách dự án đang vá `GoogleAuth` và `LocalNotifications`, hoặc đảm bảo các mutation sau login đi qua `fetchNativeJsonMutation` với `CapacitorCookies` đọc cookie đúng và đợi sync nếu cần).
  2. Xác minh lại trên Simulator iOS thật (tạo test/verify trong `ios-verify.yml` nếu cần).

#### [BRG-07] Cử chỉ vuốt Back trên iOS dùng `window.history.length > 1` dễ kẹt ở index 0
- **Vị trí:** `src/lib/browser/native-back-button.ts:121-125, 136-138`
- **Nguyên nhân gốc & Tác động:** `history.length` chỉ tăng, không giảm khi `history.back()`. Nếu mở deep link vào một route con, đi tiếp rồi back về index 0 của route không phải `/`, vuốt Back tiếp sẽ gọi `window.history.back()` (không làm gì) thay vì fallback về `goto('/')`.
- **Hướng xử lý:** Theo dõi cờ/chỉ số `history.state` hoặc navigation index của SvelteKit (`afterNavigate` / `window.history.state`) để xác định chính xác còn trang trước trong phiên để `history.back()` hay cần `goto('/')`. Viết unit test cho `native-back-button.ts`.

#### [BRG-08] Google Sign-In trên iOS phụ thuộc cứng vào biến môi trường build-time `VITE_GOOGLE_IOS_CLIENT_ID`
- **Vị trí:** `src/lib/browser/native-auth.ts:18-20, 74-75`; `capacitor.config.ts:37`; `ios/App/App/Info.plist:117-120`
- **Tác động:** Nếu build local trên Mac quên đặt `VITE_GOOGLE_IOS_CLIENT_ID`, dù `capacitor.config.json` / `Info.plist` đã có `iosClientId` hoặc URL scheme `com.googleusercontent.apps.<id>`, JS vẫn chặn luôn với `GOOGLE_IOS_CONFIGURATION_REQUIRED`.
- **Hướng xử lý:** Giữ cấu hình chuẩn trong `scripts/build-mobile.mjs` / `capacitor.config.ts`, đồng thời cho phép `nativeGoogleClientId()` có fallback cấu hình công khai đã đóng gói hoặc đọc từ config nhất quán với `iosClientId` trong `capacitor.config.ts` (không phải secret), vẫn giữ guard báo lỗi khi thật sự trống.

---

### Đợt 3 — Mức độ Low & Vệ sinh cấu hình phát hành

1. **[AND-13] `DharmaAudioWidgetStore.java:72`:** So sánh `dataDir` chưa qua `.getCanonicalPath()` (như `DharmaAudioWidgetArtwork.java:66`), có thể fail nếu `/data/data/<pkg>` là symlink tới `/data/user/0/<pkg>`.
2. **[AND-14] `DivinationHistoryPlugin.java:20-25`:** Key dài tới 160 ký tự UTF-16 có thể ra tên file Base64 > 255 byte gây `ENAMETOOLONG` (nên hash SHA-256 như `DharmaAudioPlugin` hoặc giới hạn độ dài byte sau encode, đồng thời giữ tương thích đọc file cũ nếu có key ngắn).
3. **[AND-15] Vệ sinh Android nhỏ khác:**
   - `DharmaPlaybackService.java:287-288`: đặt `active = null` **trước** `publishWidget()` trong `onDestroy()`.
   - `AndroidManifest.xml:116, 128`: bỏ `CONFIGURATION_CHANGED` vô tác dụng trên manifest `<receiver>` (Android không gửi broadcast này cho manifest receiver).
   - `ExternalLinksPlugin.java:38`: kiểm tra `uri.getHost() == null || uri.getHost().isEmpty()` để chặn `https:///path`.
   - `StartupActivity.java:6-11`: xóa hàm chết `getReadableSince(int)` nếu không còn caller.
4. **[IOS-11] `TuTapBridgeViewController.swift:247-251`:** Đưa `recordNativeStartup(.imageExportReturned)` lên đúng ngay sau `registerPluginInstance(ImageExportPlugin())`.
5. **[IOS-12] `TuTapBridgeViewController.swift:688-700` (`ExternalLinksPlugin.openStore`):** Nếu `itms-apps://` mở thất bại (`opened == false`), fallback mở `https://apps.apple.com/app/id6829182305` trước khi reject.
6. **[IOS-13] Vệ sinh cấu hình Xcode & `Info.plist`:**
   - `ios/App/App.xcodeproj/project.pbxproj:251`: bỏ `WidgetAssets.xcassets` khỏi target `App` (để không nhân đôi asset widget vào `App.app`, chỉ giữ ở `CalendarWidget`).
   - `project.pbxproj:216`: đồng bộ `SystemCapabilities` thêm `com.apple.SignInWithApple` và đưa `App.entitlements` vào `PBXGroup` cho dễ kiểm tra trên Xcode.
   - `Info.plist:46-49`: cập nhật `UIRequiredDeviceCapabilities` từ `armv7` sang `arm64` cho iOS 15+.
   - Trước mỗi lần upload TestFlight/App Store mới của `1.0.3`, nhớ tăng `CURRENT_PROJECT_VERSION` (hiện đang là `1`).
7. **[IOS-14] `node_modules/@codetrix-studio/capacitor-google-auth/ios/Plugin/Plugin.swift` (qua `scripts/lib/ios-google-sdk-patch.mjs`):** Thay các force-unwrap `googleSignIn`, `user!`, `bridge!.viewController!`, `currentUser!` bằng `guard let` an toàn để tránh crash nếu nhận URL OAuth trước khi `initialize()` chạy.
8. **[BRG-09] Vệ sinh tầng Bridge/UI:**
   - `src/lib/browser/external-links.ts:14-20`: gọi `externalLinks.openBrowser` trên cả iOS (vì `ExternalLinksPlugin.openBrowser` đã được cài trên iOS) thay vì bỏ qua chỉ dùng `window.open`.
   - `src/lib/browser/durable-reminders.ts:25-26`: thêm guard `if (nativePlatform() !== 'android') return;` bên trong `replaceDurableReminderPlan` và `clearDurablePersonalReminders` để an toàn với caller tương lai.
   - `src/lib/components/layout/NativeStartupNotificationPrompt.svelte`: kiểm tra lại nếu chắc chắn đã bị `NotificationPromptModal.svelte` thay thế hoàn toàn thì xin phép dọn dead code (lưu ý quy tắc mục 11: không tự xóa file khi chưa hỏi người dùng).
   - `src/lib/browser/native-back-button.ts:83-100`: sắp xếp đóng modal/overlay cũ theo z-index/thứ tự hiển thị thay vì thuần `reverse()` theo DOM order.

---

## 4. Thứ tự triển khai khuyến nghị cho Codex

1. **Bước 1 (Khắc phục lỗi khởi động, dialog & upload — Đợt 1 Bridge/UI):** Sửa `[BRG-01]`, `[BRG-02]`, `[BRG-03]`, `[BRG-04]`. Chạy unit tests liên quan + `npm run check`.
2. **Bước 2 (Khắc phục lỗi crash/kẹt/bảo mật Android — Đợt 1 Android):** Sửa `[AND-01]`, `[AND-02]`, `[AND-03]`, `[AND-04]`, `[AND-05]`. Viết/chạy Android JVM unit test (nếu môi trường có Gradle/JDK) hoặc xác minh qua CI `android-emulator-verify.yml`.
3. **Bước 3 (Khắc phục lỗi crash/offline audio/plugin iOS — Đợt 1 iOS):** Sửa `[IOS-01]`, `[IOS-02]`, `[IOS-03]`. Chạy `tests/unit/audio/native-platform-parity.test.ts` và xác minh Xcode/CI `ios-verify.yml`.
4. **Bước 4 (Đợt 2 — Medium):** Xử lý `[AND-06..12]`, `[IOS-04..10]`, `[BRG-05..08]`.
5. **Bước 5 (Đợt 3 — Low & Sync cuối):** Dọn cấu hình/hygiene Đợt 3, chạy đầy đủ `npm test` (core gate) và `npm run build:mobile` để đồng bộ `android/` và `ios/`.
6. **Bước 6 (Nghiệm thu thiết bị thật / CI):** Ghi rõ phần cần kiểm chứng trên thiết bị Android/iOS thật (quyền `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, Save Image trên Share Sheet iOS, phát audio offline trên iOS, widget cold-start play trên Android, upload file từ API 24–25).


---

## 5. Bổ sung rà soát sâu đợt 2 (Cập nhật lúc 18:36 — 27/11/2026)

> **Cập nhật trạng thái kiểm thử & đối chiếu sau đợt sửa đầu của Codex (`18:02–18:16`):**
> - Đã chạy mở rộng toàn bộ các suite còn lại: `test:unit` (**3532 passed, 1 skipped**), `test:pwa` (**30 passed**), `test:auth` + `test:api` (**235 passed**), `test:server` (**164 passed**), `test:jobs` (**14 passed**), `test:migration` (**9 passed, 2 skipped**), `test:deployment` (**167 passed**), `test:worker` (**55 passed**).
> - **Phát hiện 1 regression đang FAIL thực tế** trong `npm run test:copying-editor` (`tests/component/practice/ios-reminder-permission.browser.spec.ts` — 1 failed / 415 passed).

### Regression cần xử lý ngay (Đợt sửa trước làm gãy test)

#### [REG-01] `tests/component/practice/ios-reminder-permission.browser.spec.ts:72` đang FAIL sau chỉnh sửa `NotificationPromptModal.svelte`
- **Nền tảng:** iOS (và test component gate) | **Mức độ:** High (đang làm fail `npm run test:copying-editor` / `npm test`)
- **Vị trí:**
  - `tests/component/practice/ios-reminder-permission.browser.spec.ts:54-76`
  - `src/lib/components/notifications/NotificationPromptModal.svelte:52-92, 158-221`
- **Triệu chứng xác minh (chạy lại 2 lần đều fail nhất quán):** Test `"keeps the startup permission prompt behind an active album and rechecks on foreground after it closes"` đạt kiểm tra ban đầu (`active` được gọi với `false` khi `album` mở), nhưng sau khi `album.hidden = true` và bắn `document.dispatchEvent(new Event('visibilitychange'))`, `.notification-modal-card` vẫn là `null` suốt timeout `vi.waitFor` (2853 ms).
- **Hướng xử lý cho Codex:** Kiểm tra nguyên nhân gốc trong `NotificationPromptModal.svelte` sau diff `18:02` (đặc biệt luồng `checkGeneration` / `onVisibilityChange` + `AppWeb.handleVisibilityChange` đồng thời bắn `visibilitychange` + `appStateChange`, hoặc điều kiện `hasBlockingOverlay` / `mounted` / `visibilityState`), sửa đúng nguyên nhân gốc và xác minh cả `ios-reminder-permission.browser.spec.ts` lẫn `startup-prompts.browser.spec.ts` cùng pass 100%.

---

### Đợt 4 — Offline Storage, IndexedDB, Audio, PDF Reader & Đồng bộ đám mây

#### [OFF-01] Phụ thuộc cứng `window.caches` (CacheStorage) làm gãy tải English Pack, Cập nhật nội dung và Tải sách offline trên iOS WKWebView
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:**
  - `capacitor.config.ts:21-26` + `ios/App/App/Info.plist` (chạy dưới scheme `capacitor://localhost`, không có `WKAppBoundDomains` -> WKWebView không cung cấp `window.caches`)
  - `src/lib/browser/english-pack.ts:67, 109, 118-120` (`downloadEnglishPack()` gọi thẳng `await caches.open(CACHE)` không kiểm tra `typeof caches !== 'undefined'`; `fetchEnglishChapters()` bắt lỗi làm `cache = undefined` nên không bao giờ lưu offline trên iOS)
  - `src/lib/browser/offline-content-packages.ts:12-15, 106-107, 115-118` (`saveContentPackage()` ném `offline_content_storage_unavailable` khi `caches` không khả dụng dù IndexedDB `offline-content-index.ts` đã là nguồn lưu chính)
  - `src/lib/browser/session-cover.ts:118-125` (gọi từ `content-update-client.ts:146, 176, 179`, gọi thẳng `await caches.open(CACHE)`)
  - `src/lib/browser/native-api-cache.ts:98-107, 123-125` (gọi từ `offline-books-sync.ts:181, 187, 189`, ném `offline_book_cache_unavailable`)
- **Tác động:** Trên iOS, tính năng tải gói tiếng Anh, cập nhật nội dung thủ công và tải sách offline đều thất bại hoàn toàn; các chương tiếng Anh đọc online không lưu được offline.
- **Hướng xử lý:** Bổ sung fallback lưu vào IndexedDB (hoặc dùng trực tiếp `offline-content-index` / store IndexedDB cùng chuẩn) khi `typeof caches === 'undefined'`; cho phép `saveContentPackage()` commit vào IndexedDB mà không bắt buộc projection sang CacheStorage. Giữ nguyên contract và dữ liệu bản cài cũ trên Android/Web.

#### [OFF-02] Cả 4 IndexedDB singleton đều thiếu `database.onclose` -> lỗi `InvalidStateError` vĩnh viễn sau khi iOS đưa app vào nền
- **Nền tảng:** iOS (chính), Android/Web | **Mức độ:** High
- **Vị trí:**
  - `src/lib/browser/offline-audio-database.ts:184-218` (`openOfflineAudioDatabase`)
  - `src/lib/browser/offline-pdf-database.ts:76-107` (`openOfflinePdfDatabase`)
  - `src/lib/browser/offline-content-index.ts:24-44` (`openDatabase`)
  - `src/lib/browser/talk-catalog-cache.ts:144-178` (`openDatabase`)
- **Nguyên nhân gốc & Tác động:** Các hàm mở DB chỉ reset biến singleton `databasePromise` / `dbPromise` trong `onversionchange`, `onerror`, `onblocked` mà **không gắn `database.onclose`**. Trên iOS WKWebView, khi app bị suspend hoặc WebKit storage daemon khởi động lại, handle `IDBDatabase` bị đóng và phát `onclose`. Singleton tiếp tục trả handle đã đóng khiến mọi lệnh `.transaction(...)` ném `InvalidStateError` cho tới khi người dùng tắt hẳn app mở lại.
- **Hướng xử lý:** Trong `request.onsuccess` ở cả 4 module, gán `database.onclose = () => { databasePromise = undefined; };` (hoặc `dbPromise = null`). Cân nhắc retry mở lại DB 1 lần khi bắt `DOMException` tên `InvalidStateError`.

#### [PDF-01] `PdfCanvasReader.svelte` đóng băng `generation` trong `onMount()` -> mọi nút Thử lại / nối mạng đều tự hủy và treo mãi ở 0%
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/components/reader/PdfCanvasReader.svelte:1265, 1310-1318, 1360, 1424, 1442, 1494, 1513-1522, 1893-1898, 1922`
- **Nguyên nhân gốc & Tác động:** `const generation = ++documentGeneration;` chỉ chạy 1 lần trong `onMount()` (dòng 1265), nằm ngoài `start()`. Cả 3 đường retry (`handleOnline`, nút "Thử kết nối lại", nút "Thử lại") đều tăng `documentGeneration += 1` rồi gọi `start()`/`retryStart()`. Trong `start()`, biểu thức `generation !== documentGeneration` lập tức `true` khiến quá trình nạp PDF thoát im lặng, xóa thông báo lỗi và treo mãi ở màn "Đang tải PDF… 0%".
- **Hướng xử lý:** Chuyển `const generation = ++documentGeneration;` vào **bên trong `start()`**, hủy `loadingTask` cũ trước khi tạo mới, và bỏ thao tác tăng `documentGeneration` rời rạc ngoài `start()`. Viết component test cho luồng lỗi -> bấm Thử lại / sự kiện `online`.

#### [PDF-02] Fallback tải đầy đủ PDF khi lỗi range-stream làm rò rỉ `PDFDocumentLoadingTask`, bộ nhớ PDF và Web Worker
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/components/reader/PdfCanvasReader.svelte:1423-1443, 1559-1565`
- **Nguyên nhân gốc & Tác động:** Khi range-stream lỗi, dòng 1432 tạo `fallbackTask = pdfjs.getDocument({ data: new Uint8Array(buf), cMapUrl: '/vendor/pdfjs/cmaps/' })` nhưng: (1) không gán lại vào `loadingTask` nên unmount không gọi `destroy()`, (2) bỏ thiếu `worker: getPdfjsWorker(pdfjs)` khiến `pdfjs-dist` sinh thêm `PDFWorker` mới không bao giờ terminate, (3) nếu unmount khi `fallbackTask.promise` đang chạy thì `if (disposed) return;` mà không `destroy()` `fallbackTask`, và (4) dòng 1426 fallback sang `effectiveUrl` không qua `resolvePdfRequestUrl()`.
- **Hướng xử lý:** Destroy `task` cũ, gán `loadingTask = fallbackTask`, truyền `worker: getPdfjsWorker(pdfjs)`, gọi `void fallbackTask.destroy()` nếu `disposed || generation !== documentGeneration`, và đi qua `resolvePdfRequestUrl(effectiveUrl)`.

#### [PDF-03] `pdfjs-dist` 6.2.108 thiếu `wasmUrl` và `standardFontDataUrl` (thiếu tài nguyên `wasm/` & `standard_fonts/` trong `static/vendor/pdfjs/`)
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/components/reader/PdfCanvasReader.svelte:1397-1406, 1432-1435`; `static/vendor/pdfjs/` (chỉ có `pdf.worker.min.mjs`, `LICENSE`, `cmaps/`)
- **Nguyên nhân gốc & Tác động:** Ở `pdfjs-dist` 6.2.108 (`node_modules/pdfjs-dist/legacy/build/pdf.mjs:15173-15208, 21584-21603`), `useWasm` mặc định là `true` và `BaseBinaryDataFactory.fetch()` ném lỗi khi trang PDF cần giải mã JPX/JPEG2000, JBIG2, ICC profile hoặc standard-14 font không nhúng nếu thiếu `wasmUrl` / `standardFontDataUrl`.
- **Hướng xử lý:** Đồng bộ `wasm/` và `standard_fonts/` từ `node_modules/pdfjs-dist/` vào `static/vendor/pdfjs/` (và bảo đảm `build-mobile.mjs` đóng gói đủ) rồi truyền `wasmUrl: '/vendor/pdfjs/wasm/'`, `standardFontDataUrl: '/vendor/pdfjs/standard_fonts/'` vào cả 2 lời gọi `pdfjs.getDocument()` (hoặc tắt rõ `useWasm: false` nếu có chủ đích không dùng WASM và đã kiểm chứng các PDF hiện có).

#### [SYN-01] Khóa tắc đầu hàng (Head-of-line poison-pill) ở các outbox Tu tập & Đọc kinh
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:**
  - `src/lib/browser/practice-session-outbox.ts:179-203` (operation bị 4xx vĩnh viễn nằm mãi ở index `0`, chặn toàn bộ session sau)
  - `src/lib/browser/practice-log-outbox.ts:108-122, 155-177` (lỗi 4xx vĩnh viễn trên batch đầu ném lỗi không cách ly và không có backoff -> bắn lại liên tục mỗi lần `visibilitychange`/`online`/`SESSION_CHANGE_EVENT`)
  - `src/lib/browser/reading-activity-client.ts:826-939` (mọi 4xx khác 409 như 400/404/422 ném lỗi ở dòng 938, chặn toàn bộ hàng đợi tiến độ đọc & ghi chú phía sau)
- **Tác động:** Một bản ghi ngoại tuyến hỏng/bị từ chối 4xx làm tê liệt vĩnh viễn việc đồng bộ mọi dữ liệu mới về sau và gây spam API lặp.
- **Hướng xử lý:** Cách ly (quarantine/dead-letter) các lỗi 4xx vĩnh viễn (`400`, `404`, `422` — loại trừ `401`, `403`, `408`, `429`) để các bản ghi hợp lệ phía sau vẫn drain bình thường; thêm exponential backoff cho lỗi tạm thời trong `practice-log-outbox.ts`.

#### [SYN-02] `cloud-sync-coordinator.ts` `pull()` làm sống lại mục đã xóa cục bộ sau khi `push()` lỗi & race với `push()` đồng thời
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/browser/cloud-sync-coordinator.ts:66-83, 116-155`; `src/lib/browser/storage-contract.ts:226-298`; `src/lib/browser/practice-storage.ts:273-284`
- **Nguyên nhân gốc & Tác động:** `pendingTombstones` chỉ giữ trên RAM; khi `push()` thất bại lúc offline và sau đó `pull()` chạy trước `push()` (`practice-storage.ts:273-284`), `applyAggregateSyncSnapshot()` gộp dữ liệu server mà không áp dụng tombstone cục bộ rồi gọi `advanceBaseline()`, làm các mục người dùng vừa xóa offline sống lại vĩnh viễn. Ngoài ra `pull()` gọi thẳng `client.push()` ngoài khóa `pushInProgress`, dễ ghi đè chéo `optimisticBaseline`.
- **Hướng xử lý:** Tuần tự hóa `pull()` và `push()` theo từng principal trong hàng đợi của coordinator; lọc bản ghi server kéo về theo `pendingTombstones` / baseline diff cục bộ trước khi gộp và nâng baseline (cân nhắc lưu bền vững `pendingTombstones` theo principal).

#### [OFF-03] `AudioPlayerController.seek()` không xóa `pendingResumeTarget`, làm nhảy ngược về mốc cũ trước `loadedmetadata`
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/audio-player-controller.ts:420-430, 595-599, 614-636`
- **Hướng xử lý:** Khi người dùng chủ động gọi `seek()`, gọi `this.clearPendingResume()` để hủy mốc resume đang chờ (tách cờ nội bộ nếu `seek()` được gọi bởi chính bước khôi phục resume).

#### [OFF-04] Xóa album Pháp thoại offline không xóa file cache trên đĩa của native `DharmaAudio`
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/audio-player-controller.ts:454-468`; `offline-audio-database.ts:292-328`; `native-talk-audio.ts:23-37`; `AudioCatalog.svelte:505-519`
- **Tác động:** UI báo đã giải phóng dung lượng (0 MB trong IndexedDB) nhưng hàng chục/trăm MB file audio đã migrate sang disk cache của plugin native vẫn nằm lại mãi trên máy.
- **Hướng xử lý:** Bổ sung method `evictCache({ keys })` trên cả Android `DharmaAudioPlugin.java` và iOS `DharmaAudioPlugin.swift`, gọi dọn các URL track không còn thuộc album offline nào trong `deleteOfflineAlbum()`.

#### [PDF-04] `pdf-gesture-controller.ts` làm lệch `transformOrigin` mỗi frame khi pinch-zoom và kẹt scale vĩnh viễn khi chạm 3 ngón
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/pdf-gesture-controller.ts:49-80`
- **Nguyên nhân gốc & Tác động:** (1) Mỗi frame `touchmove` đọc `getBoundingClientRect()` đã bị scale của frame trước rồi gán vào `transformOrigin` (tọa độ local chưa scale) gây nhảy giật vòng lặp; (2) Chạm ngón thứ 3 khi `active === true` đặt `active = false` mà không gọi `clearPreview()`/`finishPinch()`, khiến khung PDF kẹt mãi `transform: scale(...)`.
- **Hướng xử lý:** Tính `originX`/`originY` một lần duy nhất trong `onTouchStart` trước khi scale; khi `active === true` mà `event.touches.length !== 2`, gọi `finishPinch(0)` trước khi return.

#### [PDF-05] `offline-pdf-library.ts` ẩn sạch các file PDF người dùng đã tải offline khi mạng bị timeout / 5xx trên native
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/offline-pdf-library.ts:47-50`
- **Hướng xử lý:** Truyền `readDownloads` ở dòng 49 thay vì `async () => []` khi rơi vào nhánh `serviceUnavailable`/`timedOut`.

#### [SYN-03] `article-views-outbox.ts` có thể bắn tới 500 request ghi D1 tuần tự ngay khi có mạng lại
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/article-views-outbox.ts:44, 49-59, 88-127, 165-183`
- **Hướng xử lý:** Đặt giới hạn số request mỗi đợt flush + cooldown (hoặc gom trùng theo `articleId`), và xử lý đúng trường hợp response offline-mock `{ ok: true }` không chứa `so_luot` để tránh xoay vòng thất bại.

#### [SYN-04] `personal-events-sync.ts` lưu trạng thái tạm `'syncing'` vào `localStorage`, dễ bị treo kẹt khi đổi tài khoản hoặc bị OS kill app
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/personal-events-sync.ts:258-261`
- **Hướng xử lý:** Chỉ giữ trạng thái `'syncing'` trong bộ nhớ (suy ra từ `inFlight`), chỉ persist `'pending'`/`'synced'`/`'conflict'`/`'error'` vào `localStorage`.

#### [OFF-05] Các lỗi mức Low về Offline/PDF/Catalog
1. `src/lib/browser/offline-audio-database.ts:109-113`: `readableTrack()` gán nhầm `title: local.title` (tên album) đè lên `record.title` (tên bài giảng).
2. `src/lib/browser/content-catalogs.ts:183, 205-222, 260-273`: khối làm mới `VIEWS_CACHE_KEY` kiểm tra `if (navigator.onLine)` nằm **bên trong** `if (navigator.onLine === false)` nên không bao giờ chạy.
3. `src/lib/browser/pdf-offline-downloads.ts:211-232`: khi tải qua fallback `input.sourceUrl` thành công nhưng thiếu `Content-Length`, dòng 231 lại probe `fetchUrl` đã thất bại thay vì URL thành công.
4. `src/lib/browser/pdf-crop.ts:128-152`: không giải phóng backing store `<canvas>` (`canvas.width = 0; canvas.height = 0;`) trong `finally`, dễ tích tụ bộ nhớ GPU trên iOS WKWebView khi lướt PDF dài.

---

### Đợt 5 — Nghiệp vụ cốt lõi, Chép kinh (IME), Lịch Âm/Nhắc nhở, Đọc kinh & Tu tập

#### [FEAT-01] Kẹt nút Back / vuốt Back trên trang `/kinh-sach` khi chưa mở sách nào
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/routes/kinh-sach/+page.svelte:534`; `src/lib/components/library/ReaderBoundary.svelte:1461-1465`; `src/lib/browser/native-back-button.ts:144-150`
- **Nguyên nhân gốc & Tác động:** `/kinh-sach` luôn mount `<ReaderBoundary article={selectedArticle} />` ngay cả khi `selectedArticle === null`. Listener `quangtu:reader-back` trong `ReaderBoundary` không kiểm tra `if (!article) return;`, luôn gọi `event.preventDefault(); back();`. Kết quả: trên trang danh mục Kinh sách, bấm nút Back cứng Android hoặc vuốt cạnh trái iOS đều vô tác dụng, người dùng bị kẹt.
- **Hướng xử lý:** Thêm `if (!article) return;` ở đầu `onReaderBack` trong `ReaderBoundary.svelte:1461`. Viết test hồi quy cho Back trên `/kinh-sach` lúc chưa mở bài và lúc đang mở bài.

#### [FEAT-02] Giao diện Tiếng Anh gắn cờ Thọ Khang Bảo Giám cho **mọi ngày trong năm** (làm tràn 64 thông báo iOS và spam nhắc nhở)
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/components/lunar/lunar-events.ts:346-358`; `src/lib/data/lunar-events-en.json:97-100`; caller `src/lib/browser/practice-reminder-service.ts:327, 515`
- **Nguyên nhân gốc & Tác động:** Ở nhánh `isEn === true`, `en29 = ABSTINENCE_DAYS_EN["${month}-29"]` được tra cho **tất cả các ngày trong tháng**, rồi nhánh fallback `enDay || en29` khiến mọi ngày không kiêng (như mùng 2, 4, 10, 20...) đều lấy nội dung ngày 29 và đánh dấu `kiengDam` + `isEvent = true` cho 354/355 ngày trong năm. Hậu quả: lịch Trang chủ đỏ cả tháng, iOS sinh ~90 thông báo âm lịch trong 45 ngày làm tràn giới hạn 64 thông báo, Android lập lịch nhắc sai mỗi ngày.
- **Hướng xử lý:** Chỉ tra `en29`/`en30` khi đúng `monthLength === 29 && lunar.day === 29`; mọi ngày khác chỉ tra `enDay`. Viết unit test kiểm tra các ngày thường âm lịch ở locale `'en'` phải trả `kiengDam === null`.

#### [FEAT-03] Lỗi tràn giới hạn 64 thông báo cục bộ iOS khi đồng bộ lại nhắc nhở (hủy cũ **sau** khi thêm mới)
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:** `src/lib/browser/practice-reminder-service.ts:611-629`; `node_modules/@capacitor/local-notifications/ios/Sources/LocalNotificationsPlugin/LocalNotificationsPlugin.swift:169-185`
- **Nguyên nhân gốc & Tác động:** `performReminderSync()` giới hạn `batch.length <= capacity` (64), nhưng gọi `scheduleUnifiedNotifications(batch)` (dòng 625) **trước** khi gọi `cancelUnifiedNotifications(obsolete)` (dòng 628). Khi đổi cấu hình hoặc sang ngày mới có ID mới, tổng số pending trên `UNUserNotificationCenter` tạm thời vọt lên > 64 (tới 128), khiến iOS âm thầm xóa bớt các thông báo mới hợp lệ có thời điểm bắn muộn hơn mà không báo lỗi; sau đó dòng 628 mới hủy các ID cũ.
- **Hướng xử lý:** Trên iOS, hủy danh sách ID nhắc nhở lỗi thời (`pending.filter(item => !nextIds.has(item.id))`) **trước** khi gọi `scheduleUnifiedNotifications(batch)` để tổng số pending không bao giờ vượt 64. Viết unit test kiểm tra thứ tự `cancel` trước `schedule` trên iOS.

#### [FEAT-04] Chép kinh chế độ chữ mờ (Ghost-Tracing) trên iOS bác bỏ phím dấu Telex/VNI tiếng Việt
- **Nền tảng:** iOS (và bàn phím Telex/VNI không qua `isComposing`) | **Mức độ:** High
- **Vị trí:** `src/lib/components/RichCopyEditor.svelte:145, 297-323`; `src/lib/browser/copying-layout.ts:86`; `src/lib/domain/practice/copying-ghost-format.ts:318, 412-434`
- **Nguyên nhân gốc & Tác động:** Bàn phím Telex/VNI gốc của iOS gửi `beforeinput` với `inputType === 'insertText'`, `isComposing === false`. Ở chế độ `tracing`, `RichCopyEditor` gọi `event.preventDefault()`, chèn ngay chữ có dấu từ bản mẫu rồi `$effect` chạy `target.replaceChildren(fragment)` + đặt lại selection. Hành động thay DOM này xóa trạng thái âm tiết của `UITextInput` trên iOS, khiến phím bỏ dấu kế tiếp (`aa`, `dd`, `s/f/r/x/j`, hoặc `1-9`) đến như ký tự thô và bị `reconcileGhostInput` báo lỗi đỏ (`mismatch: true`) gần như ở mọi từ tiếng Việt.
- **Hướng xử lý:** Trong `reconcileGhostInput` (hoặc `RichCopyEditor.before`), nhận diện và bỏ qua an toàn phím bổ trợ Telex/VNI tương ứng với dấu/thanh vừa được tự động khớp ở âm tiết hiện tại, hoặc chỉ snap/thay DOM sau ranh giới âm tiết khi gõ tiếng Việt. Viết test mô phỏng chuỗi `beforeinput` `insertText` Telex iOS (`d-d-a-f`, `p-h-a-a-t-j`).

#### [FEAT-05] Race `compositionend` -> `compositionstart` trong `RichCopyEditor` để sót chữ IME bị từ chối trong DOM
- **Nền tảng:** Android & iOS (đặc biệt Android Gboard / Samsung Keyboard) | **Mức độ:** High
- **Vị trí:** `src/lib/components/RichCopyEditor.svelte:132-136, 188-196, 257-276`
- **Nguyên nhân gốc & Tác động:** `endComposition()` hoãn `flushPendingComposition()` qua `setTimeout(..., 0)`. Nếu IME gõ nhanh bắn `compositionstart` cho từ tiếp theo trước macrotask đó, `startComposition()` gọi `flushPendingComposition()` (rollback `value` nhưng chưa kịp vẽ lại DOM) rồi gán ngay `composing = true` (dòng 265) trước khi Svelte `$effect` chạy. Khi `$effect` chạy, dòng 136 thấy `composing === true` nên thoát sớm -> DOM giữ nguyên chữ sai lệch với state.
- **Hướng xử lý:** Khi `flushPendingComposition()` phát hiện `nativeText !== next` (hoặc cần đồng bộ DOM), render lại DOM và khôi phục selection **đồng bộ** trước khi `startComposition()` bật lại `composing = true`.

#### [FEAT-06] Link `intent://` trên Android âm thầm hỏng ở Góp ý Email, Feedback Modal và link Facebook/Messenger tác giả
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `src/routes/ca-nhan/+page.svelte:595-606, 649-668`; `src/lib/components/feedback/FeedbackEmailModal.svelte:90-98`; `node_modules/@capacitor/android/.../Bridge.java:422-428`
- **Nguyên nhân gốc & Tác động:** Các luồng trên gán chuỗi `intent://...#Intent;...;end` vào `window.location.href`. `Bridge.launchIntent(Uri)` của Capacitor gọi `new Intent(Intent.ACTION_VIEW, url)` thay vì `Intent.parseUri`, ném `ActivityNotFoundException` và nuốt lỗi im lặng. Bấm Góp ý qua Email hoặc Facebook/Messenger tác giả trên Android không có phản hồi.
- **Hướng xử lý:** Dùng trực tiếp `mailto:` cho email trên Android (hoặc intent qua plugin nếu cần) và gọi `openExternalBrowser(url)` (`ExternalLinks` plugin hiện có) cho link `facebook.com` và `m.me`.

#### [FEAT-07] `LePhatScreen` (Lễ Phật tự động) tạo lại `setInterval` mỗi giây/mỗi lần chạm, đóng băng khi vào nền và mất rung trên iOS
- **Nền tảng:** Android & iOS (haptics iOS) | **Mức độ:** High
- **Vị trí:** `src/lib/components/practice/le-phat/LePhatScreen.svelte:88, 96, 166-172, 288-306, 364-366`
- **Nguyên nhân gốc & Tác động:** (1) `$effect` đọc `$state` `count` và `autoPaceRemaining` rồi ghi đè `autoPaceRemaining` mỗi giây -> hủy và khởi tạo lại `setInterval` mỗi giây và mỗi cú bấm; (2) `handleVisibilityChange` không xử lý `hidden` để tạm dừng nhạc/mõ hay tính lại thời gian theo đồng hồ thực (`Date.now()`); (3) `handleProstrate` gọi `navigator.vibrate(55)` thay vì `triggerHaptic()` nên iOS không rung.
- **Hướng xử lý:** Đọc `autoPaceRemaining` qua `untrack(...)`, tính nhịp theo mốc `nextFireAtMs` thực tế, xử lý `visibilitychange === 'hidden'` cho audio/timer, và dùng `triggerHaptic('medium')`.

#### [FEAT-08] `ThanhTinhScreen` mất WakeLock vĩnh viễn sau 1 lần vào nền & bộ đếm SOS 2 phút bị đóng băng trong nền
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/components/practice/thanh-tinh/ThanhTinhScreen.svelte:169-186, 257-262, 728-735`; `src/lib/browser/wake-lock.ts:98-101`
- **Nguyên nhân gốc & Tác động:** `wake-lock.ts` tự nhả wake lock khi `document.visibilityState === 'hidden'`, nhưng `ThanhTinhScreen` giữ cờ `wakeLockActive = true` không bao giờ reset khi vào nền và không gọi lại `holdWakeLock()` khi quay lại foreground. Ngoài ra `startSosAlarm()` giảm `sosAlarmSecondsLeft -= 1` bằng `setInterval` không theo mốc thời gian thực.
- **Hướng xử lý:** Bỏ cờ `wakeLockActive` bị lệch trạng thái (dựa vào `wakeLock.request()`), gọi lại `holdWakeLock()` ở sự kiện foreground khi đang phát audio/SOS, và tính `sosAlarmSecondsLeft` từ mốc `deadlineMs = Date.now() + 120_000`.

#### [FEAT-09] `book-translator.ts` cache vĩnh viễn bản tiếng Việt khi dịch lỗi & lặp hậu tố `_en_en` ở key cache chương
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/browser/book-translator.ts:70, 144, 157-172, 293-301, 318-325, 361`
- **Nguyên nhân gốc & Tác động:** (1) Khi mất mạng/rate-limit, `translateChunk()` trả về nguyên văn tiếng Việt, `getOrTranslateContent()` vẫn lưu bản chưa dịch đó vào RAM & IndexedDB dưới ngôn ngữ `'en'`, làm người dùng bị kẹt bản tiếng Việt vĩnh viễn; (2) `getOrTranslateChapters()` truyền `${bookId}_chapters_${targetLang}` vào `getCachedTranslation`/`setCachedTranslation` vốn tự nối thêm `_${lang}` -> sinh key `${bookId}_chapters_en_en`, lệch với `preloadBookTranslations` (`${bookId}_chapters_en`).
- **Hướng xử lý:** Trả cờ lỗi từ `translateChunk()` để không lưu cache khi có chunk dịch thất bại; truyền `${bookId}_chapters` (không lặp `_${targetLang}`) vào hàm cache.

#### [FEAT-10] `NameCopying` (Chép danh hiệu Phật) tự nhảy dòng sớm ở chữ `"Phật"` trước phím `j` Telex, rơi chữ `"J"` sang dòng sau
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/domain/practice/name-copying.ts:43, 63-65`; `src/lib/components/practice/name-copying/NameCopying.svelte:101-112, 234-235`
- **Hướng xử lý:** Chỉ tự động snap/chuyển dòng ở từ cuối khi khớp đủ dấu + thanh điệu chính xác (hoặc khi có khoảng trắng/Enter/blur), và dùng CSS `text-transform: uppercase` thay vì ghi đè `value` in hoa mỗi phím làm nhảy con trỏ khi sửa giữa dòng.

#### [FEAT-11] `ReaderBoundary` rò rỉ rAF auto-scroll + Blob URL (`quangTuVideoBlobUrls`, `bookImageUrls`), và auto-scroll nhảy tụt xuống đáy sau khi vào nền
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/components/library/ReaderBoundary.svelte:29, 324, 354, 398-406, 667-674, 1476`; `src/lib/components/practice/reader/PracticePreview.svelte:357-373`
- **Hướng xử lý:** Gọi `stopAutoScroll()`, `revokeMissionImageUrls(bookImageUrls)` và `URL.revokeObjectURL(...)` cho `quangTuVideoBlobUrls` khi thay thế map và trong `onDestroy`; kẹp `delta` frame (`Math.min(100, Math.max(0, time - autoFrameTime))`) và dừng auto-scroll khi `visibilitychange === 'hidden'`.

#### [FEAT-12] Đổi nhạc thiền giữa phiên (`onMusicTrackChange`) có thể làm rò rỉ nhạc native phát nền sau khi đóng phiên thiền
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/routes/tu-tap/+page.svelte:4657-4693`
- **Hướng xử lý:** Kiểm tra lại `meditationEvidenceHandle === evidenceHandle` và phiên chưa `completed`/`cancelled` sau `await audio?.setMeditationTrack(...)` (nếu đã đóng thì gọi `audio?.stopAll()`); gọi `stopMeditationTickers()` khi chuyển sang native meditation; không tự play thoáng qua khi đang `phase === 'paused'`.

#### [FEAT-13] `ambient-sound.ts` không tắt kênh `'cue'` (chuông/bát xoay) trên Android khi `stop()` & xung đột `AVAudioSession` trên iOS
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/ambient-sound.ts:215-225, 244-252`; `src/lib/browser/practice-sound-native.ts:9-11`
- **Hướng xử lý:** Gửi `{ channel: 'cue', stop: true }` trong `stop()` khi `currentType === 'bowl'`; bổ sung xử lý `visibilitychange` cho luồng non-native và kiểm soát xung đột phát song song trên iOS.

#### [FEAT-14] `PracticePreview` chia sẻ đường dẫn `https://localhost` / `capacitor://localhost` không mở được trên máy khác
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/components/practice/reader/PracticePreview.svelte:406-422`
- **Hướng xử lý:** Đổi `location.href` thành `resolvePublicUrl(location.pathname + location.search)` giống `ReaderBoundary.svelte:739`.

#### [FEAT-15] Các lỗi mức Low về Chép kinh, Thông báo tiếng Anh & Câu pháp hàng ngày
1. `src/routes/tu-tap/chep-kinh/+page.svelte:191-197, 304-318`: dọn `ghostMismatchTimer` (`clearGhostMismatch()`) trong `onDestroy`.
2. `src/lib/browser/practice-reminder-service.ts:337`: chuỗi `"Âm lịch"` đang bị hardcode trong thông báo tiếng Anh (`Lunar ${day}/${month}` khi `isEn`).
3. `src/lib/components/home/DailyDhammapadaCard.svelte:16` & `src/lib/data/daily-dharma-quotes.ts:284-289`: dùng giờ địa phương `new Date()` thay vì giờ Việt Nam `getVietnamNow()` và không làm mới khi qua nửa đêm (`calendar-day-rollover.ts`).


---

### Đợt 6 — Native Auth, Backend API Contract, Service Worker & Ngân sách D1 (Cập nhật lúc 18:37)

#### [API-01] `appleRequest()` dùng `redirect: 'error'` bị Cloudflare Workers (`workerd`) ném lỗi trước khi gửi — làm gãy 100% Đăng nhập Apple & Xóa tài khoản Apple trên iOS
- **Nền tảng:** iOS (Production Cloudflare Worker) | **Mức độ:** Critical / High
- **Vị trí:**
  - `src/lib/server/auth/apple-authorization.ts:62-71` (dòng 65: `redirect: 'error'`)
  - Caller: `src/routes/api/auth/native-verify/+server.ts:89-92`, `src/lib/server/services/account-deletion.ts:37, 44-45`
  - Bằng chứng cùng repo: `src/lib/server/auth/native-token-verification.ts:11-20` & `tests/server/native-provider-transport.test.js:6-22` đã ghi rõ `workerd` từ chối `redirect: 'error'` trước khi gửi request.
  - Lý do unit test lọt: `tests/unit/apple-authorization.test.ts:42-43` mock `fetch` trong Node Vitest và assert `expect(init.redirect).toBe('error')` mà không đi qua `workerd` `new Request()`.
- **Tác động:** (1) Mọi lần Sign in with Apple trên iOS trả `HTTP 503` tại `stage: 'apple_authorization'` vì `performAppleLogin()` gửi `authorizationCode`; (2) Mọi yêu cầu Xóa tài khoản Apple trả `HTTP 503 (apple_authorization_unavailable)`, vi phạm App Store Guideline 5.1.1(v).
- **Hướng xử lý:** Thay `redirect: 'error'` tại `src/lib/server/auth/apple-authorization.ts:65` bằng `redirect: 'manual'` (hoặc tái dùng `providerFetch`), chủ động reject khi `response.status >= 300 && response.status < 400` (kèm cancel body), cập nhật `tests/unit/apple-authorization.test.ts:43` và thêm test `new Request(...)` trong `tests/server/native-provider-transport.test.js`. *(Lưu ý: đây là sửa backend dùng chung nên cần đối chiếu phạm vi trước khi deploy production theo `AGENTS.md` mục 0.9.)*

#### [API-02] `hooks.client.ts` + `offline-bundled-resolver.ts` giả lập `HTTP 200 OK` cho `/api/session` khi gặp lỗi 5xx / Timeout / rớt mạng — xóa sạch `csrfToken` và xả cache riêng
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/hooks.client.ts:49-77, 92-97`; `src/lib/browser/native-api-cache.ts:159-176`; `src/lib/browser/offline-bundled-resolver.ts:468-485`; `src/lib/stores/session.svelte.ts:129-133, 184-220, 274-283`
- **Nguyên nhân gốc & Tác động:** `hooks.client.ts:68` chỉ rethrow `AbortError` (không rethrow `TimeoutError` từ `requestDeadline()` hay `TypeError` mạng) rồi rơi vào `resolveOfflineBundledResponse('/api/session')`, trả về `200 OK` với bản `tutam_native_session` (cố tình không có `csrfToken`) hoặc `{ authenticated: false }`. Kết quả: (1) Người dùng đang đăng nhập bị ghi đè `csrfToken = null` nhưng `verification = 'verified'` làm hỏng các thao tác ghi sau đó; (2) Nếu không có `tutam_native_session`, session bị xác nhận giả là khách và xóa sạch cache danh mục Pháp thoại riêng (`selectTalkCatalogPrincipal(null, 'guest', true)`).
- **Hướng xử lý:** Bỏ nhánh trả `200 OK` giả cho `/api/session` trong `src/lib/browser/offline-bundled-resolver.ts:468-485` (trả `null` hoặc `503`), và loại trừ `/api/session` cùng `/api/health` khỏi `withOfflineFallback` trong `src/hooks.client.ts:93`.

#### [D1-01] `NotificationBell` bắn **2 lần liên tiếp** `GET /api/notifications/read-state` (`staleTime: 0`) mỗi lần mở lại app / đóng hộp thoại hệ thống
- **Nền tảng:** Android & iOS | **Mức độ:** High (Ngân sách D1)
- **Vị trí:** `src/lib/components/notifications/NotificationBell.svelte:171-222, 570-577` (mount toàn cục qua `SiteHeader` -> `MasterShell`)
- **Nguyên nhân gốc & Tác động:** Đăng ký `resume = () => { if (document.visibilityState !== 'hidden') void syncReadState(true); }` lên **cả** `document.visibilitychange` lẫn `window.focus` (và `online`), với `force = true` (`staleTime: 0`). Khi quay lại app, hai sự kiện bắn liền nhau -> lần 2 bật `readSyncQueued = true; readRefreshQueued = true`, chạy ngay **2 request HTTP giống hệt nhau = 4 câu SQL D1** mỗi lần resume (kể cả khi chuông đang đóng hoặc khi vừa đóng popup quyền hệ thống).
- **Hướng xử lý:** Bỏ listener `window.focus` thừa ở `NotificationBell.svelte:570-577`, dùng `force = false` (tôn trọng `staleTime: 60_000`) khi resume nền — hoặc chỉ sync khi `isOpen` / có `pendingReadIds` chưa gửi — và không xếp hàng thêm lượt đọc trùng khi một lượt đọc mới đang chạy.

#### [D1-02] `AudioPlayerController` bắn `PUT /api/player-sync` trên **mọi lần ẩn app**, kể cả khi người dùng chưa từng mở Pháp thoại
- **Nền tảng:** Android & iOS | **Mức độ:** High (Ngân sách D1)
- **Vị trí:** `src/lib/browser/audio-player-controller.ts:184-205, 1504-1540` (khởi tạo toàn cục trong `MasterShell.svelte:13`)
- **Nguyên nhân gốc & Tác động:** `onVisibilityChange` (`hidden`) và `onPageHide` luôn gọi `void this.pushRemoteSync(true)` (`force = true` bỏ qua throttle 30s) mà không kiểm tra xem có trạng thái player nào thay đổi không. Mỗi lần khóa màn hình/chuyển app của người dùng đã đăng nhập tốn **2 lượt đọc D1** (hoặc **2 đọc + 1 ghi D1** nếu chưa từng có dòng `player_sync`). Kết hợp `[D1-01]`, mỗi chu kỳ ẩn -> mở lại app tốn **6–7 câu SQL D1**.
- **Hướng xử lý:** Thêm cờ `dirty` trong `AudioPlayerController` (chỉ bật khi vị trí nghe/lịch sử/thư viện thay đổi cục bộ, tắt sau khi sync/hydrate) và bỏ qua `pushRemoteSync()` khi `!dirty`.

#### [D1-03] Đăng xuất & Xóa tài khoản giữ nguyên cookie phiên đã thu hồi (`preserveSessionCookie: true`) -> tốn 1 D1 JOIN trên mọi request trong 14 ngày
- **Nền tảng:** Android & iOS | **Mức độ:** Medium-High (Ngân sách D1)
- **Vị trí:** `src/lib/components/auth/SessionStatus.svelte:183-188`; `src/routes/ca-nhan/+page.svelte:698-705, 721-731, 792-800`; `src/lib/server/http/api-handler.ts:252-263, 279`; `src/lib/server/auth/sessions.ts:11-23`
- **Nguyên nhân gốc & Tác động:** Client luôn gửi `{ preserveSessionCookie: true }` nên server thu hồi bản ghi D1 nhưng **không** gửi `Set-Cookie: __Host-quangtu_session=; Max-Age=0` và client cũng không xóa cookie. Trong suốt 14 ngày (`Max-Age=1209600`), mọi request từ khách sau khi đăng xuất vẫn gửi cookie cũ, buộc `loadSession()` chạy 1 D1 SQL `JOIN auth_sessions INNER JOIN app_users` thay vì return `null` sớm.
- **Hướng xử lý:** Khi đang giữ khóa `beginNativeAuthMutation()` (đã tuần tự hóa với login đồng thời), xóa cookie `__Host-quangtu_session` của origin hiện tại qua `CapacitorCookies.deleteCookie` sau khi server xác nhận logout/delete (hoặc bỏ `preserveSessionCookie: true` khi đã được lease bảo vệ).

#### [API-03] `purgeServiceWorkers()` không bao giờ chạy trên native (để sót SW cũ trên Android `https://localhost`) & bộ lọc xóa cache có nguy cơ xóa dữ liệu offline bền vững
- **Nền tảng:** Android (chính) | **Mức độ:** Medium
- **Vị trí:** `src/routes/+layout.svelte:324-339`; `src/lib/browser/pwa-registration.ts:4-5, 32, 48-57, 67-70`
- **Nguyên nhân gốc & Tác động:** (1) `+layout.svelte:324` bọc `if (!native) { void registerPwa(...); }` làm nhánh `if (isNativeApp()) { await purgeServiceWorkers(); }` trong `pwa-registration.ts:67-70` thành code chết. Máy Android nâng cấp từ bản cũ từng đăng ký SW sẽ bị SW cũ chặn `/`, `/_app/immutable/*`, `/offline-bundled-articles.json`; (2) `purgeServiceWorkers()` (dòng 55) xóa **mọi** cache không nằm trong `durableContentCaches` thay vì chỉ xóa `quangtu-sveltekit-*`, nên nếu được gọi sẽ xóa nhầm `tutam-api-v2-public`, `tutam-practice-audio-v1`, `tutam_quangtu_videos_cache_v1`, `tutam-public-comments-v2`.
- **Hướng xử lý:** Giới hạn xóa cache trong `pwa-registration.ts:32, 55` chỉ với `name.startsWith('quangtu-sveltekit-')`, sau đó gọi `purgeNativeServiceWorkers()` (hoặc `registerPwa()`) khi `native === true` trong `+layout.svelte:324`.

#### [API-04] `offline-bundled-resolver.ts` trả `200 OK []` giả cho `/api/articles/:id/comments`, làm xóa sạch bình luận đã lưu offline khi mạng chập chờn
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/offline-bundled-resolver.ts:443-449`; `src/hooks.client.ts:62-71`; `src/lib/browser/session-csrf.ts:126-135`; `src/lib/components/comments/CommentsPanel.svelte:214-233`
- **Hướng xử lý:** Trả `null` hoặc `503` thay vì `200 OK []` cho `/api/articles/:id/comments` trong `offline-bundled-resolver.ts:444-449` để `CommentsPanel` rơi vào fallback đọc `savedComments(path)` và giữ nguyên cache cũ.

#### [API-05] `POST /api/phap-bao/claim` bỏ thiếu `session` trong `enforcePublicWriteOrigin()`, chấp nhận `'X-CSRF-Token': 'public'` cho thao tác ghi D1 đã đăng nhập
- **Nền tảng:** Android & iOS | **Mức độ:** Medium (Bảo mật CSRF)
- **Vị trí:** `src/lib/server/http/api-handler.ts:502-515`; `src/lib/components/phap-bao/PhapBaoModal.svelte:436-448`
- **Hướng xử lý:** Truyền `session` vào `enforcePublicWriteOrigin(request, env, requestId, session)` tại `api-handler.ts:503`, đồng thời cập nhật `PhapBaoModal.svelte:439` gửi CSRF token phiên thật (`requireBrowserCsrf()`) khi đã đăng nhập (cẩn trọng tương thích ngược với bản app đã phát hành trước khi siết server!).

#### [API-06] Lệch contract `native-api-cache.ts` (`Cache-Control: no-store`, JSON camelCase cho `/api/articles/:id`, và nguy cơ rò rỉ riêng tư ở `CACHEABLE_PATHS`)
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/native-api-cache.ts:30-36, 129-132`; `src/lib/server/http/responses.ts:13`; `src/lib/browser/offline-books-sync.ts:187`
- **Hướng xử lý:**
  1. Xóa `/api/practice/(?:leaderboard|campaigns)` khỏi `CACHEABLE_PATHS` (`native-api-cache.ts:35`) vì hai endpoint này chứa dữ liệu riêng theo viewer (`isOwnProfile`, `joined`, `?includeDrafts=1`).
  2. Trong `offline-books-sync.ts:187`, lưu đúng dạng `ArticleRow` snake_case (hoặc đi qua `offline-content-packages`) thay vì lưu object camelCase `LibraryArticle` dưới key `/api/articles/${book.id}`.
  3. Nếu cần cache runtime cho khách/non-admin ở `/api/articles*` và `/api/phap-bao`, gắn `Cache-Control: public, ...` có điều kiện `!session || session.role !== 'admin'` tương tự `/api/talks` (`api-handler.ts:1357-1361`).

#### [API-07] Lỗi edge-case xóa tài khoản Apple & full-scan D1 `/api/app/stats` (Low-Medium)
1. `src/routes/ca-nhan/+page.svelte:693-731`: `handleDeleteAccount()` giữ khóa `beginNativeAuthMutation()` xuyên suốt lúc đợi `authorizeAppleAccountDeletion()` và `requireBrowserCsrf()`, khiến nếu phiên hết hạn giữa lúc xác thực Apple thì `refreshBrowserSession()` bị khóa không gọi được `/api/session` -> nên nhả khóa trước bước re-auth Apple rồi giữ lại ngay trước POST retry.
2. `src/routes/api/app/stats/+server.ts:7-50` & bản trùng lặp chết ở `src/lib/server/http/api-handler.ts:614-617, 1517-1561`: chạy `SELECT COUNT(*)` / `COUNT(DISTINCT visitor_id_hash)` quét toàn bảng trên mỗi Worker cold start / cache miss 30 phút và bỏ qua kiểm tra `runtime.migrationSealed`. Nên chuyển sang dòng counter tổng hợp sẵn, kiểm tra `migrationSealed`, và dọn bản trùng lặp (khi được duyệt xóa).

---

### Đợt 7 — Mobile UI, CSS, Safe Area, Dark Mode, Font/Assets & Cử chỉ chạm (Cập nhật lúc 18:37)

#### [UI-01] Chữ toast/thông báo & badge **không đọc được trong Dark Mode** (độ tương phản ~1.5:1)
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:**
  - `tokens.css:232` đảo `--brown-dark` thành màu kem sáng `#e8d0a8` ở Dark Mode, trong khi các toast sau giữ cứng `color: #fff`:
    - `src/lib/components/reader/ReaderToast.svelte:16` (`.reader-toast`)
    - `src/lib/styles/library.css:137` (`.share-notice`)
    - `src/lib/components/audio/AudioCatalog.svelte:1446` (`.pt-share-toast`)
    - `src/lib/components/comments/CommentsPanel.svelte:567` (`.comments__notice`)
    - `src/routes/+page.svelte:455-457` (`.admin-notice`)
  - Nền vàng `--gold` (`#d4a84b`) / gradient `--gold, --brown` đi với `color: #fff` (~2.1:1 ở Dark Mode):
    - `src/lib/components/audio/AudioMiniPlayer.svelte:1866-1885` (`.pt-mp-error-toast`)
    - `src/lib/styles/guide-page.css:619-620` (`.guide-step__number`), `src/lib/components/phap-bao/PhapBaoModal.svelte:1978-1979` (`.pb-congrats-badge`)
    - `src/lib/styles/library.css:151` (`.reader-boundary__action`), `src/lib/components/audio/AudioResumePrompt.svelte:77`, `src/lib/components/reader/ReaderMediaModal.svelte:371-372, 390-391`
- **Hướng xử lý:** Dùng `background: var(--text); color: var(--bg);` (như `QuoteCardModal.svelte:510-511`) hoặc `color: var(--bg)` cho toast `--brown-dark`, và `color: var(--on-gold)` trên nền `--gold`.

#### [UI-02] `AudioMiniPlayer`, nút khôi phục player & form bình luận bị `MobileBottomNav` che khuất ở màn hình ngang / tablet (`>= 769px`)
- **Nền tảng:** Android & iOS (màn hình ngang, iPhone Pro Max landscape, iPad/tablet) | **Mức độ:** High
- **Vị trí:** `src/lib/styles/master-shell.css:719-721` (ép hiện `.qts-bottom-nav` `z-index: 950` ở mọi bề rộng khi `data-native-app='true'`); `src/lib/components/audio/AudioMiniPlayer.svelte:1080-1084, 1378-1383, 2490-2495, 2570`; `src/lib/components/comments/CommentsPanel.svelte:569, 605-607`
- **Hướng xử lý:** Bổ sung rule `:global(:root[data-native-app='true'])` nâng đáy `.pt-mini-player`, `.pt-mp-restore-float`, `.comment-form-panel` lên `calc(var(--nav-base-h) + env(safe-area-inset-bottom, 0px))` ở mọi viewport (khớp `MasterShell.svelte:203-205`).

#### [UI-03] Thanh tìm kiếm sticky `/kinh-sach` trượt chui ra sau Header trên iPhone có tai thỏ / Dynamic Island
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:** `src/lib/styles/library.css:173, 236` (hardcode `top: 56px` và `top: calc(56px + 48px)` dưới `768px`, trong khi `.nav` ở `master-shell.css:891-897` cao `calc(56px + var(--app-safe-top))` ≈ 88–115px)
- **Hướng xử lý:** Đổi `56px` thành `var(--site-header-height, calc(56px + var(--app-safe-top, env(safe-area-inset-top, 0px))))` giống `src/routes/phap-thoai/+page.svelte:643`.

#### [UI-04] Thiếu hoặc ghi đè `safe-area-inset` trên màn hình Thiền ngang, Trình đọc, Modal Pháp bảo, PDF & Toast
- **Nền tảng:** iOS & Android | **Mức độ:** High
- **Vị trí:**
  - `MeditationScreen.svelte:717-718`: `@media (max-height: 520px)` đặt `padding-block: 8px;` xóa mất `--app-safe-top` -> che tiêu đề dưới status bar khi xoay ngang.
  - `ReaderBoundary.svelte:1940, 2107-2109, 2414` & `PhapBaoModal.svelte:1308-1314, 2409`: thiếu `var(--app-safe-top)` trên tablet/landscape và dùng raw `env(safe-area-inset-top)` thay vì `var(--app-safe-top)` (mất fallback iOS 32px và lệch Android `data-native-insets='true'`).
  - `PdfCanvasReader.svelte:2146`: `.pdf-bookmark-panel` thiếu `padding-bottom: env(safe-area-inset-bottom, 0px)`.
  - `PdfAnnotations.svelte:339`: `.pdf-annotation-panel` hardcode `top: 116px`/`104px` không cộng `var(--app-safe-top)`.
  - `ReaderToast.svelte:16, 18`, `AudioCatalog.svelte:1446`, `CommentsPanel.svelte:567`, `AudioMiniPlayer.svelte:1859`, `+page.svelte:469`: toast cố định `bottom: 18px/28px/90px` không tính `env(safe-area-inset-bottom)` (bottom nav iPhone tai thỏ cao `62 + 34 = 96px`) và `--audio-player-height`.
- **Hướng xử lý:** Chuẩn hóa toàn bộ dùng `var(--app-safe-top, env(safe-area-inset-top, 0px))` ở top và `calc(var(--nav-base-h) + env(safe-area-inset-bottom, 0px) + ...)` ở bottom.

#### [UI-05] `scroll-lock.ts` không chặn được cuộn nền / rubber-band bounce trên iOS WKWebView
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:** `src/lib/browser/scroll-lock.ts:4-34` (chỉ đặt `overflow: hidden !important` lên `html, body`)
- **Hướng xử lý:** Khi khóa lần đầu trên iOS, lưu `window.scrollY`, khóa `body` bằng `position: fixed; top: -${y}px; left: 0; right: 0; width: 100%;` kèm `overscroll-behavior: none`, và khôi phục `window.scrollTo(0, y)` khi chủ sở hữu cuối cùng nhả khóa.

#### [UI-06] Font & Asset đóng gói: `Be Vietnam Pro` thiếu `@font-face` / lệch tên hiển thị & Google Fonts ngoài hỏng khi offline
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:**
  - `assets/fonts/be-vietnam-pro-*.ttf` được đóng gói vào cả Android và iOS nhưng không có `@font-face` nào trong `src/`; `ca-nhan/+page.svelte:377-379, 1874` hiển thị `"Be Vietnam Pro"` rơi về `sans-serif`, còn `ReaderBoundary.svelte:116, 123` / `PracticePreview.svelte:153` map key `'be-vietnam-pro'` sang `var(--font-app)` (`San Francisco`).
  - `src/app.html:20-25` gọi `https://fonts.googleapis.com` cho `Literata` & `Merriweather` (không có bản local trong `static/fonts/`), gây lỗi DNS/mạng lúc khởi động offline và fallback về Georgia.
- **Hướng xử lý:** Đồng nhất `ca-nhan/+page.svelte` với `var(--font-app)` (hoặc khai báo `@font-face` cho `/assets/fonts/be-vietnam-pro-*.ttf`), và đóng gói cục bộ `Literata`/`Merriweather` hoặc bỏ tag `<link>` Google Fonts trong `CAPACITOR_BUILD=1`.

#### [UI-07] Override `<select>` toàn cục xuống `11.25px` & nhiều input/select/textarea nhỏ hơn `16px`
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/styles/ui-refresh.css:135-145` (`:root body select:not([multiple]) { font-size: var(--font-size-label); }` đè `.category-select` `16px`); cùng các field `< 16px` tại `guide-page.css:247` (14.5px), `ca-nhan/+page.svelte:4142` (13.5px), `RosaryScreen.svelte:438` (14px), `PdfCanvasReader.svelte:2142, 2151` (11.25–12px), `PdfAnnotations.svelte:339` (12px), `LePhatScreen.svelte:1516, 1528` (12.5–13px), `BuddhaProfileDialog.svelte:115` (14px), `tu-tap/chep-kinh/+page.svelte:1685, 1693` (12–13px).
- **Hướng xử lý:** Bỏ `font-size: var(--font-size-label)` khỏi `ui-refresh.css:143` và chuẩn hóa các ô nhập/chọn di động dùng `var(--font-size-input)` (`>= 16px`). *(Lưu ý khớp yêu cầu QA về chữ quá nhỏ trong nhật ký `17:45`.)*

#### [UI-08] Một số khung thông báo / nút giữ màu sáng cứng không hỗ trợ Dark Mode
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `ReaderMediaModal.svelte:335-338, 412-414, 440-442`; `PdfCanvasReader.svelte:2242-2243` (`.pdf-capability-message`, `.pdf-capability-error`); `PdfAnnotations.svelte:339` (`.orphan-message`); `ca-nhan/+page.svelte:2540-2541` (`.cn-feedback-badge-top`) & `4041-4044` (`.cn-btn-apple` đen tuyền không viền bị chìm vào nền tối).
- **Hướng xử lý:** Thay màu hex cứng bằng token ngữ nghĩa (`var(--bg2)`, `var(--card)`, `var(--border)`, `color-mix` với `var(--danger-text)`/`var(--green-ok)`) hoặc thêm override `[data-theme='dark']`.

#### [UI-09] `100vh` / `80vh` chưa có `dvh` fallback dễ bị cắt dưới thanh hệ thống / bàn phím ảo
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `ReaderBoundary.svelte:2206` (`.toc-modal-sheet` `height: 80vh; max-height: 85vh`, thiếu `safe-area-inset-bottom` ở `.toc-modal-list`); `PracticePreview.svelte:844`; `PracticeSession.svelte:454, 470`; `chinh-sach-bao-mat/+page.svelte:281`.
- **Hướng xử lý:** Bổ sung `100dvh` / `80dvh` / `85dvh` ngay sau `vh` và đệm đáy `env(safe-area-inset-bottom, 0px)` cho `.toc-modal-list`.

#### [UI-10] Các nút tương tác chính trên di động nhỏ hơn chuẩn vùng chạm `44×44px`
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:**
  - `PdfCanvasReader.svelte:2109, 2117` (`.pdf-pager-btn`, `.pdf-zoom-btn` 32–36px; `.pdf-bookmark-close-btn` 24px `!important`; `.pdf-bookmark-del-btn` 30px `!important`; `.pdf-quote-floating-btn` 32px)
  - `ReaderBoundary.svelte:2084, 2086` (`.toc-search-clear` 16×16px, `.toc-search-input` 28px)
  - `PhapBaoModal.svelte:2431-2444` (`.pb-btn-header-action`, `.pb-close-btn` co về 32×32px ở `<= 680px`)
  - `AudioMiniPlayer.svelte:1313-1319` (`.pt-mp-circle-action-btn` 38×38px bị sót ngoài block 44px)
  - `PdfAnnotations.svelte:339` (nút 34px), `chep-kinh/+page.svelte:1667, 1685` (nút phân trang 32px, đóng draft 28px), `+layout.svelte:551-571` (`.pwa-update-banner button` 30px), `ca-nhan/+page.svelte:4000-4007` (`.cn-auth-alert-close` ~22px), `ReaderMediaModal.svelte:435, 443` (36px), `ContinueReadingShelf.svelte:303` (36px).
- **Hướng xử lý:** Nâng tối thiểu `44×44px` (hoặc mở rộng vùng chạm bằng pseudo-element `::before` nếu cần giữ gọn hình hiển thị).

#### [UI-11] Lỗi cử chỉ chạm & kéo thả trên mobile (`swipe-right-dismiss.ts`, `practice-fab-controller.ts`, `gestures.ts`)
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:**
  - `src/lib/browser/swipe-right-dismiss.ts:25-66` (trên `.pt-mini-player`, `.pt-mp-restore-float`): không bỏ qua điểm chạm sát mép trái (`clientX < 24`) -> xung đột cử chỉ vuốt Back hệ thống iOS/Android; thiếu `touch-action: pan-y` nên dễ bị WebView hủy `pointercancel`.
  - `src/lib/browser/practice-fab-controller.ts:8-18, 51-57`: kẹp `y` tới `8px` không tính `--app-safe-top` (kéo được FAB chui vào tai thỏ/Dynamic Island), và `availableViewport()` không trừ `.pt-mini-player` -> sau khi kéo, inline style đè quy tắc nâng FAB trên mini-player.
  - `src/lib/browser/gestures.ts:27-66` (`createRosaryGestureController`): thiếu `pointercancel`, không lọc `isPrimary`/`pointerId`, không kiểm tra `dx` khi tính tap.
- **Hướng xử lý:** Chặn `clientX < 24` và đặt `touch-action: pan-y` trong `swipe-right-dismiss.ts`; tính safe-top và chiều cao `.pt-mini-player` trong `practice-fab-controller.ts`; thêm dọn `pointercancel` + guard `pointerId`/`dx` trong `gestures.ts`.

#### [UI-12] Lỗi Low về hiệu năng `backdrop-filter` trên native & affordance hover
1. `src/lib/styles/ui-refresh.css:147-153` (`select:not([multiple])`) & `src/lib/styles/settings-hub.css:98-106` (`.settings-section`, `.reminder-master-row`) vẫn bật `backdrop-filter: blur(22px)` khi `data-native-app='true'` — bổ sung vào danh sách tắt blur trong `interaction-performance.css` với nền `var(--card)` để tránh giật khung hình WebView.
2. `src/lib/components/audio/AudioCatalog.svelte:1243-1244`: `.pt-card-thumb-play` chỉ hiện khi `:hover` — bọc trong `@media (hover: hover)` hoặc hiển thị badge nhẹ cố định trên màn hình cảm ứng.


---

### Đợt 8 — Đối chiếu đa nền tảng (Lịch âm TS/Java/Swift), Widget/Deep Link, Nội dung Offline & Đóng gói (Cập nhật lúc 18:46 — Hoàn tất 8/8 luồng)

> **Các phần đã xác minh khớp sạch ở luồng 8 (không sửa nhầm):**
> - Thuật toán tính Âm lịch Hồ Ngọc Đức giữa `src/lib/components/lunar/lunar-calendar.ts` và `android/.../LunarCalendar.java` khớp tuyệt đối (Julian day, sóc, kinh độ mặt trời, UTC+7, tháng nhuận); iOS đọc timeline 400 ngày sinh từ TS.
> - Quy tắc dịch ngày Thập Trai tháng thiếu 29 ngày (`28, 29, 30 -> 27, 28, 29`) nhất quán tại `lunar-events.ts:325-327`.
> - Toàn bộ 17 định dạng URL deep link từ Widget & Shortcut Android/iOS đều hợp lệ qua `resolveNativeAppPath()` và khớp route SvelteKit thật.
> - Toàn vẹn tài nguyên đang đóng gói trên đĩa hiện khớp 100%: `android/app/src/main/assets/public` và `ios/App/App/public` đều đạt `mobile-assets-manifest.json` (1.072 tệp mỗi nền tảng, 0 SHA-256 lệch), và 99 tệp `chapters-en/*.json` khớp `english-pack-manifest.json`.

#### [PAR-01] Gói cập nhật nội dung cục bộ (`offline-content-packages.ts`) chiếm quyền ở chế độ Tiếng Anh và ép hiển thị chương Tiếng Việt
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/browser/offline-bundled-resolver.ts:347-351`; `src/lib/browser/offline-content-packages.ts:142-172`; `src/lib/components/library/ReaderBoundary.svelte:883-896`; `src/routes/tu-tap/+page.svelte:1830-1852, 2442-2449`
- **Nguyên nhân gốc & Tác động:** Khi đọc ở chế độ Tiếng Anh, `resolveOfflineBundledResponse(...)` chạy trước `fetchEnglishChapters(...)`. Dòng 349 gọi `readUpdatedBundledContentResponse(urlObj)` **trước** `bundledChapters()` và bỏ qua `locale === 'en'`, trả HTTP 200 chứa chương tiếng Việt đã cập nhật. Trình đọc nhận 200 hợp lệ nên không bao giờ tải/đọc chương tiếng Anh, khiến mọi sách/kinh/nghi thức vừa cập nhật nội dung đều quay về tiếng Việt kể cả khi đã cài English Pack.
- **Hướng xử lý:** Trong `offline-bundled-resolver.ts:349` (hoặc caller), khi `getActiveLocale() === 'en'` và sách có bản dịch tiếng Anh, không để gói cập nhật tiếng Việt chặn trước `fetchEnglishChapters(...)` (chỉ fallback về tiếng Việt nếu không có/không tải được bản tiếng Anh).

#### [PAR-02] Hai nghi thức đơn chương (`has_muc_luc: 0`) thiếu mục trong `articles-en.json`, hiển thị tiếng Việt dưới banner bản dịch tiếng Anh
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:**
  - `src/lib/data/offline-bundled-articles.json`: `nghi-thuc-tri-chu-phat-danh-ton-thang-da-la-ni` (`has_muc_luc: 0, so_tap: 0`) và `tt_nghi_thuc_tri_chu_phat_danh_ton_thang` (`has_muc_luc: 0, so_tap: 1`) — cả hai đều đã có tệp dịch tại `static/offline-data/chapters-en/<id>.json` nhưng **không có** trong `static/offline-data/articles-en.json`.
  - Caller: `PracticePreview.svelte:82, 123-136`, `ReaderBoundary.svelte:256-268`, `tu-tap/+page.svelte:2431`.
- **Nguyên nhân gốc & Tác động:** Do `has_muc_luc === 0`, trình đọc không gọi `chapters-en/<id>.json` mà chỉ tra `articles-en.json` -> miss và hiển thị nguyên văn tiếng Việt, trong khi `hasEnglishReadingContent()` tra `chapters-en-availability.json` thấy `true` nên vẫn hiện banner thông báo bản dịch tiếng Anh.
- **Hướng xử lý:** Bổ sung 2 ID này vào `static/offline-data/articles-en.json` khi đồng bộ, đồng thời cho phép `PracticePreview.svelte` / `ReaderBoundary.svelte` fallback sang `fetchEnglishChapters('/offline-data/chapters-en/${id}.json')` khi `!hasTableOfContents` không tìm thấy trong `articles-en.json`.

#### [PAR-03] ID và tiêu đề sách/album thuộc danh sách loại trừ (web-only) vẫn rò rỉ vào bundle JS đã biên dịch của Android & iOS
- **Nền tảng:** Android & iOS | **Mức độ:** High (Chính sách nội dung iOS / App Store)
- **Vị trí:**
  - `vite.config.ts:78-87`; `src/lib/domain/ios-content-policy.ts:8-31`
  - `src/lib/data/chapters-en-availability.json` (mảng string `ids`/`mtIds` — `filterIosContent()` bỏ qua giá trị không phải object nên cả 4 book ID loại trừ lọt vào JS chunk `IB2NlD792.js`)
  - `src/lib/data/default-views.json` & `src/lib/data/offline-album-plays.json` (không có trong danh sách lọc của `vite.config.ts:83` -> 1 book ID và 3 album ID loại trừ lọt vào JS chunk)
  - `src/lib/components/library/ContinueReadingShelf.svelte:94` (hardcode `'Lời giới thiệu: Hành trình Muôn Kiếp Nhân Sinh'` lọt vào node JS)
- **Hướng xử lý:**
  1. Cập nhật `filterIosContent()` trong `src/lib/domain/ios-content-policy.ts` để lọc cả phần tử chuỗi (`typeof item === 'string' && isIosExcludedContent({ id: item })`) và thêm key `'albumId'` vào danh sách khóa kiểm tra (dòng 12).
  2. Thêm `default-views.json` và `offline-album-plays.json` vào danh sách lọc tại `vite.config.ts:83`.
  3. Gỡ/tách tiêu đề sách bị loại trừ đang hardcode tại `ContinueReadingShelf.svelte:94`.

#### [PAR-04] Sự kiện Âm lịch cá nhân (giỗ/nhắc riêng) bắn 2 lần vào năm tháng nhuận & mất hẳn ngày 30 Âm lịch trong tháng thiếu 29 ngày
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/lib/browser/personal-lunar-events.ts:158-163`; `android/app/src/main/java/vn/quangtu/tutam/reminders/ReminderSchedule.java:68`; `src/lib/domain/personal-event-form.ts:30`
- **Nguyên nhân gốc & Tác động:** Cả TS lẫn Java đều không kiểm tra `!lunar.leap` (`lunar[3] == 0`) cho sự kiện lặp hàng năm -> bắn lặp ở tháng nhuận. Đồng thời cả hai không quy đổi `lunarDay === 30` về ngày `29` khi tháng âm chỉ có 29 ngày (ví dụ 30 tháng Chạp trong toàn giai đoạn 2025–2032 đều là tháng thiếu -> bị bỏ sót hoàn toàn trên lịch, Widget và nhắc nhở Android/iOS).
- **Hướng xử lý:** Bỏ qua tháng nhuận (`!lunar.leap` / `lunar[3] == 0`) với sự kiện hàng năm (trừ khi có cờ riêng), và khớp `event.lunarDay === 30` vào ngày `lunar.day === 29 && monthLength === 29` đồng bộ ở cả `personal-lunar-events.ts` lẫn `ReminderSchedule.java`.

#### [PAR-05] Deep link Widget Thực hành `Tụng kinh` (`/tu-tap?muc=kinh`) & `Trì chú` (`/tu-tap?muc=tri-chu`) bị ẩn nếu đang mở tab `personal` hoặc `community`
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:** `src/routes/tu-tap/+page.svelte:4194-4224, 4330`
- **Nguyên nhân gốc & Tác động:** Khi `/tu-tap` đang mở sẵn ở `upgradeTab === 'personal'` hoặc `'community'`, chạm Widget bắn `PRACTICE_WIDGET_OPEN_EVENT` chỉ đổi `currentSection`/`activeCategory` mà không đặt lại `upgradeTab = 'catalog'`, khiến màn mục lục Kinh/Chú không hiển thị.
- **Hướng xử lý:** Trong `handlePracticeWidgetOpen` (`tu-tap/+page.svelte:4194-4224`), đặt `upgradeTab = 'catalog'` (và xóa `tuTapUpgradeTab` trong history state) khi nhận lệnh mở `section`/`action`.

#### [PAR-06] Lệch ngôn ngữ & múi giờ Lịch âm trên Banner, Thanh Tịnh, Chuông thông báo & Nhắc nhở Trang chủ
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí & Nguyên nhân gốc:**
  1. `src/lib/components/lunar/lunar-events.ts:433-438` (`localizeLunarEvent`): ghép lý do/tác hại ngày 30 sang ngày 29 ngay cả ở tháng đủ **30 ngày** vì thiếu kiểm tra `monthLength === 29` (và bổ sung vào `[FEAT-02]`: đúng ngày 29 của tháng thiếu 29 ngày, bản EN cũng cần ưu tiên `en30` khớp `eventDay = 30` của bản VI thay vì `en29 || en30`).
  2. `src/lib/domain/practice/thanh-tinh.ts:388-390` & `ThanhTinhScreen.svelte:192`: gọi `getLunarEvent(date)` thiếu tham số locale `'en'` -> lọt nguyên chuỗi tiếng Việt vào giao diện tiếng Anh; đồng thời truyền `new Date()` theo giờ máy thay vì `Asia/Ho_Chi_Minh`.
  3. `src/lib/components/notifications/NotificationBell.svelte:259-262` & `src/lib/components/home/HomeDailyReminders.svelte:28`: tính ngày hiện tại bằng `new Date()` theo múi giờ máy, lệch với dải lịch Trang chủ & Widget (dùng `Asia/Ho_Chi_Minh`) với người dùng ở ngoài múi giờ UTC+7.
- **Hướng xử lý:** Bổ sung `monthLength?: 29 | 30` cho `LunarEventNotificationInfo` và chặn nhánh dòng 433 theo `monthLength === 29`; truyền locale vào `getLunarEvent()` trong `thanh-tinh.ts`; chuẩn hóa ngày lịch dân dụng dùng helper `Asia/Ho_Chi_Minh` ở `ThanhTinhScreen`, `NotificationBell` và `HomeDailyReminders`.

#### [PAR-07] Lệch schema 7 tệp `chapters-en` & lệch chương VI/EN ở `tuyen-tap-phap-facebook-quang-tu.json`
- **Nền tảng:** Android & iOS | **Mức độ:** Medium
- **Vị trí:**
  - 7 tệp `static/offline-data/chapters-en/{1788356229855_48d01c4c,book_1788356229855_48d01c4c,1788617549554_84d86968,book_1788617549554_84d86968,1788620832166_04b4ffd5,book_1788620832166_04b4ffd5,tt_1781615695204}.json` thiếu trường `so_thu_tu` & `bai_viet_id` (làm hỏng truy vấn `so_thu_tu=eq.N` và để `sourceOrder: undefined`), kèm 5 tệp bare `<id>.json` trùng lặp với `book_<id>.json`.
  - `static/offline-data/chapters/tuyen-tap-phap-facebook-quang-tu.json` (**515** chương, 16 `/videos/`) lệch với `chapters-en/tuyen-tap-phap-facebook-quang-tu.json` (**518** chương, 20 `/videos/`): bản EN thiếu chương 515 (`id: 14532`) và còn giữ 4 chương video Địa Tạng đã gỡ (`13492`–`13495`).
- **Hướng xử lý:** Bổ sung `so_thu_tu` & `bai_viet_id` cho 7 tệp EN, đồng bộ lại bản EN của `tuyen-tap-phap-facebook-quang-tu.json` khớp 515 chương VI, rebuild `english-pack-manifest.json` (và xin phép xóa 5 tệp bare trùng lặp).

#### [PAR-08] Rủi ro pipeline `build-mobile.mjs`: `build/` để lại trạng thái iOS & dọn video iOS đặt sai nhánh `if`
- **Nền tảng:** Android & iOS (Build/Sync) | **Mức độ:** Medium
- **Vị trí:** `scripts/build-mobile.mjs:23-29, 130-139, 176-215`; `scripts/lib/ios-content-assets.mjs:8-9`; `src/lib/components/practice/thanh-tinh/ThanhTinhScreen.svelte:132-137`
- **Nguyên nhân gốc & Tác động:**
  1. `build-mobile.mjs` build Android trước rồi build iOS đè lên cùng thư mục `build/`, để lại `build/` ở trạng thái iOS (`chu-lang-nghiem.mp3`, `VITE_CONTENT_PLATFORM=ios`). Nếu ai đó chạy `npx cap sync` hoặc `npx cap sync android` trực tiếp (ngoài `npm run build:mobile`), Android sẽ bị chép nhầm bundle iOS và gãy phát Chú Lăng Nghiêm.
  2. `build-mobile.mjs:205-214` đặt đoạn xóa `ios/App/App/public/videos` bên trong `if (platforms.includes('android'))` nên không chạy khi gọi `--platform ios`.
  3. File audio `chu-lang-nghiem*.mp3` chưa nằm trong danh sách `required` của `createAssetManifest` (`build-mobile.mjs:130-139`), và `ThanhTinhScreen.svelte:132-137` không có URL dự phòng cho iOS.
- **Hướng xử lý:** Thêm đúng tên file audio theo nền tảng vào `required` của `createAssetManifest`; chuyển khối dọn `iosVideos` sang `if (platforms.includes('ios'))`; thêm guard/cảnh báo tránh chạy `npx cap sync` trần khi `build/` lệch nền tảng (hoặc tách output build theo nền tảng trong `build-mobile.mjs`).

#### [PAR-09] Các lỗi mức Low về bản địa hóa Widget/Shortcut & code chết resolver
1. `android/.../HomeScreenShortcuts.java:18-48` & `MainActivity.java:201`: Dynamic shortcuts dùng `context` mặc định hệ điều hành thay vì `PracticeWidgetProvider.localizedContext(context)` và không cập nhật lại khi đổi ngôn ngữ trong app (`tutam_locale`).
2. `src/lib/browser/buddhist-calendar-widget-data.ts:79`: Widget tiếng Anh vẫn hiện Can Chi tiếng Việt thô (`"Bính Ngọ"`) thay vì gọi `formatCanChiEn`.
3. `ios/App/CalendarWidget/DharmaAudioWidget.swift:108`: Hardcode `"Chọn bài nghe trong app"` thay vì `WidgetLocaleStore.text(...)`; `configurationDisplayName`/`description` ở cả 3 Widget iOS còn hardcode tiếng Việt.
4. `src/lib/components/lunar/lunar-week.ts:268-270, 370-372`: `lunarMonthTitle` thiếu `(nhuận)` / `(leap)` trong tháng nhuận.
5. `android/app/src/main/AndroidManifest.xml:116, 128`: Đổi `CONFIGURATION_CHANGED` (vô tác dụng với manifest receiver) thành `LOCALE_CHANGED` giống `Practice*WidgetProvider`.
6. `src/lib/browser/offline-bundled-resolver.ts:97-107, 149-201`: Các hàm `localizeArticle`, `localizeArticleAsync`, `localizeRowsAsync`, `getOfflineBooksEn` là code chết chưa được nối dùng (hoặc cân nhắc dùng cache chung cho `/offline-data/articles-en.json`).

---

## Bổ sung theo yêu cầu người dùng sau đợt rà soát

#### [UI-13] Ảnh đại diện tài khoản Google/Gmail không hiện ở Trang chủ
- **Phạm vi:** Web, Android và iOS; giữ bố cục và fallback chữ cái hiện có.
- **Bằng chứng:** Ảnh người dùng gửi hiển thị chữ cái thay cho ảnh; chưa đủ để kết luận lỗi mạng, CSP hay thiếu dữ liệu Google.
- **Đối chiếu:** Kiểm tra ảnh từ Google → xác minh danh tính → session store → `HomeGreetingHeader.svelte`; kiểm tra lỗi ảnh cũ về muộn sau khi đổi tài khoản hoặc URL, tải lại khi online và cache/session cũ.
- **Điều kiện đạt:** Có ảnh hợp lệ thì hiển thị; lỗi của ảnh/tài khoản cũ không làm hỏng ảnh mới; mất mạng hoặc không có ảnh vẫn có fallback đúng. Không dùng ảnh giả, không thêm scope OAuth, API proxy hoặc request D1 chỉ để hiển thị avatar.
- **Trạng thái:** Đã sửa race ảnh cũ và kiểm tra hồi quy; người dùng đã xác nhận avatar OK. Dừng điều tra theo xác nhận này, không suy mọi thiết bị/mạng.

#### [UI-14] Chữ trong Nhịp sinh học nhỏ, chưa cân đối với toàn app
- **Yêu cầu đã chốt:** Tăng cỡ chữ riêng màn Nhịp sinh học; giữ nguyên cỡ chữ/token toàn app hiện tại.
- **Phạm vi:** Tiêu đề, nội dung giải thích, nhãn, bảng kết quả, chú giải và chữ trên biểu đồ. Dùng token hiện có, kiểm tra kích thước hiển thị thực của SVG ở khoảng 375px và màn rộng, chế độ sáng/tối và chữ lớn.
- **Điều kiện đạt:** Đọc rõ, không chồng nhãn/tràn ngang hoặc thu nhỏ chữ biểu đồ theo `viewBox`; không đổi công thức, dữ liệu hay điều hướng. Tăng 0 HTTP API / 0 D1 / 0 SQL / 0 rows.
- **Trạng thái:** Đã sửa chữ/SVG và lỗi chọn ngày khi pan; browser và Android7pha đạt. iOS70 đạt1/0lỗi/0bỏqua: nhập ngày sinh, ngày/biểu đồ/hướng dẫn dọc-ngang, mộtBack và reopen giữ ngày sinh. Chưa iPhone thật.

#### [UI-15] Nút tăng/giảm cỡ chữ khi xem bài Giải mộng
- **Yêu cầu:** Có hai nút A− / A+ trong màn đọc bài Giải mộng; chỉ điều chỉnh nội dung đọc, không đổi font toàn app hoặc thêm nút Back trùng.
- **Duyệt giao diện:** Tạo bản xem trước riêng theo bố cục hiện tại trên mobile/desktop và sáng/tối; trình người dùng duyệt trước khi triển khai chức năng vào app theo AGENTS.md mục 3b.
- **Điều kiện đạt:** Vùng bấm tối thiểu 44×44px, nhãn trợ năng Việt/Anh, giới hạn cỡ hợp lý và trạng thái nút bị vô hiệu ở giới hạn; không tràn ngang, giữ luồng đọc/quay lại. Tăng 0 HTTP API / 0 D1 / 0 SQL / 0 rows.
- **Đã duyệt:** Người dùng duyệt rõ bản xem trước `docs/previews/dream-font-controls.html`: thanh A− / A+ dưới phần tiêu đề/mô tả giấc mơ, trước mục I; mặc định 100%, tăng từng 10% đến 160%, chỉ áp dụng nội dung bài đọc.
- **Trạng thái:** Đã triển khai đúng bản duyệt100–160%, bước10%; browser, Android và iOS70 đạt. iOS423,660giây kiểm nội dung, chữ100→160→100%, rotation, Back giữ query; chưa iPhone thật.

---

#### [UI-16] Kiểm tra luồng thêm ngày lễ cá nhân từ Trang chủ trên app iOS
- **Người dùng nhấn mạnh:** Phải kiểm tra đúng điểm mở ở Trang chủ, không chỉ màn quản lý hoặc mock trình duyệt.
- **Phạm vi:** Mở/đóng hộp nhập, chọn ngày âm/dương và năm nhuận, hủy rồi mở lại, bàn phím, safe area, chữ lớn/vùng chạm; lưu/sửa/xóa và giữ dữ liệu sau khởi động lại. Đối chiếu nhắc nhở khi đã cấp/từ chối quyền, giới hạn hàng đợi và ngày hiện tại theo Việt Nam.
- **Điều kiện đạt:** Không có Back/Đóng thừa, input/nút không bị bàn phím hoặc thanh home che; ngày và tài khoản được giữ đúng, không nhân sự kiện/nhắc nhở. Không xóa storage hay đổi quyền hệ thống chỉ để làm test đạt.
- **Kiểm chứng:** Tận dụng `NativePersonalReminderTests` trên GitHub iOS Simulator và kiểm tra điểm mở Trang chủ; phân biệt source/unit/WebKit với XCTest native thực tế. Chưa dùng thiết bị iPhone thật.
- **Tái hiện bản App Store 1.0.3/build1222:** Web assets lấy từ đúng IPA mở/nhập/chọn/đóng được khi guest. Với account fixture có sync conflict `remote:{revision:2}` thiếu `events`, bấm CTA phát sinh lỗi `undefined is not an object (evaluating 'n(x).remote.length')` trong PersonalEventsSyncStatus, form không mount. Đây là dữ liệu tổng hợp, chưa xác minh record trên máy người dùng.
- **Đã sửa source:** Kiểm tra cấu trúc snapshot/rows khi trình bày và resolve conflict; giữ nguyên raw dữ liệu, recovery và receipts, không tự xóa/repair/ghi đè hoặc thêm retry/poll. Dùng trạng thái lỗi hiện có thay vì để render crash; chặn resolve dữ liệu hỏng. Danh sách rỗng hợp lệ và các trường ngày/optional cũ được giữ. Tăng 0 HTTP/D1/SQL/rows.
- **Native RED riêng:** Home run46005586392/iPhone17Pro/iOS26.2 chụp dialog chỉ80px, trong khi ô tên ởy552..599 nằm ngoài dialogy411..491. max-height với height:auto và nestedflex khiến form/body co về0, overflow cắt toàn bộ form. Đã thêm height từ token hiện có; E2E nay kiểm tra mọi vùng form/body/footer/input nằm trong dialog. Home run46009471846/source15babfcb đã đạt1/0lỗi/0bỏqua; HomeCRUD và toàn bộ Personal4/4 tiếp tục đạt ởAudit67. Kết quả native mới đối chiếuUI-16 tại mục7.
- **Trạng thái:** Đã sửa crash snapshot hỏng và dialog co80px; core/E2E và Home XCTest đã đạt, Personal67 đạt4/4. Chưa phát hành bản sửa AppStore1.0.3, chưa xác minh trực tiếp dữ liệu máy người dùng.

#### [UI-17] Nút tăng/giảm cỡ chữ trong Quán chiếu thiện ác lỗi trên iOS
- **Bằng chứng:** Người dùng báo lỗi trên app iOS; cần tái hiện trên màn hiện tại trước khi kết luận nguyên nhân.
- **Phạm vi:** Kiểm tra handler A− / A+, giới hạn cỡ, phần nội dung nhận cỡ chữ, CSS cascade/native overrides và vùng chạm. Đây là sửa chức năng đã có, giữ bố cục và font toàn app.
- **Điều kiện đạt:** Một lần chạm thay đúng cỡ chữ nội dung, giới hạn và trạng thái nút đúng, không đổi chữ của màn khác; WebKit và iOS Simulator phải được ghi kết quả riêng. Không thêm API/D1, dependency hay storage owner.
- **Trạng thái:** Đã sửa hệ số chữ cục bộ; browser, Android và XCTest iOS đã đạt, gồm giới hạn/persistence. Giữ font toàn app và contract85–135%.

#### [REG-02] Warm article/chapter intent đến trước khi catalog hiện có hoàn tất
- **Bằng chứng:** E2E WebKit phát hiện warm URL bị mất khi catalog chưa publish. Harness thực thi owner trước sửa đỏ 2/7, sau sửa xanh 10/10.
- **Sửa:** Giữ một intent chờ trong owner TuTap, replay một lần khi query hiện có publish; kiểm tra principal/generation/URL/request mới hơn và thực hành đang chạy. Không tạo query/store thứ hai; giữ kiểm tra từ chối tool trong phiên đang thực hành.
- **Chi phí:** Khôi phục đúng một lần tải chương vốn phải có; bundled native không thêm D1/SQL. Không coi HTTP bị mất do bug trước sửa là ngân sách hợp lệ.
- **Trạng thái:** Source,98unit và E2E52/52 đã đạt; source đã đồng bộ native và có trong APK1f221. Kiểm chứng warm-intent native giữ giới hạn riêng tại bảngREG-02.

## 6. Thứ tự triển khai khuyến nghị cho Codex (Các đợt mở rộng 4–8)

1. **Khẩn cấp (Blocking Gate & Production Apple Auth):**
   - `[REG-01]` (sửa test fail `ios-reminder-permission.browser.spec.ts:72` để xanh lại `npm test`).
   - `[API-01]` (`apple-authorization.ts:65` `redirect: 'error'` -> `'manual'` + reject 3xx; mở khóa Sign in with Apple & Xóa tài khoản Apple trên Cloudflare Worker).
   - `[FEAT-01]` (kẹt Back trên `/kinh-sach`), `[FEAT-02]` (tiếng Anh báo Thọ Khang cả 365 ngày), `[FEAT-03]` (iOS tràn 64 thông báo khi resync).
2. **Ưu tiên cao — iOS Offline / PDF / Sync / Session & D1:**
   - `[OFF-01]`, `[OFF-02]` (fallback IndexedDB cho iOS `window.caches` + `database.onclose` cho cả 4 IndexedDB singleton).
   - `[PDF-01]`, `[PDF-02]`, `[PDF-03]` (fix retry treo 0%, rò rỉ PDFWorker, `wasmUrl`/`standardFontDataUrl`).
   - `[API-02]` (ngừng trả `200 OK` giả cho `/api/session`), `[D1-01]`, `[D1-02]`, `[D1-03]` (cắt 6–7 SQL D1 thừa mỗi chu kỳ ẩn/mở app và D1 JOIN thừa sau logout).
   - `[SYN-01]`, `[SYN-02]` (chống poison-pill outbox & chống sống lại mục đã xóa khi sync).
3. **Ưu tiên cao — IME, Thực hành, Bảo mật nội dung & Mobile UI:**
   - `[FEAT-04]`, `[FEAT-05]`, `[FEAT-06]`, `[FEAT-07]`, `[FEAT-08]`, `[FEAT-09]`.
   - `[PAR-01]`, `[PAR-02]`, `[PAR-03]`.
   - `[UI-01]`, `[UI-02]`, `[UI-03]`, `[UI-04]`, `[UI-05]`.
4. **Ưu tiên trung bình & hoàn thiện (Medium & Low):**
   - `[OFF-03..05]`, `[PDF-04..05]`, `[SYN-03..04]`, `[FEAT-10..15]`, `[API-03..07]`, `[UI-06..12]`, `[PAR-04..09]`.
5. **Gate bắt buộc sau mỗi đợt sửa:** `npm run check` -> test đơn vị/component mục tiêu -> `npm test` -> `npm run build:mobile` để đồng bộ cả Android và iOS (chỉ đóng gói APK/AAB/IPA hoặc deploy production khi người dùng yêu cầu rõ).

<!-- codex-verification:start -->
## 7. Đối chiếu thực hiện và kiểm chứng

**Cập nhật checkpoint AK97 terminal ngày 28/11/2026:** Giữ 105 mục/thứ tự, R-04–R-07 và mọi failure lịch sử. Core cache2163 5.332/3 skip/check0/0/Cloudflare build PASS, focused62, sync61564/APK3f798691…/Android cache9/9 giữ phạm vi đã kiểm. AF91 aggregate2/2/0 và AG92 0/1/0 vẫn là lịch sử; Quote/Audio AF91 đạt, AH94 CRUD mới **1/0/0,569,234s**, không biến thành pass21ca. AJ96 Share0/1/0,123,215s/IOS08unknown giữ lịch sử. AK97 mới **0/1/0,228,067s**, firstquery14,295s trả sheetCount0/SaveNotQueried; finalPNG+AX cho native popover/RemoteContainer trống khoảng30s sau tap. Chưa nativeAction/Cancel/TCC/newphotoOCR, chưa rõ app hay system cause/không appfix justified. IOS08 AK riêng typedJSON exists/dir/excluded/pass đềuTRUE. Share gate Apple chưa đạt, không CI chạy sau AK terminal. Proposal24KINH do hiểu sai yêu cầu đã hủy/rút khỏi lỗi cầnfix hiện tại, không schema approval. Chép kinh hiện rà tính đầy đủ3bộ/current+legacy/42đoạn và ranh giới chương trong app; chưa kết luận đủ từ token source. Google36 KEEP vì cache được người dùng chấp nhận, không Store/Console change. Chưa kết luận 105/105 native, gate18PASS hoặc READY iOS; chốt bằng source WIP mới nhất.

| Phạm vi | Kết quả đã xác minh | Phần còn thiếu / giới hạn |
|---|---|---|
| Core gần nhất — cache upgrade | **5.332đạt/3skip cũ**, Sveltecheck **0lỗi/0cảnh báo**, web Cloudflarebuild **PASS**, exit0/session2163: [core](../../.cache/native-cache-upgrade-final-core.log); [focused62/62](../../.cache/native-cache-upgrade-final-green.log). Own-payload source-date giữ unknown/mixed/invalid/equal/newer/manual. Dualsync61564 đã đóng0; [APK mới](../../.cache/native-cache-upgrade-apk-proof.json) khớp1.106assets và [Android online503 9/9](../../.artifacts/native-audit-20261127/android-upgrade-public-cache/run-1795839382159/summary.json) đạt. | Core AF43788/sách67721/AB/AA cùng failure releaseguard86180/check49106 giữ lịch sử. Hai privateQAhelper contract9/9 giữ lịch sử; AH94 CRUD đã1/0/0, AJ96/AK97 Share đều0/1/0 trước strictaction, không thay AppleSharegate hoặc chứng minh sourceWIP mới nhất đã được kiểm. Gói/native Android không chứng minh mọi cache trên iOS hoặc gate18PASS; Store36 dùng artifact riêng không đổi. |
| Android, baseline APK1f221 | [Audio 3/3](../../.artifacts/native-audit-20261127/android-audio-album-a11y/run-1795812991119/summary.json), [Nhịp sinh học 7/7](../../.artifacts/native-audit-20261127/android-biorhythm-pan/run-1795813260042/summary.json), [Mộc Luân 6/6](../../.artifacts/native-audit-20261127/android-moc-font/run-1795813368948/summary.json). Hai [ca lỗi native bổ sung](../../.cache/native-audit-android-fault-two-summary.json) cũng đạt. | Baseline cũ; QA AB mới đã đạt ở dòng riêng bên dưới. Chỉ Pixel_7/API37; chưa ma trận OEM/API cũ hoặc thiết bị thật. Mộc Luân gieo thực ra quẻ158, không gọi là đã gieo thử đủ189quẻ. |
| iOS26.2, Dream và Nhịp sinh học | Followup70: mỗi công cụ **1 đạt / 0 lỗi / 0 bỏ qua**, có ảnh, AX, thay cỡ chữ, xoay màn hình và Back. | Chưa iPhone thật; không suy ra font-family/glyph iOS chỉ từ ảnh. |
| iOS26.2, Audit74 đủ18ca | **14 đạt / 4 lỗi / 0 bỏ qua**; [tổng hợp](../../.artifacts/native-audit-20261127/ios-audit74-final/final-summary.json). Personal4/4 đạt, CRUD531,357giây và xác nhận danh sách đã xóa sau relaunch; Reflection đạt273,797giây. | Gate18/0/0 chưa đạt. Bốn lỗi: Typing, Motion Start, Files picker và Light/Dark600giây; chưa có bằng chứng đủ để kết luận nguyên nhân từ app. |
| iOS26.2, Typing76 kiểm lại | **1/0/0 đạt**,196,951giây; [ảnh/trace](../../.artifacts/native-audit-20261127/ios-typing76-library-trace/visual-triage-report.json). Một tap, nhập chữ, Home/resume và nhập tiếp đều đạt; vị trí/node/chrome/scroll ổn định. | Không tái hiện cancel74 nên chưa xác định được canceller74. Trace mới chỉ DEBUG, không đọc nội dung nhập. Không cộng với run khác thành18/18. |
| iOS18.5, Files control78 | **1/0/0 đạt**,108,767giây; [bằng chứng](../../.artifacts/native-audit-20261127/ios-quote78-control185/control-triage.json). Hủy giữ dialog dùng được, Lưu báo thành công và PNG864.032bytes hợp lệ. | Đối chứng đổi cả compiler/SDK/runtime/device; không chứng minh riêng runtime là nguyên nhân. Lưu qua Tệp khác luồng lưu vào Photos. |
| iOS26.2, Share80 / IOS-01 / IOS-08 / IOS-10 | **0/1/0**, dừng trước app. Welcome/Continue và từ chối thông báo Photos đạt; [trace80](../../.artifacts/native-audit-20261127/ios-share80-serial-setup/triage-report.json) thấy sáu ảnh nhưng Image.isHittable=false. | Riêng lượt80 chưa tới Share/TCC/OCR hoặc đọc IOS-08. Xem Closing81 và dòng IOS-08 bên dưới cho bằng chứng mới; không coi lỗi fixture80 là lỗi app. |
| iOS18.5, [Audit79 đủ18ca](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46082799091) | **16 đạt / 2 lỗi / 0 bỏ qua**, đã đóng, head e7d3906a. [Tổng hợp79](../../.artifacts/native-audit-20261127/ios-audit79-control185/final-summary.json). Extended6, Snapshot2, Audio1, Typing1 đạt; Smoke3/1 và Personal3/1. | Quote: Files service-ready53,771giây, sheet hiện sau hạn20giây. CRUD: SDK idle-wait60,03giây, chạm600giây ở launch cuối, thiếu hai absence assertions. Không suy app crash; không thay kết quả26.2. |
| iOS26.2, [Closing81 bốn ca](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46087969940) | **2 đạt / 2 lỗi / 0 bỏ qua**, head 7acde9da; [tổng hợp81](../../.artifacts/native-audit-20261127/ios-closing81-final/final-summary.json). CRUD 543,267 giây đạt đủ 4 lần mở lại và hai xác nhận dữ liệu đã xóa; Audio 189,290 giây đạt, IOS-08 resource flag thực=true ở Audio và Share. | Files **FUNCTIONAL90_FAIL + PERFORMANCE20_MISS** (90,149 giây), chưa tới Hủy/Lưu lần 2. Share lỗi selector QA trước Share: query lấy cả document title và một canvas; chưa kiểm Share/TCC/OCR. Bốn ca riêng không thay gate18/0/0 hoặc Audit79 FAIL16/2/0; chỉ baseline81, chưa gồm ba sửa mới. |
| iOS26.2, [AA Audit85 đủ18ca](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46094846202) | **16 đạt / 2 lỗi / 0 bỏ qua**, head13fe09f4. [Extended6/0](../../.artifacts/native-audit-20261127/ios-audit-aa-final/extended/native-ui-summary.json), [Smoke4/0](../../.artifacts/native-audit-20261127/ios-audit-aa-final/smoke/native-ui-summary.json), [Snapshot2/0](../../.artifacts/native-audit-20261127/ios-audit-aa-final/snapshot/native-ui-summary.json), [Audio1/0](../../.artifacts/native-audit-20261127/ios-audit-aa-final/audio/native-ui-summary.json), Personal3/1 và Typing0/1. | Hai failure được giữ: [Personal CRUD](../../.artifacts/native-audit-20261127/ios-audit-aa-final/personal/native-ui-summary.json) không tới đích sau first tap, Swift415; [Typing](../../.artifacts/native-audit-20261127/ios-audit-aa-final/typing/scoped/typing-triage.json) startup trắng/readiness Swift69. Gate18/0/0 chưa đạt; chưa đủ bằng chứng gán nguyên nhân app. |
| iOS26.2, AA Settings / Files / R-02 | Extended6/0 có ảnh Settings sáng/tối bo góc. Smoke4/0 đã đi đủ Cancel/Save của **Files**, readiness **12,944 / 7,484giây**, cả FUNCTIONAL90 và PERFORMANCE20 đều PASS; [triage Smoke](../../.artifacts/native-audit-20261127/ios-audit-aa-final/smoke/scoped/smoke-visual-readiness-triage.json). Audio1/0 và [R-02 gate](../../.artifacts/native-audit-20261127/ios-audit-aa-final/audio/scoped/gate-validation.json) đạt:24callback public-native, đúng một callback mỗi call, giữ fixture B/guest, idempotency và invalid-key rejection. | Settings có bằng chứng ảnh native; **Author iOS chưa xác minh**. R-02 dùng fixture UUID riêng và public native methods, **không phải JS IPC hoặc luồng UI xóa tài khoản end-to-end**; không chạm namespace anonymous/tài khoản thật, chưa fault matrix iOS. Files PASS không phải Save Image vào Photos. |
| iOS26.2, [AA Share86 riêng](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46094849307) | **0 đạt / 1 lỗi / 0 bỏ qua**; [triage86](../../.artifacts/native-audit-20261127/ios-share-aa-final/triage-report.json). Đã Continue/Deny Photos, đọc6ảnh, mở quote và double-tap thật; ActivityListView native có PNG preview và Save Image thực tế là **Cell(actionGroupCell)**. | Helper vẫn query **buttons**, nên timeout readiness; chưa bấm Save Image, chưa Cancel/reopen, Tu Tập AddPhotos TCC, +1ảnh hay OCR. Không gọi đây là app Share không mở hoặc Photos Save đã đạt. |
| Android AA lịch sử, góc thẻ và vùng chạm | [18/18 native policy](../../.cache/native-cards-aa-android-policy-green.log) đạt. [Diagnostic AA bốn route/theme](../../.artifacts/native-audit-20261127/android-cards-aa-controls-diagnostic/run-1795831886067/summary.json) đạt phần paint Cài đặt/Giới thiệu sáng/tối. | **Strict AA FAIL được giữ:**3control duy nhất dưới44px — label43,03px và hai nút tác giả42px. Đây là mốc trước hai sửa min-height token44; **không còn là kết quả hiện tại**, xem lượt AB bên dưới. |
| Android AB, strict vùng chạm hiện tại | [Run1795833107104](../../.artifacts/native-audit-20261127/android-cards-aa/run-1795833107104/summary.json) **PASS4/4phase** Cài đặt/Giới thiệu sáng/tối; **12disclosure thực**,4PNG native+4PNG WebView, **0JSerror**, mọi target được đo **min44PASS**. | Chỉ packageQA riêng/Pixel_7, không suy mọi màn/API/OEM hoặc iOS. Đã dọn đúng2packageQA sở hữu và forward, giữ4package/cài đặt ban đầu, phục hồi app chính foreground; không xóa dữ liệu người dùng. |

**Bản AB sau hai sửa touch CSS — trước cập nhật sách:** dual sync Android/iOS, BUILD_VERSION**1795832388551**, **1.103tài nguyên mỗi nền tảng**, bootstrap`u25gxg`; [receipt sync](../../.cache/native-touch-ab-mobile-sync.json). APK chính duy nhất **160.689.996bytes**, SHA256`f9ded217bfa6222fe056b3563f06ef64cbe0f0d3f13334cac0bb3d1b5421f624`; QA SHA`95a378c72ca75f878649e3c5607deb61092c7125904b12872f33dd27c0250837`, **1.106public asset khớp CRC/kích thước/đường dẫn**, manifest/index khớp output sync: [proof APK AB](../../.cache/native-touch-ab-apk-proof.json). Android strict AB ở dòng trên và core AB91446 đã đạt; field nativeRuntimePending trong proof gói là trạng thái trước lượt QA, không thay summary runtime mới. Bản AA trước touch dùng CSS R-08 SHA`01f64580db28e55f0c6527b7999d7687e8c5ac296cf36b914e868a20c54eb67c`, APK99a4: [proof AA](../../.cache/native-cards-aa-apk-proof.json). Baseline cũ APK1f221/mp50wm, BUILD_VERSION1795812722423/160.019.923bytes giữ tại [proof cũ](../../.cache/native-audit-audio-native.json). APKf9ded… giữ là baseline trước sách; gói mobile sách mới 1151ac03… và Android đầu/cuối đã có bằng chứng ở checkpoint sách bên dưới.

**Ba lượt iOS sau AB đã kết thúc, kết quả giữ riêng:** [actual88 Share46099439058](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46099439058), head `adf68028…`, ref ABShare: **0 đạt/1 lỗi/0 skip**, 151,322 giây. Các truy vấn XCUI tốn thời gian làm readiness hết hạn dù popover native hiện ở ảnh cuối; chưa đo đủ kết quả mọi guard, chưa chạy Save/TCC/+1/OCR hoặc native header drag. [Triage88](../../.artifacts/native-audit-20261127/ios-share-ab-final/triage-report.json) không chứng minh app Share hỏng hay R-06. [actual89 Typing46099501611](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46099501611), head `fc023547…`, ref ABTyping: **1/0/0**, 257,066 giây; lần chạm giữa ô đầu được ghi nhận có DOM down→focus 156ms, Home/resume giữ chữ `kinh sach` và bàn phím. Source sản phẩm AA giữ nguyên; [triage89](../../.artifacts/native-audit-20261127/ios-typing-ab-final/triage-report.json) chưa xác định nguyên nhân màn trắng AA85 hoặc độ ổn định qua nhiều cold start. Receipt POST TLS mơ hồ đầu vẫn giữ, sau 3 GET không thấy run mới đã có POST riêng HTTP200/xác nhận run89; không gọi lần cũ là thành công. [actual90 CRUD46099848330](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46099848330), head `1a899…`, ref ACgesture: **0/1/0**, 221,302 giây, lỗi ACK lưu lần hai không đóng dialog sau một tap; footer đầu đã tới Personal, chưa bắt đầu relaunch. [Triage90](../../.artifacts/native-audit-20261127/ios-crud-gesture-ac-final/scoped/triage-report.json) thấy down/up, không click và không có overlay; cap 192 gesture records hết trước ACK nên **chưa xác định recognizer thắng**. BVC candidate `44f861…` chỉ DEBUG; release 21.180 bytes/SHA `81d85713…` và phần AA khác giữ nguyên. Dyld CRUD là **SKIPPED** ở manualcrud, Share/Typing dyld SUCCESS; không quy khác biệt cho observer hoặc dyld. Không cộng ba lượt thành 18/0/0; Audit85/Share86 giữ lịch sử.

**AF/AG — cập nhật 10:48 VN (03:48Z):** [AF91/run46103048373](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46103048373), head `6ab310fec13fcec560a119648a1e91b42b6093cd`, ref `codex/ios-native-final-closing-20261128-af`, profile closing gồm quote/share/audio/CRUD 4 ca; [dispatch AF](../../.cache/native-audit-ios-af-closing-dispatch.json). Frozen manifest `9d29b1f9e672237e3025cd159c1ddf131675acbad11ec3a04c26fd7e956cfd18` đổi đúng 2 file: private UI test `89a66438…` tách readiness popover nhanh khỏi guard hành động đầy đủ, BVC `57c3db54…` chỉ DEBUG coalesce gesture cap512 + raw node trace cap256. Release BVC 21.180 bytes giữ nguyên; BVC đang làm việc không bị thay bằng candidate. [Validation AF](../../.cache/native-audit-ios-final-closing-af-validation.json), [push AF](../../.cache/native-audit-ios-final-closing-af-push.json) giữ 4.531 entry khác của AE, gồm file sách 40 chương.

[AG92/run46103473983](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46103473983), head `f95e909e1bff754b3b435035fd5290974abcf6bc`, ref `codex/ios-native-crud-quiet-20261128-ag`, profile CRUD 1 ca: [dispatch AG](../../.cache/native-audit-ios-ag-crud-dispatch.json). So với AF, chỉ thêm 25 bytes launch-arg tắt diagnostic cho ca CRUD và workflow cho phép manualcrud chuẩn bị dyld, để cả hai profile đều prep; 21 test body, waiter15/allowance600, 4 relaunch và 2 kiểm vắng mặt cuối giữ nguyên. App/BVC/sách giống AF: [validation AG](../../.cache/native-audit-ios-crud-quiet-ag-validation.json), [push AG](../../.cache/native-audit-ios-crud-quiet-ag-push.json). Đây là đối chiếu quan sát, chưa chứng minh quan hệ nhân quả.

**AF91 đã terminal, actual2 đạt/2 lỗi/0 skip — không phải gate18:** Quote **1/0/0**,175,851s: [count](../../.cache/native-audit-ios-af-watch/quote/count-proof.json). Audio **1/0/0**,140,254s, kèm báo cáo thực IOS-08 Foundation flags/R-02 registered-plugin fixture: [triage Audio SHA63a69160…](../../.artifacts/native-audit-20261127/ios-audio-af-final/scoped/triage-report.json); không còn dùng job status thay actual JSON. Share **0/1/0**,184,559s: Cell Save Image thực có một, enabled/hittable; snapshot dùng tọa độ local còn live geometry/global sheet dùng tọa độ global, guard QA so khác hệ nên loại Cell. [Triage Share SHA33d66…](../../.artifacts/native-audit-20261127/ios-share-af91-final/triage-report.json) chứng minh lỗi guard, chưa chạy Cancel/Save/TCC/+1/OCR hoặc tái hiện R-06. CRUD **0/1/0** theo xcresult do vượt allowance600s; log qua3ACK,2chuỗi Add-click và4relaunch, tới hai kiểm vắng mặt cuối/evidence tại602,49s. Dòng console passed605,967s không thay strictFAIL; [triage CRUD SHAefc4e6…](../../.artifacts/native-audit-20261127/ios-crud-af91-final/triage-report.json) không có final PNG/AX trong export, chưa chứng minh app hang. AG92 quiet vẫn **0/1/0**,129,326s,Swift541 thiếu field trước lưu sau tap Add không mở form: [summary92](../../.artifacts/native-audit-20261127/ios-crud-quiet-ag-final/raw/native-ui-summary.json), [log92](../../.artifacts/native-audit-20261127/ios-crud-quiet-ag-final/raw/native-ui-test.log). Khác AC90 Save ACK và AF91 timeout, chưa chứng minh logger gây lỗi.

**Hồ sơ AH/AI và kết quả CRUD94:** AH ghim commit `c75807b79faa3e6ae299e752a132e2c2201d1407`, đúng4delta/4.529entry giữ nguyên/indexe37bb3dd…: [push](../../.cache/native-audit-ios-final-followup-ah-push.json). Hai helper QA thay đổi, 21 test body/waiter15/allowance600 giữ, [contract9/9](../../.cache/native-final-ah-qa-contract.log) đạt. AHShare93 canceled trước UI do concurrency cùng ref, không appFAIL. [AH94/run46105930839](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46105930839) mới **actual1/0/0,569,234s<600**, 4 relaunch và 2 final absence; PNG/AX cuối rỗng0/không tên fixture: [triage SHA146dd5fa…](../../.artifacts/native-audit-20261127/ios-crud-ah-final/triage-report.json). Chỉ một method chạy, không pass toàn21ca hoặc chứng minh đã sửa nguyên nhân AC90/AG92. AF91 strictFAIL vẫn giữ lịch sử. Alias AI95 cùng headc758… đã dispatch theo [receipt](../../.cache/native-audit-ios-ai-share-dispatch.json), không thêm code/YAML/commit; không dùng hồ sơ này thay kết quả AJ96 hoặc source WIP mới nhất.

**AJ96 Share terminal — Apple Share gate chưa đạt:** [run46108502412](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46108502412), head `59c8b71984563d2afff1854142f58c8c41fccacb`, ref `codex/ios-native-share-photos-preflight-20261128-aj`, **actual0/1/0,123,215s**. [Triage SHA0671810b7d4ffc68fa01bf8b1a222141199520a584cfe387d295facb01779578](../../.artifacts/native-audit-20261127/ios-share-aj-final/triage-report.json) xác nhận Photos Continue/Deny và baseline6 qua; đây là setup OS Photos, **chưa tới quyền Add Photos của Tu Tập**. Sau double-tap, readiness truy vấn nested AX Cells bị waiter ngắt; chưa nhận strict SaveCell, chưa Cancel/reopen/Save/TCC/+1/fullOCR. Không có AX/PNG sau Share để kết luận Cell thiếu/ambiguous hoặc lỗi sản phẩm. IOS08 lượt AJ **unknown**, host step gặp Simulator Shutdown sau UI failure/không có flag JSON, không phải flag=false. Chưa READY iOS/gate18PASS; các lượt chốt tiếp phải khớp **source WIP mới nhất cùng assets**, không lấy head QA cũ làm bằng chứng cho thay đổi mới.

**AK97 terminal — chưa đạt Share, IOS08 actual riêng:** [run46110690595](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46110690595), head `74dd76f9d3694d39342f90d70c9502efbcb2e10b`, ref `codex/ios-native-share-count-diagnostics-20261128-ak`, **actual0/1/0,228,067s**. [Triage SHAf9614013410cefae59f3c0b5890d8a7de480d057ebf723bccb077de7649e58d9](../../.artifacts/native-audit-20261127/ios-share-ak-final/triage-report.json) có numeric log: **truy vấn ActivityListView đầu14,295s trả sheetCount0/saveCellCount=notQueried**, gần hết waiter15s. Không phải bằng chứng SaveCell query ambiguous vì query đó chưa chạy. PNG+AX cuối khoảng30s sau actualtap cho native popover/ShareSheet.RemoteContainerView trống, không native Save action; ảnh này muộn hơn query đầu, không snapshot đồng thời. Chưa nativeAction/Cancel/reopen/Save/TuTậpAddPhotosTCC/newasset/fullOCR hoặc cleanup closure. Chưa xác định app hay hệ thống gây trạng thái này; **không có appfix justified**, Root chỉ rà cause ở chế độ đọc. [IOS08 typedJSON](../../.artifacts/native-audit-20261127/ios-share-ak-final/ios08-audio-backup-exclusion.json), SHA `2af9a31ffbc0cdedd7d1d472bf0d093d8421cae6955bce603a8589fd91de0287`, actual exists/isDirectory/isExcludedFromBackup/pass đều **true**; đó là host flag check riêng, không SharePASS hoặc iCloud backup thật. Giữ AJunknown và AHCRUDpass đúng phạm vi lịch sử; **chưa READY Apple/gate18PASS, không CI đang chạy sau AK terminal**.

**Nâng cấp generic API cache — source và Android integration đã đạt:** gap cũ trong [native-api-cache.ts](../../src/lib/browser/native-api-cache.ts) trả generic cache trước bundle khi fetch lỗi/5xx qua [hooks.client.ts](../../src/hooks.client.ts), rồi prefetch VI/RAM có thể dùng bản cũ; nhánh offline bundle-first không bị đánh đồng. Lần đầu suy ngày từ parent đã GREEN58/58 nhưng chưa đủ: [preservation RED2FAIL/16PASS](../../.cache/native-cache-upgrade-preservation-red.log) phát hiện nguy cơ mất chương41/body mới không có ngày, nên **loại cách này trước core/build/APK/CI**. Bản cuối SHA `09f64b40042c88c8c50f9b6de56e01d0b5899b48af48e37ee141264ccb13de68`, test SHA `6e567c804055eebd1fd72f364958d993dc921a9e824ee1cd837b11a87a5621cf`, chỉ xét valid source-date ngay trong payload đang cache, **không suy từ parent hoặc cache timestamp**; unknown/mixed/invalid/equal/newer cache và manual package ưu tiên giữ. [Final focused62/62](../../.cache/native-cache-upgrade-final-green.log), core2163 **5.332/3skip/check0/0/buildPASS** đã đạt; **0 API/0 D1 bổ sung, không cache delete hoặc xóa/reset progress/dữ liệu cũ**. [Dualsync61564](../../.cache/native-cache-upgrade-mobile-sync.json) đã CLOSED0 cảhai nền tảng,1.103tài nguyên/bootstrap1ohium1/BV1795838600289. [APK96941](../../.cache/native-cache-upgrade-apk-proof.json) main22s/QA18s PASS: main SHA `3f79869105cc823eb0a25febcba4891a8ea64a7167279896cb71c02d465b5129`/161.290.216bytes DEBUG35, QA SHA `7d3323990eaacc3fddb0a16de9f90be4b8d2cd9701c1ba14dd68f6b3dd41ecb2`/160.397.930bytes;1.106assetsCRC/size/path và fileA2 khớp source/Android/iOS/haiAPK. [Android actual online5039/9](../../.artifacts/native-audit-20261127/android-upgrade-public-cache/run-1795839382159/summary.json), SHA `5de3b92f7ca7dfb47f9a97c861d78167d76a0efe8029ce47d6d0a0d118d3a3a2`,0pageerror/0externalcontinued, không mock API thành công; đây là fallback503 có kiểm soát, không phải mọi network/thiết bị đã được kiểm. [Cleanup](../../.cache/native-cache-upgrade-android-cleanup.json) giữ4package/radios/rotation/Mainforeground, leaseAndroid FREE.

**Android Store — khuyến nghị giữ bản36, không rút chỉ vì cache:** Root đọc trực tiếp PlayConsole khoảng11:14VN: release5/code36/version1.2.32 **Đang xem xét,0,00%, chưa phân phối**, ManagedpublishingOFF; đây là trạng thái tại thời điểm đọc. [Riskreview](../../.cache/android-store-1.2.32-cache-risk-review.json) ghi AAB riêng **146.991.029bytes**, SHA256 `1754158091884dc8efb426304e88a2a783ceeb2b9c7b2b2f99e3eda9a488e0b2`,1.106assetsSHA/R8keep khớp receipt upload. Artifact chứa **baselineD0 an toàn**, không chứa cách suy parent-date bị preservationRED loại; chưa có bằng chứng mất dữ liệu/crash do lỗi freshness này, không thay một audit bảo mật/crash đầy đủ. Root khuyến nghị **GIỮ36/khôngrút**; người dùng xác nhận cache không là vấn đề chặn phát hành vì có Cập nhật nội dung để lấy sách mới. Không coi cache là blocker hoặc tự tạo Android release chỉ vì cache; **không có Console change**. APKdebug35 `3f798691…` là artifact khác, không được gọi là AAB36 đã upload.

Android đã xác minh nghe tiếp260,197giây sau khi tua260giây rồi đổi album; pan48px không đổi ngày;12node glyph Bookerly Regular/Bold/Italic thực sự được dùng trong phần giải Mộc Luân. QA dùng package riêng không có INTERNET, đã gỡ chỉ package mới và trả lại cấu hình mạng/xoay màn hình cùng4package cũ; app chính dừng. [Cleanup](../../.cache/native-audit-final-qa-cleanup.json).

Giữ riêng các ngoại lệ tương thích API-05, D1-03, PAR-07 và các khoảng trống cần thiết bị thật. Chưa tạo AAB/IPA, chọn build, gửi duyệt hay phát hành Store.

**Lịch sử các lượt trước cập nhật trên:** [iOS69](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46066391519), sourceM54651821: Quote và Audio native1/0lỗi/0bỏqua mỗi ca; Typing native1/0/0 nhưng job đỏ do GitHub CreateArtifact timeout, countartifact vẫn có, không suy ảnh/AX69 từ68. Dream chưa tới bài vì nhập lúc bàn phím chưa sẵn sàng; Bio đã qua ngày/biểu đồ/hướng dẫn dọc, kiểm ngang dừng vì helper cuộn sai hướng. [Followup70](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46069594479), sourceN3526ce17, đã kiểm riêng Dream và Bio: mỗi ca1đạt/0lỗi/0bỏqua, cóAX/PNG và keyboard fixture đã xác minh. Share0/1/0 dừng trước khi mở Tu tập: Photos welcome chưa Continue và oracle nhầm Cell thay vì Image. Đã sửa riêng lớp QA Share theoAX thực tế, giữ20test/helper khác byte-identical; bản sửa này còn chờ compile/chạy lại. Không tăng hạn kiểm tra hay bỏ assertion. [Audit71 mới](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46070654410) đã khởi chạy lúc21:29:41Z trên **đúng cùng commit3526ce17**, Xcode26.2/iOS26.2, sáu job4+6+4+2+1+1; yêu cầu **18đạt/0lỗi/0bỏqua**, đã đóng **17đạt/1lỗi/0bỏqua**, đủ18ca thực thi, aggregateFAILED đúng do Personal CRUD chạm giới hạn10phút. Home297,250giây, Lunar208,206giây, thông báoOS414,794giây vàExtended6 (Reflection241,579giây) đạt. CRUD đã tới xóa row cuối, thiếu hai xác nhận sau relaunch; chưa có bằng chứng appcrash. Đã sửa riêng hai privatehelperQA để gom snapshot, giữ nguyên21thân test, bốn relaunch và600giây. [Audit74 mới](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46076899548), sourceR29547a67, đã đóng14/4/0 trên18ca; **chưa đạt gate cuối**, không gộp kết quả71 thànhPASS. Nhánh alias riêng chỉ để tránh hủy lượt70, không thay mã nguồn. Share72 đã dừng trước launchGuest do Photos xin quyền thông báo; IOS-08 chưa đọc được vì chưa có container app, chưa có falseflag hoặc lỗi setter. [Share73](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46074898693), commitQ076952f7, đã xử lý đúng Continue/Photos-notifications nhưng vẫn dừng ở readiness của Library trước khi mở Tu tập; ảnh cho thấy6ảnh và khôngoverlay, chưa có logframe/hittability nên đang bổ sung quan sát trước khi sửa điều kiện. Quyền thêm ảnh của Tu tập giữ nguyên. Mã app, workflowP và20test/helper cũ giữ nguyên. Chưa tính Share/TCC hoặc IOS-08 đã đạt. Không phát hành Store/AAB/IPA.

Các mốc dưới đây là lịch sử trước bảnAPK1f221; trạng thái mới nhất ở các đoạn trên và bảng từng mã.

**Phát hiện bổ sung khi kiểm Android:** album đang dừng được tua tới260giây rồi đổi album ngay nhưng bản lưu còn2,461giây, nên không hiện đề nghị nghe tiếp. Đã sửa `audio-player-controller.ts` lưu cục bộ chủ phát cũ sau kiểm tra quyền/generation và trước khi thay nguồn; không tăng HTTP/D1/SQL/rows. Bốn ca tái hiện đỏ trước sửa; sau sửa111/111 kiểm tra native facade hai nền tảng, web và practice đạt, gồm album/track switch và chặn ghi nhầm principal. Core mới và APK/đồng bộ cho bản sửa này đang chạy; **APK b301 bên dưới là baseline trước sửa tiến độ**. [Bằng chứng Android](../../.artifacts/native-audit-20261127/android-audio-album-a11y/run-1795811083713/summary.json), [vị trí lưu thực](../../.cache/native-audit-audio-resume-observation.json). Lượt native này đạt mini-player và video toàn màn hình, chưa đạt cả3luồng vì lỗi tiến độ nói trên; đã dọn chỉ packageQA riêng và giữ app/dữ liệu chính.

Tools68 đã xác nhận Audio1/0lỗi/0bỏqua và Typing1/0/0 trên iOS26.2, có ảnh/AX và bàn phím thật sau Home/resume. Dream đã kiểm font100→160 với chiều cao đoạn85→209pt nhưng dừng sau lượt cuộn chạm mép trên rồi thông báo quyền che nội dung; còn phục hồi100%, bài rắn/người mất và Back. Quote đã hủy/lưu PNG thật thành công nhưng ca OCR thông báo vẫn đỏ; chưa đủ bằng chứng để gán lỗi toast cho app. Đã sửa3helper QA: kéo trong vùng nội dung, chờ khung app xoay ổn định và lưu từng frame/timing OCR; giữ20thân test, timeout và assertion. Đang bổ sung video Simulator độc lập để xác minh feedback ngắn. Không sửa chính sách quyền hoặc bỏ qua modal để gọi test đạt.

**Mốc trước sửa tiến độ và pan biểu đồ — kiểm tra native:** core đạt **5.254/3 bỏ qua có sẵn**, Svelte check 0 lỗi/0 cảnh báo (`.cache/native-audit-core-audio-semantics-final.log`). Đã sửa lỗi thực ở `AudioCatalog.svelte`: album thường không còn khai báo modal làm mini-player bên ngoài biến mất khỏi cây trợ năng; chỉ video toàn màn hình giữ modal và chặn Tab. Sáu ca hồi quy mới, bộ Audio liên quan **31/31 đạt**. Giữ player/session, Back, login inert và bố cục; tăng 0 HTTP/D1/SQL/rows. Đã build/sync riêng cả iOS và Android, mỗi bên kiểm SHA-256 đủ 1.103 tài nguyên, bootstrap `11dx3p`. APK debug mới đã build thành công25giây, SHA`b301183ca8f05c5ce8dcd879f67bc316f87637f61718d907f54a49883d002b5e`,160019896bytes; kiểm đủ1.103asset trongZIP/index khớp bản sync. Đã cài cập nhật vàoPixel_7 bằng install-r-t, giữuserdata và chưa mởapp chính; Android UI sẽ kiểm trên packageQA riêng không cóINTERNET. [Bằng chứng gói](../../.cache/native-audit-audio-native.json).

[Quote64](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46054475253) đã đạt 1/0 lỗi/0 bỏ qua trên cặp Xcode16.4/iOS18.5, gồm hủy rồi lưu ảnh thật. [Audit67](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46056435644) dùng source trước bản sửa Audio: đã xác nhận Smoke4, Personal4, Snapshot2 đạt; Audio lỗi trợ năng nói trên và Typing lỗi tại focus đầu tiên trước bước Home/resume, Extended6 còn chạy. Không gọi đây là 18/18 đạt. [Tools68](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46061059485) đang kiểm riêng Quote, Dream, Nhịp sinh học, Typing và Audio trên iOS26.2 với source mới `8cc8dba9`. Sau lượt này vẫn cần audit18 mới cùng source, 0 lỗi/0 bỏ qua.

Các lượt riêng đã đóng: Dream63 dừng vì đọc ô tìm kiếm trước khi nhập xong; đã thêm chờ đúng giá trị, giữ assertion. Quote65 dừng ở điều kiện sẵn sàng của thông báo trước khi mở Quote; đã giảm truy vấn AX lặp và giữ nguyên 8 điều kiện/15 giây. Nhịp sinh học66 đã nhập/lưu ngày sinh, xem biểu đồ/hướng dẫn dọc nhưng thông báo quyền che nội dung sau xoay ngang; đang thu dấu vết lifecycle trong bản DEBUG để xác định đúng nguyên nhân, chưa coi ca ngang đã đạt. Không tăng timeout hoặc bỏ assertion để đổi ca đỏ thành xanh.

**Mốc DreamV3 trước bản sửa Audio ngày28/11:** core **5.248 đạt/3skip có sẵn/check0lỗi0cảnh báo** (`.cache/native-audit-core-dream-v3-trace-isolated-final.log`). Hai nền tảng đã sync1103assets/nền tảng/bootstrapcfmshc. APK`2df2ededb53f7ed6eea29d484aca0504d92613091cb3e4ac882575f406944b81`,160019899bytes; kiểm1103tài nguyên bên trongZIP vàindex khớp bản sync. Android4class an toàn **24/24đạt10,719giây**; UI WebViewV3 nội dung/alias/Bookerly/A±/Back/mộtX/portrait-landscape đạt, [bằng chứng](../../.artifacts/native-audit-20261127/android-hidden-dream-v3-qa/final-summary.json). Đã trả font/hướng/mạng về trướcQA. Lượt gọi nhầm all75 có18ca dừng ngay ở guard yêu cầu packageQA riêng, không gọi75đạt; [triage](../../.artifacts/native-audit-20261127/android-v3-runner-triage.json).

[iOS61](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46046658155): nativecompile đã đạt, điều hướng1/0fail/0skip nhưng Quote0/1fail/0skip. File ảnh đã ghi, app/presenter hoạt động; bộ chọn hệ thống chỉ hiện Tags, không có vị trí lưu, kèm lỗi khởi tạoLocalStorageFileProvider. Không sửa bừa logic app hoặc nângSave20s. [Quoteprobe62](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46050689738), Xcode/SDK/runtime26.2: compile đạt, Files local preflight đạt14,74giây nhưng Quote0/1fail/0skip ở firstSave; picker app trắng, chưa đến hủy/lưu. LocalStorage vẫn sống; dịch vụ remote DocumentManager chỉ nối gần hạn kiểm tra và hiển thị sau assertion, chưa chứng minh nguyên nhân từ app hoặc thao tác đóngFiles. [Triage62](../../.artifacts/native-audit-20261127/ios-probe62-quote/triage-report.json). Đang chuẩn bị đối chiếu cặp Xcode16.4/iOS18.5 có sẵn và một ca DreamV3 riêng. Vẫn cần **18test mới/0fail/0skip**; chưa gọi iOS/Store xong.

Android bổ sung18ca đúng fixture đã đạt18/18/0skip,59,5giây: Audit4, Meditation1, Durable13. Build debug riêng `.codex20261128.securityqa`, không quyềnINTERNET, toàn bộ1106ZIPentries web khớp APK chính; mainAPK2df không bị ghi đè. Cài vàoPixel7 hiện có, không tạo/wipeAVD; sau test đã gỡ chỉ hai package QA mới tạo, giữ app chính và hai packageQA cũ, mạngwifi2/airplane1 như trước. [Kết quả18ca](../../.cache/native-audit-android-securityqa-build/instrumentation-18-summary.json). Các ca này bổ sung resource/warmintent/audio sleep pause-resume/reminders; không chứng minh hết cold-widgetFGS/MediaPlayerfault/ticker-diskfailure/broadcast ordering.

Metadata cửa hàng đã lưu lại ngày28/11: Apple1.0.4 và GooglePlayrelease5, tiếng Việt/tiếng Anh có120bài Giải mộng mới, kiểm trạng thái đã lưu; chưa chọn binary/gửi duyệt/phát hành. Nội dung ở [ghi chú cửa hàng](../store-update-notes-2026-11-27.txt).

Lượt core sau bổ sung QA riêng đã kết thúc thành công: `.cache/native-audit-core-dream-native-qa-final.log`, 5.248 đạt/3 bỏ qua có sẵn, check 0 lỗi/0 cảnh báo. App source và APK2df giữ nguyên. Ba lượt iOS đang chạy độc lập cùng app source: [63 — Dream V3, iOS26.2](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46054449230), [64 — Quote, Xcode16.4/iOS18.5](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46054475253), [65 — Quote, iOS26.2 với bước chuẩn bị dyld cache](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46054495950). Đây là kiểm tra và đối chiếu môi trường, chưa có kết quả native cuối và không thay audit18.

**MốcV2 ngày28/11 trước lượtV3:** coreV2 EXIT0 **5.244 đạt/3skip có sẵn, check0lỗi/0cảnh báo** (`.cache/native-audit-core-content-paint-final.log`). APK hiện có SHA`6bf83eedd6f5e8161303e11eb44c8e88875d1fc0b28d9934567b108f74e93f61`, hai native đã sync1103assets/nền tảng/0SHAerror. Android24/24instrumentation đạt; QA WebView thực Giải mộng rắn/chó/người mất, Bookerly, A±100→160→100,44px/không tràn và Back đạt (`android-hidden-content-qa/final-summary.json`). Đây chưa phải bằng chứng cho nội dungV3 đang làm lại hoặc searchrankingfix mới.

iOS lượt57 **kết thúc16/18đạt/0skip**, HomeCRUD đã đạt. Hai ca còn đỏ: lần chạm tab Cá nhân vẫn ở Trang chủ và Quote không hoàn tất thao tác FilesSave. [Lượt58 chẩn đoán](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46036978014), source`e96f0902`: Smoke **3/4đạt**, Quote mở sheet native trắng trống, chưa có Browse/nav/location trong AX; chưa kết luận nguyên nhân hoặc gọi lưu ảnh đã đạt. Personal58 kết thúc2/4đạt; tổng lượt58 là5/8đạt. HomeCRUD đạt; CRUD khác chạm allowance600s sau nhiều lần relaunch, không phải chứng cứ một coldlaunch treo600s. NearFuture nhận notification thật nhưng lần chạm tab khi cleanup bị pointercancel trước click; cần log pan/native để xác định nguyên nhân. Lượt chẩn đoán8test không thay điều kiện cuối **18test mới/0fail/0skip**. Chưa iPhone thật/chưa phát hành binaryStore. Server API-07/R2 đã triển khai trong phạm vi được duyệt, xem mục8; các dòng “chưa deploy” cũ dưới đây là mốc lịch sử.

Các kết quả cũ dưới đây giữ để truy nguồn, không cộng trùng hoặc dùng thay mốc mới nhất. Phần chưa kiểm chứng riêng từng dòng vẫn cần ghi rõ; không lấy core/build làm bằng chứng mọi tương tác native đã đạt.

Đã đối chiếu lại **105/105 mã** với source/caller/test. Core baseline **5.214 đạt, 3 skip có sẵn, check 0 lỗi/0 cảnh báo** (`.cache/native-audit-core-all-plan-verified.log`), gồm API-04/OFF-04/UI-10 bổ sung và migration local API-07; **chưa gồm các sửa thêm của đợt10luồng và font Bookerly bên dưới**. Android **24/24 instrumentation đạt**, lần cuối trên APK4eb121cf là9,083giây (`native-audit-android-instrumentation-final-apk.log`), gồm7case controlled mới. **30 JVM tests xác minh từ XML**, sửa số32 đã ghi nhầm; không lấy JVM policy làm bằng chứng cho native flow không chạy. Trạng thái dưới đây nêu đúng tầng kiểm tra; source/contract đạt không đồng nghĩa mọi scenario native đã được kiểm chứng.

Theo yêu cầu mới đã chia đúng10luồng với owner riêng; root giữ global gate/build/sync/APK/CI. Người dùng xác nhận **avatar OK**, yêu cầu chữ ô chọn ngày lễ đồng đều và **Bookerly** cho bài Giải mộng/phần giải quẻ Quán Âm/Mộc Luân. Đã sync riêng iOS→Android, mỗi nền tảng1103tài nguyên đúng SHA/bootstrap1bxwc7m. APK mới159708976bytes/SHA88f0748741282005f09ce2b39ca1f786a271c6942dde504ca6b908132087bc9f chứa source mới; zipindex khớp bản Android vừa sync. Đã cài đè giữ dữ liệu trên Pixel_7 chạy ẩn,24/24instrumentation đạt13,347giây; đang đo font/luồng UI thật. APK4eb121cf là baseline cũ.

Core mới nhất EXIT0: **5242đạt/3skipcó sẵn, check0lỗi/0cảnh báo**, `.cache/native-audit-core-final-font-readiness.log`. Lượt trước unit3782đạt/1skip/1lỗi kiểm tra FontFaceSet Bookerly của fixture WebKit; chỉ sửa cách chờ/kiểm chứng font, giữ strict face/glyph/content assertions. Lượt đầy đủ sau sửa unit3783đạt/1skip, còn lại component469/auth276/API235/server177/PWA30/jobs14/deployment169/worker55/migration9+2skip/parity25. Bằng chứng này là baseline trước yêu cầu sửa lại120bài Giải mộng mới; sẽ test/sync/APK tiếp sau khi merge nội dung.

Bản web thử nghiệm đã mở tại http://127.0.0.1:4173/ trong trình duyệt tích hợp, runtime local/snapshot riêng để không bị core/mobile ghi đè. Apple iOS1.0.4 và Google Play production release5 đã lưu ghi chú VI/EN dưới dạng nháp; chưa có binary/chưa gửi duyệt/phát hành. Chi tiết ở `docs/store-update-notes-2026-11-27.txt`.

QA source218fb255: [iOS audit18](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46000177162) **FAIL**, không tính toàn bộ native đạt. Extended5/6 và Smoke4/4 đạt, gồm Quán chiếu và10lần Back/xoay tràng hạt. Bốn methods đã fail trước timeout45phút: COPY header bị đẩy âm32pt (app), Home dialog co80px (app), Typing yêu cầu permission đã được Smoke cấp (fixture), Settings tìm row khi successdialog còn làm nền inert (fixture). Run bị dừng giữa Personal nên các ca còn lại chưa chạy đủ.

COPY đã sửa viewport owner: ảnh native lượt sau chứng minh header y66/44pt, hết vị trí âm. Home đã thêm height từ token. [Home chạy lại](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46009471846) source15babfcb **SUCCESS 1 test/0 fail/0 skip**, chứa height+account-data guard và kiểm tra keyboard, âm/dương lịch, hủy/lưu/xóa/relaunch.

[Matrix cô lập lượt 55](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46010528582): snapshot2/2, audio1/1, typing1/1 đạt; personal3/4, extended5/6, smoke1/4. Các ca đỏ đã đối chiếu AX/ảnh: edit nhầm yêu cầu dialog chỉ có khi add; Copy đòi toàn bài trong TextView chỉ chứa trang hiện tại; notification selector không nhận hậu tố web dialog; Quote đã hiện thông báo PNG thành công nhưng test bỏ lỡ trong khoảng AX ngưng13giây. Fixture đã sửa, giữ kiểm tra nội dung/luồng và watchdog. [Lượt56](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46020751186), source90f5bffa, kết thúc17/18đạt/0skip: chỉ HomeCRUD khi mở lại lỗi. AX/ảnh cho thấy cả2ngày lễ đã lưu nằm dưới footer; helper kéo DOWN sai hướng. Đã sửa helper chỉ riêng Home kéo UP trong body, giữ14lượt và điều kiện visible/hittable. [Lượt57 đang chạy](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46028709160), source10ac58b5:6Mac jobs độc lập, tổng18test bắt buộc, không nhận fail/skip. Apple Vision chỉ dùng trong UITest; source mới đã compile trên Mac, chưa kết luận toàn bộ native đạt trước khi CI hoàn tất.

E2E trên đúng web artifact: **52/52 ca mục tiêu Chromium/WebKit** đạt (`.cache/native-audit-e2e-home-route-rerun.log`), gồm điều hướng, font reload, touch44/Fullscreen theo capability, cuộn sticky. Lượt cuối có **32 ca Home/avatar/account-data đạt**; PDF rotation bị startup notification che, đã sửa fixture theo overlay handler rồi **3/3 PDF thật đạt** (`.cache/native-audit-pdf-final-rerun.log`). Không cộng các lượt có ca trùng. Riêng PWA service worker không được Playwright WebKit hỗ trợ: ghi N/A cho engine này, giữ bằng chứng Chromium. Android WebView thực đã đo Giải mộng, Nhịp sinh học và Quán chiếu; APK/sync chứa source cuối còn chờ build. Gmail online của người dùng và iPhone thật chưa xác minh. Chưa deploy production hoặc phát hành lên App Store.

UI-16 ưu tiên: người dùng dùng **App Store1.0.3/build1222** và báo mở form rồi không thao tác được. Hai bằng chứng riêng đã xử lý: account fixture hỏng làm render crash (guard giữ dữ liệu/recovery), và iOS native co dialog80px khiến form bị cắt (height token). Home XCTest đã đạt; chưa đọc dữ liệu máy người dùng nên không gán account fixture cho tài khoản thật. Chưa phát hành bản sửa lên App Store.

| ID | Trạng thái sau đối chiếu từng mục | Source sửa / bằng chứng test | Còn thiếu / giới hạn |
|---|---|---|---|
| AND-01 | Đã sửa source · thiếu test hành vi riêng | `DharmaAudioWidgetProvider.java` giữ controller đến foreground/dừng phát hoặc timeout; `audio/android-native-lifecycle.test.ts` assert source; JVM recovery policy có kiểm tra. | Chưa cold-start Play thật từ launcher/widget hoặc chứng minh FGS trên các API Android. Không thêm startForegroundService cho lệnh pause/sleep. |
| AND-02 | Đã sửa · kiểm tra native đạt | `DharmaAudioPlugin.java` reset đúng future lỗi, tách lỗi operation, dọn ticker; test source `android-native-lifecycle`.<br>Native mới: `DharmaAudioWidgetResumeTest` thực thi failed future, replacement MediaSession/MediaController và stale-reset guard; thuộc24/24 instrumentation. | Future lỗi đã chạy native; chưa thực thi cancellation hoặc service-builder reconnect/bind-release thật, không lấy JVM recovery thay thế. |
| AND-03 | Đã sửa · kiểm tra native đạt | MainActivity sanitizeExternalIntent xóa component/selector/flags, ép VIEW/BROWSABLE; NativeIntentAndHistoryPolicyTest đạt trên Pixel_7/API37. | Kiểm tra policy runtime qua instrumentation; chưa mọi external browser/OS intent thực. |
| AND-04 | Đã sửa · kiểm tra native đạt | `MainActivity.java` dispatch insets sang `startupScreen` trước khi WebView consume; giữ một owner margin.<br>Native mới: `startupInsetsReachArtworkBeforeWebViewConsumptionWithoutAccumulatingMargins` gọi callback MainActivity thật, bottom72→24→0, margin không cộng dồn và CONSUMED; đạt. | Callback/insets đã chạy native; chưa kiểm ma trận Android24–29/foldable thực. |
| AND-05 | Đã sửa · kiểm tra native đạt | Failsafe gọi removeStartupScreen(false) trực tiếp; warm launcher không dựng lại splash khi ready. Test policy/startup-reading instrumentation đạt. | Chưa kiểm tra đầy đủ window-focus/frame callback thật khi cold start/rotation. |
| AND-06 | Đã sửa · kiểm tra native đạt | `AndroidManifest.xml` khai báo `configChanges` cho StartupActivity.<br>Native mới kiểm tra `ActivityInfo.configChanges` của StartupActivity từ package đã cài; đạt. | Merged package mask đã kiểm native; xoay ngay trong startup là coverage bổ sung. |
| AND-07 | Đã sửa · nhánh null service native đạt | Audio nullActivityManager/PowerManager đã đạt. Bổ sung Calendar updateAll thật với AlarmManager=null: snapshot byte-identical, không sidecar, tick token giữ nguyên; ownQA/noINTERNET/3widgetIDs rỗng. Native2/2 cùngAND-12 trênPixel7API37,0lỗi/0bỏqua. [Bằng chứng](../../.cache/native-audit-android-fault-two-summary.json). | Đã kiểm nhánh thiếu service trên API37; không suy mọi OS/OEM hoặc stress launcher widget. |
| AND-08 | Đã sửa · kiểm tra native đạt | `PracticeWidgetProvider.artwork()` cache bốn icon 96px, decode atlas một lần và recycle atlas.<br>Native mới gọi artwork thật,4bitmap96px ×3lần, assert identity/cache reuse; đạt. | Cache identity/size đã kiểm; CPU/RAM/ANR nhiều widget chưa profile. |
| AND-09 | Đã sửa · native bao phủ một phần | Receiver null-intent và plugin Activity null/finishing/destroyed guards đã có trong các owner nêu ở kế hoạch.<br>Native24 bao gồm null Intent3receiver và detached Haptics/Startup/ExternalLinks/ImageExport/AppSystemBars/ReaderSpeech; đạt. | Đã chạy các guards nêu ở cột bằng chứng; destroyed-after-post race của mọi operation chưa bao phủ hết. |
| AND-10 | Đã sửa · native bao phủ một phần | ReaderSpeechPlugin catch RuntimeException từ voices, bỏ voice/locale null; ReaderSpeechVoiceSelectionTest5/5 đạt trên Pixel_7. | Native5voice-selection đạt; getVoices() throw chưa thực thi. Android37 constructor bind engine trực tiếp, chưa có fixture cô lập an toàn trong dependency hiện có. |
| AND-11 | Đã sửa source · thiếu test hành vi riêng | `PracticeSounds.java` bắt IllegalStateException và retire ambient lỗi; test source `android-native-lifecycle`. | Chưa tạo MediaPlayer lỗi bất đồng bộ trên máy; không xác nhận nghe/rung thật. |
| AND-12 | Đã sửa · native lỗi file đạt, ticker còn kiểm | Ticker source/JVM giữ owner. Native actualOs.rename bịEACCES do chmod chỉ thư mụcUUIDQA: reject1lần, giữ bytes bản cũ/partial/tệp khác; restore0700 rồi retry commit đúng bytes và xóa partial. Native2/2 cùngAND-07,0lỗi/0bỏqua. [Bằng chứng](../../.cache/native-audit-android-fault-two-summary.json). | Đã đóng gap lỗi filesystem trênAPI37, không mockrename. Chưa chứng minh paused-background ticker toàn bộ qua suspend/OS process. Gói chính1f221 không đổi; chỉ testAPK mới. |
| AND-13 | Đã sửa · kiểm tra native đạt | `DharmaAudioWidgetStore.java` dùng canonical data-dir path; test source `android-native-lifecycle`.<br>Native mới kiểm tra canonical data-dir alias, media symlink hợp lệ và chặn escape; đạt. | Canonical alias/escape đã chạy native trong thư mục cách ly; không chạm cache tài khoản thật. |
| AND-14 | Đã sửa · kiểm tra native đạt | DivinationHistoryPlugin giữ tên cũ ngắn, SHA-256 khi vượt giới hạn sidecar và đọc fallback legacy; NativeIntentAndHistoryPolicyTest đạt trên Pixel_7. | Test dùng dữ liệu cách ly, không đổi/xóa lịch sử tài khoản thật. |
| AND-15 | Đã sửa source · thiếu test hành vi riêng | Service hủy active trước publish; manifest đổi LOCALE_CHANGED; ExternalLinks kiểm tra host; hàm `StartupActivity.getReadableSince` không còn. | Source/compile và một phần source assertions; chưa nghiệm thu từng broadcast/external browser thực. |
| IOS-01 | Source/contract đạt · còn kiểm chứng Photos Save | `Info.plist` thêm NSPhotoLibraryAddUsageDescription; patch repeatable; deployment contract đạt. Share86 đã mở ActivityListView native sau double-tap; [triage86](../../.artifacts/native-audit-20261127/ios-share-aa-final/triage-report.json). | Share86 FAIL0/1/0 vì helper buttons không nhận Save Image role Cell; chưa Save/TCC/+1/OCR. Share88 terminal0/1/0 tiếp tục dừng ở readiness do truy vấn XCUI tốn thời gian, chưa action/Save/TCC/+1/OCR; không phải bằng chứng app Share/R-06. AF91 Share0/1/0 đã xác minh Cell tồn tại nhưng guard QA so snapshot-local với live-global sai; chưa Save/TCC/+1/OCR và không chứng minh app/R-06. [Triage91](../../.artifacts/native-audit-20261127/ios-share-af91-final/triage-report.json). AJ96 mới0/1/0: Photos Continue/Deny/baseline6 qua, AX nested cells bị waiter ngắt trước strictSave/Cancel/TCC/OCR, không appFAIL đã chứng minh; [triage96](../../.artifacts/native-audit-20261127/ios-share-aj-final/triage-report.json). AK97 mới0/1/0,228,067s: firstquery14,295s sheetCount0/SaveNotQueried, finalpopover trống; chưa nativeAction/Cancel/TCC/newphotoOCR, causeunknown không appfix đã chứng minh. [Triage97](../../.artifacts/native-audit-20261127/ios-share-ak-final/triage-report.json). Files Smoke85 PASS không thay Photos Save; chưa QA các camera/photo-picker khác. |
| IOS-02 | Source/contract đạt · còn kiểm chứng native | `DharmaAudioPlugin.swift` xác định extension media, sniff bytes và migrate `.audio` cũ an toàn; `audio/native-platform-parity.test.ts` source assertions pass. | Audio69 đã phát native mediaQA và đạt1/0lỗi/0bỏqua. Riêng sniff/extension/migrate file .audio cũ chưa có ca native đích. |
| IOS-03 | Source/contract đạt · public native fixture đạt | `@objc(DivinationHistoryPlugin)` khớp class/identifier. AA Audio1/0 và [R-02 gate](../../.artifacts/native-audit-20261127/ios-audit-aa-final/audio/scoped/gate-validation.json) xác minh24callback public native read/write/remove, idempotency/invalid-key, giữ fixture B/guest và dọn fixture. | Probe gọi public native methods trên fixture UUID riêng; chưa chứng minh JavaScript→Capacitor IPC hay UI delete-account toàn luồng. Anonymous thật/tài khoản thật không bị truy cập. |
| IOS-04 | Source/contract đạt · còn kiểm chứng native | Widget fingerprint chứa duration làm tròn, observe item.duration; source test `native-platform-parity`. | Chưa quan sát widget từ 0:00 sang duration thật khi pause. |
| IOS-05 | Source/contract đạt · còn kiểm chứng native | `widgetPerform` publish với immediateReload; foreground vẫn debounce; source test `native-platform-parity`. | Chưa AppIntent thật trong tiến trình nền; lịch thực thi vẫn do iOS quyết định. |
| IOS-06 | Source/contract đạt · còn kiểm chứng native | Các speech delegate dispatch main; `ios-native-plugins` source test pass. | Chưa TSan/native speech stress; không lấy native compile hoặc audit chung làm bằng chứng nhánh này. |
| IOS-07 | Source/contract đạt · còn kiểm chứng native | Thay chunk không deactivate; release trì hoãn có generation/cancel; interruption began pause mà không deactivate; source tests pass. | Chưa cuộc gọi/gián đoạn AVAudioSession thật và nối nhiều chunk trên iPhone. |
| IOS-08 | Đã sửa · resource value native đạt | Closing81 Audio/Share đã đọc Foundation exists/isDirectory/isExcludedFromBackup/pass=true cho DharmaAudio: [raw81](../../.artifacts/native-audit-20261127/ios-closing81-final/audio/scoped/ios08-audio-backup-exclusion.json). AF91 Audio1/0/0 có [actual IOS08 flags](../../.artifacts/native-audit-20261127/ios-audio-af-final/scoped/evidence/ios08-audio-backup-exclusion.json) đều true và [triage](../../.artifacts/native-audit-20261127/ios-audio-af-final/scoped/triage-report.json). AK97 riêng có [typedJSON actual](../../.artifacts/native-audit-20261127/ios-share-ak-final/ios08-audio-backup-exclusion.json), SHA2af9a31ffbc0cdedd7d1d472bf0d093d8421cae6955bce603a8589fd91de0287, exists/isDirectory/isExcludedFromBackup/pass đềuTRUE; không suy từ SharePASS. | Đã kiểm thuộc tính thư mục tại thời điểm đó trên Simulator26.2; AJ96 không có flagJSON vì Simulator Shutdown sau UI failure, trạng thái unknown không flag=false; chưa iCloud backup/restore thật, không suy ra mọi file con, migration cũ hoặc thiết bị thật. |
| IOS-09 | Source/contract đạt · còn kiểm chứng native | failedToPlayToEnd observer có generation/current-item guard; remote commands main-thread/rosary guard; source tests pass. | Chưa ngắt mạng giữa bài/Control Center/rosary thực trên iOS. |
| IOS-10 | Source/contract đạt · native mở sheet đã quan sát | ImageExport shareCall chống mở trùng và một đường cleanup call/temp/controller. Share86 double-tap thật mở đúng một ActivityListView, quote Share disabled khi sheet đang sở hữu file; [triage86](../../.artifacts/native-audit-20261127/ios-share-aa-final/triage-report.json). | Lượt86 vẫn0/1/0 do selector QA Save Image role Cell; chưa native Cancel/reopen/Save/TCC/OCR hoặc vuốt dismiss. Share88 terminal0/1/0 readinessFAIL chưa chạy native header drag hoặc completion; không chứng minh R-06. AF91 Share0/1/0 do guard local/global geometry, chưa Cancel/completion/Save; [triage91](../../.artifacts/native-audit-20261127/ios-share-af91-final/triage-report.json). AJ96 mới0/1/0 trước strictSave/Cancel/TCC/OCR do AXquery bị waiter ngắt, chưa chứng minh R-06 hoặc productSharebug; [triage96](../../.artifacts/native-audit-20261127/ios-share-aj-final/triage-report.json). AK97 mới0/1/0 có sheetCount0/SaveNotQueried và finalpopover trống, chưa Cancel/reopen/nativeAction/completion/TCC/OCR; unknownapp-systemcause không chứng minh R-06 hoặc cần appfix. [Triage97](../../.artifacts/native-audit-20261127/ios-share-ak-final/triage-report.json). Temp directory normal/crash cleanup chưa được chứng minh. |
| IOS-11 | Đã sửa · kiểm tra native đạt | Marker `.imageExportReturned` đứng ngay sau register ImageExport; source đã đối chiếu.<br>Log native `audio-prewarm-events.jsonl` có phase `plugin.ImageExport.returned` PID16353, nằm sau ExternalLinks/trước qa.install.before. | Marker startup đã quan sát native; chưa có assertion XCTest riêng cho thứ tự marker. |
| IOS-12 | Source/contract đạt · còn kiểm chứng native | ExternalLinks.openStore fallback HTTPS App Store sau itms-apps thất bại; `ios-native-plugins` source assertion. | Chưa mở App Store thật/giả lập không có ứng dụng Store. |
| IOS-13 | Cấu hình/contract đạt · version bump/phát hành N/A | Widget resources/Sign in with Apple/entitlements/arm64 có và đạt contract trong core; giữ capability Apple/AppGroups/entitlements app-widget. Chỉ phần version/build N/A vì chưa IPA/TestFlight/AppStore mới, không tự tăng version. Core5332/3skip/check0/0/buildPASS/helperQAcontract9/9 giữ bằng chứng tương ứng. | Không thay signing/widget thiết bị thật/phát hành. Audit79/Closing81/AA85/AF91/AG92 giữ lịch sử; AH94 singleCRUD1/0/0 giữ phạm vi; AJ96 và AK97 Share0/1/0 trước strictaction, AK97 IOS08actualTRUE riêng. Sau AK terminal không CI đang chạy. Chưa AppleSharegate/gate18PASS/READY iOS; phải chốt bằng sourceWIP mới nhất, không QAhead cũ. |
| IOS-14 | Source/contract đạt · còn kiểm chứng native | `scripts/lib/ios-google-sdk-patch.mjs` guards client/user/presenter/session, patch repeatable/version guarded; `ios-google-sdk-patch.test.ts` pass. | Chưa Google OAuth thật và URL callback trước initialize trên Simulator/iPhone. |
| BRG-01 | Đã sửa · unit/component/contract đạt | Startup gate trong layout/prompt/update owner chờ artwork xong; startup-prompts và startup-cover tests pass. | Browser/jsdom không chứng minh mọi z-order/splash native; còn kiểm startup ordering riêng, không suy từ core hoặc audit chung. |
| BRG-02 | Đã sửa · unit/component/contract đạt | Update check giữ priority đồng bộ trên visibility, coalesce native resume; `native-app-update-client` và startup-prompts tests pass. | Mock chứng minh dedupe/ordering; chưa capture một request/4s thực trên thiết bị. |
| BRG-03 | Đã sửa · unit/component/contract đạt | Upload MIME fallback dùng helper, native pre-O binary patch; `media-upload.test.ts`, `native-http-patch.test.ts` pass. | Chưa upload byte/hash end-to-end Android API24–25 hoặc picker MIME rỗng thật; backend production chưa đổi. |
| BRG-04 | Đã sửa · unit/component/contract đạt | Native mutation ngừng chờ caller khi abort, không replay; auth mutation giữ lease tới khi cookie settle; native transport tests pass. | Capacitor không thật sự hủy native task; write/cookie có thể hoàn tất sau abort. Không gọi đây là network cancellation. |
| BRG-05 | Đã sửa · unit/component/contract đạt | `hooks.client.ts` kiểm tra allowlist origin động; `native-fetch-hooks.test.ts` đổi backend giữa phiên pass. | Chưa failover DNS/network thật; không thêm origin ngoài allowlist. |
| BRG-06 | Đã sửa · unit/component/contract đạt | Native HTTP patch dùng Foundation parse cookie theo response, đợi WK writes trước resolve; patch tests pass/repeatable. | Chưa Set-Cookie Expires/login thật và cookie/WK settle; kết quả audit chung không tự chứng minh nhánh này. |
| BRG-07 | Đã sửa · browser đạt | `native-back-button.ts` dùng marker/index quản lý history, fallback home tại entry đầu; native-back-button tests pass. | Unit fake history và E2E52/52 đã đạt (.cache/native-audit-e2e-home-route-rerun.log); chưa edge-swipe iOS thật. |
| BRG-08 | Đã sửa · unit/component/contract đạt | Google iOS config có public bundled fallback và CI guard/client ID nhất quán; `ios-google-config`/native-login tests pass. | Không phải secret; chưa Sign-In thật khi thiếu env trên bản local Mac. |
| BRG-09 | Đã sửa · unit/component/contract đạt | ExternalLinks dùng plugin cả iOS; durable reminders guard Android; Back chọn overlay theo z-index; tests external-links/durable/native-back pass. | Giữ dead file không có consumer là hygiene/quyền xóa, không tính thành lỗi chức năng đang tồn tại. Native external browser/z-order chưa QA đủ. |
| REG-01 | Đã sửa · unit/component/contract đạt | NotificationPromptModal foreground generation/dedupe sửa; ios-reminder-permission và startup-prompts nằm trong 446 component tests pass.<br>Named tests `ios-reminder-permission.browser.spec.ts:57`, `startup-prompts.browser.spec.ts:104,129`; component stage450 đạt trong core RC5173. | Component mock đạt; native permission còn kiểm theo matrix mới, không lấy fixture706 cũ quyền đã granted làm bug lifecycle. |
| REG-02 | Đã sửa · browser/core/sync đạt | TuTap giữ và replay một warm article intent khi catalog hiện có publish; guards principal/generation/URL/request/active practice. Harness10/10, sáu unit files98 và E2E deterministic/gốc Chromium+WebKit đạt; source đã vào core5248, dualsync1103assets/bootstrapcfmshc và APK2df. | Còn kiểm chứng warm-intent native theo phạm vi CI; không thêm query owner hoặc retry vòng lặp. |
| OFF-01 | Đã sửa · unit/component/contract đạt | `offline-response-cache.ts` fallback IDB; English/content/cover/native API owners dùng cùng adapter; offline-response-cache tests pass. | Đã mô phỏng CacheStorage thiếu/blocked, cold/offline/quota; chưa chứng minh mọi WKWebView đều thiếu caches hay đo iOS thật. |
| OFF-02 | Đã sửa · unit/component/contract đạt | Bốn DB singleton đều onclose reset theo đúng instance; tests offline-index-close, audio/PDF database race pass. | Chưa storage daemon/process suspend thật trên iOS; retry không thể bảo đảm OS không evict dữ liệu. |
| OFF-03 | Đã sửa · unit/component/contract đạt | `AudioPlayerController.seek()` clear pending resume khi thao tác người dùng; native-player-controller tests pass.<br>Test đúng: `tests/unit/audio/audio-player-controller.test.ts:143` — manual seek trước loadedmetadata được giữ. | Chưa loadedmetadata race với media thật trên native. |
| OFF-04 | Đã sửa bổ sung · focused/core đạt | Native `evictCache` Android/iOS, giữ shared refs/file đang dùng. Delete-only chain/preflight trước native eviction rồi fresh IDB refs/principal/version guards; IDB blob vẫn authoritative. Thêm candidate cho relative API URL trên2mirror hiện có, absolute giữ host. RED→GREEN **113tests/3files**, core5.214 đạt. | Không purge hash của origin lịch sử không xác định. Native derived cache có thể remigrate từ IDB blob khi final commit thất bại; disk operation trên iPhone thật chưa chạy. |
| OFF-05 | Đã sửa · unit/component/contract đạt | Track title lấy theo track; online views cache reachable; PDF probe dùng URL thành công; crop finally giải phóng canvas; domain tests pass. | Tập hợp 4 nhánh đã có source/test; chưa đo GPU/RAM iOS thực hoặc quota đĩa. |
| PDF-01 | Đã sửa · unit/component/contract đạt | `PdfCanvasReader.svelte` generation tạo mỗi lần start/retry, retire task cũ; `pdf-probe-budget.browser.spec.ts` kiểm tra retry button/online, core pass. | jsdom/component, chưa PDF retry/range timeout trên native thật. |
| PDF-02 | Đã sửa · unit/component/contract đạt | Fallback task được giữ/destroy, dùng worker owner và URL resolver; `pdf-probe-budget.browser.spec.ts` kiểm tra worker/assets/unmount/late full-fetch, core pass. | Chưa đo số worker/bộ nhớ khi đóng giữa fallback trên WKWebView/Android. |
| PDF-03 | Đã sửa · browser đạt | Vendor wasm/standard_fonts từ dependency sẵn; getDocument khai báo URL; build manifest liệt kê asset; pdfjs-worker-integrity pass. | Không thêm dependency; chưa mở PDF mẫu JPX/JBIG2/ICC/standard-14 thực trên iOS/Android. |
| PDF-04 | Đã sửa · browser đạt | Pinch anchor tính một lần, third finger finish/clear preview; `pdf-gesture-controller.test.ts` pass. | Event mock; chưa multi-touch native thật. |
| PDF-05 | Đã sửa bổ sung · focused/core/sync đạt | Native timeout/5xx fallback dùng readDownloads đúng principal. Đợt10luồng tìm thêm late Blob ở nhánh vừa tải: capture/kiểm principal trước/sau await và A→B→A; đóng modal tải bị hủy khi đổi tài khoản. Hai lỗi RED→GREEN, `pdf-probe-budget.browser.spec.ts`12/12 đạt; compile0warning; đã vào core5244 và dualsyncvwq4u0. | Giữ 401/403/abort policy, không xóa dữ liệu/extraHTTP; chưa mạng chậm thật/cold native app. |
| SYN-01 | Đã sửa bổ sung · focused/core/sync đạt | Outbox quarantine lỗi vĩnh viễn, giữ receipt/intent. Đợt10luồng sửa reading outbox: storage lỗi/JSON hỏng/record lạ không còn bị biến thành queue rỗng rồi ghi đè; mutation/flush/adoption đọc strict, status hint vẫn tolerant. Nằm trong125unit/8files và12server convergence đạt; đã vào core5244/dualsync. | Không đổi key/schema hoặc xóa intent. Mock/local D1 không chứng minh production. |
| SYN-02 | Đã sửa · unit/component/contract đạt | Coordinator serialize theo principal, persist tombstone và lọc pull/baseline; `practice-sync-client`/`storage-contract` parity pass. | Chưa hai thiết bị thật offline/online cùng sửa/xóa; không có migration schema. |
| SYN-03 | Đã sửa · unit/component/contract đạt | Article views flush có budget/cooldown, không coi response thiếu count là ack; `popularity-parity` tests pass. | Chưa đo request/rows production; việc drain nhiều lượt còn phụ thuộc foreground/online của app. |
| SYN-04 | Đã sửa bổ sung · focused/core/sync đạt | InFlight syncing/generation giữ nguyên. Chặn GET thiếu/sai kiểu title trước apply; phân biệt key thiếu và bytes rỗng để giữ v2/legacy hỏng. Nút Retry failed-pull có retryPull tường minh, không tự doubleGET.125unit/8files đạt; actual Status click1/1: mount0HTTP, doubleclick1GET/noPOST, recovery/receipt giữ; đã vào core5244/dualsync. | Explicit retry thêm1GET khi trước đây không chạy; dự kiến1SELECT dữ liệu/1row cộng auth cũ. Chưa OS-kill đúng lúc ghi trên thiết bị thật. |
| FEAT-01 | Đã sửa · unit/component/contract đạt | ReaderBoundary không consume reader-back khi article null; reader-boundary-lifecycle red→green. | Unit thực thi handler nguồn; E2E/Android/iOS Back thật chưa có kết quả cuối. |
| FEAT-02 | Đã sửa · unit/component/contract đạt | English abstinence chỉ đúng ngày, tháng thiếu ưu tiên day30; lunar-events tests duyệt mọi ngày VI/EN pass. | Không đo notification queue native; kết hợp FEAT03 để nghiệm thu. |
| FEAT-03 | Đã sửa · unit/component/contract đạt | Reminder service iOS cancel obsolete trước schedule, bảo toàn plan/rollback tương ứng; practice-reminder-service tests pass. | Mock ordering không chứng minh UNUserNotificationCenter 64-slot runtime; cần quyền và pending queue thật. |
| FEAT-04 | Đã sửa · unit/component/contract đạt | Ghost input nhận đúng contextual raw Telex/VNI modifier không false mismatch; copying-editor/ghost tests pass. | Synthetic beforeinput/composition không thay iOS keyboard Telex/VNI thật. Proposal24KINH do hiểu sai đã hủy, không là lỗi cầnfix hiện tại. Yêu cầu thực là rà đủ3bộ hiện có/current+legacy và UI42đoạn/ranh giới chương; chưa kết luận appfull từ đối chiếu token nguồn, xem mục Chép kinh dưới. |
| FEAT-05 | Đã sửa · unit/component/contract đạt | RichCopyEditor flush pending composition và render đồng bộ trước composition mới; copying-editor regression pass. | Chưa Gboard/Samsung/iOS rapid IME thật; không nới assertion/timeout để xanh. |
| FEAT-06 | Đã sửa · unit/component/contract đạt | Email dùng mailto, Facebook/Messenger qua external browser helper; transport/external-links tests pass. | Chưa app email/Facebook/Messenger thật cài/không cài trên Android. |
| FEAT-07 | Đã sửa · unit/component/contract đạt | LePhat timer deadline/untrack một owner, pause nền/remaining pace và native-capable haptic; le-phat-routine component pass. | Chưa cảm giác rung/âm thanh hoặc timing khi OS suspend thật. |
| FEAT-08 | Đã sửa · unit/component/contract đạt | ThanhTinh foreground reacquire wake lock, SOS dùng wall-clock deadline; practice-lifecycle component tests pass. | Mock wake lock không chứng minh ThanhTinh wake-lock/SOS, màn hình sáng/âm báo thật trên native; chưa ca native đích. |
| FEAT-09 | Đã sửa · unit/component/contract đạt | book-translator không cache bản lỗi/thiếu, thống nhất chapter key và đọc suffix cũ; book-translator tests pass. | Chưa translation provider thật/rate-limit thật; giữ fallback tiếng Việt và bản cache cũ. |
| FEAT-10 | Đã sửa · unit/component/contract đạt | NameCopying chờ tone cuối chính xác, giữ raw value/caret; name-copying unit và IME component pass. | WebKit name-copying đã hoàn tất và đạt trong lượt67đạt/7lỗi (7lỗi không thuộc tệp này); chưa Telex/VNI keyboard native thật. |
| FEAT-11 | Đã sửa · unit/component/contract đạt | Hai reader kẹp delta/stop hidden; Boundary stop close/destroy, ảnh replace/stale cleanup; 17 regression reader tests pass. | **Claim video leak không đúng source hiện tại:** ReaderVideoDownload đã tạo/revoke và là sole owner. Boundary chỉ dọn borrowed reference, tránh revoke trùng. Native memory chưa đo. |
| FEAT-12 | Đã sửa · unit/component/contract đạt | Meditation track change kiểm tra evidence/session sau await, stop stale native audio/ticker, giữ pause; practice-audio tests pass. | Chưa xác nhận không thoáng phát/rò âm native khi đổi track rồi đóng nhanh. |
| FEAT-13 | Đã sửa · unit/component/contract đạt | Ambient bowl stop cue channel, lifecycle cleanup, native sound ownership; ambient-sound/practice-sound tests pass. | Chưa nghe hai kênh/AVAudioSession iOS thật; không suy mock thành âm thanh đã đúng. |
| FEAT-14 | Đã sửa · unit/component/contract đạt | PracticePreview resolve public URL từ pathname/search, share và clipboard tests pass. | URL dùng stable backend allowlist hiện tại, giữ route/chapter; chưa mở link nhận trên thiết bị khác. |
| FEAT-15 | Đã sửa · unit/component/contract đạt | Chép kinh destroy clear mismatch timer; reminder EN Lunar label; daily quote theo VN và day rollover; practice-lifecycle/lunar tests pass. | Chưa qua nửa đêm/resume native thật; không sửa lời kinh/nội dung nguồn ngoài yêu cầu. |
| API-01 | Local test đạt · production đã có chặn redirect | Apple auth local dùng manual/reject3xx/cancel body; apple-authorization unit và workerd Request transport pass. Đã đọc payload Worker phát hành b70a4bcc: `_worker.js:66362–66386` cũng đã manual/timeout10s/`!response.ok`→cancel→throw; 3xx đã bị từ chối. Hàm giữ nguyên từ baseline, không cần rollout mới để chặn redirect. | Chưa Apple Sign-In/xóa account thật. Local thêm điều kiện3xx tường minh và catch lỗi cancel để chuẩn hóa lỗi; phần chuẩn hóa này chưa deploy, không phải bằng chứng production còn cho phép redirect. Không tác động backend ngoài phạm vi đã duyệt. |
| API-02 | Đã sửa · unit/component/contract đạt | Session/health không giả 200 fallback; offline-auth-response và native-fetch-hooks tests pass. | Chưa refresh session CSRF dưới mất mạng thật; giữ verified/unverified contract. |
| API-03 | Đã sửa · unit/component/contract đạt | Layout thực sự gọi native SW purge; chỉ cache prefix app shell bị xóa; pwa-registration tests pass. | Chưa nâng cấp máy có service worker cũ; không xóa dữ liệu offline bền vững để làm test. |
| API-04 | Đã sửa bổ sung · focused/core/sync đạt | Comments không giả 200 [] từ bundled resolver; savedComments fallback giữ dữ liệu. `CommentsPanel.svelte`: GET503 JSON/HTML→cache đúng principal, chặn stale/abort trước/sau cache await,401/403 không fallback. Browser16/16, helper12/12 đạt; source client đã vào core5248/dualsync/APK2df, không thêm request. | Chưa cập nhật giao diện web production hoặc kiểm chứng lỗi mạng trên thiết bị thật. Đây là sửa client; không tự suy ra cần thêm backend patch. |
| API-05 | Đã sửa · giữ nhánh tương thích | Client mới gửi session CSRF; server thêm session kiểm tra với nhánh legacy public token chỉ exact allowlisted origin; phap-bao-claim-security pass. | **Partial/transition:** chưa loại bỏ hoàn toàn legacy public token để giữ app cũ; vẫn còn exception có chủ đích, không mô tả đã siết tuyệt đối. |
| API-06 | Đã sửa · unit/component/contract đạt | Bỏ viewer-specific practice cache; downloaded article normalize snake_case và không lưu no-store; native-api-cache/offline-books tests pass. | Không bật cache ngược no-store của server; cold legacy/IDB data có test nhưng chưa thiết bị thực. |
| API-07 | Đã sửa · đã triển khai server và verify | Apple reauth nhả lease rồi reacquire. Counter giữ seal/cache/singleflight/DTO; cache miss local2SQL/6rows→**1SQL/1row**,20miss đồng thời1SQL tổng; hit0SQL; không COUNT fallback. Đã backup, jobs d0fa65c2, chỉ0049, web b70a4bcc;4publicGET DTO/CORS/privatecache và health sealed đạt, bindings/guards/web assets giữ nguyên. | Người dùng đã duyệt rõ backend dùng chung và tác động export.0048 vẫn pending. Bootstrap COUNT chỉ chạy một lần trong transaction; số đo budget local không suy thành đo tải production. |
| D1-01 | Đã sửa · unit/component/contract đạt | NotificationBell bỏ focus listener, dùng freshness/dedupe, giữ queued read mutation; notification-bell component tests pass. | Mock HTTP count; chưa capture SQL/rows/resume trên native production. Không cam kết mọi resume 0 query. |
| D1-02 | Đã sửa · unit/component/contract đạt | AudioPlayerController dirty/revision guard chặn sync khi chưa đổi, giữ late update; native-player-controller tests pass.<br>Named test đúng: `tests/unit/audio/audio-player-controller.test.ts:155,178` — unchanged/timestamp-only0PUT, late position vẫn dirty. | Chưa đo D1 rows/HTTP thật; background media/force flush thật cần QA. |
| D1-03 | Đã sửa · giữ nhánh tương thích | Native logout/delete gửi preserveSessionCookie=false trong auth lease, transport tests giữ cookie-settle ordering. | **Partial:** web vẫn preserve cookie theo contract cross-tab cũ; chưa bảo đảm web guest hết D1 JOIN sau logout. Native cookie thật chưa đo. |
| UI-01 | Source/contract đạt · còn đo giao diện | Toast/badge chuyển text/bg và on-gold theo tokens tại reader/library/audio/comments/home/guide/media. Core source/style tests pass. | E2E52/52 đã kết thúc; vẫn chưa đo tương phản từng trạng thái native sáng/tối, browser pass không thay số đo này. |
| UI-02 | Source/core và native liên quan đạt · còn tablet | Đã sửa album thường không còn modal/Tab trap che mini-player; fullscreen giữ modal. Audio31/31/core5278; iOS69 Audio1/0/0 cóAX/PNG đồng thời album/mini/nav; Android3flow native đạt, đo albumBottom617,48≤miniTop618,15. | Chưa bao phủ tablet/keyboard mọiviewport hoặc mọi bottom overlay. Không suy mọi layout từ một screenshot. |
| UI-03 | Source/contract đạt · còn đo giao diện | Library sticky toolbar/section-nav dùng site-header-height/app-safe-top. | Source fix; chưa đo notch/Dynamic Island thật. |
| UI-04 | Đã sửa bổ sung · focused/core/sync đạt | Các safe-area owner giữ nguyên. Guide Nhịp sinh học/Giải mộng ở native landscape từng top20/24<safe32; sửa inset/max-height, realCSS Chrome/WebKit17tests đạt, top52. ReaderToolsPanel clamp theo safe top/nav/player,14focused đạt; đã vào core5244/dualsync. | Chưa visual QA toàn bộ viewport native hoặc iPhone thật. |
| UI-05 | Đã sửa · unit/component/contract đạt | scroll-lock iOS fixed-body lưu vị trí, owner cuối restore style/scroll; source và component core pass. | jsdom có log window.scrollTo chưa implement; chưa rubber-band/keyboard native thật. |
| UI-06 | Đã sửa · browser/Android glyph đạt | Chrome/nhãn/nút giữ font-app; ba phần đọc dùng Bookerly.48fixture Chrome/WebKit đạt. Android thật đã đo Giải mộng, Quán Âm; nay Mộc Luân quẻ158 qua6pha UI,12node glyph Bookerly Regular/Bold/Italic, không Save/RNGmock. | Đã đóng N/A Mộc Luân trên Android trong packageQA riêng, không tác động lịch sử người dùng. Không gọi một kết quả ngẫu nhiên là phủ189quẻ; iOS còn kiểm riêng, không suy nativeiOS từ browser. |
| UI-07 | Đã sửa chữ form · focused/core/sync đạt | Native/coarse input≥16px. Theo ảnh user, select loại/ngày/tháng bị globalweight700 trong khi ô nhập400; override chỉ form ngày lễ về400, giữ16px và nhãn/segmented phân cấp cũ. ActualCSS40variants+Picker chọn3giá trị, toànfile48/48 đạt; đã vào core5244/dualsync. | Giữ globalfont/token giảm10%. Native keyboard landscape thực chưa chạy. |
| UI-08 | Source/contract/R-08 browser đạt · native một phần | Media/PDF/orphan/account badges/buttons dùng semantic tokens/dark rules. R-08 bỏ lớp3D trùng ở wrapper Cài đặt/Giới thiệu;16browserGREEN Chromium/WebKit375/1440 sáng/tối. Extended85 có ảnh Settings iOS sáng/tối bo góc; Android AB Cài đặt/Giới thiệu sáng/tối strict4/4/min44PASS. | Author iOS chưa xác minh; chưa screenshot mọi error/disabled state native. Giữ Android AA strictFAIL43,03/42px là lịch sử trước hai sửa touch; không cộng browser/Android thành native iOSPASS. |
| UI-09 | Source/contract đạt · còn đo giao diện | Reader toc/PracticePreview/PracticeSession/privacy thêm dvh sau vh và safe-bottom. | Source fix; chưa virtual keyboard/orientation/native viewport thực. |
| UI-10 | Đã sửa bổ sung · strict Android AB đạt | Reader/PDF/phapbao/audio/draft/PWA/account/media/continue dùng target44; reader-phase5 RED→GREEN42/42 và browser hit-grid cũ giữ nguyên. Sau phát hiện AA3control<44px, đã sửa min-height token44 tại PracticeReminderCard/`.cn-author-btn`, dual sync AB1795832388551/bootstrapu25gxg. [Strict Android AB](../../.artifacts/native-audit-20261127/android-cards-aa/run-1795833107104/summary.json) **4/4phase,12disclosure,min44PASS**,4native+4WebViewPNG/0JSerror; core AB5312/3skip đã đạt. | AA43,03px/hai nút42px vẫn giữ làm failure lịch sử. Bằng chứng AB chỉ phủ các control/route/theme đã đo trên Pixel_7, chưa mọi target native hoặc iPhone thật. |
| UI-11 | Đã sửa · unit/component/contract đạt | Swipe bỏ edge24/pan-y; FAB clamp safe-top/player; rosary helper pointerId/cancel/dx; 30 gesture regression pass. | **Rosary helper chưa có production caller**, nên không gọi bug đó đã tái hiện trên màn hiện tại. Multi-touch/Back/FAB native chưa QA cuối. |
| UI-12 | Source/contract đạt · còn đo giao diện | Native efficient CSS tắt select/settings blur và touch affordance không chỉ hover. | Chưa profiling GPU/jank; không có số cải thiện FPS thực. |
| UI-13 | Đã sửa · người dùng xác nhận avatar OK | HomeGreetingHeader attempt/key chặn stale onerror;7header regression, mapping/session và12E2E đạt. Sau ảnh báo thiếu, người dùng đã xác nhận “avartar ok rồi”; dừng điều tra, không thêm persistent cache/request. | Xác nhận trên phiên người dùng vừa thử, không suy mọi thiết bị/mạng. Bản App Store cũ chưa tự nhận source mới. |
| UI-14 | Đã sửa · browser/Android/iOS liên quan đạt | Chữ/SVG tăng riêng, giữ token global/công thức. Tap-release dưới5px, hủy pan/cancel:14red→19/19component; Android7pha thật đạt. iOS70 actual1/0lỗi/0bỏqua309,580giây: nhập/lưu ngày sinh, Next/Previous/Today, chart/guide dọc-ngang, mộtBack/reopen giữ15/08/1992. [Report](../../.artifacts/native-audit-20261127/ios-followup70/biorhythm/triage-report.json). | Chart ngang hiện đủ716×200pt tại79,77; close guide44×44. QA cuộn theo frame giữ6lượt/oracle, không đổi app để che lỗi test69. Chưa iPhone thật hoặc ma trận mọi thiết bị. |
| UI-15 | Đã sửa · browser/Android/iOS liên quan đạt | A−/A+ đúng bản duyệt100–160% bước10. Android13.5→21.6px/bounds/44px/mộtBack đạt. iOS70actual1/0lỗi/0bỏqua423,660giây: query/nội dung chó-rắn-người mất/Phẩm6–7,100→160→100%, rotation và Back giữ query. [Report](../../.artifacts/native-audit-20261127/ios-followup70/dream/triage-report.json).  Hai dấu X ngày28/11 được tái hiện ở tab webV2 còn cache; reloadV3 chỉ còn một X và xóa được. CSS đã nằm trong APK1f và cả hai bundle native. Chromium/WebKit×375/1440×sáng/tối:8/8 kiểm tra lọc/xóa/khôi phục kết quả đạt,8crop đã xem chỉ một X. | Geometry iOS348×85→348×209→348×86pt, delta khôi phục1pt trong tolerance2; landscapeA−45×45/A+44×45. Đã kiểm keyboard softwarefixture, không forcefocus/retype/waive. Chưa iPhone thật hoặc glyphfont-family trên iOS. |
| UI-16 | Đã sửa · core/sync/XCTest Home đạt | Native Home run46009471846/source15babfcb **SUCCESS**1/0fail/0skip: keyboard, âm/dương, hủy/lưu/xóa/relaunch; đã sửa dialog80px và malformed conflict giữ raw/recovery/receipts. Đợt10luồng sửa viewport≤320px: toànform cuộn để ô không bị header/footer che, khổ thường giữ footer;48component và StatusRetry1/1 đạt, đã vào core5244/dualsync. HomeCRUD tiếp tục PASS ở lượt57/58 và Personal67 đạt4/4; Audit71 Home cũng đạt297,250giây; Audit74 Personal4/4đạt, Home338,122giây vàCRUD531,357giây xác nhậnđủfinaldelete/relaunch, PNG/AX cuối0ngày lễ. [Báo cáo74](../../.artifacts/native-audit-20261127/ios-audit74-final/personal/scoped/visual-triage-report.json); E2E35/35 (.cache/native-audit-e2e-ten-streams-final.log). AA85 giữ Home/Lunar/notification đạt nhưng Personal CRUD first-tap FAIL tại Swift415; [count85](../../.artifacts/native-audit-20261127/ios-audit-aa-final/personal/native-ui-summary.json), không thay failure bằng pass cũ. CRUD90 mới terminal0/1/0 tại Save ACK lần hai (221,302s): footer đầu đã tới Personal, chưa relaunch; có down/up không click, cap192 hết trước ACK nên chưa xác định recognizer. [Triage90](../../.artifacts/native-audit-20261127/ios-crud-gesture-ac-final/scoped/triage-report.json). AG92 quiet mới **0/1/0**,129,326s,Swift541 thiếu field trước lưu: Settings đúng panel trống, tap Add frame29/709/344/48 chưa mở form. [Count92](../../.artifacts/native-audit-20261127/ios-crud-quiet-ag-final/raw/native-ui-summary.json). Khác bước ACK của AC90, chưa chứng minh logger gây lỗi. AF91 CRUD actual0/1/0 do vượt600s: log qua3ACK/2Add-clickchains/4relaunch, finalabsence/evidence602,49s; không đổi strictFAIL thành passed605,967s hoặc suy apphang. [Triage91](../../.artifacts/native-audit-20261127/ios-crud-af91-final/triage-report.json). AH94 fresh singleCRUD1/0/0,569,234s<600,có4relaunch/2finalabsence vàfinalPNG-AX rỗng0: [triage94](../../.artifacts/native-audit-20261127/ios-crud-ah-final/triage-report.json). Không thay failure cũ bằng pass hoặc gọi đủ21ca/rootcause đã sửa. | Fixture shrinkviewport không phải bàn phím iPhone thật; personal58 từng fail ở ca khác,67 đã qua cả4ca. Chưa phát hành bản sửa AppStore1.0.3. |
| UI-17 | Đã sửa · Android/iOS đạt | ReflectionGuide nhân local factor trực tiếp vào font tokens, giữ key/limits85–135%. WebKit CSS đỏ→xanh; component/unit/core và E2E Chrome/WK reload135% đạt. Android thực110%13.365px→120%14.58px, global/control giữ nguyên. **XCTest iOS26.2 đạt** (211,784giây); Audit71 tiếp tục đạt241,579giây, AX vùng chữ85% cao53pt→135%114pt và khôi phục125%106pt sau đóng/mở hướng dẫn. Không suy thành persistence qua cold-process. | Bằng chứng native riêng case này đạt dù toàn run18fail ở ca khác; chưa iPhone thật. |
| PAR-01 | Đã sửa · unit/component/contract đạt | Resolver không để package VI chiếm EN có sẵn; tests offline-content-packages/resolver pass. | Chưa trải nghiệm đổi locale offline native với package cũ mới thật. |
| PAR-02 | Đã sửa · core và server R2 đạt | Hai nội dung EN Lương Hoàng Sám/Từ Bi Thuỷ Sám Pháp đã upload R2 trong phạm vi được duyệt: đúng 10 objects + manifest-last/11 PUT, origin hashes và 33 URL/CORS proofs web/iOS/Android đạt; **manifest99 là mốc lịch sử**. Hiện hai manifest nguồn/web có **100 mục**, manifest Android/iOS có **96 mục sau 4 mục bị loại có chủ ý theo policy**. Loader/caller stale/abort/core đạt; [đối chiếu gói EN hiện tại](../../.cache/latest-web-english-pack-comparison.json) không đổi. | Hai nghi thức ngắn đóng sẵn, các mục EN khác tải theo owner; 96 mục manifest không có nghĩa 96 bài đã bundle đầy đủ. Fallback có thể thêm static-media HTTP khi map miss; 0 D1/SQL mới. Giữ 5 bare aliases cho app cũ; không suy availability flag thành đủ EN mọi bài hoặc coi 4 mục loại theo policy là mất dữ liệu. |
| PAR-03 | Đã sửa · unit/component/contract đạt | iOS content policy lọc string ID/albumId, build filter thêm views/plays, bỏ title hardcode; ios-content-policy tests pass. | Chưa tự suy native JS bundle không còn mọi chuỗi cấm chỉ từ unit; root kiểm tra artifact cuối/platform manifests. |
| PAR-04 | Đã sửa · unit/component/contract đạt | Personal lunar yearly bỏ leap month, day30→29 tháng thiếu đồng bộ TS/Java; personal-event-calendar và JVM recurrence pass. | Chưa reminder thật TS→bridge→UN/AlarmManager qua năm nhuận; giữ monthly contract. |
| PAR-05 | Đã sửa · browser đạt | Widget-open ép catalog, bỏ history tuTapUpgradeTab cũ; source/route tests pass.<br>WebKit E2E `practice-widget-reopen.spec.ts:6,24` đã đạt các tab/section và rosary (verified-web.log:319–327); không suy Chromium nếu log không có. | Browser WebKit đạt; launcher widget cold/warm native chưa có bằng chứng riêng. |
| PAR-06 | Đã sửa · unit/component/contract đạt | Lunar monthLength/EN day30 đúng nhánh; ThanhTinh/Bell/Home dùng locale và VN-day helper; lunar/thanh-tinh tests pass. | Chưa thiết bị timezone khác UTC+7 và rollover native thực; không đổi thuật toán lịch gốc. |
| PAR-07 | Đã sửa · giữ nhánh tương thích | Bảy EN files thêm schema/order, Facebook EN sync chapter14532 và bỏ 4 video lệch, manifest99 được rebuild; data/integrity tests pass. | 5bare aliases byte-identical là contract reader/resolver/manifest/scripts cần giữ; không xóa để làm báo cáo sạch. |
| PAR-08 | Core/sync/APK/Android cache đạt · iOS còn chờ | Core5332/3skip/check0/0/buildPASS/focused62; [sync61564](../../.cache/native-cache-upgrade-mobile-sync.json) CLOSED0 Android/iOS1.103mỗi bên/bootstrap1ohium1/BV1795838600289. [APK96941](../../.cache/native-cache-upgrade-apk-proof.json): main3f798691…161.290.216bytes DEBUG35,QA7d332399…160.397.930bytes;1.106assetsCRC/size/path/fileA2 khớp source/native/haiAPK. [Android online503 9/9](../../.artifacts/native-audit-20261127/android-upgrade-public-cache/run-1795839382159/summary.json) PASS,0pageerror/0externalcontinued; [cleanup](../../.cache/native-cache-upgrade-android-cleanup.json) giữ4package/radios/rotation/Mainforeground. Sách đầu/cuối3/3 cũ và các gói1151ac…/f9ded… giữ baseline. | Chưa kiểm đọc40chương/UI sách iOS hoặc mọi cache trên iOS. AF91 2/2/0/AG92 0/1/0 giữ; AHShare93 canceled trướcUI, AH94 CRUD1/0/0, AJ96/AK97 Share0/1/0 trước strictaction; AK97 IOS08actualTRUE riêng, app-systemcause chưa rõ, AppleSharegate chưa đạt/khôngCIrunning sau terminal. SourceWIP mới nhất phải được dùng khi chốt iOS, không lấy QAhead cũ. APKdebug35 khác AABStore36; không đổi artifactStore/Console hoặc tự tạo release chỉ vì cache, chưagate18PASS/READY iOS. |
| PAR-09 | Đã sửa · unit/component/contract đạt | Android shortcuts localized/refresh; calendar Can Chi EN; 3 iOS widget metadata localize; leap label; LOCALE_CHANGED; dead resolver functions đã bỏ. | Source/unit, chưa đổi locale launcher/widget thật. Không xóa file/alias contract khác chỉ để dọn. |

Ngân sách: UI/lifecycle không thêm HTTP API/D1/SQL/rows. Static media, fallback, mutation/outbox có chi phí riêng; không gọi tất cả HTTP bằng0. API-07 bỏ COUNT runtime và thêm trigger/index writes đã đo local ở mục8; chưa đo tải production. API-05/D1-03 giữ nhánh tương thích. Schema0049 và overlay counter/jobs đã triển khai production theo phạm vi được duyệt ở mục8; không bao gồm mọi API-sourcefix trong mobile.
<!-- codex-verification:end -->

## 8. API-07: counter đã kiểm thử và triển khai theo phạm vi duyệt

Người dùng đã duyệt local, sau đó duyệt rõ phạm vi dùng chung gồm D1export có thể tạm chặn truy vấn, hai Worker, chỉ0049 và10sách+manifest R2. **Đã triển khai xong**: jobs `d0fa65c2-fcfd-4fe0-a7e3-bd4063edfd7a`, web `b70a4bcc-9885-48f3-aeaf-4bf3e0525bcd`, migration0049/schema/counterrow đúng;0048 không áp. Giữ nguyên web assets/guards/bindings đang live và không sửa filesystem main. Publicstats DTO/CORS2nativeorigins/privatecache/VaryOrigin cùng health sealed đã verify. Bằng chứng `.cache/native-audit-approved-counter-resume.log` và `.artifacts/app-public-stats-server-overlay-20261127/release.applied.json`.

- Đã soạn và kiểm thử local trước rollout; source/contract giữ nguyên. Remote chỉ thực hiện sau lượt duyệt cụ thể nói trên, không ghi thư mục main.
- Schema đã áp: bảng `app_public_stats` một dòng; index `(visitor_id_hash, visit_date)`; năm trigger cho user insert/delete, daily-presence insert/delete và đổi visitor hash. Seed nguyên tử bằng đúng contract hiện tại.
- Giữ `total = 1230 + max(user_count, distinct_visitor_count)`, gồm suspended users và distinct hashes trong các dòng chưa bị retention xóa. Không đổi DTO, không xóa presence khi xóa account và không tạo bộ đếm chỉ tăng.
- Ngân sách **đã đo local** (fixture2users/4daily rows): miss2SQL/6rows→1SQL/1row;20miss đồng thời1SQL tổng; hit0SQL. Seed8SQL/18read/13write. Rows written: user insert2→3/delete1→2; first visitor3→5, next day3→4, heartbeat2→2. Trigger thêm SQL/index/summary nội bộ, không thêm HTTP hoặc D1 roundtrip. Không suy số đo local thành production.
- Kiểm thử bắt buộc: backfill, duplicate visitor nhiều ngày, IGNORE/UPSERT, xóa ngày cuối, đổi hash, suspended user, account deletion, retention/metric purged, rollback và contract app cũ. Không tự bật recursive triggers hoặc backfill production.
- Local rehearsal đạt:31unit,11counter/budget workerd,3account-delete,1retention501rows,3migration (có1CLI-sqlite skip sẵn). Retention đổi DELETE RETURNING1 để metric chỉ đếm dòng gốc, không cộng trigger vào meta.changes. Đã đọc các writer liên quan của main, không sửa main; INSERT/IGNORE/UPSERT/directDELETE tương thích, chưa bảo đảm manual REPLACE ngoài contract.
- Lịch sử phương án trước rollout: xác minh backup/pending migrations → deploy jobs metricfix (tương thích schema cũ) → chỉ migration0049 nguyên tử → deploy web counter reader. Đã thực hiện theo phạm vi duyệt, không chạy script áp tất cả migration pending. Endpoint stats baseline trước triển khai trả404; bản live hiện tại đã có endpoint và được verify DTO/CORS/privatecache. Rollback về Worker baseline đã ghim sẽ trả404 như trước, giữ additive schema và jobs metricfix; không restore database/xóa dữ liệu tùy tiện.
- Thành phần production dùng chung đã nêu và được duyệt trước thao tác: Worker/web assets `quangtu-web` trên `quangtu.vn`, Worker `quangtu-jobs`, D1 `quangtu-db`. Quyền này không mở rộng sang mọi backendfix hoặc sửa trực tiếp thư mục main.
- Overlay được chuẩn bị từ Worker baseline5d5b71e2/169cf6eb và đã apply, giữ toàn bộ guards/rate-limit bindings/web assets; không deploy nguyên mobile lên web. Raw candidate QA9/9, operator mock15/15, source-map anchors12/12 đạt; artifact `.artifacts/app-public-stats-server-overlay-20261127/`, trạng thái cuối ở `release.applied.json`. Chỉ0049, để0048pending. Không chạy lại apply/export/PUT đã thành công.
- Đã sửa CORS cache cho endpoint mới: `Cache-Control: private, max-age=1800` + `Vary: Origin`. Cache Worker theoDB vẫn30phút/singleflight, client12giờ; không dùng shared HTTP cache vốn có thể trả response web thiếu ACAO cho native. RED thực trên adapter/workerd, GREEN9unit+12worker.
- Bản sao lưu D1 đã export và verify sau duyệt: `.artifacts/backups/2026-11-27T16-21-09-256Z-ZTnZMu/metadata.json`. Chỉ export một lần; sau đó dùng lại backup đã verify. Lượt đầu dừng trước deploy vì Cloudflare chuẩn hóa source-map JSON; verifier sửa để so đúng version/JS byte và toàn bộ map fields, chỉ cho phép thiếu ignoreList rỗng,21mock+GETthực đạt. Không đổi payload; receipt giữ sự liên tục với duyệt gốc, không bypass guard. Resume không upload jobs/export lại.
- Tiếng Anh: người dùng đã duyệt phạm vi dùng chung; R2 đã hoàn tất đúng10objectdelta+manifest-last,11PUT/33publicproofs/0fail, origin hash và unversionedURL/CORS3origins đạt. Manifest live99, hai sách trước404 nay200 đúnghash. Bằng chứng `release.r2-applied.json` và `english-release/r2-write-journal.json`;0D1/SQL/rows, giữ5barealiases tương thích. Không dùng script fallback toàn99tệp.

## 10. Sửa lại nội dung Giải mộng theo phản hồi mới

**Yêu cầu tiếp ngày28/11:** người dùng chưa chấp nhận chất lượng bảnV2 bên dưới và yêu cầu tra từng loại mộng trên Internet, viết rõ điềm theo từng cảnh, lời khuyên kết hợp ứng xử thực tế và tu tập Phật giáo. Đã giao **20luồng tổng cộng**:5tác giả×24bài,10helper nghiên cứu,1biên tập chất lượng,1kiểm hợp đồng/ngân sách,1Android và1iOS; root điều phối/merge/build duy nhất. Nghiên cứu xong không được tính thành bài đã viết xong. V3 đã merge đủ120bài/328tình huống/656đoạn, SHA`7a401e88e89d8960838a43888e289c23cf879c2358f15c7b805db2fb050878c3`. Quality và source-contract đạt0lỗi/0mục thiếu; core5248/dualsync/APK2df và Android thực đã đạt như mốc mục7. iOS còn gate cuối; chưa phát hành Store. Không tự thêm điềm khi nguồn trống, không dùng lời kể quy trình biên tập trong UI; giữ tất cả IDs/aliases/4phần/Bookerly/A±/offline, tăng0HTTPAPI/D1/SQL/rows runtime.

Đã mở riêng [bài mẫu chóV3](http://127.0.0.1:4175/previews/dream-cho-deep.html) trong trình duyệt tích hợp để người dùng đọc ngay; đây là bản nháp ngoài ứng dụng. Nguồn và fragments ở `.artifacts/dream-deep-research-20261128/`, root đã kiểm đủ120bài thực sự viết lại và provenance trước khi merge. Searchrankingfix ưu tiên từ khóa/tình huống khớp chính xác thay vì token rời có12/12focused đạt và đã vào APK2df/bản web4173; Android thực query “cho can” trả bài chó đầu tiên.

V3 đã lên [bản thử ứng dụng](http://127.0.0.1:4173/tu-tap/giai-mong?review=20261128), tab10; query “cho can” đưa bài chó lên đầu, nội dung mới và Phẩm6/7 đã thấy trên UI thật. [Audit nguồnV3](../audits/2026-11-28-dream-source-audit.json):308URL chuẩn hóa,18record kinh local; toàn bộ ID/alias giữ, không đưa link/số đề vào UI. Đã sửa thêm hai dấu X trùng trong search bằng CSS riêng màn, giữ nút44px. UnitDream12/12 và componentDream12/12 đạt. Gate đầuV3 dừng ở13-test deployment privacyguard vì mã log mới; đã tách logger typed, giữ nguyên assertion và13/13 đạt. Fullgate `.cache/native-audit-core-dream-v3-trace-isolated-final.log` đã EXIT0:5248đạt/3skipcó sẵn/check0lỗi0cảnh báo. Đã dualsync1103assets/bootstrapcfmshc, tạo APK2df2eded mới; Android24safe và UI V3 thực đều đạt như mốc mục7. APK6bf là baselineV2 cũ.

[iOS trace61](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46046658155) source`de48c468` chứa V3, CSS và log chẩn đoán đã sửa compile; chỉ2test quote/navigation, không thay audit18. Lượt59/60 đã dừng ở compile của mã QA mới,0UItest chạy; hai lỗi optionalchaining/typechecker đã sửa trong source, chưa lấy chúng làm bằng chứng runtime.

**MốcV2 để đối chiếu, đã bị yêu cầu làm lại về chất lượng:**

Người dùng thấy120bài đang diễn giải chung chung và yêu cầu nêu rõ “mơ thấy rắn điềm gì, mơ chó cắn điềm gì”, bám sát giaimagiacmo.vn. Đã giao5owner, mỗi owner24bài/2nhóm, chỉ viết fragment riêng; root merge duy nhất sau review. Mỗi bài phải đọc nguồn bài cụ thể (không lấy trang danh mục làm chứng cứ), ghi điềm dân gian rõ ở tổng quan và câu đầu từng tình huống, phân biệt chi tiết làm đổi ý nghĩa rồi mới nêu ứng xử. Không hứa dự đoán chắc chắn, không tự bịa điềm mà nguồn không có; giữ mục Kinh Địa Tạng Phẩm6/7 riêng cho người mất và toàn bộ IDs/aliases/Bookerly/A±/offline contract. Không thêm API/D1/request runtime. Nguồn/coverage/budget bản quyền lưu nội bộ; không sao chép bài hoặc đưa link/số đề vào UI.

Đã merge đủ120bài/322tình huống/644đoạn tình huống, giữ10nhóm12bài và toàn bộ IDs/titles/aliases cũ. Đã đọc126URL bài cụ thể trên giaimagiacmo.vn cùng4nguồn y tế, tổng130URL; ngân sách gộp URL dùng chung không quá200từ. Hai lượt rà độc lập sửa phạm vi rắn cắn tay chảy máu, overview chưa rõ điềm và hai nhánh răng rụng; không tự thêm điềm cho những bài chỉ giải tâm lý/sinh lý. [Báo cáo nguồn từng bài](../audits/2026-11-27-dream-source-audit.json). Focused22/22đạt, có test hồi quy rắn cắn tay chảy máu và chó cắn tay; Kinh Địa Tạng giữ riêng.

Bản web mới đã mở tab Giải mộng `http://127.0.0.1:4173/tu-tap/giai-mong?review=20261127`, đã kiểm tra UI thật rắn/chó/người mất. Snapshot chỉ cập nhật64filecode, giữ media/state và chunk cũ cho tab đang mở. Sync hai nền tảng1103assets/0SHAerror, bootstrapvwq4u0; APK mới160019896bytes/SHA6bf83eedd6f5e8161303e11eb44c8e88875d1fc0b28d9934567b108f74e93f61, zipindex đúng bản sync. Android đang test tiếp; chưa gọi toàn gate/native đạt.

Core5242/APK88f là baseline trước đợt nội dung mới. Core mới đã qua check/build và22focused; lượt đầy đủ dừng ở một hit-test PDF đo trước paint (CSS sản phẩm không đổi). Đã thêm ranh giới2frame trước đo, giữ44px/5điểm/timeout, focused43/43đạt; root đang chạy lại toàn gate `.cache/native-audit-core-content-paint-final.log`. Lượt iOS58diagnostic8 đang chạy trên commit e96f0902, riêng2nhóm đỏ của57; không thay thế điều kiện cuối audit18. Chưa phát hành Store.

### Chép kinh — giữ UI, bổ sung Kinh mẫu và yêu cầu Dược Sư riêng

**Lỗi và phần còn thiếu — cập nhật28/11 lúc16:25 theo yêu cầu người dùng; CHƯA BÀN GIAO ĐÓNG GÓI:**

| Điểm còn theo dõi | Trạng thái đã xác minh | Việc cần làm tiếp |
|---|---|---|
| iOS — kiểm tra Chép kinh4bộ trên UI mới, AO103/run46128820713 | Bước XCTest báo FAIL, kết thúc09:21:59Z; đang đọc artifact để lấy số ca và assertion cụ thể. **Chưa kết luận là lỗi nội dung hay lỗi mã ứng dụng.** | Đọc officialsummary/AX/ảnh, ghi rõ nguyên nhân; sửa đúng owner nếu là bug, chạy lại phần bị ảnh hưởng. Chưa được coi4/4đạt. |
| iOS — giữ dòng trống bằng bàn phím và lưu native, AO102/run46128815637 | Lượt Simulator đang chạy tại kiểm tra gần nhất; chưa có kết quả host xác minh hai slot/checksum/raw14ký tự/4newline. | Đợi actual1/0/0 và bằng chứng persistence; nếu lỗi phải tái hiện và xử lý. |
| iOS — audit18 cùng bản mã, AO104/run46129492909 | Đã khởi động trên cùng commit `5644ae664089435ee7c7e8d72a6134517e4f6e9a`; có6nhóm, một số còn queued. **Chưa có18/0/0.** | Hoàn tất lượt mới theo gate tại mục nghiệm thu; không ghép AA85 16/2 với các lượt focused để báo đạt. |
| Android — Chép kinh bản cuối | **Đã đạt9phạm vi kiểm tra qua các lượt:**4bộ kinh/mục lục và nháp,3ca định dạng NFC/NFD/font/ngoặc,1ca chữ hoa giữ raw thường,1ca bốn lần Return thật giữ dòng trống. Đây là kết quả emulator, không phải mọi IME/thiết bị thật. | Tổng hợp receipts và hoàn nguyên môi trường QA trước bàn giao. Giữ nguyên các lượt FAIL trước đó cùng nguyên nhân kịch bản/môi trường, không đổi chúng thành PASS. |
| Gboard của máy ảo không hiện bàn phím chữ | Đã xác định chế độ toolbar bàn phím vật lý; mở “Show on-screen keyboard” bằng UI hệ thống, viewport814→526 và cờ keyboard-open thật. Các ca format sau đó đạt. **Không sửa mã app để ép trạng thái bàn phím.** | Hoàn nguyên `secure/show_ime_with_hard_keyboard` về0 và dọn riêng sandbox QA/forward của phiên. |
| Dược Sư — server nhận registry mới | **Đã triển khai đúng phạm vi người dùng duyệt**, phiên bản `4f75ee35-1abd-46dd-b356-02d0a689dfc0` active100% lúc09:11:54Z. Module/map/45bindings/assets/Store policy hậu kiểm đạt,0D1/DDL/jobs/R2. | Không còn chặn vì thiếu registry. Chưa thực hiện lưu bằng tài khoản thật trên production; không dùng kiểm tra local để gọi luồng tài khoản thật đã đạt. |
| Giới hạn kiểm chứng | Chưa thử bàn phím Telex/VNI thực trên mọi Gboard/Samsung, iPhone vật lý hay bản AppStore mới; iOS hiện dùng Simulator thật trên GitHub Actions. | Ghi riêng là giới hạn, không tự gọi là bug. Người dùng đã chọn dùng công cụ hiện có. |

**Bằng chứng Android bản cuối** (BV1795856517121, cùng source `e8637f96…`/serializer `ea3c54e0…`): reference4/4 tại `.artifacts/native-audit-20261127/android-copying-toolbar-final/run-1795856904393/summary.json` (lượt tổng dừng ở bước keyboard trước format); format3/3 tại `run-1795857404236/summary.json`; chữ hoa tại `run-1795857679299/summary.json`; bốn Return và lưu native tại `run-1795857821396/summary.json`. Chữ hoa dùng một commit plain text thật để chuẩn bị prefix, rồi chọn3ký tự/thay chữ thường/kiểm raw và hiển thị thật; không dùng burst để đo hiệu năng gõ. Ca setup paragraphs chỉ chờ snapshot hợp lệ trong poll hiện có; checksum/highest sequence/28strings và timeout giữ nguyên. Các bằng chứng này không thay thế các lượt iOS còn chờ.

**Điều kiện còn chặn đóng gói:** xác định và xử lý kết quả iOS103, chốt iOS102, và đạt audit18 mới cùng source. ShareAM100 và CRUD AH94 đã đạt riêng; không tiếp tục gắn nhãn lỗi cũ cho hai phần đó, cũng không cộng chúng vào audit18 mới. Chưa gửi READY cho phiên đóng gói/cửa hàng.

**Checkpoint mới nhất 28/11,16:02 — web đã đạt, đang đồng bộ và kiểm tra native cuối, chưa bàn giao đóng gói:**

| Mục người dùng báo | Mã đã sửa | Kiểm tra hiện có / còn chờ |
|---|---|---|
| Mất dòng trống khi bàn phím tạo DIV/P | Serializer `ea3c54e0…`, giữ dòng trống và offsets | RED6→GREEN7; editor61/61, Core5395 và các ca browser dòng trống đạt trên bản cuối. Còn kiểm tra Return thật và lưu native. |
| Tiêu đề “TỊNH tam” không theo chữ hoa của kinh mẫu | Kiểu chữ theo toàn đoạn nguồn, chỉ đổi hiển thị; raw/NFD/IME giữ nguyên. Token cuối còn dở giữ đúng đoạn | Browser RED2 ghostON/OFF→GREEN2; unit41/41, editor61/61 và Core5395 đạt. Còn native cuối. |
| Thanh kinh mẫu khó đọc | Tách Phẩm/Quyển và nút Mục lục; đủ15/28/10/1mục, nguồn chỉ đọc | Browser đủ54mục và so toàn nội dung đạt; giữ raw/caret/IDB/0copyAPI. Native dialog mới còn chờ. |
| Nút A/nút quyển sách | Số20▾ rộng64px; chỉ ẩn đổi chế độ trên mobile, PC giữ; mobile mặc định cuộn liên tục. Không thêm vào Cài đặt | 5ca UI mới và hồi quy chia trang/font/reflow/reload PC đạt. Còn default native mới. |
| Dòng mô tả và khoảng trống đầu màn | Bỏ mô tả tiến độ khỏi màn viết, dữ liệu giữ nguyên; bỏ64pxheader bị tính hai lần ở màn chọn | GapRED84px→12ca375/390/sáng-tối/web/nativeCSS GREEN. Lượt2/đủ13archive/payload/nháp trắng/reload/log1 đều đạt bằng dữ liệu owner thực. |
| Nhãn tiếng Anh của Mục lục | Thêm5khóa đúng owner, giữ465khóa cũ và bộ dịch nguyên bản | FocusedEnglish5/5 và Core18553 CLOSED0:5395PASS/3skip có sẵn, check0/0/webbuildPASS. |

**UI đã chốt:** số cỡ chữ thay A; nút đổi chế độ chỉ ẩn mobile, PC giữ; mobile mặc định cuộn liên tục. Không áp dụng đề xuất chuyển nút vào Cài đặt. Prototypev1/v2 là tài liệu duyệt. Browser bản cuối có **72ca duy nhất đạt qua2lượt:69PASS ở lượt72ca +3PASS chạy lại đúng các ca lỗi**, không gọi lượt đầu72/72. Hai lỗi test tìm dòng tiến độ đã bỏ được thay bằng kiểm dữ liệu owner chỉ đọc; lỗi resize fullscreen được sửa bằng nút Thoát toàn màn hình thật. Không đổi mã sản phẩm, không hạ assertion/timeout. Log `.cache/copying-toolbar-casing-final-browser.log` và `.cache/copying-toolbar-casing-final-focused-browser.log` (3/3,57,4s).

**Native/đóng gói:** Swift cuối `cc46fd9a…` đã áp dụng:24/25body cha giữ nguyên, chỉ1body đổi bước điều khiển theo UI được yêu cầu; thêm1ca kiểm4newline/durable draft. AO chuẩn bị2ref để chạy4ca reference và1ca paragraphs song song; chưa push/dispatch tại checkpoint này. DualSYNC Android/iOS đang chạy session83412, BV1795856517121; chưa nhận là sync/build/native đạt. AN101 mã cũ2/4, Lăng/Pháp hết600s và AM100 Share không probe1/0/0 giữ làm lịch sử. Chưa gửi READY.

**Sách và server:**15:34:51 đối chiếu85/85phiên bản/revision khớp web,2GET/438.709bytes/0IDđổi. Registry Dược Sư có candidate local `a5727776…`,6lookup compiled đạt và14mock operator đạt; giữ4edition cũ/assets/45bindings/Store policy. Plan0network. Người dùng đã duyệt; **đã kích hoạt09:11:54Z** phiên bản `4f75ee35-1abd-46dd-b356-02d0a689dfc0` ở100%, receipt `registry-activation-state/complete.receipt.json`. Module/map/45bindings/assets/settings/Store policy hậu kiểm đạt; chỉ metadata nguồn thao tác do Cloudflare tự sinh đổi. Không D1/DDL/jobs/R2/0049replay. Chưa kiểm lưu tài khoản thật bằng dữ liệu QA trên production.

**Rà tự bắt định dạng bổ sung ngày28/11,14:47 — chưa chốt phát hành:** đã tái hiện6FAIL/1PASS ở đường đọc nativeDIV/P có đoạn trống: `Nam\n\nmô` bị lưu thành `Nam\nmô`, gồm NFC/NFD/non-cancelable input/caret/đầu-cuối trống. Sửa riêng [copying-rich-text.ts](../../src/lib/browser/copying-rich-text.ts) SHA `ea3c54e004f156e60220c5ba6ec7a2ffd9f6cf6ffd951a64e6267a26bb5aa84a`, không đổi UI/source/API/D1; [RED](../../.cache/copying-native-empty-paragraphs-red.log) giữ nguyên. [FocusedGREEN7/7](../../.cache/copying-native-empty-paragraphs-green.log), [toàneditor58/58](../../.cache/copying-native-empty-paragraphs-editor-regression.log) đã đạt; core61814 đang chạy, cần dualSYNC/native keyboard/persistence bổ sung. Các native receipt89laov và AN101 dưới đây thuộc serializer trước bản sửa này; không dùng chúng để xác minh nhánh mới. Fixture DOM/browser không chứng minh IME Việt thật trên máy.

**Phạm vi thực hiện hiện tại:** giữ UI app hiện có, các nút/editor/ghost; không áp dụng redesign, compact/book-picker workflow hoặc controls từ prototype. Kinh mẫu dùng controls hiện có để duyệt TOC **ĐỊA TẠNG15/PHÁP HOA28/LĂNG NGHIÊM10/DƯỢC SƯ1**, xem nguồn chỉ đọc độc lập với draft đang chép. ĐỊA TẠNG15 gồm LỜI NGUYỆN+13PHẨM+HỒI HƯỚNG;42blocks hiện hành là Phẩm1, không phải cuối toàn bộ. Bổ sung Dược Sư theo yêu cầu mới riêng không mở lại proposal24KINH đã hủy.

**App source e1c — lịch sử trước checkpoint trên:** [route](../../src/routes/tu-tap/chep-kinh/+page.svelte) SHA `e1c3034db0c5b1f707eb0ce953a74defde7c6d41e7c7b07387e3dc2d6aca92f1`, helper [copying-reference.ts](../../src/lib/domain/practice/copying-reference.ts) SHA `c66b9d766bcadf97834712fc10040c83dbc31971767d60d463ba03e2ac75fafe`. Giữ UI/nút hiện có; lịch sử70d4…→819…→d23a… gồm reference-only và desktop>700 visibility cho existing `#mobile-copy-block`. Bản e1c mới thêm guard focus trên existing pointerdown để tránh mất tap **Chữ mờ khi bàn phím mở**, không đổi layout. Reference mặc định tự theo4ranh giới ĐỊA TẠNG current+legacy opening→Phẩm1/closing bằng SOURCE word/sentence offsets, có TTS precedence; manual browse/raw draft giữ nguyên. Editor/ghost/scorer/sourceSentences, source version/immutable blocks/texts, storage/run/credits/API/schema giữ contract, không thêm controls prototype hoặc reset bản chép.

**Bằng chứng RED và giới hạn:** [native ghost tape](../../.artifacts/native-audit-20261127/android-copying-ghost-tape/run-1795847585975/summary.json) có actual touch `targetGhost→focusout→mouseupSourceP→clickwritinggrid0`, chứng minh nhánh mất tap khi keyboard mở đã quan sát. Tổng diagnostic là **PARTIAL_CONDITION_NOT_OBSERVED** vì điều kiện mouse chưa xảy ra, không gọi toàn bộ diagnostic PASS hoặc source mới nativeGREEN. [Browser RED72304](../../.cache/copying-reference-boundary-red.log) expected1/received0 cho auto-reference boundary,1actualFAIL và1error ngoài test. Source đã sửa hai nhánh; strictTouch/reference/format final đã có receipt ở dưới, không đổi diagnosticPARTIAL cũ thành PASS.

**Gate web source e1c:** [helper34/34PASS](../../.cache/copying-reference-boundary-unit.log); **Core38299 CLOSED0:5.370PASS/3skip có sẵn/check0lỗi/0cảnh báo/webCloudflarePASS**, [log](../../.cache/copying-reference-cursor-ghost-final-core.log). [Browser79625](../../.cache/copying-reference-cursor-ghost-final-browser.log) CLOSED1 có **50PASS+1FAIL ở fixture TTS trước app** vì expected spoken heading thiếu dấu`.` mà normalizer thêm. Sửa **test-only** `spokenHeading+'.'` SHA90fd…; [focused59705](../../.cache/copying-reference-tts-boundary-final-browser.log) CLOSED0 **1PASS,34,2s**. Trên cùng app e1c, tổng **51ca duy nhất PASS=50+1 qua2lượt**, không một batch51green; thêm1TTS-boundary/focus/autoindex oracles và giữ21scripture flows cũ. Các kết quả d23a/5361/6format cũ bên dưới giữ là lịch sử.

**Dữ liệu Dược Sư đã thêm:** [proof](../../.cache/copying-duoc-su-20261128/proof.json) ghi `src/lib/data/scripture-copying/duoc-su.json`, **24.709bytes**, id `duoc-su`, version `nfc-v1-7626225a5614e1f72158`, SHA `1d577b70699f1c1523229174ed06b683997d72ba98593c4d9e580526a38a8661`. Một chương/28internalblocks, **3.756 từ nguồn đúng thứ tự**, canonical payload22.840bytes; đây là source parity, chưa app/native render proof. Ba nguồn hiện hành và ĐỊA TẠNG legacy giữ nguyên bytes/version/topology. Root chỉ append metadata, browser lazy loader và server registry cho Dược Sư; **0D1 bổ sung, không migration/schema change hoặc reset bản chép cũ**. Server registry Dược Sư mới chỉ ở source, **chưa deploy shared backend, không DDL**; không dùng testlocal để nói server production đã nhận id mới.

**Core/focused d23a — lịch sử:** [focused66/66](../../.cache/copying-reference-and-duoc-su-focused.log),25helpercases ở revision trước; core88017 5.361/3skip trước CSSdesktop, [log đầu](../../.cache/copying-reference-duoc-su-core.log). [DesktopRED](../../.cache/copying-reference-desktop-block-red.log) 1actualFAIL selectorhidden/1error ngoài test giữ lịch sử. [Core6437 CLOSED0 sau d23a](../../.cache/copying-reference-duoc-su-final-core.log) 5.361/3skip/check0/0/webPASS; không gọi đây là core cuối của e1c.

**Browser94933 — lịch sử24PASS/5FAIL/21chưa chạy:** [run browser đầu](../../.cache/copying-reference-duoc-su-e2e.log) **24PASS/5FAIL/21chưa chạy**;19layoutPASS trong run này vẫn hợp lệ trên cùng app đã freeze. Bốn lỗi fixture/test đã sửa test-only:2ca autoformat syntheticIME NBSP/fullscreen-resize;1ca ĐỊA TẠNG đặt oracle readonly sau ghost sai scope (trước ghost cả15sourcehash qua);1ca DƯỢC SƯ trailing ASCII-space→NBSP, dùng `trimEnd`. PHÁP HOA entry2 nay xác định mismatch do **4alignment-directive tokens trong oracle**, không contentloss; Root sửa expected chỉ strip đúng supported markers. Không đổi kết quả run cũ thành PASS hoặc sửa nội dung app để khớp test. LĂNG NGHIÊM10mục đã PASS; browse-only đã thực thi trước ghost có exact IDB immutability/0copyAPI, không suy sang trạng thái sau ghost.

**Browser d23a — lịch sử50ca duy nhất qua3lượt:** 19layoutPASS lấy từ run94933 trên cùng app đã freeze; [autoformat72797](../../.cache/copying-auto-format-final-rerun.log) CLOSED0 **6/6PASS,1,2phút**; [reference/regression68223](../../.cache/copying-reference-and-regression-final.log) CLOSED0 **25/25PASS,1,8phút**, gồm4referencebooks/đủ54sections và21scripture flows cũ. Tổng ca không trùng **19+6+25=50PASS**; không cộng toàn bộ24PASS của94933 lần nữa. Tại checkpoint đó source sản phẩm là d23a…, các sửa oracle không đổi nội dung app. Reference browsing đủ15+28+10+1sections vẫn read-only với draft/IDB và không copyAPI; autoformat/NFC-NFD/IME/undo/ghost-font-caret-reflow giữ phạm vi đã chạy.

**Wordstream d23a/helper9beb — lịch sử54/54:** [pure canonical-word report](../../.cache/copying-reference-all-books-word-parity.json), SHA `6909b00eaed323d641ec36d54c888fead1659bd283f833f3a83e0e2f4b0041c6`, khớp **54/54=15+28+10+1** (ba bộ cũ53mục, thêm Dược Sư thành54). Dùng canonical reader source độc lập với saved-copying JSON, chỉ bỏ đúng supported presentation markers ở expected; mismatch PHÁP HOA trước đó là4alignment-directive tokens của oracle, không mất nội dung. Đây là source projection/word comparison, không một lượt browser/native độc lập và không thay proof render trên thiết bị.

**Native d23a — bằng chứng lịch sử, không green cho e1c:** [dualsync](../../.cache/copying-reference-native-sync-20261128.json) BV1795846805098 đã hoàn tất Android/iOS,1.104hash mỗi bên/bootstrap140582h. [APK parity](../../.cache/copying-reference-android-apk-parity.json): main SHA `15c0bdb8605b16605f1ca926f4705bb301a83bb763b25de9322225120fafb6a7`,161.290.310bytes; isolatedQA `a7feeb48ec33a8ab808b43238c474270a58ef5c151b2879f36a53fe5a002c782`,160.569.314bytes. Hai APK có1.107public files byte-parity/1.104manifestverified;2dotfile AAPT-ignore có chủ ý giữ contract. [Android reference4/4PASS](../../.artifacts/native-audit-20261127/android-copying-reference/run-1795847185844/summary.json) đọc native Filesystem2slot/checksum/rawimmutability, đếm54reference và so body đầu/cuối4bộ; **không render toàn54mục**, không physicalIME. Đây là source d23a cũ; final e1c có receipt riêng bên dưới. QA/forward cũ đã được cleanup theo receipt final, Pixel7FREE; không phải dữ liệu Main người dùng.

**Native final e1c đã sync/APK/Android scoped GREEN:** [dualSYNC31058](../../.cache/copying-reference-final-native-sync-20261128.json) CLOSED0, BV **1795849171200**, Android/iOS cùng1.104manifestchecks/bootstrap89laov. [FinalAPKparity](../../.cache/copying-reference-final-android-apk-parity.json): main SHA `d85f733f24889bb7ac287050676f5bb7757463c037448b1d2de92fafb998e488`,161.290.310bytes; isolatedQA SHA `7f60fd757c729efbaba713752455d5ff2d72bbccf27d2a6c37d040d1ab7ef9b5`,160.569.319bytes;1.107public bytes/1.104manifest PASS,2AAPTdotfile-exclusions giữ. [REF6430/run1795849595968](../../.artifacts/native-audit-20261127/android-copying-reference/run-1795849595968/summary.json) CLOSED0 **4/4PASS**, defaultpaged,2nativeFilesystemslots/checksum/raw-readonly;54option counts và body đầu/cuối, **không mọi54body native**. [TouchGREEN](../../.artifacts/native-audit-20261127/android-copying-ghost-touch-green/run-1795849738221/summary.json) strict1actualtouch false→true, focus/softwarekeyboard giữ/rawpreserved PASS; diagnostic REDPARTIAL cũ vẫn giữ lịch sử.

**Android format đạt3phase qua2lượt:** [FORMAT27695](../../.artifacts/native-audit-20261127/android-copying-reference/run-1795849757105/summary.json) CLOSED1:2phase đầu PASS gồm NFC/NFD/delete-undo/Bookerly20/Brignola28×1,35 và actualglyph; phase Dược Sư fail do deep snapshot race. [Readonly native-slot probe](../../.cache/copying-reference-duoc-native-post-failure-slots.json) chứng minh latestseq6 giữraw146ký tự, seq5 là EMPTY trung gian; không bằng chứng app mất dữ liệu. Harness-only chờ durableEMPTY trước insert **cùng raw**, không bỏ oracle/đổi app. [Focused33359](../../.artifacts/native-audit-20261127/android-copying-reference/run-1795850350191/summary.json) CLOSED0 **Dược1PASS**, justify/italic/fullnativeenvelope unchanged. Tổng3formatphasePASS=2+1, cùng4reference+strictTouch đã đạt phạm vi; **không gọi run27695 hoặc một fullformatbatch là GREEN**. [Cleanup](../../.cache/copying-reference-final-android-cleanup.json) chỉ gỡ ownedQA/forward9335,4UID gốc/radio/rotation giữ, Pixel7FREE, không tạoVM/wipe/đổi Mainuserdata.

**GitHub QA AL đã terminal, kết quả giữ riêng:** [atomic2ref](../../.cache/native-audit-ios-copying-share-al-push.json) d7cc20…/22paths6new/4.517entry bảo toàn/indexe37…, frozenabc86ebe…260e giữ hồ sơ nguồn. [Copying98/run46118554767](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46118554767) actual **0/4/0**, [triage SHA877704f4…](../../.artifacts/native-audit-20261127/ios-copying-al-final/triage-report.json): selector QA mixed-case/recent-row sai target, PNG có prefix đúng nhưng AXblank sau pagedghostOFF; chưa là appbug đã chứng minh. Chỉ private newclass QA sửa exactordinal UPPER nativeSwitch selectors, dùng readpathContinuous thực của21ca cũ và fastpicker actualrow oracles. WorkingSwift SHA `5ed3afbc4e706d51208ca5bc862ed0e457120f57641175d119182f79b625d745`, prefix21cũe780…/toàn25testbodies/workflow giữ; AN4case đang chuẩn bị, **chưa dispatch**, chưa appsourcefix từ AL98.

[ShareAL99/run46118570746](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46118570746) actual strict **1/0/0,304,882s**, [triage SHA3c329353…](../../.artifacts/native-audit-20261127/ios-share-al-final/triage-report.json): Cancel/reopen/Save/realTCC/+1Photos/6baselinekeys/fullquote+sourceOCR/cleanup và IOS08 actualPASS. Đây là **PASS của instrumented DEBUG AL99**, không chứng minh Releasefix/READY: UIImage+cgImage probe757986 có thể warmcache/đổi timing, nguyên nhân chưa được cô lập. WorkingBVC64d…/Release81d857…không đổi, ALpoll đã dừng vì hai run terminal.

**AM đối chứng một biến đang chạy, chưa count:** [push](../../.cache/native-audit-ios-share-unprobed-am-push.json) `ccd9f400b43175d99187794113b2a1e0b8272fed`, chỉ BVC757986→oldAK57c3 không file-probe,4.538entry AL khác giữ nguyên; frozen `bbe9935ba26d21494ecc25dbd54d157e664dcada7f5df7dc534aa74572dff83b`. [Run46120978758/#100](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46120978758), ref `codex/ios-share-unprobed-20261128-am`, [POST20007:23:21Z](../../.cache/native-audit-ios-am-share-dispatch.json), nativecompile PASS07:33:48Z/UI bắt đầu07:33:49Z, watcher owner60s; **chưa kết quả count/artifact**. Không gọi AL99 là Releasefix hoặc iOS CopyingPASS; chưa AppleREADY/handoff/Storechange, Google36KEEP. ServerDược chưa deploy sharedbackend/noDDL.

**AN Chép kinh đã dispatch thực tế:** [run46122206524](https://github.com/quangtuansitoanthu-boop/tutam-ios-test/actions/runs/46122206524), POST20007:39:25Z, head `df4467555dd644986538c0bbd79d808a68c19e0a`, frozen `d6c002f4ab481c1313c31aaefeeef6fe304cba64a3597e21d074848bf0d2ec5a`. Chỉ đổi1UITestfile, giữ4.538entry AL khác/indexe37; **đang chờ native4/0/0**, supersedes trạng thái AN chuẩn bị ở checkpoint trước, chưa chứng minh iOS PASS.

**UI baseline và lịch sử:** dùng [ảnh app thực375px](../../.cache/copying-reference-baseline/current-app-375.png) làm baseline, không áp thiết kế mới. Mọi prototype UI đã REJECTED/CANCELED, không UI approval; tab11 đóng/server4187 đã dừng. [Prototype Chromium4/4](../../.cache/copying-toc-preview/verification.json) và [baseline37/37](../../.cache/scripture-copying-missing-catalog-baseline.log) giữ lịch sử, không thay app/native gate hiện tại. Kết luận cũ “3 mẫu đầy đủ/không bị cắt” đã rút vì source tokenmatch không chứng minh app render đủ hoặc đúng edition người dùng.

**Proposal24/schema vẫn hủy:** không thêm toàn24KINH/21book, không migration28→152 hoặc schema approval/backend deploy theo proposal cũ. [Content budget](../../.cache/scripture-copying-missing-21-content-budget.json)/[split budget](../../.cache/scripture-copying-missing-21-split-budget.json) chỉ là nghiên cứu ngoài phạm vi. Dược Sư1chương là yêu cầu riêng mới, dùng schema/API/storage hiện có; không sửa lại JSON nguồn cũ hoặc mở lại dự án24.

### Checkpoint cập nhật sách/kinh từ web ngày 28/11

Đợt cập nhật sau yêu cầu09:40 dùng phạm vi hẹp `--books-and-scriptures`, chọn **85bài sách/kinh** và đối chiếu **3.100mục chapter-index**. [Report GET web](../../.cache/latest-web-books-refresh-1795834155024/report.json) **pass=true**: chỉ **ĐẠI BÁT NIẾT BÀN KINH** (`kinh-dai-bat-niet-ban`) đổi metadata/version và40chương, **không thêm ID bài**. File`static/offline-data/chapters/kinh-dai-bat-niet-ban.json` có2.225.196bytes, SHA256`a2e14e4a5132285d3a56d94102b7dc5a0e265e0a56d656d530edf0d56d9d9d9b`;40ID chương, đầu14533/QUYỂN 1, cuối14572/QUYỂN 40. Giữ trình bày nội dung, không đưa href nguồn/footer nguồn hoặc ký hiệu chuông(C) vào phần hiển thị.

Chi phí của **lần cập nhật đã chạy**:6HTTP GET =1catalog+1index+4trang chương,2.667.839bytes; **ước tính** warmSQL10 và tối đa12cold-sealSQL bổ sung. Đây không phải số lượt/dòng D1 thực đo: payload rows không cho biết rows scanned. **0serverwrites**, runtime app tăng **0HTTP/D1/SQL/rows**. Mọi article/version/chapterSHA không được chọn đều giữ; talks, albumplays, ritualrevision, Dream và cả hai ENmanifest không đổi.

Đối chiếu [gói English trên R2](../../.cache/latest-web-english-pack-comparison.json) riêng1GET/0D1/0SQL: **100entry,66.468.270bytes**, version`dcc46efa12b0a7c80de76f77d6a5181dcad551b6c1683509694b7521bf0324d9` khớp web, không có mục đổi/xóa; manifest SHA`a907c3f3675c7deee5d81e4205f447ea76791557e3feaee1249c594db835bff4` giữ nguyên. Policy English native vẫn đóng sẵn **hai nghi thức ngắn**, các mục khác tải theo owner hiện có; không gọi toàn bộ100entry đã được bundle vào app.

Kiểm tra phạm vi có [RED thật1fail/18skip do bộ lọc](../../.cache/latest-books-scoped-red.log), sau sửa [focusedGREEN19/19](../../.cache/latest-books-scoped-green.log). **Core67721 exit0:5.318đạt/3skip có sẵn**, unit3819 và6ca scoped mới, check0lỗi/0cảnh báo/Cloudflare buildPASS: [log core sách](../../.cache/latest-books-core-final.log). Không cộng18ca bị lọc trong lượt RED vào3skip baseline của core.

Tree QA AA/AB cũ có102filechương và chỉ thiếu file ĐẠI BÁT NIẾT BÀN KINH mới nói trên. Helper AD ghim parentAB`adf680288a1b42e7dde71787bb5ea2bd7ce69c32`, frozenmanifest SHA`357497a7c31d6f70b36d905d032db8f7b740d1d0c4fb44f1309247ef2b7ba7f4`, **đúng6delta**, gồm việc thêm file chương: [manifest](../../.cache/native-audit-ios-latest-books-ad-manifest.json), [validation](../../.cache/native-audit-ios-latest-books-ad-validation.json). Receipt local mới xác nhận [push AD](../../.cache/native-audit-ios-latest-books-ad-push.json) commit`40a256a4dbd17baf736046892125ef6d58a42de1`, remote khớp,4.527entry khác của parent giữ nguyên; đây là source QA, chưa phải CI/nativePASS hoặc phát hành Store.

**Gói mobile sách đã hoàn tất:** session 67720 đóng sau sync iOS rồi Android, BUILD_VERSION **1795834807491**, bootstrap `uib59v`, **1.103 tài nguyên mỗi nền tảng**: [receipt](../../.cache/latest-books-mobile-sync.json). APK chính tại checkpoint sách **161.290.216 bytes**, SHA256 `1151ac0341f8139a704475b1811f853cf3551571729a2b61e27f53deda985c2f`; QA SHA256 `6224c5103a2dce50cfb35aa7a070bfa4fc67cab23be86554737737d9e12b3990`. [Proof APK](../../.cache/latest-books-apk-proof.json) xác nhận **1.106 public assets khớp CRC/kích thước/đường dẫn**; [proof bundle](../../.cache/latest-books-native-bundle-proof.json) xác nhận file 40 chương SHA `a2e14e4a5132285d3a56d94102b7dc5a0e265e0a56d656d530edf0d56d9d9d9b`/2.225.196 bytes khớp hoàn toàn giữa source, Android, iOS, APK chính và QA. Field `androidReaderUIPendingAtBuildProof` giữ nguyên trạng thái lúc đóng gói, đã có lượt runtime sau đó; proof byte không chứng minh UI iOS. Tại11:19, [sync/APK cache mới](../../.cache/native-cache-upgrade-apk-proof.json) đã hoàn tất với main3f798691…/bootstrap1ohium1/BV1795838600289; sốbytes/SHA1151ac…trên giữ làm baseline sách trước cachefix. [Metadata web04:06:27Z](../../.cache/latest-web-books-metadata-recheck-1795838785798.json) mới chạy2GET,85/85articleversion vàlocalrevision/indexgiữ nguyên, khôngmục thêm/xóa/đổi; không phải lượt tải lại mọi body chương.

**Android đọc sách thực đạt 3/3:** [summary](../../.artifacts/native-audit-20261127/android-latest-web-book/run-1795835211464/summary.json) gồm mở qua UI bình thường, đọc chương đầu, về TOC rồi đọc chương cuối. TOC có **40 mục DOM**, 7 giao viewport/6 nằm trọn viewport; **chỉ 2 chương đầu/cuối được render**, có 2 PNG native và 2 PNG WebView, không phải kiểm đọc toàn bộ 40 chương. Root đã xem Bookerly 15px, không có Back thừa/tràn ngang. [Cleanup](../../.cache/latest-books-android-cleanup.json) giữ 4 package gốc, radio/rotation, khôi phục Main foreground. APK AB `f9ded…` vẫn là baseline trước sách; bản mới là `1151ac03…`.

**Còn chờ tại checkpoint AK97:** Apple Share gate chưa đạt, AK97 0/1/0,228,067s,firstquery14,295s trả sheetCount0/SaveNotQueried vàfinalpopover trống. Chưa nativeAction/Cancel/TCC/newphotoOCR, unknownapp-systemcause chưa có cơ sở appfix. AK97 IOS08actualTRUE riêng; AJ96 unknown/Shutdown vàactualAF91 giữ lịch sử. Không CI đang chạy sau AK terminal. AH94 CRUD1/0/0 không thay gate18 hoặc toàn21ca. Chưa kiểm đọc đủ40chương/UI sách iOS và mọi native gap theo từng dòng. Sync/APK cache/Android9/9 đã đạt phạm vi tương ứng; Store36 là AAB riêng giữ nguyên, user không coi cache là blocker. Chép kinh cần rà đủ3bộ hiện có/current+legacy/42đoạn và UIchapterboundaries; chưa kết luận đầy đủ. Proposal24KINH/schema là hiểu sai đã hủy, không migration/newbookdata/backend. Đóng iOS bằng source WIP mới nhất, không head QA cũ; chưa READY iOS.


## 9. Đối chiếu 189 tướng Chiêm Sát theo yêu cầu mới

Đã kiểm tra đủ189/189ID theo CBETA T0839 Quyển Thượng và câu Việt trong Tập8–9 của bản Như Hòa đang đóng offline. Kinh liệt kê189tướng quả báo bằng số; app dùng tiêu đề “TƯỚNG CHIÊM SÁT SỐ…”, không có189tên quẻ riêng. Không phát hiện đảo số/gán nhầm mệnh đề. Báo cáo từng câu, nguồn ghim commit/hash và phương pháp: [audit189](../audits/2026-11-27-moc-luan-189-title-audit.json).

- 186câu khớp từ ngữ bản Như Hòa sau khi chuẩn hóa hoa/thường, dấu câu và whitespace; không bỏ dấu thanh hoặc từ để tạo khớp giả.
- 134 diễn lại quan hệ tinh tấn/an ổn;146 dùng “phi nhân” thay cách diễn đạt của bản Việt (nghĩa Hán phù hợp);147 thêm ý “bệnh thân kết hợp”. Cả3đúng số; đã thêm metadata quotation:false để hiển thị **DIỄN Ý CÂU KINH**, bỏ ngoặc kép, đối chiếu Hán T0839.186câu còn lại giữ nhãn nguyên văn và ghi người chuyển ngữ Như Hòa. Không sửa lời câu đáp/luận giải hiện có.
- Đã xét dị bản CBETA cho14/100/153, không tự coi khác chữ giữa dị bản hoặc giữa dịch giả là lỗi. Phạm vi chưa gồm việc thẩm định toàn bộ analysis/lectureSummary/guidance/practice; không lấy kiểm tra tên/câu đáp làm bằng chứng phần luận giải đã được khảo chứng toàn bộ.
- Sau bước đối chiếu chỉ đọc, bước sửa nhãn tạo SHA9894054899be77c39e7131572e77528a7cf00d9a10e2c0251c1d19ed26b3b320. Đã so với QAcommit10ac: bỏ đúng3metadata mới thì toàn bộ189câu và luận giải vẫn byte nội dung tương đương. TestRED→GREEN14/14đạt; resolution trong audit ghi rõ.0HTTP API/D1/SQL/rows tăng trong ứng dụng.


## Nghiên cứu bổ sung từ ảnh ngày 28/11/2026

Phần này giữ phân loại nghiên cứu ban đầu/R-04–R-07. R-01–R-03/source/focused157/UI15/Androidnative18/iOScontract12/AF91actualIOS08-R02 giữ đúng phạm vi; chưa JSIPC/UI account-delete end-to-end. Core5332/3skip/check0/0/webbuildPASS, cachefocused62/sync/APK3f798691…/Androidonline5039/9 và dữ liệu bảo toàn giữ bằng chứng; không thay gate trên sourceWIP mới phát sinh. R-08/browser16/SettingsiOS/AndroidABstrict4/4/min44 cùng failure cũ giữ. Quote/Audio AF91 đạt; AH94 singleCRUD1/0/0,569,234s/4relaunch/2finalabsence không xóa AF91 timeout hoặc giải thích AC90/AG92. AJ96 Share0/1/0,123,215s/IOS08unknown giữ lịch sử. **AK97 Share0/1/0,228,067s**: firstquery14,295s sheetCount0/SaveNotQueried, finalPNG+AX blankpopover khoảng30s sau tap, chưa nativeAction/Cancel/TCC/newphotoOCR. IOS08 AK riêng typedJSONTRUE; causeunknown chưa appfix justified, Apple Share gate chưa đạt/khôngCIrunning sau terminal. Proposal24KINH/thiếu21 không phải yêu cầu người dùng, đã hủy/rút khỏi lỗi cầnfix; không schema approval hoặc newbookdata/backend. Hiện rà đầy đủ3bộ/current+legacy/42đoạn/chapterUI, chưa dùng tokenmatch nguồn làm proofapp. Google36 KEEP theo việc user chấp nhận Cập nhật nội dung, không Storechange hoặc release chỉ vì cache. Nativephysical/multidevice/IME/OSrare gaps còn theo từng dòng; phải dùng sourceWIP mới nhất khi chốt iOS, chưa READY/gate18PASS.

| Mã | Nhận định | Kết quả nghiên cứu | Ưu tiên / bước kiểm chứng |
|---|---|---|---|
| R-01 | iOS trả tọa độ cuộn cũ vào trang mới | Đã sửa SOURCE navigation/scroll owner; component mục tiêu34đạt, giữ đóng cùng trang/nested owner/dữ liệu cũ. AA Extended6/0 đạt, có navigation/settings light-dark; core AB5312/3skip/check0/0/buildPASS và core sách5318/3skip đã chốt. | Audit85 Personal first-tap/Typing startupFAIL giữ lịch sử; Typing89 mới **1/0/0**, source AA không đổi, chưa xác định nguyên nhân màn trắng AA85. CRUD90 đã qua footer nhưng FAIL ở Save ACK, chưa relaunch; không có native18/0/0 mới. Không lấy suite tổng làm proof riêng mọi hash/query/popstate hoặc web/Android navigation. |
| R-02 | Xóa tài khoản chưa dọn ba kho công cụ | Đã triển khai SOURCE native/JS; focused157/UI15, iOS contract12 và core AB5312/3skip/check0/0/buildPASS đạt. AA Audio1/0 + [R-02 public-native fixture](../../.artifacts/native-audit-20261127/ios-audit-aa-final/audio/scoped/gate-validation.json) PASS24callback: read/write/remove đúng một callback mỗi call, idempotency/invalid-key, giữ B/guest fixture và dọn fixture; probe0network. AF91 Audio1/0/0 có [actual R02 report](../../.artifacts/native-audit-20261127/ios-audio-af-final/scoped/triage-report.json), exact24callbacks/ownedfixtures/publicSDKserialqueue PASS; vẫn là direct registered-plugin probe, không JS IPC. | Không phải JavaScript IPC hoặc UI xóa tài khoản end-to-end; anonymous thật/tài khoản thật không truy cập, chưa iOS permission-fault matrix. Giữ UID/guest/B/logout, late response/write và legacy/hash/sidecar; runtime tăng0HTTP/D1/SQL/rows. |
| R-03 | Android `.wasm` bị phục vụ sai MIME | Đã thêm `.wasm → application/wasm`, giữ binary/null và Range. [Probe native GREEN](../../.artifacts/native-audit-20261127/android-wasm-mime/green-1795827964108/summary.json): HTTP200, MIME đúng, 252.032bytes/SHA/WASM magic khớp; streaming và byte compile đạt. Đợt native18 ca đạt. | Probe đúng asset thật nhưng chưa là PDF có JPX/JBIG2/ICC end-to-end. Không lấy image-only fixture làm coverage codec hoặc suy toàn bộ app native mới đã đạt. |
| R-04 | iOS chưa hash tên file cho key dài | Đúng về helper: Swift giới hạn160 ký tự nhưng Base64 theo UTF-8, không SHA. Raw bridge64 ký tự `ệ` có thể thành filename261byte; chưa chạy filesystem để chứng minh errno/atomic fault. Luồng UI hiện URI-encode principal nên key ASCII được chấp nhận có filename tối đa221byte; ID mới Google/Facebook/Apple cho filename133/137/133byte. Không được gọi là crash đang tái hiện. | Hardening native boundary; giữ tên/key ngắn cũ, hash filename không truncate, tính tương thích/migration chỉ sau ghi thành công. ID legacy dài còn có guard160 chặn trước I/O; hash filename riêng không tự giải quyết contract đó. |
| R-05 | Swift openBrowser chưa kiểm host/user-info | Native chỉ kiểm URL và HTTPS, thiếu guard như Android. Nhưng tất cả caller hiện qua `external-links.ts:12`: WHATWG URL, chặn credentials, gửi href đã chuẩn hóa. Không thấy UI hiện gửi host-less payload.19 vector Node đã phân biệt reject/canonicalization; chưa chạy Darwin parser/native mở link. | Hardening: host khác nil/rỗng, user/password nil. Giữ wrapper/canonicalization, web fallback, openStore và callback. Không thêm TLD/IP allowlist hoặc đổi luồng hợp lệ. |
| R-06 | Share Sheet thiếu adaptive delegate gây kẹt | Đúng là share không gắn adaptive delegate, nhưng đã gắn `completionWithItemsHandler` trước present và callback đi qua cleanup. Apple quy định callback này xử lý người dùng đóng bảng chia sẻ. Adaptive handler hiện chỉ xử lý Files picker; gắn delegate đơn lẻ chưa tạo đường share cleanup. Chưa có swipe-down repro. | Không coi là lỗi sản phẩm đã xác minh. Kiểm native vuốt đóng/hủy rồi mở lại, owner/temp cleanup trên iPhone/iPad. Giữ completion handler; không thay bằng delegate hoặc timeout tự reset khi chưa có bằng chứng. |
| R-07 | Cả Android/iOS thiếu đồng bộ đọc/ghi | Chưa có bằng chứng theo call graph hiện tại. Capacitor7.6.9 dispatch native vào queue serial; read/write blocking, AtomicFile/Data.atomic. JS history serialize cả read-modify-write; profile/journal chung serialize queue và load đợi queue. Chưa thấy widget/process thứ hai ghi cùng file. | Không thêm lock/refactor chỉ từ nhận định. Test nếu cần phải đi qua real Bridge/public storage queue; direct native thread race không chứng minh luồng app. Lock từng read/write riêng cũng không xử lý RMW từ hai owner độc lập. |
| R-08 | Góc thẻ sắc/cắt lớp từ ảnh người dùng e902… | Đã sửa4selector tại `ui-refresh.css`, SHA`01f64580db28e55f0c6527b7999d7687e8c5ac296cf36b914e868a20c54eb67c`: hai wrapper Cài đặt/Giới thiệu không nhận lớp3D trùng; giữ card ngoài. Rà22target3D +6nơi render cn-card; fullscreen track-list vuông có chủ ý/dead selector giữ nguyên. [Settings GREEN8/8](../../.artifacts/native-audit-20261127/settings-card-corners-green-native-spa/summary.json) + [Author GREEN8/8](../../.artifacts/native-audit-20261127/author-card-corners-green-native-spa/summary.json), Chromium/WebKit375/1440 sáng/tối. Giữ [Settings RED](../../.artifacts/native-audit-20261127/settings-card-corners-red/summary.json), [Author clean RED](../../.artifacts/native-audit-20261127/author-card-corners-red-replay/summary.json) và [lượt đầu có3lỗi hạ tầng](../../.artifacts/native-audit-20261127/author-card-corners-red-initial-server-stop/summary.json). | AA Extended6/0 có ảnh Settings iOS sáng/tối bo góc; **Author native iOS chưa xác minh**. Giữ AA strictFAIL3control43,03/42px là lịch sử. Sau hai sửa touch, [Android AB strict4/4/min44PASS](../../.artifacts/native-audit-20261127/android-cards-aa/run-1795833107104/summary.json),12disclosure/4native+4WebViewPNG/0JSerror. Dual sync1795832388551/1103mỗi nền tảng/u25gxg, APK f9ded217… và core AB5312/3skip đã đạt; không suy sang iOS Author hoặc mọi phần phát hành. |

Theo [hướng dẫn xóa tài khoản của Apple](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion), việc xóa tài khoản bao gồm dữ liệu liên quan ngoài phần phải giữ theo quy định. R-02 có source/focused/public-native fixture và core AB; JS IPC/UI delete-account toàn luồng còn thiếu. Chưa thể suy rằng Apple chắc chắn từ chối chỉ từ việc đọc source.

Đối chiếu API: [completionWithItemsHandler](https://developer.apple.com/documentation/uikit/uiactivityviewcontroller/completionwithitemshandler-swift.typealias.md), [presentationController](https://developer.apple.com/documentation/uikit/uiviewcontroller/presentationcontroller.md), [Foundation URL tests](https://github.com/swiftlang/swift-foundation/blob/d2ab51cd92e8550e0cef7b3b55ded2bfee7c1dbc/Tests/FoundationEssentialsTests/URLTests.swift#L3787). Nghiên cứu này không thêm dependency, không đụng backend/D1 hoặc tutam-main.

---

## 11. Tổng rà soát mở rộng đợt 9 — Android, iOS, Offline, Tính năng mới & Phát hành (Cập nhật 14:55 ngày 28/11/2026)

**Phạm vi rà soát đợt 9:** Đối chiếu trực tiếp trên cây mã nguồn WIP hiện hành (sau toàn bộ 105 mục `AND-01..PAR-09` và `R-01..R-08`), quét sâu 4 mảng:
1. Toàn bộ 30 tệp Java dưới `android/app/src/main/java/vn/quangtu/tutam/**`, `AndroidManifest.xml`, `build.gradle`, `res/**` và `scripts/patch-google-auth.mjs`.
2. Toàn bộ tầng Swift/Xcode `ios/App/App/*.swift`, `CalendarWidget/*.swift`, `CalendarShared/*.swift`, `Shared/*.swift`, `Info.plist`, `vi.lproj/InfoPlist.strings`, `PrivacyInfo.xcprivacy`, `project.pbxproj`, `.github/workflows/ios-testflight.yml`, và các script vá/đóng gói iOS (`scripts/lib/native-http-patch.mjs`, `scripts/patch-ios-info-plist.mjs`, `scripts/build-mobile.mjs`).
3. Toàn bộ các module Bridge, Offline Storage, CacheStorage/IndexedDB, Xóa tài khoản cục bộ trong `src/lib/browser/*.ts`.
4. Các màn hình mới (Quán Âm Linh Xăm, Mộc Luân Chiêm Sát, Nhịp Sinh Học, Giải Mộng V3, Chép Kinh 4 bộ) và luồng tương tác di động trên `src/routes/**`, `src/lib/components/**`, `src/lib/styles/*.css`.

> **Ngân sách D1 & API cho toàn bộ đợt 9:** Tất cả 33 mục dưới đây đều là bản sửa tầng client/native/build — cam kết tăng **0 HTTP API request mới, 0 lượt gọi D1, 0 câu SQL và 0 rows đọc/ghi** (riêng `[IOS-20]` và `[AND-19]` còn giúp giảm chặn main thread / loại bỏ request mạng thừa). Không thêm thư viện ngoài, không sửa `tutam-main`, không thay đổi `appId`.

---

### 11.1 Nhóm ưu tiên High (12 mục — App Store Review / TCC Crash, Mất dữ liệu thao tác, Kẹt màn hình & Hỏng tải Offline iOS)

#### [IOS-15] Thiếu mã lý do `CA92.1` trong `PrivacyInfo.xcprivacy` cho `UserDefaults()` của `@capacitor-community/apple-sign-in` (App Store ITMS-91053)
- **Nền tảng:** iOS (App Store Review / TestFlight upload) | **Mức độ:** High
- **Vị trí:**
  - `ios/App/App/PrivacyInfo.xcprivacy:14-16`
  - `node_modules/@capacitor-community/apple-sign-in/ios/Sources/SignInWithApple/Plugin.swift:20, 55, 77`
  - `node_modules/@capacitor-community/apple-sign-in/CapacitorCommunityAppleSignIn.podspec:1-17`
- **Nguyên nhân gốc & Tác động:** `PrivacyInfo.xcprivacy` của app hiện chỉ khai báo `<string>1C8F.1</string>` cho `NSPrivacyAccessedAPICategoryUserDefaults` (mã `1C8F.1` chỉ hợp lệ cho App Group `UserDefaults(suiteName:)`). Trong khi đó `SignInWithApple/Plugin.swift` gọi `UserDefaults()` chuẩn của container ứng dụng ở bản Release và pod này không đi kèm `PrivacyInfo.xcprivacy` riêng. Khi đẩy IPA lên App Store Connect, trình quét tĩnh của Apple sẽ cảnh báo/từ chối với mã **ITMS-91053** vì thiếu mã `CA92.1`.
- **Hướng xử lý:** Bổ sung `<string>CA92.1</string>` cạnh `<string>1C8F.1</string>` trong `NSPrivacyAccessedAPITypeReasons` của `NSPrivacyAccessedAPICategoryUserDefaults` tại `ios/App/App/PrivacyInfo.xcprivacy:15` (kiểm tra đồng thời `CalendarWidget` nếu cần).

#### [IOS-16] Thiếu `NSCameraUsageDescription` trong `Info.plist` (crash `SIGABRT` khi chọn "Take Photo" từ `<input type="file" accept="image/*">`) & chưa bản địa hóa `NSPhotoLibraryAddUsageDescription`
- **Nền tảng:** iOS / iPadOS | **Mức độ:** High
- **Vị trí:**
  - `ios/App/App/Info.plist:5-6, 25-26`
  - `ios/App/App/vi.lproj/InfoPlist.strings:1-4`
  - `node_modules/@capacitor/ios/Capacitor/Capacitor/WebViewDelegationHandler.swift:91-100`
  - 5 điểm chọn ảnh trong app: `ArticleAdminModal.svelte:582`, `ChapterEditor.svelte:511`, `ChapterImageInsertDialog.svelte:101`, `ProfessionalRichTextEditor.svelte:135`, `AudioAdminEditor.svelte:606`
- **Nguyên nhân gốc & Tác động:**
  1. Trên iOS/iPadOS, chạm bất kỳ `<input type="file" accept="image/...">` nào trong `WKWebView` sẽ mở menu hệ thống `WKFileUploadPanel` gồm **"Photo Library"**, **"Take Photo" (Chụp ảnh)** và **"Choose File"**. Bấm **"Take Photo"** gọi `UIImagePickerController(.camera)` làm iOS giết tiến trình ngay lập tức (`SIGABRT` TCC violation) vì `Info.plist` chưa khai báo `NSCameraUsageDescription`.
  2. `Info.plist:5-6` đặt `CFBundleDevelopmentRegion = en` (các `UIApplicationShortcutItems` đều để tiếng Anh gốc ở `Info.plist` và dịch tiếng Việt ở `vi.lproj/InfoPlist.strings`), nhưng `NSPhotoLibraryAddUsageDescription` (`Info.plist:25-26`) lại viết cứng tiếng Việt và vắng mặt trong `vi.lproj/InfoPlist.strings`, khiến máy đặt ngôn ngữ tiếng Anh (kể cả máy kiểm duyệt của Apple) hiện hộp thoại xin quyền bằng tiếng Việt.
- **Hướng xử lý:** Thêm `NSCameraUsageDescription` và chuyển `NSPhotoLibraryAddUsageDescription` sang tiếng Anh chuẩn trong `ios/App/App/Info.plist`, đồng thời bổ sung bản dịch tiếng Việt cho cả 2 khóa vào `ios/App/App/vi.lproj/InfoPlist.strings`.

#### [IOS-17] Widget Pháp thoại iOS (`DharmaAudioPlugin.widgetPerform`) kết thúc `AudioPlaybackIntent` trong khi `AVPlayer` vẫn đang `rate == 0` chờ `beginSeek` bất đồng bộ (kèm phân tích gốc `ShareSheet` trống ở `AK97`)
- **Nền tảng:** iOS 17+ | **Mức độ:** High
- **Vị trí:**
  - `ios/App/App/DharmaAudioPlugin.swift:282, 314-359, 370-394, 845-920`
  - `ios/App/Shared/DharmaAudioWidgetIntents.swift:5-14`
- **Nguyên nhân gốc & Tác động:**
  1. Khi app đang đóng/ngủ nền và người dùng bấm Play (`PlayPauseAudioIntent`), chọn bài (`PlayTrackIntent`) hoặc tua `±15s` trên Widget, `widgetPerform` gọi `restoreWidgetQueue()` (`dòng 895`) -> `loadTrack(position: position, autoplay: false)` -> `beginSeek(position:)` (`dòng 282`) gọi `player.pause()` và đặt `pendingSeekPosition = position` để chạy `player.seek(to:)` bất đồng bộ. Ngay dòng 901, `startPlayback()` đặt `intendedPlaying = true` nhưng thấy `pendingSeekPosition != nil` (`dòng 393`) nên **bỏ qua `player.playImmediately(atRate: speed)`**. Hàm `widgetPerform` sau đó ghi snapshot `isPlaying: true` rồi return ngay khi `AVPlayer.rate == 0`. Khi `perform()` trả về mà chưa có audio thực sự chạy, iOS thu hồi quyền chạy nền của `AppIntent` trước khi seek mạng hoàn tất -> Widget hiện *"Đang phát"* nhưng không có tiếng.
  2. Khi bấm chọn bài khác trên widget lúc cold-start (`action == "track"`, dòng `895, 904-909`), `restoreWidgetQueue()` khởi tạo `AVPlayerItem` + seek + tải ảnh cho bài cũ rồi lập tức vứt bỏ ở dòng 909 để nạp bài mới (và lại chạy `beginSeek(position: 0)` thừa trên item mới vốn đã ở `0`).
- **Hướng xử lý:**
  1. Trong `loadTrack()`, khi `position == 0 && call == nil` trên item mới tạo, bỏ qua `beginSeek` và gọi thẳng `player.playImmediately(atRate: speed)` nếu `autoplay == true`; cho phép `restoreWidgetQueue(loadInitialTrack: action != "track")` không nạp thừa bài cũ.
  2. Cho `DharmaWidgetCommand.perform` (`async`) đợi `beginSeek` hoàn tất (với timeout ngắn an toàn ~6–8s) trước khi `publishWidget(force: true, immediateReload: true)` và trả kết quả cho iOS.
  3. *(Ghi chú kỹ thuật bổ trợ cho điều tra `ShareSheet` trống `AK97`/`AM100` tại `TuTapBridgeViewController.swift:797`)*: `shareImage` hiện chỉ truyền `[file]` (`URL` tạm trong `tmp/`), buộc out-of-process `ShareSheet.RemoteContainerView` gọi XPC sang `LocalStorageFileProvider` / `QuickLookThumbnailing` để đọc UTI và dựng preview (cùng cơ chế nghẽn XPC 20–53s của `DocumentManager` đã thấy ở `Quoteprobe62`/`Control79`, giải thích vì sao `AL99` có bước decode `UIImage`/`cgImage` lại lên đủ `Save Image`). Cân nhắc decode `UIImage(data: data)` ngay trên `exportQueue` và truyền qua `UIActivityItemSource` (trả `UIImage` cho `.saveToCameraRoll`/preview metadata, trả `file` URL cho các đích chia sẻ tệp) sau khi đối chứng `AM100` kết thúc.

#### [OFF-06] Bốn luồng tải Media Offline & cache Bình luận bị sót khỏi `[OFF-01]`, vẫn gọi thẳng `window.caches` (`CacheStorage`) làm gãy tải offline trên iOS `WKWebView`
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:**
  - `src/lib/browser/mission-book-images.ts:47, 52, 72, 108` (tải & đọc ảnh minh họa sách *Sứ mệnh độ vong*)
  - `src/lib/browser/quang-tu-facebook-videos.ts:44, 54, 70, 91, 117, 236, 243` (tải & phát offline video sách *Tuyển tập các bài pháp từ Facebook Quang Từ*)
  - `src/lib/browser/practice-audio-cache.ts:124-126, 150-154, 211-261` (6 âm thanh thiên nhiên phụ trợ trong Thiền: tiếng mưa, nước chảy, sấm sét...)
  - `src/lib/components/comments/CommentsPanel.svelte:159, 170` (`tutam-public-comments-v2`) & `src/lib/browser/pdf-book-transition.ts:71-72`
- **Nguyên nhân gốc & Tác động:** Trên iOS `WKWebView` (`capacitor://localhost`), `window.caches` không tồn tại. `[OFF-01]` đã chuyển English Pack, gói cập nhật và sách chữ sang `openOfflineResponseCache`, nhưng 4 luồng trên vẫn gọi trực tiếp `caches.open(...)` (thậm chí `mission-book-images.ts:47, 72` và `quang-tu-facebook-videos.ts:117` không có guard `typeof caches`, còn `practice-audio-cache.ts:150` chủ động `throw new Error('Cache Storage is not available')`). Hậu quả: trên iOS, tải ảnh *Sứ mệnh độ vong*, tải video *Facebook Quang Từ*, tải nhạc nền thiên nhiên khi Thiền và lưu bình luận đọc offline đều thất bại 100%.
- **Hướng xử lý:** Chuyển các module trên sang dùng `openOfflineResponseCache(...)` (`src/lib/browser/offline-response-cache.ts`) cùng helper xóa toàn bộ theo `cacheName` trong IndexedDB `responses` khi người dùng bấm *"Xóa dữ liệu ngoại tuyến"* (`clearMissionImagesCache`, `clearQuangTuVideosCache`, `clearPracticeAudioCache`), giữ nguyên tương thích dữ liệu `CacheStorage` cũ trên Android/Web.

#### [FEAT-16] `PhapBaoModal.svelte` xóa sạch bản nháp 108 danh hiệu trước rồi gọi `window.open(..., '_blank')` bị iOS `WKWebView` chặn im lặng
- **Nền tảng:** iOS (lỗi mất thao tác), Android/Web (vi phạm chuẩn nhận diện nền tảng) | **Mức độ:** High
- **Vị trí:** `src/lib/components/phap-bao/PhapBaoModal.svelte:456-485, 625`; `src/lib/browser/external-links.ts:11-21`
- **Nguyên nhân gốc & Tác động:**
  1. Trong `handleOpenShopee()` (`dòng 457, 476`), code gọi `clearDraft()` xóa toàn bộ 108 câu niệm Phật người dùng vừa gõ tay, sau đó trên iOS gọi `window.open(shopeeUrl, '_blank', 'noopener,noreferrer')` không kiểm tra kết quả. Do `TuTapBridgeViewController` không cài `WKUIDelegate.webView(_:createWebViewWith:...)`, iOS `WKWebView` hủy mọi popup `_blank` và trả về `null`. Người dùng trên iPhone sau khi chép đủ 108 biến và chờ đếm ngược 15s bấm **"Thỉnh ngay"** thì không có gì mở ra, trong khi bản chép 108 câu đã bị xóa mất.
  2. Dòng `464-465` dùng `navigator.userAgent` (trái quy tắc `AGENTS.md` mục 4.1 / `GEMINI.md` mục 5.1), và `.pb-overlay` (`dòng 625`) chưa khóa cuộn nền bằng `acquireScrollLock()`.
- **Hướng xử lý:** Trên iOS native (`isNativeApp() && nativePlatform() === 'ios'`), gọi `await openExternalBrowser(shopeeUrl)` (`ExternalLinksPlugin.openBrowser` -> `UIApplication.shared.open` kích hoạt Universal Links vào app Shopee hoặc mở Safari); chỉ `clearDraft()` sau khi lệnh mở thành công (hoặc giữ trạng thái hoàn tất để người dùng bấm mở lại được nếu cần), bỏ `navigator.userAgent`, và gắn `acquireScrollLock()` khi mở `.pb-overlay`.

#### [UI-18] Chép kinh cho phép cỡ chữ `14px` trên `<div contenteditable>` kích hoạt iOS `WKWebView` tự phóng to lệch khung viết và không thể thu nhỏ lại
- **Nền tảng:** iOS | **Mức độ:** High
- **Vị trí:**
  - `src/routes/tu-tap/chep-kinh/+page.svelte:232, 1439, 1524, 1594`
  - `src/lib/components/RichCopyEditor.svelte:366, 372, 375, 385`
  - `src/lib/styles/ui-refresh.css:675-676`
  - `ios/App/App/TuTapBridgeViewController.swift:299`
- **Nguyên nhân gốc & Tác động:** `ui-refresh.css:675-676` chỉ khóa `font-size >= 16px` cho `input, select, textarea` mà không áp cho `[contenteditable]`. Trang Chép kinh hiện cho phép chọn cỡ chữ `14px` (`[14, 16, 18, 20, 22, 24, 28]`), đặt `--copy-font-size: 14px` lên `#copy-text[contenteditable]`. Trên iOS, chạm vào vùng soạn thảo `< 16px` làm `WKWebView` tự động zoom viewport (`visualViewport.scale > 1`) đẩy lệch khung giấy viết cố định, trong khi `TuTapBridgeViewController.swift:299` đã tắt `pinchGestureRecognizer` nên người dùng không thể chụm 2 ngón để thu nhỏ lại cho tới khi thoát hẳn màn hình.
- **Hướng xử lý:** Giới hạn cỡ chữ tối thiểu của vùng chép kinh ở `16px` trên mobile/native (bỏ mức `14` hoặc kẹp `Math.max(16, ...)` khi `isNativeApp()` / màn cảm ứng; lưu ý kẹp đồng bộ ở biến gốc `--copy-font-size` để cả `.rich-copy`, `.rich-copy-ghost` và dòng kẻ ô ly khớp tuyệt đối kích thước chữ).

#### [BRG-10] `native-back-button.ts:64-66` bắt `[data-practice-route-back]` **trước** các modal không dùng `<dialog>` (`.pb-overlay`, `.login-overlay`, `.cn-modal-scrim`, `.thanh-tinh-overlay`)
- **Nền tảng:** Android & iOS | **Mức độ:** High
- **Vị trí:** `src/lib/browser/native-back-button.ts:64-66` (so với `.pb-overlay` dòng 88, `openModals` dòng 121, `quangtu:reader-back` dòng 145)
- **Nguyên nhân gốc & Tác động:** `handleNativeBack()` kiểm tra `document.querySelector('[data-practice-route-back]')` và bấm `.nav-back-circle-btn` ngay ở dòng 64 — trước khi kiểm tra `.pb-overlay` (`PhapBaoModal`), `.login-overlay` (hộp thoại Đăng nhập từ `SessionStatus` hoặc sự kiện `quangtu:login-required` trong `chep-kinh/+page.svelte`), `.cn-modal-scrim` hay `.thanh-tinh-overlay`. Khi đang ở các màn có gắn `data-practice-route-back` (Chép kinh, Giải mộng, Nhịp sinh học, Quán Âm, Mộc Luân, Chép danh hiệu, Tu tập) mà mở hộp thoại đăng nhập hoặc Pháp bảo, bấm Back cứng Android / vuốt Back iOS sẽ lùi trang nền bên dưới thay vì đóng modal, để lại modal treo đè lên trang trước.
- **Hướng xử lý:** Di chuyển khối kiểm tra `routeBack` (`[data-practice-route-back]`) xuống dưới `quangtu:reader-back` (ngay trước nhánh lùi trang ở dòng 162) để mọi modal/sheet/overlay luôn được ưu tiên đóng trước.

#### [UI-19] Bàn phím ảo che khuất/tràn khung ở Modal Xóa tài khoản (`ca-nhan`), `FeedbackEmailModal` và hộp thoại Sửa ghi chú Trích dẫn (`trich-dan-cua-toi`)
- **Nền tảng:** iOS & Android (đặc biệt màn thấp / xoay ngang) | **Mức độ:** High
- **Vị trí:**
  - `src/routes/ca-nhan/+page.svelte:2135-2250, 4010-4029, 4055-4108`
  - `src/lib/components/feedback/FeedbackEmailModal.svelte:239-277`
  - `src/routes/trich-dan-cua-toi/+page.svelte:299-308`
- **Nguyên nhân gốc & Tác động:**
  1. Ở `ca-nhan/+page.svelte`, `.cn-modal-dialog` (`dòng 4021`) không có `max-height` và không có `overflow-y: auto` (chưa dùng `<dialog use:modalDialog>` / `acquireScrollLock()`), đồng thời `.cn-delete-code-input` đặt `font-size: 13.5px`. Khi mở bàn phím ảo để nhập mã xác nhận xóa tài khoản trên iOS hoặc Android ngang, hộp thoại cao ~440px tràn khỏi vùng nhìn thấy mà không thể cuộn tới nút xác nhận.
  2. Trên iOS `WKWebView`, bàn phím ảo chỉ thu nhỏ `window.visualViewport.height` mà không đổi `100vh`/`100dvh`, trong khi `scroll-lock.ts` giữ cứng `body { position: fixed }`. Do đó `FeedbackEmailModal.svelte:268` (`max-height: 90vh`, thiếu cả `--app-safe-top` và `safe-area-inset-bottom`) và `.quote-dialog` (`trich-dan-cua-toi/+page.svelte:302`) vẫn căn giữa theo toàn màn hình, làm `<textarea>` và thanh nút Gửi/Lưu chìm dưới bàn phím ảo.
- **Hướng xử lý:** Chuyển modal Đăng xuất & Xóa tài khoản ở `ca-nhan` sang `<dialog use:modalDialog>` có `max-height` + `overflow-y: auto` và nâng `.cn-delete-code-input` lên `16px`; đồng bộ chiều cao/offset của `window.visualViewport` thành biến CSS trong `modal-dialog.ts` khi bàn phím mở để `FeedbackEmailModal` và `.quote-dialog` tự co trong vùng nhìn thấy thực tế kèm đủ safe-area.

#### [AND-16] `MainActivity.awaitReadableStartupFrame()` có thể kẹt `awaitingStartupFrame = true` khi mất focus/surface giữa chừng, giữ màn che khởi động suốt 30 giây
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/MainActivity.java:78-118, 125-134`
- **Nguyên nhân gốc & Tác động:** Sau khi `awaitingStartupFrame = true` được bật và đăng ký `registerFrameCommitCallback` (API 29+), nếu màn hình khóa, hộp thoại quyền bật đè, hoặc surface tạm dừng trước khi frame phần cứng kịp commit, `HardwareRenderer` của Android hủy callback mà không gọi `startReading`. Các nhánh `onWindowFocusChanged(false)` (`dòng 92-95`), `onEnterAnimationComplete()` (`dòng 82-86`), `setStartupLocale()` (`dòng 128-133`) đều không reset `awaitingStartupFrame`. Khi người dùng quay lại app (`hasFocus == true`), dòng 101 thấy `awaitingStartupFrame == true` nên return ngay, để `earliestStartupFadeAt == -1` và khóa chạm bằng màn hình splash suốt 30 giây (`STARTUP_FAILSAFE_MS`).
- **Hướng xử lý:** Đổi cờ boolean `awaitingStartupFrame` sang bộ đếm thế hệ `int startupFrameGeneration` (hoặc reset `awaitingStartupFrame = false` kèm tăng generation trong `onWindowFocusChanged(false)`, `onStop()`, `onEnterAnimationComplete()`, `setStartupLocale()`), bỏ qua callback `startReading` của thế hệ cũ.

#### [AND-17] Mở lại app từ icon màn hình chính khi app đang ấm (`StartupActivity`) vẫn giải mã ảnh/nháy splash và dùng `FLAG_ACTIVITY_CLEAR_TOP` hủy Activity con
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/StartupActivity.java:24-57`; `MainActivity.java:172-181`
- **Nguyên nhân gốc & Tác động:**
  1. Dù `MainActivity.onNewIntent()` đã bỏ qua hiển thị lại splash 3s khi `startupReady == true`, `StartupActivity` vẫn là `MAIN`/`LAUNCHER` activity đã `finish()` sau lần mở đầu. Mỗi lần người dùng bấm lại icon app trên màn hình chính khi app đang chạy nền, Android tạo mới `StartupActivity`, gọi `StartupArtworkView.nextIndex()`, giải mã ảnh WebP toàn màn hình, gắn `setContentView(artwork)` và đợi vẽ xong 1–3 frame *"Đang tải ứng dụng..."* rồi mới gọi `MainActivity` tắt nó đi.
  2. Cờ `FLAG_ACTIVITY_CLEAR_TOP` ở dòng 46 sẽ hủy mọi Activity con đang mở phía trên `MainActivity` (ví dụ màn chọn tài khoản Google `SignInHubActivity`, hộp thoại lưu ảnh SAF `ACTION_CREATE_DOCUMENT`, hoặc bảng chia sẻ hệ thống) nếu người dùng quay lại qua icon launcher. Ngoài ra `onSaveInstanceState` (`dòng 54-57`) chưa lưu biến `started`.
- **Hướng xử lý:** Thêm hàm kiểm tra trạng thái ấm của `MainActivity` (ví dụ `MainActivity.isWarmAndReady()` qua `WeakReference` package-private); trong `StartupActivity.onCreate()`, nếu `MainActivity` đang sống và đã `startupReady`, chuyển thẳng tới `MainActivity` (`FLAG_ACTIVITY_REORDER_TO_FRONT | FLAG_ACTIVITY_SINGLE_TOP | FLAG_ACTIVITY_NO_ANIMATION`, không gửi `EXTRA_INDEX`, không `CLEAR_TOP`, không decode `StartupArtworkView`) rồi `finish()` ngay lập tức. Đồng thời lưu `started` vào `savedInstanceState`.

#### [AND-18] `DharmaPlaybackService.cachedPaths()` bỏ sót các bài đang phát qua `ResolvingDataSource`, làm `evictCache()` xóa nhầm file `.audio` đang nghe
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaPlaybackService.java:48-50, 124-131`; `DharmaAudioPlugin.java:292-308, 321-328`
- **Nguyên nhân gốc & Tác động:** Khi danh sách phát được nạp vào `ExoPlayer` trước khi quá trình tải offline hoàn tất, `MediaItem.localConfiguration.uri` vẫn mang URL `https://...`, còn khi đọc dữ liệu thực tế `ResolvingDataSource` (`dòng 49-50`) mới trỏ động sang file `file:///.../dharmatalks/<sha256>.audio` mà không sửa `MediaItem.localConfiguration.uri`. Hàm `cachedPaths()` (`dòng 124-131`) chỉ kiểm tra `"file".equals(local.uri.getScheme())`, nên bỏ sót file `.audio` đang được `ResolvingDataSource` sử dụng và cho phép `evictCache()` / `flushCacheEvictions()` xóa mất file ngay khi đang phát hoặc chuyển bài.
- **Hướng xử lý:** Trong `DharmaPlaybackService.cachedPaths()`, gọi thêm `Uri resolved = DharmaAudioPlugin.resolveCached(this, local.uri)` (hoặc theo `item.mediaId`) và đưa `new File(resolved.getPath()).getAbsolutePath()` vào tập `paths` nếu `"file".equals(resolved.getScheme())`.

#### [AND-19] Bản vá Android `GoogleAuth.java` (`scripts/patch-google-auth.mjs`) gọi `HttpURLConnection` không có timeout (`0` = vô hạn) và gửi `?access_token=null`
- **Nền tảng:** Android | **Mức độ:** High
- **Vị trí:** `scripts/patch-google-auth.mjs:140-188, 246-288` (áp vào `node_modules/@codetrix-studio/capacitor-google-auth/.../GoogleAuth.java:121-169, 227-269`)
- **Nguyên nhân gốc & Tác động:** Trong `signInResult()` và `refresh()`, `getAuthToken()` -> `verifyToken()` mở `HttpURLConnection` tới `https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=...` mà **không đặt `connectTimeout` / `readTimeout`** (mặc định bằng `0` = treo vô hạn trên Android) và không đóng kết nối `disconnect()`. Thậm chí khi `bundle.getString(AccountManager.KEY_AUTHTOKEN)` trả về `null`, code vẫn bắn request mạng với `?access_token=null` trước khi trả `idToken` về JS. Trên mạng di động chập chờn/nghẽn gói tới `www.googleapis.com`, luồng đăng nhập Google bị treo chết không bao giờ `call.resolve(user)`.
- **Hướng xử lý:** Cập nhật `scripts/patch-google-auth.mjs` (và chạy patch): kiểm tra nếu `account == null` hoặc `authToken == null || authToken.isEmpty()` thì trả về `null` ngay không gọi mạng; trong `verifyToken()` đặt `setConnectTimeout(4000)`, `setReadTimeout(4000)`, đóng `InputStream` và `urlConnection.disconnect()` trong `finally`; không chặn luồng `CapacitorPlugins` vô hạn ở `refresh()`.

---

### 11.2 Nhóm ưu tiên Medium (18 mục — Hiệu năng Luồng/I/O, Âm thanh, Widget, Dữ liệu tài khoản, Cử chỉ & UI/UX)

#### [AND-20] Chặn UI thread bởi I/O đĩa & tranh chấp khóa `synchronized (DharmaAudioPlugin.class)` giữa `evictCache()`, `flushCacheEvictions()`, `cacheChunk()` và thiếu khóa ở `cacheStatus()`
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/audio/DharmaAudioPlugin.java:300-363`; `DharmaPlaybackService.java:70-73, 120, 315`
- **Nguyên nhân gốc & Tác động:** `evictCache()` (tối đa 5.000 key) và `flushCacheEvictions()` (gọi từ `onCreate`, `onTimelineChanged`, `onDestroy` của `DharmaPlaybackService`) đều chạy trực tiếp trên **main thread** và giành cùng khóa `synchronized (DharmaAudioPlugin.class)` với `cacheChunk()` (vốn đang giải mã Base64 ~600 KB + ghi/rename đĩa trên thread `CapacitorPlugins`). Ngược lại `cacheStatus()` (`dòng 339-342`) đọc trạng thái file không giữ khóa. Khi vừa tải bài giảng offline vừa chuyển bài hoặc xóa album, UI thread bị chặn chờ I/O đĩa dễ gây khựng giao diện/ANR.
- **Hướng xử lý:** Chỉ đọc tập `retained` (`cachedPaths()`) trên main thread, sau đó đẩy toàn bộ thao tác file của `evictCache` / `flushCacheEvictions` sang một background single-thread executor dùng khóa riêng `CACHE_LOCK`; tách bước `Base64.decode` ra ngoài khối `synchronized (CACHE_LOCK)` trong `cacheChunk()` và bọc `cacheStatus()` dưới cùng khóa.

#### [AND-21] `ReminderScheduler` làm mất chuông vĩnh viễn khi nâng cấp từ kênh cũ `tutam_daily` bị tắt âm, và bỏ sót `tick(context)` nếu `getActiveNotifications()` ném lỗi
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/reminders/ReminderScheduler.java:43-48, 113-120`
- **Nguyên nhân gốc & Tác động:**
  1. Dòng 119: `if (!plan.getBoolean("sound")) c.setSound(null, null); else if (legacy != null) c.setSound(legacy.getSound(), legacy.getAudioAttributes());`. Nếu bản cài cũ có kênh `tutam_daily` với `sound == null` (hoặc importance thấp), khi người dùng bật chuông nhắc nhở ở kênh v2 (`tutam_reminders_v2_sv`/`sn`), code chép `null` sang kênh có chuông. Do Android 8+ khóa cứng cấu hình âm thanh sau khi tạo `NotificationChannel`, người dùng nâng cấp sẽ bị mất chuông nhắc nhở vĩnh viễn.
  2. Dòng 43–47: sau khi `write(context, state)` lưu kế hoạch mới, vòng lặp `manager.getActiveNotifications()` chạy trần không `try/catch` trước `tick(context)` (dòng 47). Nếu SystemUI/Binder ném `RuntimeException` tạm thời, `tick(context)` bị bỏ qua khiến `AlarmManager` không được đặt lịch mới.
- **Hướng xử lý:** Chỉ kế thừa `legacy.getSound()` khi `legacy != null && legacy.getSound() != null` (và bảo đảm `IMPORTANCE_HIGH`/`DEFAULT` cho kênh bật chuông), bản địa hóa tên kênh theo `plan.optString("locale")`, đồng thời bọc vòng lặp `getActiveNotifications()` trong `try/catch (RuntimeException)` + kiểm tra `!= null` để `tick(context)` luôn chạy.

#### [AND-22] `PracticeWidgetProvider` thiếu `MY_PACKAGE_REPLACED`, chạy lặp `updateAll()` 3 lần trên mỗi broadcast hệ thống và trùng nhãn cả 3 kích thước widget
- **Vị trí:** `android/app/src/main/AndroidManifest.xml:77-112`; `PracticeWidgetProvider.java:292-299`
- **Nguyên nhân gốc & Tác động:** Ba receiver con (`PracticeSmallWidgetProvider`, `PracticeMediumWidgetProvider`, `PracticeLargeWidgetProvider`) đều khai báo trùng bộ `<intent-filter>` (`DATE_CHANGED`, `TIME_SET`, `TIMEZONE_CHANGED`, `LOCALE_CHANGED`, `BOOT_COMPLETED`) và mỗi receiver gọi `updateAll(context)` cập nhật lại cả 3 cỡ -> nhân 3 lần đọc đĩa & dựng `RemoteViews`. Đồng thời thiếu `MY_PACKAGE_REPLACED` (dễ lỗi layout ID cũ sau khi cập nhật app) và cả 3 đều dùng chung `android:label="@string/practice_widget_name"` thay vì `@string/practice_widget_{small,medium,large}` đã có sẵn trong `res/values*/`.
- **Hướng xử lý:** Gom các broadcast hệ thống (kèm `MY_PACKAGE_REPLACED`) về một `<receiver android:name=".widgets.PracticeWidgetProvider">` duy nhất (giống `BuddhistCalendarWidgetProvider`), xử lý `ACTION_MY_PACKAGE_REPLACED` trong `onReceive()`, và gắn đúng `@string/practice_widget_{small,medium,large}` cho 3 receiver kích thước.

#### [AND-23] `ImageExportPlugin` (Android API 24–28 SAF `saveImage` & `shareImage`) rò rỉ `PluginCall` và file tạm `.png` khi gọi chồng hoặc tiến trình bị hủy
- **Vị trí:** `android/app/src/main/java/vn/quangtu/tutam/ImageExportPlugin.java:45-69, 154-160, 199-206`
- **Hướng xử lý:** Trên nhánh pre-Q (`ACTION_CREATE_DOCUMENT`), thêm khóa chống mở trùng (`EXPORT_BUSY` giống iOS) để không ghi đè `pluginCallForLastActivity` làm treo promise đầu; mở rộng `pruneStaleSharedImages` dọn cả `tu-tap-export-*.png` quá hạn (ví dụ > 30 phút), và dùng `File.createTempFile` / hậu tố đếm nguyên tử cho `tu-tap-share-*` tránh đụng tên trong cùng 1 ms.

#### [IOS-18] `DharmaAudioPlugin.swift` thiếu `cacheLock` ở `cachedURL` / `cacheStatus` & kẹt phát bài nếu file `.audio` cũ hỏng không suy ra được phần mở rộng
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:211-225, 240, 535-543`
- **Nguyên nhân gốc & Tác động:** `cacheStatus` chạy trên queue nền `"bridge"` của Capacitor còn `cachedURL` (kiểm tra `.evict` và `moveItem` đổi tên `.audio`) chạy trên `DispatchQueue.main`, cả hai đều không giữ `cacheLock` trong khi `cacheChunk` / `evictCache` giữ `cacheLock`. Ngoài ra ở dòng 220 (`guard let suffix = mediaExtension(key, file: legacy) else { return legacy }`), nếu có file `.audio` cũ bị cụt/lỗi và URL gốc không có đuôi file (như link proxy Drive), `cachedURL` trả về đường dẫn `.audio` khiến `AVPlayerItem` luôn thất bại thay vì rơi về phát online `sourceURL(source)`.
- **Hướng xử lý:** Bọc `cachedURL(_:)` và `cacheStatus(_:)` bằng `cacheLock.lock(); defer { cacheLock.unlock() }`. Ở dòng 220, nếu `mediaExtension` trả `nil` cho file `.audio` cũ không hợp lệ, xóa file lỗi đó và trả `nil` để `playbackURL` tự động phát qua mạng và cho phép tải lại sạch.

#### [IOS-19] `DharmaAudioPlugin.swift` quên gọi `updateNowPlaying()` cho ảnh bìa cục bộ (`file://`) và chưa tắt Remote Commands (`play`/`pause`/`toggle`) khi hàng đợi rỗng
- **Vị trí:** `ios/App/App/DharmaAudioPlugin.swift:661-675, 738-744`
- **Hướng xử lý:** Trong `loadArtwork(_:)`, nhánh `url.isFileURL` gọi thêm `updateNowPlaying()` sau `saveWidgetArtwork(image)` (và `publishWidget(force: true)` nếu đọc ảnh thất bại). Trong `updateRemoteCommands()`, đặt `isEnabled = !queueID.isEmpty` cho `playCommand`, `pauseCommand`, `togglePlayPauseCommand` để sau khi `stop()` hoặc đổi tài khoản tai nghe/Lock Screen không kích hoạt player rỗng; đồng thời bắt lỗi `startPlayback()` trong `togglePlayPauseCommand` đồng nhất với `playCommand`.

#### [IOS-20] `scripts/lib/native-http-patch.mjs` (`setCookiesFromResponse`) chặn mọi request `CapacitorHttp` trên main thread + IPC WebKit cả khi không có `Set-Cookie`, và có thể xóa sót cookie lệch dấu chấm domain
- **Vị trí:** `scripts/lib/native-http-patch.mjs:24-48` (vá `HttpRequestHandler.swift`)
- **Nguyên nhân gốc & Tác động:** Hàm vá hiện thiếu kiểm tra `guard !cookies.isEmpty else { completion(); return }`. Khi người dùng đã đăng nhập (trong `HTTPCookieStorage.shared` có sẵn cookie), **mọi lệnh `fetch()` GET/POST thông thường** dù server không trả `Set-Cookie` vẫn phải nhảy lên `DispatchQueue.main`, ghi lại toàn bộ cookie jar sang `WKWebsiteDataStore.default().httpCookieStore` qua IPC rồi mới `resolve`. Ngoài ra khi xóa cookie hết hạn (`expiry <= Date()`), `store.delete(cookie)` có thể bỏ sót nếu cookie cũ trong WebKit khác dấu `.` đầu ở `domain`.
- **Hướng xử lý:** Thêm `guard !cookies.isEmpty else { completion(); return }` ngay sau `HTTPCookie.cookies(withResponseHeaderFields:for:)`, chỉ đồng bộ `cookies` mới từ response đó, và khi xóa cookie hết hạn thì đối chiếu xóa trong `store.getAllCookies` theo `name` + `path` + domain chuẩn hóa (bỏ dấu `.` đầu).

#### [IOS-21] `WidgetLocaleStore` mặc định tiếng Việt trên thiết bị iOS tiếng Anh khi chưa ghi cấu hình, và `BuddhistCalendarWidgetPlugin` không đồng bộ `WidgetLocaleStore`
- **Vị trí:** `ios/App/CalendarShared/PracticeWidgetSnapshot.swift:48-58`; `ios/App/App/BuddhistCalendarWidgetPlugin.swift:47, 74-76`
- **Hướng xử lý:** Trong `WidgetLocaleStore.locale`, khi `UserDefaults(suiteName:)?.string(forKey: key)` còn `nil` (mới cài app, mở ngay bộ chọn Widget iOS), fallback theo `Locale.preferredLanguages.first?.lowercased().hasPrefix("en") == true ? "en" : "vi"`. Trong `BuddhistCalendarWidgetPlugin.replaceTimeline`, gọi thêm `WidgetLocaleStore.save(snapshot.locale)` và reload timeline cho `PracticeWidget` / `DharmaAudioWidget` nếu ngôn ngữ thay đổi.

#### [OFF-07] Singleton IndexedDB thứ 5 (`tutam-scripture-copying-v1` trong `scripture-copying-storage.ts`) thiếu `database.onclose` và `database.onversionchange`
- **Vị trí:** `src/lib/browser/scripture-copying-storage.ts:22-31`
- **Hướng xử lý:** Tương tự `[OFF-02]`, trong `request.onsuccess` của `createDatabaseConnection()`, gắn `db.onclose = () => { if (connection === opened) connection = null; }` và `db.onversionchange = () => { db.close(); if (connection === opened) connection = null; }` để không giữ kết nối IDB đã đóng sau khi trình duyệt/WebKit thu hồi dưới nền.

#### [OFF-08] Xóa tài khoản (`ca-nhan/+page.svelte`) mới xóa 3 kho công cụ tâm linh (`R-02`), còn để sót bản chép kinh cục bộ, ngày lễ cá nhân, PDF/Audio và outbox của `principal` trên máy
- **Vị trí:** `src/routes/ca-nhan/+page.svelte:745-750`; `src/lib/browser/scripture-copying-storage.ts:128-131`; `src/lib/browser/personal-lunar-events.ts`; `src/lib/browser/personal-events-sync.ts`; `src/lib/browser/offline-pdf-database.ts`; `src/lib/browser/offline-audio-database.ts`; các outbox theo `principal`.
- **Nguyên nhân gốc & Tác động:** Khi xóa tài khoản thành công trên server, app gọi `purgeSpiritualToolsForAccount(principal!)` (xóa Lịch sử bói/xăm, Hồ sơ Nhịp sinh học, Nhật ký Giải mộng), nhưng các bản nháp/lượt chép kinh lưu trên đĩa (`Directory.Data/scripture-copying/<sha256>.*.json` & IDB `tutam-scripture-copying-v1`), sự kiện âm lịch cá nhân (`tutam_personal_events_v2:${principal}*`), PDF/Audio tải riêng theo `ownerId = principal` và hàng đợi outbox của tài khoản đó vẫn nằm lại vĩnh viễn trên thiết bị (vừa chiếm bộ nhớ mồ côi, vừa chưa triệt để theo chuẩn xóa dữ liệu tài khoản Apple Guideline 5.1.1(v) trên thiết bị dùng chung).
- **Hướng xử lý:** Mở rộng quy trình dọn dữ liệu cục bộ theo `principal` khi xóa tài khoản (chỉ xóa đúng các khóa/file/record thuộc `principal` bị xóa, tuyệt đối không chạm dữ liệu `anonymous` hoặc tài khoản khác trên máy).

#### [FEAT-17] `QuanAmDivinationScreen`, `MocLuanDivinationScreen` & `DreamInterpretationScreen` chỉ bắn `qts:subpage-header` 1 lần lúc `onMount` & lỗi lịch sử Back Giải mộng khi xoay màn hình qua ngưỡng `768px`
- **Vị trí:** `QuanAmDivinationScreen.svelte:141-145`; `MocLuanDivinationScreen.svelte:108-112`; `DreamInterpretationScreen.svelte:54, 60-64, 118-137, 146`
- **Hướng xử lý:** Chuyển việc phát `qts:subpage-header` ở cả 3 màn sang `$effect` (đồng bộ với `BiorhythmScreen.svelte:165-175`) để tự cập nhật nhãn khi đổi ngôn ngữ/state; trong `DreamInterpretationScreen.handleBack()`, kiểm tra `Boolean(page.state.dreamDetail)` để gọi `window.history.back()` kể cả khi người dùng mở bài ở màn dọc (`< 768px`) rồi xoay ngang sang bố cục 2 cột (`>= 768px`).

#### [FEAT-18] `MocLuanDivinationScreen` & `QuanAmArtwork` bỏ qua cài đặt tắt chuyển động trong ứng dụng (`data-ui-motion='off'`), làm Mộc Luân đứng hình khóa nút 1,83 giây mỗi lượt gieo
- **Vị trí:** `src/lib/components/practice/divination/MocLuanDivinationScreen.svelte:138-155`; `QuanAmArtwork.svelte:41, 78-96`; `src/lib/styles/interaction-performance.css:62-63`
- **Nguyên nhân gốc & Tác động:** Khi người dùng tắt *"Hiệu ứng chuyển động"* trong Cài đặt ứng dụng (`data-ui-motion='off'`), CSS toàn cục tắt ngay animation `.ml-wheel-motion--rolling` về `0ms`, nhưng JS của Mộc Luân chỉ kiểm tra `prefers-reduced-motion` của hệ điều hành nên vẫn khóa nút chờ `1080ms + 750ms = 1830ms` trên 6 bánh xe đứng im; trong khi `<canvas>` của Quán Âm Linh Xăm vẫn chạy animation lắc ống xăm/tung keo bất chấp cài đặt của người dùng.
- **Hướng xử lý:** Kết hợp kiểm tra `!$uiMotion.effective` / `!uiMotionEnabled()` từ `$lib/browser/ui-motion` tại cả `MocLuanDivinationScreen.svelte:138` và `QuanAmArtwork.svelte:41`.

#### [FEAT-19] Vuốt nhầm Back trong `MocLuanDivinationScreen` xóa trắng ngay tối đa 1.000 biến niệm danh hiệu (`chantCount = 0`) và các lượt gieo dở không có xác nhận
- **Vị trí:** `src/lib/components/practice/divination/MocLuanDivinationScreen.svelte:82-92, 167-173`
- **Hướng xử lý:** Khi `(stage === 'ritual' && chantCount > 0)` hoặc `(stage === 'roll' && (rounds.length > 0 || chantCount > 0))`, hiển thị hộp thoại `confirmInApp(...)` xác nhận trước khi thoát/đặt lại (hoặc giữ nguyên `chantCount` và `ritualConfirmed` khi lùi từ bước `roll` về `ritual`).

#### [FEAT-20] Bản địa hóa Tiếng Anh chưa trọn vẹn trên `QuanAmDivinationScreen`, `MocLuanDivinationScreen` & `DivinationGuideDialog`
- **Vị trí:** `QuanAmDivinationScreen.svelte:342-556`; `MocLuanDivinationScreen.svelte:286-573`; `DivinationGuideDialog.svelte:36-120`; `src/lib/i18n/divination-ui.ts`
- **Hướng xử lý:** Đưa toàn bộ nhãn khung điều khiển (thanh tiến trình 3 bước, nút hành động chính, nhãn ô nhập, tiêu đề lịch sử và nội dung `DivinationGuideDialog`) vào `divination-ui.ts` cho chế độ `'en'`, kèm thông báo rõ phần quẻ/câu kinh giữ nguyên văn tiếng Việt tương tự `DreamInterpretationScreen`.

#### [UI-20] Nút nổi Bình luận (`.comments__fab`) đè lên `AudioMiniPlayer` / `MobileBottomNav` và có thể bị kéo chui mất dưới `MobileBottomNav`
- **Vị trí:** `src/lib/components/comments/CommentsPanel.svelte:127-134, 327-330, 570, 612-621`
- **Hướng xử lý:** Tính vị trí đáy mặc định của `.comments__fab` theo `calc(max(var(--bottom-nav-clearance, 72px), var(--audio-player-top, 0px)) + 16px)` (kể cả trên màn `> 600px` khi `:root[data-native-app='true']`), và giới hạn biên kéo `top` trong `clampCommentsFabPosition` / `moveFab` nằm giữa dưới `SiteHeader` và trên `MobileBottomNav` / `AudioMiniPlayer` để nút không bao giờ bị kéo khuất mất dưới thanh điều hướng đáy (`z-index: 950`).

#### [UI-21] Chữ trắng `#fff` trên nền vàng `--gold` (`#d4a84b`, tương phản ~2.1:1) còn sót ở chế độ Tối (Dark Mode)
- **Vị trí:** `CommentsPanel.svelte:562, 570, 593, 598` (`header span`, `.comments__fab`, `.cf-btn-submit`, `.cf-user-avatar`); `AudioMiniPlayer.svelte:1581-1582, 2424-2425` (`.pt-mp-hint-badge`, `.pt-fp-track-item.active .pt-fp-track-num`); `AudioCatalog.svelte:1306, 1414, 1428`; `PhapBaoModal.svelte:2390-2391` (`.pb-btn-primary`); `FeedbackEmailModal.svelte:408-409, 483-484`; `PracticeTracker.svelte:340` (`.tt-dialog-ok`); `SessionStatus.svelte:443` (`.session-avatar-initials`); `+layout.svelte:547-549` (`.pwa-update-banner`).
- **Hướng xử lý:** Đổi `color: #fff` trên nền `var(--gold)` sang `color: var(--on-gold)` (và dùng `background: var(--gold); color: var(--on-gold)` cho `.pwa-update-banner`).

#### [UI-22] Các điều khiển tương tác trên di động còn nhỏ hơn chuẩn vùng chạm `44×44px`
- **Vị trí:** `QuanAmDivinationScreen.svelte:924-930` (`.qa-phonetic-details summary` `36px`); `AudioCatalog.svelte:1303, 1335-1339, 1433` (`.pt-as-back` `38×38px`, `.pt-as-track-dl-btn` `34×34px`, `.pt-card-action-btn` `34×34px` ở `> 600px`); `FeedbackEmailModal.svelte:315-492` (`.fem-close-btn` `34×34px`, `.fem-topic-pill`, `.fem-check-label`, `.fem-btn-copy`, `.fem-btn-send`); `CommentsPanel.svelte:591` (`.cf-btn-cancel, .cf-btn-submit` `38px`); `SessionStatus.svelte:441` (`.login-dialog > .close` `32×32px`, `.session-status` `38px`, `.logout-actions button` `42px`); `ca-nhan/+page.svelte:4246` (`.cn-theme-pill` `~31px` ở `> 680px`); `guide-page.css:140-145` (`.guide-jump-bar a` `42px`).
- **Hướng xử lý:** Nâng `min-height` (và `min-width` cho nút icon) lên `var(--touch-target-size, 44px)`.

#### [UI-23] Thiếu bù `safe-area` & chiều cao `AudioMiniPlayer` ở hộp thoại lịch sử `PracticeTracker`, `DailyRoutineEditor` và toast thoát ứng dụng của `native-back-button.ts`
- **Vị trí:** `PracticeTracker.svelte:340, 354` (`.tt-overlay` / `.tt-dialog-form` dùng `20px` cứng thiếu `var(--app-safe-top)` và `env(safe-area-inset-bottom)`); `DailyRoutineEditor.svelte:342, 346` (dùng raw `env(safe-area-inset-top)` thiếu fallback `--app-safe-top` 32px trên iOS); `native-back-button.ts:248-257` (toast *"Nhấn Back lần nữa để thoát ứng dụng"* đặt cứng `bottom: '80px'` đè lên `AudioMiniPlayer`).
- **Hướng xử lý:** Chuẩn hóa dùng `var(--app-safe-top, env(safe-area-inset-top, 0px))`, `env(safe-area-inset-bottom, 0px)` và `calc(max(var(--bottom-nav-clearance, 72px), var(--audio-player-top, 0px)) + 12px)` cho toast thoát app.

---

### 11.3 Nhóm ưu tiên Low & Vệ sinh cấu hình / Pipeline phát hành (3 mục)

1. **[AND-24] `ReaderSpeechPlugin.speak()` trên Android nhả rồi xin lại `AUDIOFOCUS_GAIN` ở mỗi câu TTS liên tiếp & biến chết trong `StartupActivity`:**
   - `android/app/src/main/java/vn/quangtu/tutam/ReaderSpeechPlugin.java:161, 179, 196-202`: `speak()` gọi `stopCurrent()` -> `releaseAudioFocus()` ngay trước `acquireAudioFocus(id)`, làm nhạc nền của app khác nhấp nháy âm lượng giữa từng câu đọc (tương tự lỗi `[IOS-07]` trên iOS) -> truyền cờ `keepAudioFocus = true` khi nối tiếp câu đọc mới.
   - `android/app/src/main/java/vn/quangtu/tutam/StartupActivity.java:15-21, 39`: dọn 2 trường không còn đọc `firstDrawUptime`, `entranceFinishedAt` và `onEnterAnimationComplete()`.
2. **[IOS-22] Vệ sinh pipeline phát hành iOS & script build:**
   - `.github/workflows/ios-testflight.yml:133, 167`: đang gán cứng `MARKETING_VERSION="1.0.3"` và `--bundle-short-version-string 1.0.3` (trùng bản `1.0.3` đã phát hành trên App Store, sẽ làm lỗi bước upload TestFlight/App Store cho bản `1.0.4`) -> đọc động `MARKETING_VERSION` từ `project.pbxproj` (và tăng lên `1.0.4` khi người dùng ra lệnh đóng gói phát hành).
   - `scripts/patch-ios-info-plist.mjs:13-38`: còn chứa cấu hình Facebook cũ không dùng (`fb2174388996483129`) và chèn chuỗi `<key>CFBundleURLTypes</key>` bằng regex có nguy cơ tạo khóa trùng -> chuyển sang parse `plist` an toàn như `scripts/lib/ios-google-config.mjs`.
   - `scripts/build-mobile.mjs:26`: sửa comparator `.sort(platform => platform === 'ios' ? -1 : 1)` thành `.sort((a, b) => (a === b ? 0 : a === 'ios' ? -1 : 1))`.
   - *(Đồng thời có thể kết hợp hardening biên native đã phân tích tại `R-04`..`R-06`: SHA-256 + `.completeFileProtectionUntilFirstUserAuthentication` cho `DivinationHistoryPlugin` iOS, kiểm tra `url.host` khác rỗng ở `ExternalLinksPlugin.openBrowser` iOS, và adaptive dismiss cho `shareImage` nếu cần).*
3. **[UI-24] Vệ sinh điều hướng lùi & dọn timer nhỏ ở `ca-nhan` và `PhapBaoModal`:**
   - `src/routes/ca-nhan/+page.svelte:565, 586-592, 843`: đổi `window.history.length > 1` sang `canNavigateBack()` từ `$lib/browser/native-back-button` để không lùi ra ngoài app sau khi `location.replace('/')`, và dọn hàm không còn gọi `openFeedbackEmail()`.
   - `src/lib/components/phap-bao/PhapBaoModal.svelte:113-118, 236-238`: lưu ID `setTimeout` của `pasteNotice` và `saveShopeeMsg` để `clearTimeout` khi đóng modal hoặc `onDestroy`.

---

### 11.4 Thứ tự triển khai khuyến nghị cho Đợt 9

1. **Bước 9.1 — Chặn lỗi App Store Review, TCC Crash & Mất thao tác trên iOS (`High`):**
   - Sửa `[IOS-15]` (`PrivacyInfo.xcprivacy` thêm `CA92.1`), `[IOS-16]` (`NSCameraUsageDescription` + localize `NSPhotoLibraryAddUsageDescription`), `[FEAT-16]` (`PhapBaoModal` mở Shopee qua `openExternalBrowser` + giữ nháp nếu lỗi), `[OFF-06]` (chuyển 4 luồng media/comments còn sót sang `openOfflineResponseCache`), `[UI-18]` (kẹp chữ Chép kinh `>= 16px`), `[BRG-10]` (thứ tự đóng modal trước `routeBack`).
2. **Bước 9.2 — Ổn định Khởi động, Media3 Cache, Google Sign-In & Bàn phím ảo (`High`):**
   - Sửa `[AND-16]`, `[AND-17]`, `[AND-18]`, `[AND-19]`, `[IOS-17]`, `[UI-19]`.
3. **Bước 9.3 — Hoàn thiện Luồng nền, Widget, Xóa dữ liệu tài khoản & UI/UX tính năng mới (`Medium`):**
   - Sửa `[AND-20..23]`, `[IOS-18..21]`, `[OFF-07..08]`, `[FEAT-17..20]`, `[UI-20..23]`.
4. **Bước 9.4 — Vệ sinh Pipeline phát hành & Kiểm chứng đồng bộ (`Low` + Gate):**
   - Sửa `[AND-24]`, `[IOS-22]`, `[UI-24]`.
   - Chạy kiểm chứng theo ma trận (`npm run check` -> unit/component/deployment tests liên quan -> `npm test` -> `npm run build:mobile` đồng bộ cả `android/` và `ios/`, tuyệt đối không đóng gói AAB/IPA hay deploy production khi chưa có lệnh của người dùng).
