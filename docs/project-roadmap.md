# Project Roadmap

## Trạng Thái

`SvelteKit production live; legacy rollback source removed`

## Current Baseline

- Production web ownership: `quangtu-web` tại `https://quangtu.vn`; jobs ownership: `quangtu-jobs`.
- Repository runtime chỉ còn SvelteKit web + jobs. Historical `.html` links và installed PWA clients vẫn được hỗ trợ qua compatibility redirects/cleanup.
- Primary command, CI và deployment ownership nằm ở `package.json`, GitHub Actions và Wrangler configs; không duy trì command inventory thứ hai trong roadmap.
- Rich-text article authoring đã hội tụ vào shared editor và sanitizer boundary.
- Local secret defaults chỉ áp dụng cho session/OAuth-state/rate-limit internals; credentials của từng OAuth provider vẫn là feature-gated local inputs, còn production bắt buộc theo Wrangler config.
- Staging resources đã retire; việc tái tạo staging cần một rehearsal/candidate có isolation rõ ràng.

## Roadmap Streams

### 1. Monitor Production

- theo dõi Worker errors, CPU time, D1 latency và R2 failures
- theo dõi OAuth, Facebook connector/import, admin write flows, Google Drive scan, session reuse và audio/PDF delivery

### 2. Harden Delivery

- giữ GitHub Actions `main` deploy đúng `quangtu-web` + `quangtu-jobs`
- giữ release gate theo [deployment guide](./deployment-guide.md#github-actions); browser E2E chạy khi cần, không chặn deploy tự động
- giữ `npm run verify:production` làm post-deploy gate
- giữ auth hardening: OAuth start đi qua limiter theo IP hash và bộ đếm atomic D1 toàn cục trước khi tạo state
- giữ cleanup auth retention theo giờ, dùng index và batch bounded; backlog phải làm jobs run báo lỗi
- không phục hồi staging resources trừ khi có một rehearsal/candidate mới cần isolation
- giữ skeleton parity cho homepage, Pháp Thoại và Tu Tập; app UI dùng Be Vietnam Pro token, reading surfaces dùng Bookerly/Georgia fallback

### 3. Preserve Recovery

- giữ D1/R2 backups và Cloudflare version history trong release record
- production rollback dùng version history; repository không còn build/deploy legacy runtime

### 4. Continue Product Work

- duy trì parity cho reader, PDF, comments, Tu Tập, Pháp Thoại, admin overview, member management và settings workflows
- ưu tiên real-device accessibility/performance verification
- tiếp tục bảo vệ same-origin API, RBAC, media reference và migration seal contracts
- giữ login/logout in-place qua shell CSR; các OAuth provider vẫn dùng redirect flow

## Phase View

| Phase | Status | Notes |
|---|---|---|
| 1–8 | Completed | contracts, SvelteKit port, UI parity, PWA, data and historical cutover work |
| 9 | Completed | jobs split, CI, cleanup ownership and deployed evidence |
| 10 | Completed | production cutover and staging retirement |
| 11 | In progress | production monitoring, session/navigation reuse, incremental hardening |

## Success Measures

- `quangtu.vn` remains healthy on SvelteKit production
- exactly one cleanup owner stays enabled
- no staging resource is recreated unintentionally
- admin, reader, audio and practice workflows remain regression-tested
- recovery remains documented through Cloudflare versions and data backups
- primary navigation keeps reusing hydrated session state without routine `/api/session` fetches
- auth entrypoints remain rate-limited by IP hash/global cap and scheduled cleanup keeps auth tables bounded

## Next Steps

1. monitor `quangtu-web` and `quangtu-jobs` metrics during the observation window
2. verify scheduled cleanup and ownership through the production verification helpers
3. keep stateful delivery evidence in `plans/reports/` and `docs/journals/`, not in evergreen authority pages
