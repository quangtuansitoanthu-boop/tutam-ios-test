---
date: 2026-08-01 17:25
severity: medium
component: auth + reader + audio
status: resolved
---

# Giữ modal đọc sách/pháp thoại khi login phủ lên

## Context

Người dùng bấm nút tải về trong reader hoặc album Pháp Thoại, hệ thống phải mở modal login chung nhưng không được giết mất modal nền phía dưới.

## What happened

Root cause là `SessionStatus.svelte` từng phát `quangtu:close-transient-dialogs`. Sự kiện đó làm `ReaderBoundary.svelte` và `AudioCatalog.svelte` tự đóng hẳn state hiện tại, nên modal đọc sách hoặc album biến mất ngay khi login bật lên. Đây là hành vi sai: login chỉ là lớp phủ, không phải lệnh hủy phiên đọc/nghe.

## Reflection

Mất modal nền làm trải nghiệm bị gãy. Người dùng bấm tải về rồi thấy cả ngữ cảnh đang đọc/nghe bị xóa sạch. Với flow đọc sách và nghe pháp thoại, đây là lỗi thiết kế chứ không chỉ là lỗi UI. Cái khó chịu thật sự là chúng ta đã có modal chính đúng rồi, nhưng lại tự phá nó bằng một broadcast đóng bừa.

## Decisions

Đổi sang `quangtu:login-modal-state`. `SessionStatus` chỉ báo login đang mở/đóng. Reader và audio giữ nguyên DOM của modal nền, nhưng gắn `inert` + `aria-hidden` khi login phủ lên. Escape của modal nền bị chặn trong lúc login mở, body lock vẫn giữ nguyên, focus được trả về đúng nút kích hoạt sau khi đóng login. Các luồng PDF/EPUB và offline/ZIP/MP3 đều truyền `returnFocusTo`, kể cả khi phiên đăng nhập hết hạn sau bước kiểm tra bất đồng bộ.

## Next

Đã xác nhận bằng 20 test component reader, 16 E2E toàn bộ reader/audio và 3 E2E trọng tâm chạy lại sau thay đổi focus cuối; `npm run check` và `npm run build` đều pass. Không deploy, không commit trong bước này. Nếu sau này login OAuth full-page reload cần giữ lại state nền, đó là bài toán khác và chưa giải ở đây.
