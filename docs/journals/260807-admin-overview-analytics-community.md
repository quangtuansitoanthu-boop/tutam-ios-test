# Admin overview, analytics, community

**Date**: 2026-08-07 11:18
**Severity**: High
**Component**: Admin overview / analytics / community
**Status**: Resolved

## What Happened

Chúng ta hoàn tất bộ ba trang `/admin`, `/admin/analytics`, `/admin/community` cho admin overview. Dashboard chỉ làm bề mặt tóm tắt và deep link; dữ liệu chi tiết nằm ở analytics và community. Phần khó nhất là giữ contract dữ liệu đúng: RBAC phải chặn CTV khỏi dữ liệu nhạy cảm, còn DTO quản trị không được rò IP, hash, raw referrer, session token hay practice note.

Browser bắt ra hai lỗi rất khó chịu ở giai đoạn cuối. Một là stylesheet chart/table dùng chung bị thiếu trong route analytics/community nên layout nhìn đúng trong source nhưng lệch khi render thật. Hai là state query filter bị stale: đổi `?period=` rồi bấm back không luôn phản ánh dữ liệu đã chọn.

## The Brutal Truth

Đây không phải một “add vài trang admin” vô hại. Chỉ cần sai một chỗ ở invalidation hoặc privacy là chúng ta có thể giữ data nhạy cảm trên DOM sau khi session đổi, hoặc làm người dùng tin vào số liệu sai. Khó chịu nhất là mọi thứ gần như ổn cho tới khi browser lật mặt hai bug rất đời: thiếu stylesheet dùng chung và state cũ còn bám lại sau navigation.

## Technical Details

Final review và debug audit xác nhận các điểm chính đã được khóa lại: query filter sync được sửa, shared chart stylesheet được import đúng, analytics/community redaction hoạt động khi session/role loss, và practice ranking render an toàn cho dữ liệu bẩn. Verification pass gồm `check:sveltekit`, `build:sveltekit`, focused API/server/jobs/component tests, và Playwright cho `/admin` flow.

## What We Tried

- Dùng browser để so lại desktop/mobile, light/dark, back navigation, overflow, console.
- Nạp lại stylesheet dashboard đã chứa chart/table primitives vào analytics/community, không copy selector sang component mới.
- Cho components react lại `initialData`/query params thay vì giữ state local tự ý.

## Root Cause Analysis

Root cause là mình tin quá nhiều vào source inspection. UI shared primitive bị bỏ quên khi ghép route mới, còn query-state thì bị để local state thắng route state. Cả hai đều là lỗi phối hợp contract, không phải lỗi một dòng.

## Lessons Learned

- Khi route share cùng một visual system, stylesheet chung phải được kiểm bằng browser thật.
- Query param là source of truth; local filter state không được tự làm chủ vòng đời dữ liệu.
- Privacy contract phải được viết như luật, không phải kỳ vọng.

## Next Steps

- Theo dõi chi phí query D1 của practice ranking vì JSON1 vẫn quét dữ liệu theo người dùng.
- Giữ hard-unload presence là best-effort trừ khi product đổi yêu cầu retry.
- Không coi đây là production deploy; đây mới là hoàn tất phạm vi feature và verification trong repo.
