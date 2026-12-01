---
date: 2026-07-30 23:38
session: cloudflare-worker-local-migration
---

# Journal: 2026-07-30 — Chốt migration local Supabase -> Cloudflare

## Context

Local migration sang Cloudflare Worker/D1/R2 đã đi tới mốc đủ để dừng lại và ghi nhận. Nguồn vẫn là snapshot backup, không gọi Supabase live, không đụng remote mutation. Repo còn một đợt reorganize lớn đang mở, nhưng đường local cho Phases 1-5 đã xong.

## What Happened

- Chốt baseline, manifest và boundary backup.
- Dựng runtime/test harness, pipeline chuyển đổi dữ liệu, Worker API auth/R2 và frontend adapter local.
- Verifier local khớp đúng các số: 569 app rows, 86 users, 86 identities, 84 sync rows, 2 legacy accounts, 103 R2 objects, tổng 226096964 bytes.
- Review độc lập phát hiện rồi đóng ba blocker: stored XSS metadata pháp thoại, CSRF public-write khi đã đăng nhập và baseline media thiếu D1 manifest.
- Bổ sung verified media lifecycle: body digest/size server-side, giới hạn 50 MB, tombstone 30 ngày và scheduled purge.
- Chạy 47 tests pass: 13 migration, 8 build/PWA cutover, 26 Worker tests.
- Final focused re-review pass 96/100, không còn critical/high/medium/low finding trong local scope.
- Browser smoke local cũng pass cho luồng chính.
- Phases 6-7 chưa deploy. Đó là đúng, vì đây là điểm cần human gate rủi ro cao: account Cloudflare, domain, OAuth, staging/prod cutover. Không có lý do gì để đẩy tiếp khi local evidence còn chưa được review xong.

## Reflection

Phần khó không phải làm cho app chạy. Phần khó là giữ cho dữ liệu không lệch, không rò secret, và không tự tin quá sớm. Cái mệt nhất là nhìn một migration “xong trên máy mình” rồi vẫn phải dừng vì production boundary chưa được phê duyệt.

## Decisions

- Giữ snapshot-only, không invent live delta.
- Chỉ coi phạm vi triển khai local Phases 1-5 là complete; checklist plan vẫn ghi rõ baseline commit và remote acceptance chưa thực hiện.
- Không ghi secret, account id, token, hay thông tin nhạy cảm vào journal này.
- Không commit hay remote mutate trong vòng này.

## Next

1. Review lại staging/prod gate với người chịu trách nhiệm account và domain.
2. Đối chiếu verification artifact với plan/phase docs trước khi mở Phase 6.
3. Chỉ khi gate rõ ràng mới tiến tới staging rehearsal, rồi mới tính production.
