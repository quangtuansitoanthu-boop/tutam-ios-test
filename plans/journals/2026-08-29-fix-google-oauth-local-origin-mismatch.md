---
title: Fix Google OAuth local origin mismatch
date: 2026-08-29
summary: Canonicalize localhost OAuth starts to 127.0.0.1 before creating browser-bound state and cookies.
---

# Fix Google OAuth local origin mismatch

## What happened

Google OAuth on `production-remote` returned `oauth_transaction` and left the newly created D1 OAuth state unconsumed. HTTP-loopback cookies were already valid when the request and callback used the same host, but a start request on `localhost:4173` received a host-only cookie while `APP_ORIGIN` sent the callback to `127.0.0.1:4173`.

## Decision

Keep the browser-binding cookie and its CSRF protection. Canonicalize GET `/api/auth/google` to the configured `APP_ORIGIN` before rate limiting, state creation, or cookie issuance. HTTP loopback uses a host-only non-Secure cookie; HTTPS and non-loopback origins retain `__Host-*; Secure`.

## Verification

The new API regression test failed before the canonical redirect and passed after it. Auth tests passed 31/31, API tests passed 22/22, Svelte check reported zero errors and warnings, and the production build completed. A live scripted alias flow reached `oauth_exchange` with a deliberately invalid Google code, proving it passed transaction-cookie verification.

## Next steps

Retry a real Google login from either `localhost:4173` or `127.0.0.1:4173`. Commit and push only when requested.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
