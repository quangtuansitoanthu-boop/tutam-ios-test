---
title: Harden production readiness and private D1 backup gate
date: 2026-09-05
summary: Approved release-safety correction after disabled Facebook secrets blocked deployment; execution and merge still pending.
---

# Harden production readiness and private D1 backup gate

## What happened

Official shipping preflight found both production manifests required Facebook secrets even while importing was disabled. The main-push migration ordering could alter D1 before that deployment failure surfaced. The user explicitly approved the release-safety correction, preflight of both workers, and a verified private D1 export retained before migration, followed by reviewed PR/merge work.

## Decision

Keep Facebook importer disabled until genuine provider readiness. Optional Facebook login credentials must not become unconditional importer deployment prerequisites. Validate actual enabled integration requirements without dummy secrets or printing values. Preserve core web secrets.

The selected release design places both-worker readiness, exact-target D1 export verification, and private backup retention before migration; CI archival failure must stop migration. Backups must never enter git or the public media R2 bucket. Exact executable interfaces and recovery instructions will be documented only after source verification.

## Current evidence and limits

The deployment-docs audit found stale unconditional Facebook secret requirements and an external-only backup paragraph. README already routes operators to the owning runbook. Implementation, current focused/full verification, live backup capture, PR creation and merge are not claimed by this entry. A separately reported retry kill-switch concern awaits its own user approval and is not treated as already fixed.

The original feature plan remains in progress at 68/72: its original large-PDF manual measurement and Meta/editorial gates are not release-certified. No social or AgentWiki publication is performed.

## Next steps

Read the finalized release scripts/workflow, update only owning deployment guidance, validate links, and record actual verification/recovery evidence in the ship report. Complete independent review and authorized shipping checks before claiming merge or deployment success.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.

## Later checkpoint before shipping pause

The controller confirmed both-worker live release preflight passed with importing
disabled in both environments: six required web secret names and none for jobs.
The real private D1 export passed local replay, integrity, foreign-key, core-schema
and migration-history verification after the verifier moved CREATE VIEW statements
ahead of dependent INSTEAD OF triggers in a working copy. The original 9,880,753-byte
export is unchanged; its exact private location and checksum are recorded in
[the ship execution report](../reports/ship-260905-25-execution.md).

Deployment guidance now links the executable ordering/verification owner and
distinguishes local replay from an actual production restore or CI archival.
The separately authorized Facebook retry guard passed its narrow regressions;
three additional blocking review concerns still await user approval. Fresh full
release checks, PR/CI, migration, deployment and merge are not claimed. No process
was started by this documentation/journal task. AgentWiki and social publishing
remain skipped.

## Approved privacy and synchronization repairs

The user approved the three remaining review groups and continuation to PR/merge.
Presence now consults current consent and clears prior identity/activity inside
the heartbeat throttle. Its causal tests went from four failures to five passes;
independent review found no remaining presence finding.

Reading deletion exposed several distinct network orderings, not merely a missing
button guard. Persisted dispatch/dependency state prevents a sent create from
being mistaken for an unsent one. Real D1 tests also exposed a failed-before-commit
predecessor stranded behind another record's device sequence. Independent review
caught stale detail/list responses after delete acknowledgement and stale 404s
after a new acknowledged record. Shared mutation-version fences now protect all
of those read paths. Latest narrow evidence: 11 D1 cases, 67 reading unit tests,
zero type/check errors; existing CKEditor CSS warnings remain.

Practice positions are being cut over to the typed reading owner, while aggregate
compatibility retains historical reads and only its remaining listening writes.
The existing manual-practice rejection remains required at every supported write
ingress, including legacy data-table routes. Full release verification and final
whole-change review still precede PR/merge; none is claimed complete here.

Architecture/API guidance records only the affected boundaries. Detailed evidence
is owned by the linked ship execution report and the focused repair reports.
The original PDF/Meta/editorial criteria are unchanged. No social or AgentWiki
publication is performed.
