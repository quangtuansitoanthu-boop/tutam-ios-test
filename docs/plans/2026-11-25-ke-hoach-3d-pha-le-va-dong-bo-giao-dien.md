# Kế Hoạch Nâng Cấp Chất Liệu 3D Pha Lê, Đồng Bộ Giao Diện & Sửa Lỗi Tu Tập

- **Ngày lập:** 2026-11-25 (Asia/Ho_Chi_Minh)
- **Phạm vi:** Dự án `tutam-mobile` (Web Cloudflare, Android, iOS). Tuyệt đối không tác động `tutam-main`.
- **Ngân sách hệ thống:** Thuần CSS/UI + state local → **0 request HTTP · 0 D1 · 0 SQL**; không thêm dependency mới.

---

## 1. Nguyên tắc bắt buộc

1. **Giữ nguyên 100% chức năng, logic, bố cục, hình ảnh, icon và bảng màu hiện có** của các màn ngoài Tu Tập (chỉ bổ sung chất liệu nổi khối 3D pha lê và tăng độ rõ nét chữ).
2. **Bảo vệ vùng đọc:** Vùng đọc kinh sách, PDF, bài tụng và chép kinh giữ nguyên nền giấy tĩnh lặng (trắng / kem / xám / tối / tím), tuyệt đối không phủ bóng 3D.
3. **Tương phản & chống lỗi hiển thị:**
   - Nút nền vàng luôn dùng chữ `var(--on-gold)` (`#24180c`) theo `getdesign.md`.
   - Chữ mô tả phụ trên nền 3D dùng `var(--text2)` rõ nét (thay cho `var(--muted)` nhạt).
   - Mọi chip/nút viên thuốc bắt buộc `flex-shrink: 0` + padding ngang thoáng (không bị co ép/tràn chữ như `Tất cả 64`).
   - Toàn bộ mũi tên quay lại / mở rộng dùng icon SVG mảnh bo tròn (không dùng ký tự Unicode `⌄` / `←` thô).
4. **Hiệu năng & tiếp cận:** Tôn trọng `prefers-reduced-motion: reduce`, vùng chạm tối thiểu `44×44px`, safe area `env(safe-area-inset-*)`, tương thích đầy đủ Sáng/Tối.

---

## 2. Danh sách 9 hạng mục triển khai

### Hạng mục 1 — Shell dùng chung & Header trang con đồng bộ
- **File:** `src/lib/styles/master-shell.css`, `src/lib/styles/ui-refresh.css`, `src/lib/components/layout/SiteHeader.svelte`, `src/routes/huong-dan/+page.svelte`, `src/routes/chinh-sach-bao-mat/+page.svelte`, `src/routes/ca-nhan/+page.svelte`, `src/routes/trich-dan-cua-toi/+page.svelte`, `src/routes/tien-do-tu-tap/+page.svelte`.
- **Nội dung:**
  - Nâng chất liệu nổi khối 3D nhẹ cho nút tròn Header, viên thuốc tab đang chọn trên Bottom Nav và nút CTA chính.
  - **Header trang con 3 cột đối xứng:**
    - Trái: nút tròn 3D **Quay lại (`‹`)** (icon SVG `20×20`, vùng chạm ≥ 44px) đặt ngay trên thanh tiêu đề.
    - Giữa: **Logo sen + `Tu Tập Phật Pháp`** căn chính giữa.
    - Phải: nút Sáng/Tối + Chuông thông báo.
  - Bỏ hàng nút `< Quay lại` thừa nằm bên dưới tiêu đề trên toàn bộ các trang con (*Giới thiệu về tác giả · Cài đặt ứng dụng & các mục con · Tài khoản · Hướng dẫn tu học · Hướng dẫn sử dụng app · Chính sách bảo mật · Cảm nhận đồng tu · Liên hệ & Góp ý · Tiến độ tu tập · Trích dẫn của tôi*).
  - **Căn giữa tiêu đề & phụ đề** các trang con cho cân đối ngay dưới Logo ở giữa thanh tiêu đề.

### Hạng mục 2 — Trang chủ (`/`)
- **File:** `src/lib/styles/home-action-banner.css`, `src/routes/+page.svelte` (và các banner thành phần liên quan).
- **Nội dung:**
  - Giữ nguyên bảng màu hiện có (cam Pháp Bảo `#ce7600→#77340d`, xanh Ăn chay `--vegan-green`, nền kem-vàng Lịch & Kinh Pháp Cú).
  - Thêm bề mặt bóng 3D, viền sáng cạnh trên, gờ nổi cạnh dưới và độ nhún vật lý khi chạm.

### Hạng mục 3 — Kinh sách, Pháp thoại, Chi tiết Album & Trình phát mở rộng
- **File:** `src/lib/styles/library.css`, `src/routes/kinh-sach/+page.svelte`, `src/routes/phap-thoai/+page.svelte`, `src/lib/components/audio/AudioCatalog.svelte`, `src/lib/components/audio/AudioMiniPlayer.svelte`.
- **Nội dung:**
  - Giữ nguyên bảng màu, bố cục và ảnh bìa cover.
  - Thêm chất liệu 3D cho thẻ sách, thẻ album, khung bìa, nút Lọc / Top 10 / chip lọc (`flex-shrink: 0`) / nút Phát tròn vàng (`var(--on-gold)`) / thanh mini-player / Chi tiết Album & Trình phát mở rộng (`pt-fp-sheet`).
  - Tăng tương phản chữ phụ sang `var(--text2)` (tên giảng sư, lượt phát, đồng hồ thời gian, tab *Danh sách*).
  - Giữ nguyên vùng đọc sách/PDF nền giấy tĩnh lặng.

### Hạng mục 4 — Cá nhân (`/ca-nhan`)
- **File:** `src/routes/ca-nhan/+page.svelte`.
- **Nội dung:**
  - **Đồng bộ khung chào đồng tu (`.cn-welcome-banner`)** 1:1 với `HomeGreetingHeader.svelte` ở Trang chủ (avatar 52px có vòng `avatar-ring` + huy hiệu góc dưới phải · `Xin chào, [Tên]` · pill danh hiệu xanh + badge vai trò gọn).
  - Nâng chất liệu 3D cho 4 ô *Hành trình của bạn* và các thẻ menu lớn (giữ nguyên màu hiện có, chữ mô tả dùng `var(--text2)` rõ nét).
  - **Gọn lại trang *Liên hệ & Góp ý*:** Bỏ 2 thẻ **Messenger Tác Giả** và **Facebook Tác Giả** (vì đã có trong *Giới thiệu về tác giả*), cập nhật mô tả ngắn ngoài menu cho khớp.

### Hạng mục 5 — Tiến độ tu tập (`/tien-do-tu-tap`)
- **File:** `src/lib/components/practice/community/PracticeProgressDashboard.svelte`, `src/lib/components/practice/community/PracticeCommunityPublic.svelte`.
- **Nội dung:**
  - **Chuẩn hóa toàn bộ cỡ chữ theo hệ thống token** (`--font-app`, `--font-size-section-title`, `--font-size-card-title`, `--font-size-body`, `--font-size-label`, `--font-size-meta`) để hết lệch cỡ giữa tiêu đề/phụ đề với phần tên, huy hiệu và thẻ thống kê, co giãn đúng theo `--ui-font-scale`.
  - Nâng chất liệu 3D cho các thẻ thống kê (*Chuỗi ngày · Tổng số biến · Tổng số phiên*), giữ nguyên bảng màu hiện có.

### Hạng mục 6 — Chế độ Tu Tập: Bổ sung "Số biến mục tiêu" trong Tùy chỉnh
- **File:** `src/lib/components/practice/reader/PracticeSession.svelte`.
- **Nội dung:**
  - Bổ sung dòng **Số biến mục tiêu** đặt ngay **trước dòng "Cỡ chữ"** trong bảng *"Tùy chỉnh hiển thị & hành trì"*.
  - **Mặc định:** `Tự do` (`0`), các mốc tùy chọn: `Tự do · 1 · 3 · 7 · 21 · 49 · 108 biến`.
  - Áp dụng cho cả Kinh Phật, Trì chú và Nghi thức; hiển thị tiến độ `x/y biến` và thông báo hoàn mãn khi `goal > 0`.
  - Nâng độ nổi 3D nhẹ cho các nút công cụ, swatch nền & bảng tùy chỉnh (giữ nền giấy đọc kinh tĩnh lặng).

### Hạng mục 7 — Các màn hình thực hành phía trong
- **File:** `src/lib/components/practice/dialog/MeditationChooser.svelte`, `src/lib/components/practice/rosary/RosaryScreen.svelte`, `src/lib/components/practice/le-phat/LePhatScreen.svelte`, `src/routes/tu-tap/an-chay/+page.svelte`.
- **Nội dung:**
  - Giữ nguyên 100% bố cục, bảng màu và ảnh thật (bao gồm ảnh hạt Kim Cang Bồ Đề `/images/rosary/hat-kim-cang-bo-de-clean-20261023.webp` và hiệu ứng trượt hạt).
  - Thêm chất liệu 3D nổi khối cho thẻ, nút tùy chọn, nút đếm/phát và đồng bộ nút thoát dùng icon mũi tên SVG.

### Hạng mục 8 — Giữ giới thanh tịnh, Thọ Bát quan trai giới & Hướng dẫn Quán chiếu thiện ác
- **File:** `src/lib/components/practice/thanh-tinh/PreceptPracticeScreen.svelte`, `src/lib/components/practice/thanh-tinh/DailyPreceptObservance.svelte`, `src/lib/components/practice/thanh-tinh/EightPreceptsPanel.svelte`, `src/lib/components/practice/personal/ReflectionGuide.svelte`.
- **Nội dung:**
  - Nâng cấp đồng bộ cả **Giữ giới thanh tịnh (Ngũ giới & Thập thiện)** và **Thọ Bát quan trai giới** lên giao diện **3D Pha lê** (quả cầu đồng hồ 24h pha lê 3D nổi khối với vòng tiến độ vàng mượt, thẻ thời gian *Bắt đầu / Kết thúc* 3D, nút 3D, thống nhất font `--font-app`, giữ nguyên màu kem-vàng & bố cục hiện có).
  - Bổ sung cụm nút **tăng/giảm cỡ chữ (`A−` / `A+`)** (vùng chạm ≥ 44×44px, lưu trong `localStorage`) cho *Hướng dẫn Quán chiếu thiện ác*, *Giữ giới thanh tịnh* và *Thọ Bát quan trai giới*.

### Hạng mục 9 — Tách riêng điểm danh Không tà dâm / Không dâm dục ngay trong giao diện Xả giới
- **File:** `src/lib/components/practice/thanh-tinh/DailyPreceptObservance.svelte`, `src/lib/components/practice/thanh-tinh/EightPreceptsPanel.svelte`, `src/lib/components/practice/thanh-tinh/PreceptsPanel.svelte`, `src/lib/browser/precept-companion-storage.ts`, `src/routes/tu-tap/+page.svelte`.
- **Nội dung:**
  - Trong giao diện **Xả giới** của cả **Giữ giới thanh tịnh (Ngũ giới & Thập thiện)** và **Thọ Bát quan trai giới**, cho phép người dùng **điểm danh / tự xác nhận trực tiếp** mục *Không tà dâm / Không dâm dục* ngay tại chỗ giống như các giới khác, **không cần chuyển sang màn hình Tiết dục bảo thân**.
  - Tách riêng hoàn toàn luồng xác nhận xả giới khỏi công cụ *Tiết dục bảo thân*; giữ nguyên dữ liệu, lịch sử và owner độc lập của *Tiết dục bảo thân*.
  - Áp dụng TDD: viết unit/component test xác minh điểm danh trực tiếp mục Không tà dâm / Không dâm dục hoàn tất xả giới bình thường và không ghi đè dữ liệu Tiết dục bảo thân.

---

## 3. Tiêu chí kiểm tra & bàn giao

1. Chạy unit test cho các hạng mục mới và test hồi quy liên quan (`vitest`).
2. Chạy `npm run check` (0 errors, 0 warnings).
3. Chạy `npm run build:mobile` và `npx cap sync android` để đồng bộ cả iOS (`ios/App/App/public`) và Android (`android/app/src/main/assets/public`).
4. Ghi nhật ký bàn giao tại `docs/session-logs/`.
5. Không build APK hay deploy production Cloudflare trừ khi người dùng yêu cầu riêng.
