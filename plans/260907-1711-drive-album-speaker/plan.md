# Drive album speaker defaults

Release follow-up: user subsequently authorized production delivery; included in the community-popularity release tracked by issue #33. Earlier local-only verification remains the evidence below; no live Drive scan has been performed.

Outcome: derive missing dien_gia from the last spaced dash in a Drive folder name, keeping the complete existing album title and preserving nonempty manual author fields. Include old imports with unchanged fingerprints. No production scan or data changes in this task.

Cause: scanner insert/update statements never write dien_gia; unchanged fingerprints skip existing albums entirely. Runtime delegates to the worker scanner.

Implementation: parse supported spaced dash variants, create speaker on new rows, detect missing-speaker backfills in preview, conditionally fill blank fields in update SQL. Existing speaker column from migration 0018; no new schema.

Validation: real isolated D1 tests for create, backfill on unchanged fingerprint, read-only preview, manual preservation and repeated scan idempotency. Parser tests cover dash variants and missing separators. Worker tests 52 passed; API tests 68 passed; typecheck 0 errors (26 existing editor CSS warnings); build passed. Local review verified parameter binding, preview safety, manual-field preservation, unchanged ordering/visibility and use of existing schema. Status: complete locally, not committed/deployed. No live Drive scan performed.
