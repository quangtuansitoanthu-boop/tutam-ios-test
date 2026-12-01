# Restore integrated production release

Status: verified locally; preparing PR and production deployment.

## Outcome and boundaries
Restore guided meditation and community practice from main while retaining the recent PDF compatibility, mobile login fallback, reader precedence, guide typography, and book import tooling changes.
Do not rerun book imports, reset production data, reintroduce automated E2E shards, or weaken member access rules. Preserve untracked sach-nhan-qua/.

## Evidence
Current branch HEAD daa8b2c diverged at 8f2eed5 from main 838256d (1.2.9). Its practice page lacks the guided meditation/community UI present on main; a fresh production visit reproduced that old UI. The exact direct deployment responsible is not verified.

## Phases
1. Integrate main into the current branch and resolve overlapping files semantically (done).
2. Verify critical reader/auth/practice contracts and full core gates; review final diff (done).
3. PR, merge, backed-up production deployment, fresh production verification (active).

## Acceptance
- Practice shows guided meditation and community entry points.
- Recent PDF/reader/mobile login fixes remain intact.
- Core gates pass; focused UI checks cover merged contracts.
- Production deployment is verified with a fresh backup and passing release workflow.

## Risk and rollback
Large historical divergence makes automatic merge success insufficient: inspect overlapping components and tests. Keep Git history, use the established production backup workflow, and use Cloudflare version history for emergency rollback rather than restoring old database content.

## Verification checkpoint
- User approved temporarily stopping Docker; all 19 targeted browser cases now pass, including the mixed PDF/chapter EPUB regression. Docker restarted after test exit. Rerun log: /tmp/tutam-integration-e2e-rerun.log.
- Two initial browser assertions selected a deliberately hidden fallback link; replaced with checks on all five visible navigation controls and their viewport bounds. No product behavior was weakened.
- Local review: no blocking finding in integration resolutions. Existing manual import tools retained, not executed; no API/schema changes relative to main. No independent subagent review was used.
- Svelte check: 0 errors, 26 pre-existing editor CSS warnings.
- Focused component tests: 40 passed in 5 files.
- Full core: exit 0; 1,022 tests passed in 131 files. Log: /tmp/tutam-integration-core.log.
- Extended EPUB browser case to cover a chaptered book retaining pdf_url.
- Browser run did not execute tests: runtime could not bind 127.0.0.1:8787. Docker container fch-live-review (5e1dbbc4fac5) owns that port. Not stopped because it belongs to another task; asked permission to pause and restart it.
- Browser command: npm run test:e2e -- --project=desktop-1440-light tests/e2e/epub-images.spec.ts tests/e2e/member-content-access.spec.ts tests/e2e/reader-mobile-tools.spec.ts tests/e2e/mobile-layout.spec.ts
- No test server remains from this attempt. No imports, production writes, commits, PR, or deployment performed yet.
- Release version prepared: 1.2.10. Merge resolutions preserve main private-reader lifecycle, warm defaults, EPUB images, practice/community and latest sidebar; local PDF loader and navigation fallback retained. Old guide HTML removed in favor of main structured guide, with larger typography reapplied.
