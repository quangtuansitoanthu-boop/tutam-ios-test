---
title: Kế hoạch Nâng cấp Mobile & Trải nghiệm Trình phát Pháp Thoại (Tu Tập)
description: (1) Nâng cấp MiniPlayer 2 nút mũi tên lên/xuống to tròn & ẩn thanh phát; (2) Màn hình khóa & âm thanh chạy ngầm; (3) Widget màn hình chính Lịch âm & Nhắc nhở tu tập
status: pending
priority: P1
effort: medium
branch: main
tags: [audio, mobile, lockscreen, notification, widget, svelte, capacitor, android, ios]
created: 2026-10-21
---

# Kế hoạch Nâng cấp Mobile & Trải nghiệm Trình phát Pháp Thoại (Tu Tập)

## Trạng thái

Chờ phê duyệt thực hiện.

## Bối cảnh & Yêu cầu người dùng

1. **Giao diện thanh MiniPlayer khi chuyển tab:**
   - Khi mở Pháp thoại và chuyển qua tab khác (Home, Sách, Lịch...), thanh mini player hiện ở phía dưới.
   - Bổ sung **nút mũi tên hướng xuống (Chevron Down)** để khi bấm vào sẽ ẩn thanh phát âm thanh (âm thanh vẫn chạy trong nền).
   - Làm lại **2 nút mũi tên Lên & Xuống**: Tăng kích thước (to hơn, dễ bấm ngón tay) và **bo hình tròn ngoài** (nền & viền tròn rõ ràng, hài hòa phong cách Phật giáo).
   - Có nút tròn nổi nhỏ (Floating Pill) ở góc để bấm khôi phục thanh phát khi muốn mở lại.
2. **Giao diện Màn hình khóa & Chạy ngầm:**
   - Hiển thị widget Media ngoài màn hình khóa/thanh thông báo (ảnh bìa, tên bài, tên giảng sư, Play/Pause).
   - Cấp quyền Foreground Service Media Playback cho Android & Audio Session cho iOS để không bị ngắt tiếng khi tắt màn hình.
3. **Widget Màn hình chính (Home Screen App Widget):**
   - Ghim widget ra màn hình nền điện thoại để xem Lịch âm, Can chi, Ngày Thập Trai (ăn chay), Ngày Vía Phật/Bồ Tát mà không cần mở app.

## Touchpoints

- `src/lib/components/audio/AudioMiniPlayer.svelte`: Nâng cấp giao diện nút mũi tên lên/xuống, logic ẩn/hiện và nút tròn khôi phục.
- `src/lib/components/layout/MasterShell.svelte`: Điều chỉnh padding đáy khi thanh phát ẩn.
- `android/app/src/main/AndroidManifest.xml`: Khai báo quyền `FOREGROUND_SERVICE_MEDIA_PLAYBACK` và AppWidget.
- `android/app/src/main/java/vn/quangtu/tutam/`: Service thông báo MediaStyle và AppWidgetProvider Lịch Âm.
- `ios/App/App/AppDelegate.swift`: Cấu hình AVAudioSession.
- `scripts/patch-android-manifest.mjs`: Lưu vết quyền tự động khi build.

## Tiêu chí nghiệm thu

1. **Thanh MiniPlayer:**
   - 2 nút mũi tên Lên & Xuống to hơn (40-44px), viền tròn ngoài nổi bật.
   - Bấm nút Xuống: Thanh phát ẩn đi mượt mà, bài giảng vẫn phát bình thường.
   - Xuất hiện nút tròn nổi nhỏ góc màn hình, bấm vào là thanh phát hiện lại.
   - Bấm nút Lên: Mở rộng trình phát toàn màn hình.
2. **Màn hình khóa & Chạy ngầm:**
   - Màn hình khóa hiển thị tên bài, ảnh đại diện, nút Play/Pause.
   - Tắt màn hình 15-30 phút không bị ngắt tiếng.
3. **Widget Màn hình chính:**
   - Có thể thêm Widget Lịch Âm & Ngày Chay ra màn hình nền Android.
4. **Kiểm thử:**
   - `npm run check` và `npm run build:mobile` đạt 100%.
