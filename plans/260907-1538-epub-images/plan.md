# EPUB with bundled images

Accepted outcome: export the complete book, including opening content and ordered chapters, with inline images available offline. Fetch images only after an authorized download click. Fail visibly on missing images; allow retry. No production data changes or deployment.

Diagnosis: epub.ts writes HTML-only ZIP entries; image URLs remain external. ReaderBoundary eagerly creates the archive and drops opening content when chapters exist.

Reviewed implementation: retain the synchronous archive writer for compatibility; add a browser preparation layer that parses HTML into XHTML, fetches/deduplicates images with bounded concurrency, converts non-core raster formats to JPEG (opaque, quality 0.9) or PNG (transparent), and adds binary resources to the manifest. Add an optional async file callback to DownloadGate after its existing auth gate. Cancel on unmount and reject stale reader results.

Verification: archive binary/manifest tests, browser export with real local image bytes, image failure/retry, existing reader/download tests, typecheck and production build. Preserve PDF download behavior and prior unrelated changes.

Status: complete locally; not committed or deployed.

Validation: 82 reader unit/component tests passed. Typecheck: 0 errors, 26 existing editor CSS warnings. Production build and 2 focused browser tests passed (image archive failure/retry/offline decoding, existing authenticated EPUB/PDF downloads). ZIP bytes and manifest checked; opening text and image ordering preserved; serialized XML parses successfully. Local review covered callers, auth gate, cancellation, object URL ownership, image deduplication, and bounded concurrency.

Initial browser attempt failed during hydration before the scenario, while check/sync and build overlapped. Sequential rebuilds passed; do not run SvelteKit sync/check concurrently with its build.

Limits: external image hosts must allow browser CORS; unavailable images stop export. Full 565-image production-book export and third-party ebook reader compatibility have not been live-verified. No production content changed. Test server exited and test-owned content was removed.
