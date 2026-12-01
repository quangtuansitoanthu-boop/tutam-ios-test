# Phase 2 — Google-only member management

Status: Completed

## Files

- `src/lib/components/admin/members/AdminMemberManager.svelte`
- `src/lib/components/admin/members/AdminMemberDialog.svelte`
- `src/lib/components/admin/members/admin-member-types.ts`
- `src/lib/server/services/admin-members.ts`
- `src/lib/server/services/admin-members-input.ts`
- `src/lib/server/http/api-handler.ts`
- `src/lib/styles/admin-member-management.css`

## Steps

1. Remove create-internal-account actions, username/password fields and internal
   account branches. Keep `Loại tài khoản`, but derive it from the Google member's
   role: `Google` for `user`/`ctv`, `Quản trị viên` for `admin`.
2. Keep email visible in the Google edit dialog as a disabled/read-only identity
   field; submit only display name and allowed role changes.
3. Restrict member routes/services to Google IDs and remove `POST /api/admin/members`.
4. Remove email from the server update builder so a crafted request cannot mutate it.
5. Preserve self/last-admin protections and revoke sessions on role change.

## Verification

- Component rendering has no internal/password affordances.
- `Loại tài khoản` can independently filter ordinary Google-backed members and
  Google-backed administrators.
- An email field cannot be changed by UI submission or direct API input.
- Name/role update and Google-member delete continue to work.
