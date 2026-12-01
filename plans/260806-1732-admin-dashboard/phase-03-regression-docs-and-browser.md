# Phase 03 — Regression, docs và Browser

## Files

- `tests/component/admin-dashboard.test.ts`
- `tests/api/api-contract.test.js`
- `tests/e2e/admin-dashboard.spec.ts`
- `docs/api-contract.md`
- `docs/codebase-summary.md`
- `docs/design-guidelines.md`
- `docs/system-architecture.md`

## Steps

- [x] Run focused component/API tests, then Svelte check/build.
- [x] Review RBAC, session/presence blast radius and public API stability.
- [x] Update docs for new route, migration and admin dashboard contract.
- [x] Start local SvelteKit runtime and verify with in-app Browser at desktop/mobile and light/dark.
- [x] Record final status and unresolved questions.

## Exit criteria

- No new check/build/test failures.
- Public presence response remains backward-compatible.
- Browser confirms `/admin` layout, navigation, chart/table and mobile drawer.
- No horizontal scroll or inaccessible icon-only controls.
