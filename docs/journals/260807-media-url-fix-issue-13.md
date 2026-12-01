# Media URL Fix for Issue #13

**Date**: 2026-08-07 11:30
**Severity**: Medium
**Component**: Practice content rendering / media URL normalization
**Status**: Resolved

## What Happened

Issue #13 came from a bad assumption in practice content rendering: relative content keys were treated as if `/content/...` were a valid public path. In reality that path 404s, so image references inside practice markdown could render as dead links even though the source content looked valid.

The fix keeps `/assets/...` untouched, preserves the media allowlist, and routes legacy content keys through the same-origin media proxy. Canonical `/api/media/...` URLs still pass through unchanged. That keeps the runtime environment-safe instead of depending on a brittle path shape.

## The Brutal Truth

This was a dumb but real contract bug. The renderer was pretending a storage key was a public URL. That is exactly how you end up shipping broken images that only fail after the content is live. It is frustrating because the code looked “normal” until the browser asked for `/content/...` and got a 404.

## Technical Details

`src/lib/domain/practice/content.ts` now normalizes:

- `/assets/...` and `assets/...` as same-origin static assets
- `/api/media/...` as canonical media proxy URLs
- legacy `/content/...`, `/covers/...`, and `/pdfs/...` as `/api/media/...`
- `https://quangtu.vn/content/...` as `/api/media/...`
- `https://media.quangtu.vn/...` remains allowed as-is

Tests were added in `tests/unit/practice/content-rendering.test.ts` for:

- relative media object keys
- static asset passthrough
- canonical media proxy passthrough
- legacy same-origin repair without rewriting allowed hosted media

## What We Tried

- Kept the allowlist instead of broadening URL acceptance.
- Preserved `/assets/...` because those are real static files.
- Chose `/api/media` as the proxy boundary because it is the existing environment-safe media path.

## Root Cause Analysis

The root cause was path confusion: content keys were being treated as public routes. That broke the implicit contract between stored practice markdown and runtime media serving. The fix makes the contract explicit instead of guessing from the raw string.

## Lessons Learned

- Storage keys are not public URLs.
- If a legacy path can 404 in production, normalize it before render time.
- Keep static assets and media proxy paths separate; do not collapse them into one vague rule.

## Next Steps

- Merge to `main` after the normal review gate.
- Keep this normalization covered if more legacy content key shapes appear.

Status: Resolved
Summary: Fixed issue #13 by routing legacy relative content keys through `/api/media`, preserving `/assets` and the media allowlist, and adding unit coverage for the repaired paths.
Concerns/Blockers: None. No remaining blocker in this fix path.
