---
title: Kế hoạch Tái thiết kế Giao diện Trang Chủ & Quản Lý Ngày Lễ Cá Nhân (Tu Tập App)
description: Chuẩn hóa nén ảnh WebP/WebM siêu nhẹ, xoay vòng 5 ảnh thiền định, quản lý Ngày Lễ Cá Nhân, chuẩn hóa hệ màu token app, hỗ trợ English mode và 3 trụ cột Kinh Sách, Tu Tập, Pháp Thoại
status: approved
priority: P1
effort: medium
branch: main
tags: [ui, ux, redesign, homepage, buddhist, calendar, personal-events, 178-countries, i18n, webp, webm, svelte]
created: 2026-10-21
---

# Kế hoạch Tái thiết kế Giao diện Trang Chủ & Quản Lý Ngày Lễ Cá Nhân (Tu Tập App)

## Trạng thái

Đã chốt toàn diện chuẩn nén hình ảnh Google WebP / WebM siêu nhẹ và danh mục hoàn chỉnh.

## Tổng hợp Các Điểm Chuẩn Hóa

1. **Chuẩn nén hình ảnh:** 100% ảnh nền thiền định được nén bằng chuẩn **Google WebP / WebM** siêu nhẹ (~50KB-80KB), sắc nét và không làm tăng dung lượng app.
2. **Bộ 5 ảnh thiền định xoay vòng:** Tự động đổi ảnh mỗi ngày; ngày Vía Phật/Bồ Tát tự động chuyển sang tôn tượng tương ứng.
3. **Quản lý Ngày Lễ Cá Nhân:** Gồm ngày kỷ niệm tâm linh, ngày quy y, phát nguyện, ngày giỗ gia đình, sinh nhật âm lịch.
4. **Hệ màu chuẩn app:** 100% dùng token CSS của app (`tokens.css`), tự động hỗ trợ Light & Dark mode.
5. **Song ngữ (i18n):** Hỗ trợ đầy đủ tiếng Việt và tiếng Anh (`localeStore.current === 'en'`).
6. **3 Trụ cột cốt lõi thực tế:**
   - 📖 **Kho Kinh Sách** (`/kinh-sach`)
   - 🙏 **Chế Độ Tu Tập** (`/tu-tap`)
   - 🎧 **Kho Pháp Thoại** (`/phap-thoai`)
7. **Huy hiệu 178 Quốc Gia:** Đưa số liệu cài đặt từ trang Cá Nhân lên ngay đầu Trang Chủ.
8. **Bố Thí Pháp:** Tích hợp `DharmaGivingGuidePrompt.svelte` dẫn tới `/huong-dan#bo-thi-may-nghe-phap`.

## Cấu trúc Trang Chủ Hoàn Chỉnh

1. **Header lời chào:** Logo + `"Xin chào / Welcome, Quang Từ!"` + Chuông thông báo.
2. **Huy hiệu Toàn Cầu:** *"🌍 Hiện diện tại 178 quốc gia • 1.230+ bạn đồng tu cài đặt"*.
3. **Dải 7 ngày âm dương 3 tầng song ngữ:** Chấm cam (ăn chay/thập trai), chấm tím (ngày lễ cá nhân).
4. **Thẻ Ảnh Lịch Phật Giáo Nghệ Thuật:** Nền tượng Phật Thích Ca (nén WebP/WebM), số âm lịch **12** to rõ, tháng và năm Can Chi.
5. **Thẻ Kệ Kinh Pháp Cú:** Nền giấy ngà hoa sen chìm, song ngữ VI/EN.
6. **3 Trụ Cột Hành Trì Thực Tế Của App:** Kinh Sách, Tu Tập, Pháp Thoại.
7. **Lịch Nhắc Nhở Hôm Nay & Quản Lý Ngày Lễ Cá Nhân:** Thập Trai, Vía Phật, Ngày Lễ Cá Nhân.
8. **Thẻ Tiếp tục bài đang nghe / đọc dở.**
9. **Hướng dẫn Bố Thí Pháp Độ Vong Linh (`DharmaGivingGuidePrompt.svelte`).**
10. **Cẩm nang Hướng dẫn tu học tại gia (`/huong-dan`).**

## Các Component Triển Khai

- `static/assets/images/meditation/zen-1..5.webp`
- `src/lib/components/home/HomeGreetingHeader.svelte`
- `src/lib/components/home/WeeklyLunarStrip.svelte`
- `src/lib/components/home/BuddhistDailyArtCard.svelte`
- `src/lib/components/home/DailyDhammapadaCard.svelte`
- `src/lib/components/home/CorePracticePortals.svelte`
- `src/lib/components/practice/reminder/PersonalEventsModal.svelte`
- `src/lib/browser/practice-reminder-service.ts`
- `src/lib/components/guide/DharmaGivingGuidePrompt.svelte`
- Tích hợp vào `src/routes/+page.svelte`.
