---
date: 2026-08-01 17:06
session: pdf-reader-lifecycle-fix
---

# PDF Reader Lifecycle Fix

## What Happened

The PDF reader teardown was wrong for PDF.js 6. We were treating `PDFDocumentProxy` as the thing to destroy, but in this branch the cleanup boundary is the `loadingTask`. The reader could be mounted, torn down, and mounted again without fully releasing the previous PDF.js lifecycle, which is exactly the kind of bug that quietly turns into stale worker state and flaky rerenders.

The fix was to keep the loading task handle and destroy that on disposal instead of trying to clean up through the document proxy. After that change, the regression test that failed before the fix passed again.

## Main Lesson

This was a compatibility mistake. PDF.js changed the lifecycle contract, and the cleanup code still assumed the old API existed. The failure only surfaced during teardown, while the local storage message made D1 look like the primary cause.

## Technical Details

- PDF.js 6 `PDFDocumentProxy` does not provide the cleanup path we were relying on.
- Correct disposal is through the `loadingTask` handle.
- The pre-fix regression test failed on reader teardown; the post-fix run passed.
- Verification after the fix: `20` component tests, `10` reader E2E tests, plus typecheck and build.
- SQLite `BUSY_RECOVERY` messages appeared in local `workerd` output, but that was local state noise, not proven evidence of a real app D1 defect.

## What We Tried

- First blamed the reader teardown path and checked the lifecycle code directly.
- Reproduced the failure with the regression test before changing behavior.
- Switched cleanup to destroy the `loadingTask` rather than the document proxy.
- Re-ran the component suite, reader E2E suite, typecheck, and build to make sure the fix did not just move the bug around.

## Root Cause Analysis

We coded against the wrong PDF.js 6 abstraction. The assumption that `PDFDocumentProxy` owned destruction was wrong, and that wrong assumption survived long enough to become a real lifecycle bug. The SQLite `BUSY_RECOVERY` noise made the local debugging uglier, but it was not the root cause.

## Lessons Learned

PDF library upgrades need explicit teardown verification, not just render-path checks. If the cleanup API changes, assume the old mental model is invalid until proven otherwise. Also, do not let noisy local `workerd` messages drag the investigation away from the actual contract break.

## Next Steps

- Keep the PDF reader regression coverage in place so teardown stays honest.
- Watch for any follow-up lifecycle regressions around reopen, navigation, or unmount.
- Treat `BUSY_RECOVERY` as an environment signal first, not an app defect, until there is stronger proof.

Status: Resolved
Summary: PDF reader cleanup now uses the PDF.js 6 loading task lifecycle; regression coverage passed and the noisy local SQLite messages were not treated as a D1 bug.
Concerns: None proven beyond local `workerd` state noise.
