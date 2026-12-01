# Provider-neutral member semantics — investigation report

## Executive summary

- **Issue:** Admin member inventory and online-presence projections labelled every ordinary authenticated account as Google, including Facebook-only and multi-provider accounts.
- **Impact:** The admin UI and API displayed incorrect identity-provider claims after Facebook Login was added; presence/community analytics repeated the same incorrect label.
- **Root cause:** Member and presence contracts encoded the former single-provider assumption as `kind/accountType = google`. The principal used by those services intentionally exposes the application account and role, not a definitive linked-provider set, so a provider label could not be derived safely from the existing queries without adding identity joins and multi-provider semantics.
- **Status:** Resolved locally with provider-neutral application-member semantics. No production, remote database, deploy, commit, or push operation was performed.

## Reproduction evidence

Before the fix, focused regressions failed at all three affected boundaries:

- Component assertions found the `Google` account filter/dialog copy and no `member` account type.
- Service assertions received `kind/accountType = google` for Facebook-only and linked Google+Facebook accounts, and dashboard/community presence classified ordinary users as Google.
- API assertions received the old Google DTO and had no canonical provider-neutral member mutation route.

The existing admin-member query reads `app_users` only, while linked identities are one-to-many in `auth_identities`. The presence principal similarly represents an authenticated application user rather than a provider inventory. That proves the provider-specific label was an unsupported inference rather than reliable repository data.

## Changes

- Admin member DTOs now use `kind: member` and `accountType: member|admin`; names, validation messages, filters, dialog copy, and immutable-email guidance are provider-neutral.
- `PATCH|DELETE /api/admin/members/:id` is the canonical mutation route. `/api/admin/members/google/:id` remains as a compatibility alias and returns the current neutral DTO.
- The online dashboard classifies visitors as `guest|member|internal`; ordinary authenticated users are members, CTV/admin accounts remain internal, and unauthenticated traffic remains guest.
- Admin community online totals expose `members`, `guests`, and `internal` instead of describing all ordinary users as Google.
- The existing migration-0014 database check constraint still accepts only `guest|google|internal`. The presence repository therefore translates the current `member` service contract to the legacy `google` storage token at the single persistence boundary. No provider claim escapes through current service/API/UI DTOs, and no unsafe partial migration was introduced.
- API, architecture, and code-standard documentation now define the neutral contract and its legacy route/storage compatibility.

## Regression coverage

- A server test seeds a Facebook-only user and a user with both Facebook and Google identities; both project as neutral members and neither DTO contains a Google label.
- Presence coverage sends a real authenticated heartbeat, verifies the dashboard emits `accountType: member`, and verifies the constrained legacy row remains readable as `google` internally.
- Dashboard rendering covers member, guest, and internal labels and rejects Google wording in the member manager/dialog.
- API coverage exercises the neutral list DTO, canonical mutation route, and old route alias.
- Admin community service/API/component coverage uses the `members` online total.

## Verification

- `npm run test:unit -- tests/component/admin-dashboard.test.ts tests/component/practice/practice-community.test.ts` — 15 passed across 2 files.
- `npm run test:server -- tests/server/runtime-services.test.js` — 39 passed.
- `npm run test:api -- tests/api/api-contract.test.js` — 40 passed.
- `npm run check` — 0 errors; 26 pre-existing/concurrent unused-selector warnings in `ProfessionalRichTextEditor.svelte`.
- `git diff --check` — passed.

## Scope notes

- Provider-specific OAuth routes, Facebook/Google identity implementation, Google Drive/media behavior, browser labels, and analytics traffic-source labels remain provider-specific where that is factual.
- Comments authentication copy still contains a separate Google-only product message outside the assigned admin-member/presence ownership; it was reported to the controller and was not changed here.

Status: DONE
Summary: Admin member management and presence/community analytics now use provider-neutral member semantics, with deterministic Facebook-only and multi-provider regression coverage. The canonical neutral route is live while the old Google-shaped route and legacy analytics storage token remain contained compatibility details.
Concerns/Blockers: A separate comments UI still has Google-only authentication copy outside this task's ownership; no blocker within the assigned admin-member and presence scope.
