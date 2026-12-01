# Engineering & Coding Standards — Quy tắc Lập Trình TuTam Mobile (Antigravity & Gemini)

Tài liệu này là **nguồn sự thật tối thượng (Single Source of Truth)** về quy chuẩn kỹ thuật, kỷ luật lập trình, ranh giới kiến trúc và quy trình làm việc cho trợ lý AI (Antigravity / Gemini) và lập trình viên trong dự án **TuTam Mobile**.
Bộ quy tắc này được kế thừa và đồng bộ trực tiếp từ các quy chuẩn cốt lõi của dự án chính **tutam-main** (`AGENTS.md`, `docs/code-standards.md`) kết hợp với các đặc thù nền tảng di động của **tutam-mobile** (Svelte 5 Runes, Capacitor 7, Cloudflare Workers/D1/R2, Web/Android/iOS).

---

## 0. NGUYÊN TẮC VÀNG & ĐIỀU RĂN TỐI THƯỢNG (THE IRON LAWS)

1. **Bảo vệ tuyệt đối dự án `tutam-main`:**
   - Mọi thao tác chỉnh sửa chỉ được thực hiện trong phạm vi thư mục `tutam-mobile`.
   - Tuyệt đối **KHÔNG** sửa, xóa, ghi đè hoặc gây ảnh hưởng trực tiếp hay gián tiếp đến thư mục/dự án `tutam-main`.
   - Chỉ tham khảo/đọc `tutam-main` khi cần; không bao giờ tự ý sửa đổi khi chưa có sự cho phép rõ ràng từ người dùng.
2. **Đọc trước, sửa sau:**
   - Trước khi sửa bất kỳ file nào, bắt buộc đọc file liên quan và tất cả file import/sử dụng nó. Không bao giờ đoán mò cấu trúc.
3. **Phương pháp gỡ lỗi có hệ thống (`systematic-debugging`):**
   - *NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST* (Không sửa code khi chưa tìm ra nguyên nhân gốc).
   - Tuyệt đối không thử hú họa, đoán mò hoặc fix tạm ở phần ngọn (symptom fix).
   - Quy trình: (1) Thu thập log & stack trace -> (2) Cô lập phạm vi -> (3) Đặt giả thuyết & Kiểm chứng -> (4) Sửa tối giản, đúng bản chất.
4. **Phát triển theo hướng kiểm thử (`test-driven-development`):**
   - *NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST* (Không viết code tính năng nếu chưa có test thất bại).
   - Chu trình Red-Green-Refactor: (1) Red: viết test định nghĩa hành vi và xác nhận test FAIL -> (2) Green: viết code tối thiểu để PASS -> (3) Refactor: tối ưu, dọn sạch code nhưng test vẫn pass.
5. **Xác minh thực tế trước khi khẳng định (`verification-before-completion`):**
   - *EVIDENCE BEFORE ASSERTIONS ALWAYS* (Bằng chứng thực tế luôn đi trước lời khẳng định).
   - Tuyệt đối không khẳng định "đã xong", "code chạy tốt" nếu chỉ dựa trên phỏng đoán. Phải chạy lệnh kiểm tra thực tế trong terminal và kiểm tra kết quả pass thành công.
6. **Thay đổi nhỏ nhất đủ giải quyết vấn đề (Minimal Diff):**
   - Không tự ý refactor, đổi tên, format lại code ngoài phạm vi yêu cầu.
7. **Không tự thêm dependency:**
   - Cần thư viện mới → dừng lại, giải trình lý do + các giải pháp thay thế, chờ người dùng phê duyệt rõ ràng.
8. **Không bịa API:**
   - Khi không chắc chắn về API của Svelte 5, Capacitor 7, Cloudflare D1/R2 hay thư viện khác: đọc `node_modules`, đọc tài liệu trong repo hoặc hỏi người dùng. Không viết theo trí nhớ.
9. **Chống hồi quy là điều kiện hoàn tất (Anti-Regression):**
   - Mọi thay đổi phải bảo toàn contract, dữ liệu và hành vi cũ của bản app đã phát hành trên thiết bị người dùng.
10. **Tối ưu request D1 & Backend Cloudflare:**
    - Tính toán số request HTTP, số lần gọi D1, số câu SQL và rows đọc/ghi trước khi viết code.
11. **Không lãng phí tài nguyên & ngữ cảnh:**
    - Tận dụng component, helper, API có sẵn trước khi viết mới. Chỉ tìm kiếm có mục tiêu, không nạp toàn bộ repo vào context.
12. **Quy tắc Build & Sync (Không build bừa, luôn luôn sync):**
    - **Không cần lúc nào cũng build:** Chỉ chạy lệnh đóng gói native Gradle (`bundleRelease`, `assembleRelease`) sinh file APK/AAB hoặc IPA khi người dùng nói rõ "build" hoặc yêu cầu tạo file cài đặt/phát hành.
    - **Nhắc cập nhật phiên bản Cloudflare (bắt buộc):** Mỗi khi build AAB hoặc đẩy mã lên GitHub để build IPA tải lên Apple Store, phải nhắc trực tiếp người dùng nhớ cập nhật `NATIVE_APP_UPDATES` để app cũ hiện khung nhắc cập nhật. Cập nhật riêng Android/iOS khi bản mới đã thực sự có trên Store; nếu đang chờ duyệt, nhắc thực hiện sau khi lên Store. Theo mục 5 và 5d của [AGENTS.md](AGENTS.md); lời nhắc không tự cấp quyền thay đổi production.
    - **Luôn luôn sync Android & iOS sau khi sửa xong bất kỳ lỗi nào:** Sau khi hoàn thành sửa bất kỳ lỗi nào (bugfix, UI, tính năng), BẮT BUỘC phải chạy `npm run build:mobile` (hoặc `npx cap sync`) để đồng bộ ngay lập tức toàn bộ mã nguồn web đã sửa vào hai thư mục native (`android/app/src/main/assets/public/` và `ios/App/App/public/`). Đảm bảo code native luôn ở trạng thái mới nhất.
13. **Sửa đúng phần được yêu cầu & báo cáo khi có nhiều nhược điểm:**
    - Khi người dùng yêu cầu sửa phần nào, chỉ sửa đúng phần đó; tuyệt đối không làm ảnh hưởng, không động đến phần khác ngoài phạm vi.
    - Nếu nhận thấy việc sửa phần này phát sinh nhiều nhược điểm, rủi ro hoặc tác dụng phụ đáng kể, phải báo cáo rõ lại cho người dùng trước khi thực hiện hoặc mở rộng phạm vi.

---

## 1. TECH STACK CHUẨN (CẤM TỰ Ý ĐỔI)

- **Frontend Framework:** Svelte 5 (sử dụng 100% cú pháp Runes) + SvelteKit 2.
  - Web: `@sveltejs/adapter-cloudflare` (giữ SSR trên Web).
  - Mobile: `@sveltejs/adapter-static` khi `CAPACITOR_BUILD=1` (SPA tĩnh xuất vào thư mục `build/`).
  - Không đặt `ssr = false` trên toàn dự án.
- **Mobile Container:** Capacitor 7 (`@capacitor/core`, `@capacitor/android`, `@capacitor/ios`).
- **Ngôn ngữ:** TypeScript 5 (Strict mode theo `tsconfig.json`). Giữ các module JS hiện có, không tự convert ngoài nhiệm vụ.
- **Package Manager:** `npm` + `package-lock.json`, Node.js 24. Chỉ dùng một loại, không tạo/cập nhật lockfile khác; không tự xóa lockfile có sẵn.
- **Backend / Cloud Services:** Cloudflare Workers (SvelteKit server endpoints) + D1 (SQLite serverless) + R2 (Storage); scheduled Worker riêng tại `src/jobs/`.
- **Styling:** CSS variables tại `src/lib/styles/tokens.css` và `docs/design-guidelines.md`.
- **State & Server Cache:** Svelte 5 Class Stores + `@tanstack/svelte-query` (query keys quản lý tập trung tại `src/lib/browser/server-state.ts`).
- **Testing:** Vitest (Unit/Integration) + Playwright (E2E).

---

## 2. CẤU TRÚC THƯ MỤC & RANH GIỚI TRÁCH NHIỆM

```
src/
├── routes/                  # SvelteKit routes (+page, +layout, +server API)
│   ├── api/v1/              # RESTful API endpoints (chạy trên Cloudflare Worker)
│   ├── (app)/               # Các trang tính năng chính của ứng dụng
│   └── (auth)/              # Luồng đăng nhập, xác thực OAuth
├── lib/
│   ├── components/          # UI Components tái sử dụng (không import Capacitor trực tiếp)
│   │   ├── layout/          # MasterShell, SiteHeader, SiteFooter, MobileBottomNav
│   │   └── admin/           # Shared editor, article editor
│   ├── stores/              # Global state dạng Svelte 5 runes (*.svelte.ts)
│   ├── browser/             # Lớp bọc Native/Browser API, lifecycle, query keys (luôn có web fallback)
│   ├── domain/              # Logic nghiệp vụ thuần (Pure functions, không dính UI/DB)
│   ├── server/              # Server-only: auth, db/migrations, repositories, services
│   ├── contracts/           # Zod schemas & TypeScript DTOs dùng chung Client-Server
│   ├── i18n/                # Ngôn ngữ, bản dịch và localization
│   ├── styles/              # tokens.css, global.css và CSS theo module
│   ├── utils/               # Helper thuần túy, không phụ thuộc UI
│   └── types/               # Kiểu dữ liệu TypeScript dùng chung
static/                      # Asset tĩnh (icon, splash, fonts)
android/ & ios/              # Native project do Capacitor sinh (hạn chế sửa tay)
src/jobs/                    # Scheduled Worker độc lập
docs/                        # Toàn bộ tài liệu kiến trúc, API contract, session logs
```

### Ranh giới nghiêm ngặt:
- **Client tuyệt đối không import `$lib/server/*`** hoặc chứa secret/credential Cloudflare.
- **UI Components không import trực tiếp `@capacitor/*`**: Luôn gọi qua lớp abstraction tại `$lib/browser/`.
- **Domain Logic là pure**: Logic nghiệp vụ nằm tại `$lib/domain/`, độc lập hoàn toàn với Svelte UI và D1 database.
- **MasterShell sở hữu shell**: `src/routes/+layout.svelte` sở hữu chrome dùng chung, session bootstrap, PWA registration; route con chỉ quản lý nội dung của riêng nó.

---

## 3. QUY TẮC SVELTE 5 (RUNES ONLY)

1. **Chỉ dùng cú pháp Runes:**
   - State: `$state(...)`, `$state.raw(...)` cho dữ liệu lớn không cần deep reactivity.
   - Derived: `$derived(...)`, `$derived.by(...)`. Luôn ưu tiên dùng `$derived` thay vì `$effect`.
   - Props: `let { prop1, prop2 = defaultValue }: Props = $props();`.
   - Effect: `$effect(...)` chỉ dùng khi tương tác với ngoại cảnh (DOM, timer, native listener). Bắt buộc phải có cleanup `return () => { ... }`.
2. **Cấm trộn cú pháp Svelte 4:** Tuyệt đối không dùng `export let`, không dùng reactive declarations `$:`.
3. **Kích thước component:** Giữ component nhỏ gọn (< 200 dòng). Vượt quá ngưỡng này cần chủ động đề xuất tách nhỏ.
4. **Tránh can thiệp DOM thủ công:** Ưu tiên dùng `bind:`, Svelte actions, hoặc cấu trúc điều kiện `{#if}`, `{#each}`.
5. **Danh sách phải có key:** Mọi vòng lặp `{#each}` đều phải có key định danh: `{#each items as item (item.id)}`.
6. **Môi trường trình duyệt an toàn:** Không truy cập `window`, `document`, `localStorage` trong lúc render SSR. Chỉ dùng trong `onMount` hoặc sau `if (browser)`.
7. **Bảo mật render:** Tuyệt đối không dùng `{@html}` với dữ liệu từ người dùng hoặc nguồn không đáng tin cậy.

---

## 4. QUY CHUẨN THIẾT KẾ UI/UX, DUYỆT THIẾT KẾ & TRÌNH BÀY NỘI DUNG

### 4.1 Duyệt UI/UX trước khi code (Bắt buộc)
- **Duyệt trước khi code mọi chức năng mới có giao diện, kể cả nhỏ:** Tạo bản xem trước trực quan (mockup hoặc prototype tách biệt) theo hệ thống thiết kế hiện có, thể hiện bố cục mobile/desktop, nội dung chính, luồng thao tác và các trạng thái (loading/error/empty).
- Trình người dùng duyệt và **chờ xác nhận rõ ràng** trước khi triển khai bất kỳ code nào vào ứng dụng (kể cả UI, API hay service liên quan). Không coi sự im lặng là đồng ý.
- **Bám sát bản duyệt:** Giữ đúng bố cục, tokens, nội dung, điều hướng, trạng thái responsive đã chốt; không tự ý "sáng tạo" hay đổi thiết kế ngoài bản duyệt.

### 4.2 Tokens & Chống rập khuôn (Anti-AI Slop)
- **Nguồn sự thật thiết kế:** Đọc `getdesign.md` và dùng CSS variables tại `src/lib/styles/tokens.css` kết hợp `docs/design-guidelines.md`.
- **Cấm hardcode:** Mọi màu sắc, cỡ chữ, radius, shadow, khoảng cách phải dùng CSS variables (ví dụ: `var(--color-primary)`, `var(--radius-md)`). Font chữ giao diện dùng `var(--font-app)`.
- **Chống rập khuôn (Anti-AI Slop):** Tránh các giao diện tím gradient rập khuôn vô hồn, bo góc thiếu kiểm soát, căn giữa đơn điệu. Màu sắc và typography phải trang nhã, ấm áp, sâu sắc, đúng tinh thần Tu Tâm.

### 4.3 Chuẩn Mobile bắt buộc (Quy tắc Mobile luôn thắng)
- **Safe Area:** Tôn trọng notch, tai thỏ, thanh điều hướng với `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`.
- **Vùng chạm (Touch Target):** Tối thiểu **44×44px** cho mọi nút bấm, link hoặc icon tương tác.
- **Bàn phím ảo:** Input tự động cuộn hiển thị rõ ràng, không bị bàn phím che khuất.
- **Không phụ thuộc hover:** Mọi tương tác phải hoạt động hoàn hảo bằng thao tác chạm (tap/touch).
- Mọi màn hình phải hiển thị tốt ở cả Light Mode và Dark Mode (`data-theme="dark"`).

### 4.4 Trình bày nội dung kinh, chú, nghi thức & Trích dẫn kinh điển
- **Khổ kệ, thơ, lời tán tụng:** Viết thành từng dòng: **căn giữa**, giữ đúng thứ tự dòng và cách chia khổ; không gộp thành văn xuôi.
- **Đoạn văn xuôi, hướng dẫn, giải thích:** **Căn đều hai bên**.
- **Tiêu đề:** **In đậm và căn giữa**, kế thừa font đọc `var(--font-app)`.
- **Không chèn link web** vào nội dung hiển thị của kinh, chú hoặc nghi thức.
- **Bỏ ký hiệu chuông `(C)`** khỏi nội dung hiển thị; giữ nguyên số lần thực hành khác trong ngoặc.
- **Nội dung trong ngoặc đơn phải in nghiêng cả dấu ngoặc:** `*(3 lần)*`, `*(1 lạy)*`.
- **Trích dẫn kinh điển Phật giáo:** Lời phát nguyện/đại nguyện của chư Phật, Bồ Tát phải chép nguyên văn từ bản kinh đối chiếu (ưu tiên bản Việt dịch của **HT Thích Trí Tịnh**). Không tự viết lại rồi trình bày như lời kinh. Không bịa lời kinh, không diễn ý thành nguyên văn.

---

## 5. CAPACITOR & NỀN TẢNG HYBRID (WEB, ANDROID, IOS)

1. **Nhận diện nền tảng chuẩn:** Dùng `Capacitor.isNativePlatform()` và `Capacitor.getPlatform()`. Tuyệt đối cấm đoán qua `navigator.userAgent`.
2. **Lớp trừu tượng native (`src/lib/browser/`):** Luôn có **fallback cho web** (ví dụ: Native Share -> Web Share API -> Copy Clipboard). Bọc mọi lệnh gọi plugin trong `try/catch`.
3. **Quyền hạn (Permissions):** Với quyền thông báo, xin quyền khi mở app lần đầu sau khi cài đặt hoặc khi nhận thấy quyền thông báo chưa kích hoạt; các quyền khác xin Just-in-Time (khi bắt đầu dùng). Cập nhật đủ `AndroidManifest.xml` và `Info.plist`.
4. **Điều hướng:** Bắt nút Back cứng của Android (`@capacitor/app` `backButton`). Dùng `goto()` của SvelteKit, cấm `window.location.href`.
5. **Cấu hình:** `capacitor.config.ts` là nguồn duy nhất. Cấm live reload (`server.url`) trên bản release. Không đổi `appId` (`vn.quangtu.tutam` / `com.tutam.app`).
6. **Quy tắc Build & Sync bắt buộc:**
   - **Chỉ build khi có yêu cầu:** Không tự ý chạy lệnh đóng gói native Gradle (`bundleRelease`, `assembleRelease`) sinh file APK/AAB trừ khi người dùng nói rõ "build" hoặc yêu cầu tạo file cài đặt/phát hành.
   - **Luôn luôn sync Android & iOS sau khi sửa xong lỗi:** Sau khi hoàn thành sửa bất kỳ lỗi nào (bugfix, UI, tính năng), BẮT BUỘC phải chạy `npm run build:mobile` (hoặc `npx cap sync`) để đồng bộ ngay lập tức toàn bộ mã nguồn web đã sửa vào hai thư mục native (`android/app/src/main/assets/public/` và `ios/App/App/public/`). Đảm bảo code native luôn ở trạng thái mới nhất.
7. **Quy chuẩn tự động kiểm tra bản cập nhật Store (In-App Store Update Check):**
   - **Tự động kích hoạt:** Khi người dùng mở app native (cold start) hoặc đưa app từ nền lên foreground, app tự động kiểm tra phiên bản mới trên Store một cách âm thầm (background check).
   - **Ngân sách 0 D1 & Tối ưu Request:** Cơ chế kiểm tra cập nhật tuyệt đối không được truy vấn cơ sở dữ liệu D1 (**0 D1, 0 SQL, 0 row đọc/ghi**). Endpoint `/api/app-version` chạy hoàn toàn trên bộ nhớ Worker. Trên thiết bị native, chỉ gửi đúng **1 HTTP GET request (~200 bytes)** với timeout tối đa 4 giây; trên web tăng **0 request**.
   - **Không làm gián đoạn & không mở đè nhau:** Việc kiểm tra không chặn luồng khởi động app. Nếu mất mạng hoặc API lỗi, tự động bỏ qua trong im lặng. Khi bản đang cài thấp hơn bản mới nhất trên Store (Google Play / App Store), hộp thoại cập nhật sẽ hiện mỗi lần mở app kèm link trực tiếp đến Store; luôn xếp hàng tuần tự (ưu tiên hiện hộp thoại Cập nhật Store trước, đóng xong mới hiện hộp thoại Quyền thông báo nếu chưa cấp đủ quyền — tuyệt đối không mở đè nhau).
   - **Đồng bộ Cloudflare ngay khi phát hành Store (tách riêng phiên bản Android & iOS):** Mỗi khi đưa bản mới lên Google Play hoặc Apple App Store, bắt buộc cập nhật đồng thời cấu hình phiên bản trên Cloudflare (`NATIVE_APP_UPDATES` cho `/api/app-version`, gồm `version`, `build` cho Android và `storeUrl` chuẩn). **Đặc biệt lưu ý: số phiên bản Google Play (`android/app/build.gradle`: `versionName`/`versionCode`) và Apple App Store (`ios/App/App.xcodeproj/project.pbxproj`: `MARKETING_VERSION`) là ĐỘC LẬP và khác nhau** — chỉ cập nhật đúng nhánh nền tảng vừa phát hành theo đúng bản đang live trên từng cửa hàng, tuyệt đối không sao chép nhầm số phiên bản Android sang iOS hoặc ngược lại (tránh gây vòng lặp báo cập nhật sai). *(Mọi thao tác đụng production Cloudflare vẫn thực hiện có kiểm soát theo lệnh phát hành của người dùng.)*

---

## 6. BACKEND CLOUDFLARE (D1, R2, WORKERS) & NGÂN SÁCH TRUY VẤN

### 6.1 Ngân sách D1 bắt buộc
- **UI thuần túy tăng 0 request API và 0 câu SQL D1:** Đổi màu, đổi layout, mở tab/modal không kích hoạt fetch mới.
- **Lập ngân sách trước khi code:** Xác định: HTTP Requests, Lượt gọi D1, Số SQL queries, Rows đọc/ghi, Cache/Invalidation.

### 6.2 Chuẩn mực SQL & D1
- **100% Prepared Statements** với `.bind()` chống SQL Injection.
- **Cấm `SELECT *` mới:** Chỉ lấy đúng các cột cần thiết.
- **Chống N+1:** Tuyệt đối không query trong vòng lặp. Dùng `JOIN`, `IN (...)`, hoặc `db.batch()`.
- **Bắt buộc phân trang:** Mọi danh sách phải có `limit` và pagination/cursor. Không bao giờ quét toàn bảng (`COUNT(*)` không giới hạn).
- **Cache có TTL:** Cache dữ liệu ít thay đổi ở tầng phù hợp kèm chiến lược invalidation rõ ràng.

### 6.3 State & Storage Client
- **Single Source of Truth:** QueryClient duy nhất do root sở hữu. Query keys tập trung tại `src/lib/browser/server-state.ts`.
- **Tránh refetch lúc Hydrate:** Dùng `initialData` từ route data để hydrate TanStack Query.
- **Debounce & Cancel:** Tìm kiếm/lọc server phải debounce và cancel request cũ (`AbortController`).
- **Offline & Storage:** Không lưu token/secret vào `localStorage`. Dùng HttpOnly Session Cookies. Dữ liệu offline qua wrapper tại `$lib/browser/storage.ts`.

---

## 7. BẢO MẬT HỆ THỐNG & QUẢN LÝ LỖI

1. **Bảo mật Secret:** Tuyệt đối không đưa API Key, Secret, Private Key vào code client hay biến môi trường `PUBLIC_*`.
2. **Xác thực & Phân quyền:**
   - Cookie HttpOnly, Secure, SameSite=Lax.
   - Server phải kiểm tra ownership trên từng tài nguyên, không tin tưởng client ID.
   - Bắt buộc kiểm tra token CSRF đối với mọi mutation request (POST, PUT, DELETE, PATCH).
3. **Validate đầu vào:** Dùng Zod schema trong `src/lib/contracts/` kiểm tra toàn bộ body, query param và route param.
4. **Quản lý lỗi & Log:**
   - Phân biệt lỗi 4xx (người dùng) và 5xx (hệ thống). Thông báo thân thiện cho người dùng.
   - Không nuốt lỗi im lặng trong `try/catch`.
   - Tuyệt đối không log token, mật khẩu, PII. Dọn sạch `console.log` thử nghiệm.

---

## 8. MA TRẬN KIỂM TRA THEO PHẠM VI & RỦI RO (VERIFICATION MATRIX)

Trước khi báo hoàn tất, bắt buộc chạy kiểm tra tương xứng theo ma trận:

| Phạm vi thay đổi | Kiểm tra tối thiểu |
|---|---|
| **Tài liệu / comment** (không đổi hành vi) | Kiểm tra nội dung, diff và khoảng trắng; không chạy test/build app. |
| **CSS / chữ / bố cục cục bộ** (không đổi dữ liệu/lifecycle) | Trực quan trên mobile/desktop và light/dark; chạy `npm run check` nếu sửa Svelte/TS; không bắt buộc test core/build. |
| **Logic domain cục bộ** (API, service nội bộ) | Chạy test đúng owner và caller bị ảnh hưởng + `npm run check`; chạy `npm run build` nếu ảnh hưởng bundle/SSR. |
| **Rủi ro cao** (auth, session, storage, shared shell, schema/migration, contract) | Test hồi quy đúng rủi ro + `npm test` (toàn bộ core gate: check + build + unit + server + pwa + jobs); test E2E journey liên quan. |
| **Chuẩn bị phát hành** | `npm run test:release` (toàn bộ core + Playwright E2E). |

---

## 9. QUY TRÌNH PHỐI HỢP, PHÂN LUỒNG & NHẬT KÝ PHIÊN

### 9.1 Phân luồng công việc (Sub-agents)
- Mặc định sử dụng 1 luồng chính điều phối. Khi có nhiều đầu việc độc lập, chủ động phân chia cho các luồng phụ (tối đa 20 luồng).
- Mỗi file hoặc owner chỉ có 1 luồng chịu trách nhiệm ghi tại một thời điểm.
- **Chỉ duy nhất 1 luồng điều phối được chạy build, sync hoặc gate toàn dự án**, tránh tranh chấp output và runtime.

### 9.2 Nhật ký bàn giao bắt buộc (`docs/session-logs/`)
- Mọi phiên làm việc đều phải tạo hoặc cập nhật log `.txt` tại `docs/session-logs/YYYY-MM-DD_HH-mm-ss_<chu-de>.txt` theo giờ Việt Nam (`Asia/Ho_Chi_Minh`).
- Ghi nhận: Thời gian, phạm vi, quyết định đã chốt, file đã sửa, kết quả lệnh kiểm tra thực tế (pass/fail), blocker và bước tiếp theo cụ thể. Không lưu secret/token vào log.
- Cuối báo cáo, dẫn đường link tới file log đã cập nhật.

---

## 10. NHỮNG ĐIỀU TUYỆT ĐỐI KHÔNG TỰ Ý LÀM

1. Không sửa, xóa, ghi đè hoặc gây ảnh hưởng đến dự án `tutam-main`.
2. Không nâng cấp major version của Svelte, SvelteKit, Capacitor hoặc plugin cốt lõi.
3. Không thay đổi cấu trúc thư mục dự án, package manager (`npm`), hoặc bundler (`Vite`).
4. Không tự ý xóa file, xóa tính năng hoặc xóa test có sẵn.
5. Không thay đổi cấu trúc bảng D1 (migration/schema) khi chưa được duyệt kế hoạch tương thích ngược.
6. Không thay đổi `appId` (`vn.quangtu.tutam` / `com.tutam.app`) hoặc signing keys.
7. Không chạy `wrangler` với cờ `--remote` hoặc deploy production khi chưa có yêu cầu.
8. Không tự ý thêm thư viện bên ngoài (dependencies).
