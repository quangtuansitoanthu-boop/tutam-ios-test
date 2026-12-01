---
phase: 3
title: "Xây pipeline chuyển đổi và kiểm chứng dữ liệu"
status: completed
priority: P1
dependencies: [1, 2]
effort: "2-4 ngày"
---

# Phase 3: Xây pipeline chuyển đổi và kiểm chứng dữ liệu

## Overview

Xây converter PostgreSQL COPY → D1-compatible records, schema migrations, R2 copier và deterministic verifier. Chạy local trước, không gọi Supabase live.

## Context Links

- Plan: [plan.md](./plan.md)
- Source boundary: `/Users/chien/Desktop/tutam/docs/migration-source-boundary.md`
- [D1 import guidance](https://developers.cloudflare.com/d1/best-practices/import-export-data/)
- [D1 foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/)

## Requirements

- Parse PostgreSQL COPY escapes an toàn; không `eval`, không log values.
- Chỉ chuyển app-owned data và auth identity tối thiểu; archive-only platform rows không vào runtime schema.
- Giữ IDs/UUIDs, timestamps, JSON shapes, uniqueness, cascades.
- Rewrite Supabase storage URLs thành stable object-key references; public base URL resolve theo environment ở API/client boundary.
- `nguoi_dung` source chuyển sang `legacy_accounts`; runtime không chứa plaintext password column.
- Legacy passwords dùng versioned PBKDF2-HMAC-SHA-256, CSPRNG salt riêng, secret pepper và benchmarked cost; không hạ dưới security baseline chỉ để vừa Free CPU.
- Import row lớn bằng prepared bindings, không literal SQL >100 KB.
- Mỗi import có `migration_run_id`, expected digests/counts và sealed completion marker; target chưa seal không được bind.

## Architecture

`dump parser -> normalized records + stable media keys -> per-row digests -> disposable D1 target + migration ledger/seal`; song song `storage tree -> R2 copy -> object manifest`; cuối cùng `source/target verifier`.

## File Inventory

| Action | File | Test impact |
|---|---|---|
| Create | `/Users/chien/Desktop/tutam/migrations/0001-application-schema.sql` | D1 schema/cascade tests |
| Create | `/Users/chien/Desktop/tutam/migrations/0002-auth-and-session-schema.sql` | Auth ownership tests |
| Create | `/Users/chien/Desktop/tutam/migrations/0003-migration-and-media-operation-schema.sql` | Seal/saga tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/parse-postgres-copy.js` | COPY fixture tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/normalize-application-records.js` | Type/JSON tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/rewrite-storage-urls.js` | Deep URL tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/hash-legacy-passwords.js` | Known-vector/no-log tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/import-d1-records.js` | Prepared/batch tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/copy-r2-objects.js` | Key/MIME/hash tests |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/verify-target-state.js` | Full acceptance gate |
| Create | `/Users/chien/Desktop/tutam/tests/migration/*.test.js` | Regression suite |

Mỗi module giữ dưới khoảng 200 dòng khi có boundary thật; shared parsing/hash helpers đặt trong `scripts/migration/lib/`.

## Interface Checklist

- [x] `parseCopySections(stream, allowedTables)`.
- [x] `normalizeRecord(table, rawRow)`.
- [x] `rewriteStorageUrlsToKeys(value, urlMap)`.
- [x] `hashLegacyCredential(password, salt, params)`.
- [x] `importRecords(db, table, records, batchSize)`.
- [x] `copyObjects(sourceRoot, bucket, prefix?)`.
- [x] `verifyDatabase(sourceManifest, db)`.
- [x] `verifyObjects(sourceManifest, bucket)`.
- [x] Exit codes: 0 pass; non-zero on any mismatch.
- [x] Per-PK canonical digest and table root digest.
- [x] Migration ledger: started → imported → verified → sealed.

## Implementation Steps

1. Define SQLite schema for 8 app tables plus users, identities, legacy accounts, sessions and OAuth state.
2. Preserve FK cascades and indexes; use TEXT for UUID/JSON/timestamps, INTEGER for booleans/counters.
3. Build fixture-driven COPY parser and table allowlist.
4. Normalize PostgreSQL types; validate every JSON field before insert.
5. Freeze unique `(issuer, provider, provider_id) -> original UUID`; forbid email-only auto-link.
6. Map 86 identities to original UUIDs; ensure 84 sync rows keep ownership.
7. Transform 2 legacy credentials directly to versioned PBKDF2 records in memory; pepper only from secret input.
8. Map every storage URL to a stable key in `covers/`, `content/`, `pdfs/`; deep-scan all text/JSON.
9. Import local D1 under a migration run with prepared batches and FK defer/check.
10. Compare every per-PK digest, then seal only after FK/JSON/count/root hashes pass.
11. Copy local objects into local R2 simulation and preserve MIME/cache metadata.
12. Produce redacted target manifest and fail on any mismatch.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Full dump conversion | 569 app rows; 86 users/identities; 84 sync; 2 legacy |
| Critical | Full object copy | 103 keys; 226.096.964 bytes; all SHA-256 match |
| Critical | Password migration | Same input verifies; plaintext absent from DB/log/output |
| Critical | URL deep scan | Zero Supabase URL; every reference resolves to known object key |
| Critical | Interrupted import | Target stays unsealed/unbindable; fresh recreate succeeds |
| Critical | OAuth collision/unknown subject | Fail closed; no email fallback |
| High | 463 KB content row | Import succeeds via bound value |
| High | FK/unique/cascade | `foreign_key_check` empty; constraints enforced |
| High | Malformed JSON/COPY escape | Fail closed with table/row metadata only |
| Medium | Re-run import | Deterministic result or explicit clean-target refusal |

## Success Criteria

- [x] Local D1 verifier passes every expected count/hash/integrity rule.
- [x] Local R2 verifier passes exact key/byte/hash rules.
- [x] Password plaintext never persists beyond source stream processing.
- [x] Runtime schema contains no Supabase platform-only tables/tokens.
- [x] Converter is idempotent against a fresh target and refuses unsafe partial overwrite.
- [x] Every row digest matches by table/PK and migration run is sealed.
- [x] KDF benchmark recorded; Workers Paid becomes dependency if secure cost exceeds Free CPU.

## Dependency Map

Depends on Phase 1 manifest and Phase 2 local bindings. Produces schema/data artifacts consumed by Worker in Phase 4 and staging in Phase 6.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| COPY escaping corrupts Vietnamese/HTML | Byte-preserving fixtures plus canonical hashes |
| URL hidden in nested JSON/HTML | Recursive scanner and zero-old-host gate |
| Large literal exceeds D1 statement limit | Prepared statements; SQL text stays small |
| Password leaks during conversion | In-memory transform, redacted errors, secret scan |
| Auth internals mistaken for app data | Explicit allowlist and archive-only report |
