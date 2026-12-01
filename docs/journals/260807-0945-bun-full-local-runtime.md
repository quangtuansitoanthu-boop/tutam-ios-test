---
title: Bun full local runtime
date: 2026-08-07
tags: [local-development, bun, vite, cloudflare, d1]
---

# Bun full local runtime

## Context

`bun run dev` started Vite, but local authentication could fail because the
configured origin did not match `127.0.0.1:4173`, required secrets were absent,
and a fresh local D1 database was not prepared automatically.

## What happened

- Aligned the local Cloudflare origin with Vite.
- Added a runner that applies local D1 migrations and an idempotent admin seed
  before starting Vite HMR.
- Kept `bun run dev:vite` as the raw Vite escape hatch.
- Invoked Vite and Wrangler through their JavaScript entrypoints so the workflow
  does not depend on POSIX shims or Windows `.cmd` execution behavior.
- Added bounded signal escalation and focused configuration coverage.

## Reflection

The SvelteKit adapter already supplied Cloudflare bindings through
`platformProxy`; running another Wrangler web server was unnecessary. The fix
belonged in environment preparation and origin alignment, not in a second
runtime process.

## Decisions

- Local credentials and secrets remain deterministic and local-only; production
  environment variables do not inherit them.
- Seeding uses `INSERT OR IGNORE` to preserve developer-owned local changes.
- Migration or seed failure stops startup instead of serving a partially ready
  application.

## Next

- Continue full browser verification for the broader admin members/settings
  plan independently of this local-runtime fix.

## Unresolved questions

- None.
