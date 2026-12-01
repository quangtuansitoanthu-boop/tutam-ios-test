# Phase 02 — Admin shell và dashboard

## Context

Admin tools hiện phân tán theo ngữ cảnh. Khu vực mới phải gom điều hướng nhưng không nhân bản editor hoặc phá master shell ownership.

## Files

- `src/routes/admin/+layout.server.ts`
- `src/routes/admin/+layout.svelte`
- `src/routes/admin/+page.server.ts`
- `src/routes/admin/+page.svelte`
- `src/lib/components/admin/layout/*`
- `src/lib/components/admin/dashboard/*`
- `src/lib/styles/admin-layout.css`
- `src/lib/styles/admin-dashboard.css`
- `src/lib/components/layout/MasterShell.svelte`
- `src/lib/components/layout/SiteHeader.svelte`
- `src/lib/stores/theme.svelte.ts`
- `src/routes/+layout.svelte`
- `src/routes/admin/books/*`

## Design contract

- Direction: calm operational workspace, warm and content-first.
- Tokens: reuse saffron/brown/cream + existing dark mappings.
- Typography: Be Vietnam Pro for UI, tabular numerals for metrics; no new font.
- Signature: 14-day “nhịp truy cập” SVG line/area chart with accessible table fallback.
- Motion: only drawer/focus/state transitions; disabled under reduced motion.
- Contrast: brown for essential light-mode text/chart marks; gold remains decorative.
- Theme: root-owned context; nested admin shell only consumes `value/toggle`.

## Steps

- [x] Add nested RBAC layout and admin shell with grouped sidebar; CTV enters `/admin/books`, Admin owns dashboard data.
- [x] Keep public header/footer/mobile nav hidden only on `/admin`; root session/theme ownership remains unchanged.
- [x] Build overview metrics, traffic chart, online visitor table and system/content summaries.
- [x] Link existing book manager and contextual Pháp Thoại/Tu Tập authoring instead of duplicating editors.
- [x] Add refresh/error/empty states and responsive drawer at `<=900px`, with focus containment/restoration, inert background and scroll lock.

## Validation

- 1440 desktop, 768 tablet, 375 mobile; light/dark.
- Keyboard can open/close drawer, skip to content and navigate tables/actions.
- CTV is redirected to `/admin/books`; dashboard/member/visitor payload is Admin-only and never SSRs for CTV.
