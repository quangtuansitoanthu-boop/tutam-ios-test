---
phase: 1
title: "Chốt baseline và bảo vệ backup"
status: in-progress
priority: P1
dependencies: []
effort: "0.5-1 ngày"
---

# Phase 1: Chốt baseline và bảo vệ backup

## Overview

Đóng băng baseline repo và chứng minh backup nguồn trước mọi thay đổi Cloudflare. Không đọc Supabase live, không tạo cloud resource.

## Context Links

- Plan: [plan.md](./plan.md)
- Brainstorm: [report](../reports/260730-2252-cloudflare-migration-brainstorm-report.md)
- Source: `/Users/chien/Desktop/tutam/supabase/database.backup.sql`
- Source: `/Users/chien/Desktop/tutam/supabase/storage/`

## Requirements

- Chốt đợt reorganize hiện tại thành commit riêng sau khi chạy lại validation.
- Ngăn backup, `.wrangler/`, migration workdir, secrets và generated output vào git.
- Tạo source manifest deterministic, chỉ ghi metadata/hash; không ghi row values hoặc credentials.
- Ghi snapshot boundary: không có live delta và không thể khẳng định dữ liệu sau thời điểm backup.
- Ghi owner sign-off: mọi trạng thái sau snapshot nằm ngoài nguồn migration theo quyết định đã duyệt.

## Architecture

`backup files -> inventory/checksum script -> untracked manifest + redacted summary -> migration phases`.

## File Inventory

| Action | File | Test impact |
|---|---|---|
| Modify | `/Users/chien/Desktop/tutam/.gitignore` | Assert sensitive/generated paths ignored |
| Create | `/Users/chien/Desktop/tutam/scripts/migration/create-source-manifest.js` | Unit tests for stable hashes/counts |
| Create | `/Users/chien/Desktop/tutam/tests/migration/source-manifest.test.js` | Baseline gate |
| Create | `/Users/chien/Desktop/tutam/docs/migration-source-boundary.md` | Review only |
| Generate, untracked | `/Users/chien/Desktop/tutam/.migration-work/source-manifest.json` | Used by later verifiers |

## Interface Checklist

- [x] `createSourceManifest({ sqlPath, storagePath, outputPath })`
- [x] Manifest schema version and generation timestamp.
- [x] SQL SHA-256 and byte size.
- [x] Canonical digest theo table + primary key và table root hash, lưu untracked.
- [x] Object key, byte size, MIME inference, SHA-256.
- [x] Exclude filesystem metadata such as `.DS_Store`; report it separately, never upload.
- [x] Expected aggregates: 103 objects, 226.096.964 bytes.
- [x] No file content, password, token, email or account ID in logs/report.

## Implementation Steps

1. Rerun syntax/path/local HTTP checks for reorganized repo.
2. Review diff; commit reorganization separately before migration changes.
3. Extend `.gitignore` for `supabase/`, `.wrangler/`, `.migration-work/`, `dist/`, secrets and local D1/R2 state.
4. Implement streaming SHA-256 manifest generator; reject symlink/path escape and duplicate object keys.
5. Generate manifest from the supplied backup only.
6. Record immutable counts/bytes and explicit “no Supabase live” boundary.
7. Generate canonical typed-field digests per row without exposing values.
8. Run secret scan and `git status` check proving source backup remains untracked.

## Test Scenario Matrix

| Priority | Scenario | Expected |
|---|---|---|
| Critical | Real backup inventory | SQL hash present; 103 objects; 226.096.964 bytes |
| Critical | Duplicate key/symlink fixture | Fail closed |
| High | Run generator twice | Same content hashes and sorted object list |
| High | Mutate one COPY field in fixture | Exact table/primary-key digest mismatch |
| High | Backup path accidentally staged | Git/CI guard fails |
| Medium | Unknown extension | Preserve key; MIME becomes safe fallback |
| High | `.DS_Store` present beside objects | Excluded; app-object count remains 103 |

## Success Criteria

- [ ] Reorganization baseline committed and clean except intentional backup/plan files.
- [x] Backup and generated sensitive paths cannot be staged normally.
- [x] Source manifest matches known aggregates and is reproducible.
- [x] No Supabase network request executed.
- [x] Phase 2 has a stable source contract.

## Dependency Map

Phase 1 blocks all later phases. Phase 3 consumes the manifest; Phase 6/7 compare target state against it.

## Risk Assessment

| Risk | Mitigation |
|---|---|
| Backup accidentally committed | `.gitignore`, staged-file guard, secret scan |
| Source modified mid-migration | Hash at Phase 1 and recheck before Phase 6/7 |
| “100%” misunderstood as live parity | Document snapshot boundary prominently |
