---
title: Close legacy to SvelteKit parity gaps
date: 2026-08-02
status: completed
source_report: ../../reports/260802-0802-legacy-sveltekit-parity-scout.md
---

# Goal

Port every reachable legacy behavior from `tutam-old/` into the SvelteKit rewrite while preserving the approved master layout, Cloudflare/Drive architecture and security hardening.

# Scope

In scope: browser behavior, UI/CSS/motion, reader/PDF/comments, Tu Tập, Pháp Thoại, auth/profile, admin books/audio, legacy API contracts, PWA/offline behavior and tests.

Out of scope: restoring Archive.org as an authoring source, reverting the master layout, weakening CSRF/upload/sync hardening, production cutover or deployment.

# Phases

1. **Correctness and compatibility** — rosary direction/sound/zero-save, reader bookmark resume, Thập Trai trigger, legacy API adapters, Drive error propagation, practice audio runtime cache, iOS metadata and PWA update UI.
2. **Reader/PDF/comments** — metadata/tags/external action, image lightbox, bookmark chapter/offset lifecycle, PDF gestures/crop, comment presentation/FAB behavior, focus traps and regression tests.
3. **Tu Tập parity** — confirmations, exit-without-forced-log, three-track music chooser, autoscroll controls/lifecycle, next-chapter preload, robust FAB gestures, rosary feedback/108 milestone and cleanup.
4. **Pháp Thoại/auth parity** — keyboard shortcuts, audio card states/date fallback/art fallback, dialog focus, account/profile/activity/logout-confirmation and non-Archive audio editor parity.
5. **Admin books parity** — all persisted legacy fields, rich editor/preview, inline images, cover positioning, import paste/sample/drop workflow and unsaved-change protection.
6. **Exhaustive verification** — focused unit/integration/E2E per phase, full `npm run test:rewrite`, legacy suites, visual comparison at pinned viewports and real-browser PWA/notification/audio/PDF checks.

# Progress

- [x] Phase 1 — Correctness and compatibility
- [x] Phase 2 — Reader/PDF/comments
- [x] Phase 3 — Tu Tập parity
- [x] Phase 4 — Pháp Thoại/auth parity
- [x] Phase 5 — Admin books parity
- [x] Phase 6 — Exhaustive verification

# Verification evidence

Completed on 2026-08-02 without deployment or production cutover:

- `npm run test:rewrite`: passed end to end.
- Rewrite suites: parity 13/13, unit/component 153/153, auth 20/20, API 14/14, server 22/22, PWA 15/15, jobs 7/7 and deployment 7/7.
- Browser E2E: 181/181 across desktop 1440, mobile 320/375/390/430 and light/dark variants.
- Legacy regression gates: build 19/19 and Worker 58/58.
- In-app Browser comparison: production and local homepage, normal reader, PDF reader, nested login, Pháp Thoại and Tu Tập were inspected interactively.
- Physical iOS hardware remains a release-validation activity, not an unresolved implementation-parity item.

# Acceptance criteria

- Every confirmed gap in the scout report is fixed or backed by an explicit user-approved exception.
- Legacy public routes, storage/IndexedDB keys, API response/error semantics and role behavior remain compatible.
- Current security and Cloudflare architecture are not weakened.
- Each restored behavior has a regression test; no test is weakened to hide a failure.
- `npm run check:sveltekit`, `npm run build:sveltekit`, `npm run test:rewrite`, legacy build/worker suites and browser acceptance all pass.
- No unresolved parity item remains in the final audit matrix.

# Dependencies and risks

- The worktree already contains extensive uncommitted rewrite work; changes must be applied narrowly and must not overwrite unrelated edits.
- PDF gestures, PWA lifecycle, notification permission and mobile audio require real-browser/device validation beyond unit tests.
- Legacy API compatibility must use adapters, not weaken new authorization or input validation.

# Rollback

Keep each phase independently reviewable. Do not deploy. If a phase causes a verified regression, revert only that phase's files or add a compatibility adapter at the affected boundary.
