# Article/Facebook provenance coupling

## Outcome

- Exact-ID `baiviet` PATCH operations detach any source-managed Facebook import before updating the article.
- Exact-ID `baiviet` DELETE operations mark any source-managed Facebook import as `failed` with `article_deleted` before deletion; the foreign key then clears `article_id`, leaving the import eligible for retry/restoration.
- Both canonical article routes and the legacy `/api/data/baiviet` PATCH route use the article service. Non-article tables remain on their existing paths.
- Existing durable article-media cleanup remains intact.

## Files changed

- `src/lib/server/services/articles.ts`
- `src/lib/server/http/api-handler.ts`
- `tests/api/api-contract.test.js`
- `tests/server/runtime-services.test.js` (Facebook migration fixture only)

## Verification

- `npm run test:api`: 40 passed.
- Focused server article cleanup/positioned-cover tests: 2 passed, 35 skipped.
- `git diff --check`: passed.
- Full `npm run test:server`: 58 passed, 1 unrelated existing failure in the legacy practice-tombstone test after `sync.ts` rejects legacy practice writes.
- `npm run check`: blocked by an unrelated existing TanStack mutation-function type error in `PracticeProgressDashboard.svelte`; this slice added no Svelte code.

## Unresolved questions

None for this slice.
