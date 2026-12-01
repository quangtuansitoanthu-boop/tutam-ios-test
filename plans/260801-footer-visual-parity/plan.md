---
title: "Footer SvelteKit visual parity với production"
status: planned
date: 2026-08-01
scope: frontend-shell
---

# Footer SvelteKit visual parity

## Mục tiêu

Đưa `SiteFooter.svelte` về cùng cấu trúc, nhịp và responsive behavior của footer legacy đang live, lấy screenshot production 3836×230 @2x làm chuẩn desktop. Không đổi nội dung, brand asset, font stack hay palette semantics.

## Baseline đã xác minh

- Screenshot quy đổi khoảng 1918×115 CSS px; footer desktop cao 115px.
- Inner container `max-width: 1160px`, nằm giữa; logo 36×36px, gap brand 12px.
- Desktop: padding 36px 28px; brand trái, legal phải; legal 12px/1.8, căn phải.
- Legacy mobile `<=768px`: padding 24px 16px; column, gap 14px; tên 15px; legal căn trái.
- Rewrite hiện khớp desktop phần lớn nhưng mobile dùng 28px/18px, gap 20px và chưa ép column; dark tagline chưa khớp legacy.

## Phạm vi triển khai

1. Giữ semantic markup `<footer>` và hai cụm brand/legal trong `src/lib/components/layout/SiteFooter.svelte`.
2. Chỉnh duy nhất footer selectors trong `src/lib/styles/master-shell.css`; dùng `src/styles/main.css` và `index.html` làm golden reference, không sửa legacy.
3. Đồng bộ desktop geometry trước; sau đó mobile, dark mode và safe-area/bottom-nav clearance.
4. Không thêm font, dependency, animation, link hay decoration mới; không đổi year contract.

## Acceptance geometry

- Desktop `>768px`, capture DPR 2 tại layout viewport tương đương baseline: cao `115px ±1 CSS px`.
- Inner width `min(1160px, available width)` và centered; cạnh trái/phải lệch baseline tối đa 1px sau khi tính scrollbar.
- Padding desktop 36px dọc/28px ngang; logo 36px vuông; brand gap 12px; inner gap 20px.
- Tên 16px/600/1.2; tagline 10px, tracking 1.5px, uppercase; legal 12px/1.8.
- Brand và legal cùng center-line theo flex; legal giữ 2 dòng, căn phải, không wrap ngoài các dòng đã định.
- Mobile 320/375/768px: padding 24px 16px; stack brand → legal; gap 14px; tên 15px; legal căn trái.
- Không overflow ngang; footer không bị fixed bottom nav/player che; giữ khoảng trống safe-area hiện có.
- Không ép border-radius từ viền capture CleanShot; chỉ thêm nếu screenshot browser DOM xác nhận đó là style sản phẩm.

## Theme và accessibility

- Light giữ `--brown-dark`/`--gold2`; dark giữ nền `#0e0c08`, không đảo token `--brown-dark`.
- Màu legal và tagline phải đạt WCAG AA 4.5:1 ở cả hai theme; geometry vẫn pixel-parity. Alpha tham chiếu tối thiểu: khoảng 0.50 light, 0.46 dark, cần đo bằng computed color.
- Logo tiếp tục `alt=""` vì text brand kề bên đã truyền cùng thông tin; giữ `width`/`height` để không CLS.
- Reading order DOM: brand trước legal; zoom 200% và text scaling không cắt nội dung.
- Footer không có interaction nên không tạo focus target; mọi thay đổi motion tương lai phải tôn trọng reduced motion.

## Xác minh

- Chạy `npm run check:sveltekit`, sau đó shell/layout tests liên quan.
- Chụp light/dark tại desktop baseline và 320/375/768px; overlay/diff với screenshot production.
- Đo computed box qua browser: footer, inner, logo, brand, legal; sai số geometry tối đa 1px.
- Kiểm contrast computed foreground/background; thử keyboard reading order, zoom 200%, Vietnamese diacritics và iOS safe area.

## Rủi ro / rollback

- Screenshot có ICC/antialiasing và chrome capture; so computed CSS + geometry trước, không hardcode màu pixel đã color-managed.
- Nâng opacity cho AA tạo sai khác màu có chủ đích so với legacy; ghi nhận trong visual diff threshold.
- Rollback chỉ cần hoàn nguyên footer block trong `master-shell.css`; markup/content contract giữ nguyên.

## Unresolved questions

- Không còn; accessibility được ưu tiên khi màu chữ phụ xung đột pixel parity.
