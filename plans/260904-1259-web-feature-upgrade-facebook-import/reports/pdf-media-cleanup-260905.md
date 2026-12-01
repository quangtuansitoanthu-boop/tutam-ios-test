# PDF media cleanup diagnosis — 05 September 2026

## Outcome

Article deletion and logical media cleanup work. The image-only PDF case's cleanup assertion received an **existing immutable HTTP cache entry**, not an active manifest-backed read. No product repair or cache-policy change is warranted by this evidence. The controller accepted verifying cleanup with the normal media URL plus request header `Cache-Control: no-cache`; the actual PDF rendering/speech assertions remain unchanged.

The new [server service regression](../../../tests/server/runtime-services.test.js) passed against unchanged product code. The complete file then passed **41/41 tests, exit 0, 1.19 seconds**. The browser owner is responsible for the corrected E2E rerun and aggregate verification; this report does not claim those future runs.

## Original failure and cache owner

[Original six-case log](./required-local-paths-green-260905.log): 5 passed, 1 failed in 33.6 seconds. The image-only case had already rendered its real PDF, shown the no-text limitation, and verified no speech utterance. Its only failure was the final cleanup assertion expecting 404 but receiving 200.

The [preserved trace](../../../test-results/required-local-paths-green-260905/new-feature-journeys-PDF-b-6810c-thout-starting-an-utterance-desktop-1440-light/trace.zip) contains:

- `01:39:10.313Z`: guest reader GET of `pdfs/0e4d00ed-b0de-433d-b79f-acc3e6bd5486-image-only.pdf` returns 200 with `Cache-Control: public, max-age=31536000, immutable` and request ID `be2239f3-8aed-47b2-a8b9-645f2f1622db`.
- `01:39:10.673Z`: exact article `482d641a-de71-4dc8-a0cb-9d4328709a4a` DELETE returns 200. Its subsequent GET returns `[]`.
- `01:39:10.688Z`: media GET returns 200, `CF-Cache-Status: HIT`, `Age: 0`, and **the same pre-delete request ID**. It did not execute a new manifest check.

The built worker `dist-sveltekit/_worker.js` was inspected read-only: its adapter performs a `caches.default` lookup before `server.respond`, returns a cache hit directly, bypasses lookup for request `no-cache`, and saves successful responses according to their cache headers. This matches the installed version pinned in `package-lock.json` and the [official adapter-cloudflare 7.2.9 worker source](https://raw.githubusercontent.com/sveltejs/kit/%40sveltejs%2Fadapter-cloudflare%407.2.9/packages/adapter-cloudflare/src/worker.js).

## Real API plus D1 reproduction

Used the runtime owner's frozen local harness, session `31993`, with the existing authenticated admin/CSRF contract. Uploaded the actual 702-byte [image-only PDF fixture](../../../tests/e2e/fixtures/image-only.pdf), created one UUID-owned article through the normal API, read its PDF twice, and deleted only that article. No SQL writes or shared seed mutations were used; SQLite inspection was read-only.

Exact fixture:

- Article: `769abcbe-218c-47e1-b0bf-045b4683657b`.
- Media key: `pdfs/ab567cea-f3bb-4ac1-8a6b-a66b1480e6ab-cleanup-causal.pdf`.

| Observation | Result |
| --- | --- |
| Initial media GET | 200; request ID `70e042c6-72a2-42cb-a28e-f9978919bf06` |
| Second media GET | 200; cache HIT; same initial request ID |
| Article DELETE / subsequent GET | 200 / `[]` |
| Cleanup queue | `source_field: pdf_url`, `status: tombstoned`, `last_error_code: null` |
| Media manifest | `deleted_at: 2026-09-05T01:50:26.419Z` |
| Ordinary post-delete media GET | 200; cache HIT; same initial request ID |
| Same URL with request `Cache-Control: no-cache` | 404; new request ID `4f1529f2-c815-424d-9e14-39456c5838b2` |
| Independent fresh-query GET | 404 `media_not_found`; new request ID `ae14b13b-3867-4ef7-b8cb-1d5669667c95` |

The disposable D1 path was `/var/folders/s8/9t5s_7y103q04__dwmrksjd00000gn/T/quangtu-e2e-runtime-eGOjh8/v3/d1/miniflare-D1DatabaseObject/a36f84ea60804f30bb0c7f7cad9f5336a6cca0165abdab8b9241d93dbf0b6006.sqlite`. The harness owner retains lifecycle responsibility; this diagnostic started no server. No test-owned active article or active manifest remains. Tombstoned R2 bytes remain intentionally under the normal retention policy.

## Narrow regression and contract

The new case executes actual D1 and R2 bindings with unmocked upload, article insert/delete, and media services. It checks relative `/api/media/...` URL preservation, original bytes readable before deletion, exact article removal, successful cleanup queue status, manifest tombstone, fresh service read rejection with 404, a delete operation whose purge time is exactly 30 days after application, and physical R2 retention. Its small byte payload tests storage lifecycle, not PDF rendering or extraction; the browser fixture provides the real PDF proof.

```text
npm run test:server -- tests/server/runtime-services.test.js
Test Files  1 passed (1)
Tests       41 passed (41)
Start at    08:51:38
Duration    1.19s
```

The first narrow authoring attempt used the wrong upload argument (`byteLength` instead of `contentLength`) and failed before cleanup. Correcting that exact service signature produced 1 pass / 40 filtered tests in 990 ms; this was not product-red evidence. The full-file execution above includes the finalized `userId` argument. Existing tests were preserved, and scoped `git diff --check` passed.

[Media service](../../../src/lib/server/services/media.ts) checks the active manifest before R2 access. [Article cleanup](../../../src/lib/server/services/articles.ts) creates durable cleanup intent, deletes the article, then attempts logical tombstoning. [The existing API contract](../../../docs/api-contract.md) distinguishes logical deletion from 30-day physical retention and explicitly allows previously known production R2 URLs to remain readable during retention. Public immutable media is not an immediate cached-copy revocation promise.

Recommended documentation clarification: explicitly include previously cached proxy responses alongside directly served canonical R2 copies. The controller owns that documentation decision. No public API, schema, sanitizer, caching behavior, or product source changed in this task.
