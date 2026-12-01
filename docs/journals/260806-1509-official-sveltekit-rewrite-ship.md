# Official SvelteKit Rewrite Ship

**Date**: 2026-08-06 15:09
**Severity**: High
**Component**: SvelteKit rewrite / Cloudflare production runtime
**Status**: Ready to land

## What Happened

Branch `worktree/sveltekit-full-rewrite` finished the rewrite push against `origin/main`: SvelteKit production runtime, separate Cloudflare D1/R2/jobs/rollback wiring, UI parity for admin/reader/audio/practice/PWA, CSR session reuse on client navigation, self-hosted fonts, skeleton loaders, and deployment safeguards. Issue #1 is the tracking anchor for this ship.

The branch is ready to target `main`, but I am not claiming merged state until that is actually verified in the remote history.

## The Brutal Truth

This was a lot of work and it was easy to lose the plot in the volume of files. The uncomfortable part is that the rewrite is genuinely broad, yet one boring local-runtime problem still forced an operational workaround. That is exactly the kind of thing that wastes hours if nobody writes it down clearly.

## Technical Details

`git diff --stat origin/main...HEAD` shows the rewrite is not a small patch: 572 files changed, 39,949 insertions, 1,048 deletions. The production branch now carries the SvelteKit runtime and the associated docs, plans, tests, and deployment scripts. The release gate is still expected to use the 194-case E2E suite in two shards, `104/104` + `90/90`, because a single long pass can crash Wrangler `4.115.0` in local runtime mode.

The final security pass closed two P2 findings. Legacy password login now checks a username-independent IP bucket before JSON/account/PBKDF2 work. Google OAuth start keeps the edge IP limiter and also claims one atomic D1 minute bucket before creating durable state, with a hard global ceiling of 30 starts per minute. Migration `0012` adds the admission table plus indexed retention paths. The jobs worker runs hourly, drains bounded batches, and fails visibly when a backlog remains.

## What We Tried

- Kept the rewrite documented instead of pretending the branch was a tidy feature.
- Preserved the shard workaround rather than hiding the crash behind a fake green run.
- Kept `main` as the stated target and avoided asserting merge status without proof.
- Replaced a misleading constant-key Cloudflare Rate Limiting binding after review confirmed those counters are local to a Cloudflare location, not globally serialized.
- Used one conditional D1 UPSERT for global OAuth admission and retained the edge limiter as secondary protection.

## Root Cause Analysis

The root cause is simple: this ship is big, and the local runtime still has a failure mode unrelated to app correctness. The rewrite itself is not the issue; the validation path is. If we had treated the Wrangler crash as noise, we would have poisoned the release record.

## Lessons Learned

- Write the operational workaround into the ship record immediately.
- Do not call a branch “merged” until the remote says so.
- For long Cloudflare E2E runs, shard early instead of waiting for a crash to remind us.
- Provider semantics matter: a key named `global` does not create a global limit when counters are colo-local.
- Retention must have both bounded work and observable backlog; silent partial cleanup is not enough.

## Next Steps

- Confirm the actual merge or PR state against `main`.
- Keep the two-shard E2E requirement in the release checklist until the Wrangler runtime issue disappears.
- Owner: release lead, same day.
