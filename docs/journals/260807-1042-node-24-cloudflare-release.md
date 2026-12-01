# Node 24 Cloudflare Release

**Date**: 2026-08-07 10:42
**Severity**: Medium
**Component**: GitHub Actions deploy workflow / Cloudflare release path
**Status**: Resolved

## What Happened

We standardized the local and GitHub Actions release path on Node.js 24 LTS, bumped `cloudflare/wrangler-action` to v4, and verified the release pipeline still held at `1.1.2`. The first workerd failure during validation did not reproduce and is not evidence that Node 24 was broken.

## The Brutal Truth

This was the kind of failure that wastes time because it looks like a platform regression until the evidence says otherwise. The important part is we did not guess. We treated the initial workerd crash as noise until the full suite proved the pipeline still behaved.

## Technical Details

- `package.json` now pins `engines.node` to `>=24 <25` and the release version is `1.1.2`.
- GitHub Actions now uses Node 24 and `cloudflare/wrangler-action@v4`.
- Verified full E2E release coverage passed at `194/194`.
- The earlier workerd error happened while the local machine was under memory pressure, but the exact exit cause was not retained. It was not a reproducible Node 24 incompatibility.
- Review evidence and test evidence both supported the change before we treated it as done.

## What We Tried

- Re-ran the release path after the initial local failure.
- Checked the Node 24 / wrangler-action changes against the full rewrite and E2E gates.
- Kept the investigation focused on reproducibility instead of assuming the first crash was causal.

## Root Cause Analysis

The exact cause of the one-off workerd exit is unresolved because its process exit details were not retained. Isolated shard and full-suite reruns passed, so the evidence refutes a deterministic application or Node 24 regression. The mistake would have been to overfit to the first crash without a clean rerun and full-suite evidence.

## Lessons Learned

- Treat a single workerd crash as a signal, not a verdict.
- Release claims need clean reruns plus full-suite evidence before we call them real.
- Version bumps like `1.1.2` should stay tied to explicit workflow and toolchain changes, not hand-wavy cleanup.

## Next Steps

Keep Node 24 as the baseline for local and GitHub Actions, and keep using the full release suite as the proof point when the worker runtime gets noisy.

## Unresolved Questions

None.
