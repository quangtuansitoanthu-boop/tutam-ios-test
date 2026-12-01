# Practice log modal + D1 dev failure

**Date**: 2026-08-02 12:32  
**Severity**: High  
**Component**: SvelteKit dev runtime, Tu Tập tracker modal  
**Status**: Resolved

## Context

Dev traffic on `/tu-tap` was crashing with `D1_ERROR: Failed to parse body as JSON` while opening the practice log modal, and the modal UI had drifted from the legacy shell.

## Root Cause

The SvelteKit hook was too aggressive around D1-backed session/seal checks. A transient D1 failure could bubble into page/API handling instead of being handled with the correct contract: non-API rendering should survive, API requests must fail closed with `503 migration_unsealed`.

## Decision

Keep session lookup best-effort for non-API page rendering, but preserve API fail-closed behavior. Also port the practice log modal and tracker trigger back to the legacy compact geometry/copy instead of the wider rewrite version.

## Verification

Passed: API 18/18, deployment 9/9, server 22/22, unit 153/153, E2E 12/12. Review had no blockers.

## Impact

Users can open Tu Tập pages without the dev D1 hiccup killing the render path, while API boundaries still reject unsealed / unhealthy runtime states. The tracker trigger and log modal now follow the legacy spacing, copy, and responsive breakpoint rules.
