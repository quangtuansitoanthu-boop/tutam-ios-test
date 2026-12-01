# Facebook admin UI principal isolation - Investigation Report

## Executive Summary

- **Issue:** The Facebook admin settings component retained account A's connection, source URL, import ledger, and active controls when the browser session changed to another admin or an anonymous principal.
- **Impact:** A could remain visible to B during navigation, B-cookie actions could be initiated from A-rendered controls, and late A refresh/mutation results could repaint the old private state.
- **Root cause:** The component had no owner-bound request lifecycle. It redirected after session changes without first redacting its local state, requests were not aborted, and the CSRF lookup/request pipeline lacked a principal fence.
- **Status:** Resolved in the owned Facebook admin component and settings route.
- **Fix:** Added an owner-bound request lifecycle that synchronously scrubs and hides the component, aborts active requests, fences every async publication, rejects new work after invalidation, preserves same-owner refreshes, keys SSR UI by owner, and marks the route private/no-store.

## Confirmed Failure Path

1. Admin A loaded connection identity, source configuration, and ledger rows from private SSR data.
2. `SESSION_CHANGE_EVENT` selected admin B or a guest, but the component only navigated; A's data and controls remained rendered until the next document arrived.
3. Deferred refreshes and mutations had no principal generation. A result could apply during the transition, while a mutation could continue using the newly selected browser cookie against A-rendered state.
4. The page response did not explicitly disable shared caching, and the component instance was not keyed to the SSR owner.

## Fix Boundaries

- `createFacebookAdminRequestLifecycle` binds work to the SSR `ownerId`, owns abort controllers and a generation, and invalidates only when the session is anonymous, non-admin, or has a different user ID.
- Invalidation aborts requests and calls the synchronous scrub before returning the navigation destination. The UI immediately replaces the private panel with a non-interactive transition message.
- Redaction removes connection identity, imports, source URL, Graph/configuration flags, timestamps, notices, errors, pagination history, and busy/action state.
- Refresh, mutation, pagination, and connector-start flows refuse inactive work and check their lifecycle token after every awaited credential, network, and JSON boundary. A delayed A result cannot publish into B.
- Same-owner session/CSRF refresh leaves active tokens and visible state intact.
- `+page.svelte` keys the Facebook component by `ownerId`; `+page.server.ts` emits `Cache-Control: private, no-store` and returns the authenticated SSR owner.
- No access token, app secret, raw Graph response, or private post content is introduced into the client contract, output, tests, or report.

## Evidence

### RED reproduction

`npx vitest run --config tests/unit/vitest.config.ts tests/component/facebook-import-settings.test.ts`

- 3/5 tests failed before the fix.
- The deterministic deferred refresh/mutation tests could not import an owner lifecycle, and the component contract lacked synchronous hidden-state redaction, request refusal, owner-keyed SSR, and private/no-store response behavior.

### GREEN verification

- Facebook focused: `npx vitest run --config tests/unit/vitest.config.ts tests/component/facebook-import-settings.test.ts` → 5/5 tests passed.
- Combined lifecycle/reader focused: `npx vitest run --config tests/unit/vitest.config.ts tests/unit/reading/private-reading-principal-lifecycle.test.ts tests/component/facebook-import-settings.test.ts` → 9/9 tests passed.
- Broader affected frontend suite: `npx vitest run --config tests/unit/vitest.config.ts tests/component/library/reader-principal-isolation.test.ts tests/component/reader/reader-phase5.test.ts tests/unit/reader/pdf-offline-storage.test.ts tests/unit/reading/private-reading-principal-lifecycle.test.ts tests/component/facebook-import-settings.test.ts` → 5 files, 61 tests passed.
- Full unit/component suite: `npm run test:unit` → 85 files, 455 tests passed.
- Static/Svelte: `npm run check` → 0 errors and the 26 pre-existing unused CKEditor selector warnings in `ProfessionalRichTextEditor.svelte`.
- Production compilation: `npm run build` → passed; emitted only the same CKEditor selector warnings and the existing large-chunk advisory.
- Frontend verification method: project-native deterministic Vitest lifecycle tests and SSR component rendering. Screenshot testing was not used because the security property is the ordering of a hidden state transition and deferred request completion, not a visual layout change.

## Security Boundary

This fix prevents stale private Facebook admin state from surviving a client-side principal transition and prevents that stale component from issuing or applying further work. Server authorization and CSRF checks remain the authority for every admin operation; the client lifecycle is defense in depth, not a replacement for those controls.

## Unresolved Questions

- None in the owned scope.

Status: DONE
Summary: Facebook admin state is now synchronously redacted and made non-interactive on an owner mismatch, with active requests aborted and all deferred results fenced; same-owner session refresh remains harmless.
Concerns: None; no commit, deploy, remote database, credential, or secret operation was performed.
