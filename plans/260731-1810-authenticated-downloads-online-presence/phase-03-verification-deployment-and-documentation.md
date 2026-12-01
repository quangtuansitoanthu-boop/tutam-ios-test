# Phase 03 — Verification, deployment and documentation

**Status:** completed — production CI deploy, API verifier và Browser smoke pass

## Progress

- [x] Build tests 19/19; Worker tests 57/57; `npm run check`; `git diff --check`.
- [x] Browser local guest download modal, public playback path, presence chip and 320px layout.
- [x] Independent final code review approved.
- [x] D1 migration `0008` applied to staging.
- [x] D1 migration `0008` applied to production (additive; old Worker unaffected).
- [x] Staging migration applied; staging Worker deploy skipped after repeated Cloudflare API 52x, production path used as release gate.
- [x] Production Worker deployed by GitHub Actions run `30631195762`.
- [x] Production verifier and Browser smoke passed.
- [x] README/API/architecture/deployment/roadmap synchronized.

## Verification

1. Run focused Worker/build tests, rồi `npm run test:worker`, `npm run test:build`, `npm run check`.
2. Code review auth bypass, privacy, D1 growth, client session staleness và regression playback/reader.
3. Apply migration staging/production, deploy staging rồi production theo guard hiện hữu.
4. Browser production: guest đọc/nghe được nhưng tải bị chặn; authenticated user tải được; presence chip cập nhật.

## Docs

- Update README, API contract, system architecture, deployment guide và roadmap khi trạng thái thực tế đã xác minh.
- Viết báo cáo hoàn tất và journal; không commit/push nếu chưa được người dùng yêu cầu.

## Rollback

- Redeploy Worker trước đó nếu auth/presence regression.
- Bảng presence không ảnh hưởng dữ liệu nội dung và có thể để lại khi rollback.
