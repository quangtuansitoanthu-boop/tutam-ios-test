# Documentation synchronization — 05 September 2026

Status: DONE

Updated only the three existing owning documents. Existing CKEditor/shared-authoring, native-dialog, foreground-token and personal-header guidance was preserved. The installed `ak-docs` update workflow guided keeping navigation and durable constraints in docs while leaving execution status here.

- [Design guidelines](../../../docs/design-guidelines.md): immediate serialized `onChange` is required so save/unmount does not omit visible edits; only preview may wait 120ms. Native modality now explicitly includes the meditation chooser and chooser-to-session focus handoff.
- [System architecture](../../../docs/system-architecture.md): downloaded-PDF homepage fallback is current-principal, checksum-verified and read-only pending successful live refresh; HTTP denials/malformed responses do not trigger it. Cold unauthenticated offline shells remain anonymous, with no remembered auth restoration or private API caching. Normalized saved-audio membership/deletions remain authoritative over compatibility metadata. Removed the obsolete claim that leaving Pháp Thoại invokes a playback-exit guard.
- [Codebase summary](../../../docs/codebase-summary.md): added direct navigation to the shared CKEditor, native-modal action, downloaded-PDF fallback and normalized sync repository owners.

## Source evidence

- [Shared editor](../../../src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte): `change:data` serializes/emits immediately, while `previewDebounceTimer` delays only rendered preview.
- [Modal lifecycle](../../../src/lib/browser/modal-dialog.ts), [chooser](../../../src/lib/components/practice/dialog/MeditationChooser.svelte), [session](../../../src/lib/components/practice/meditation/MeditationScreen.svelte), and [quotes](../../../src/routes/trich-dan-cua-toi/+page.svelte): native modal action and surface-specific cancel semantics.
- [PDF fallback](../../../src/lib/browser/offline-pdf-library.ts), [verified downloads](../../../src/lib/browser/offline-pdf-database.ts), [homepage](../../../src/routes/+page.svelte), [resolver](../../../src/lib/browser/offline-pdf-resolver.ts), and [cache policy](../../../src/lib/pwa/service-worker-policy.ts): network-error-only metadata fallback, current owner/key checks, checksum verification, management gating and API-cache exclusion.
- [Sync repository](../../../src/lib/server/repositories/sync-repository.ts) and [saved-audio report](./saved-audio-sync-260905.md): normalized membership/deletion hydration for aggregate and authenticated dedicated player reads; retained legacy local-player snapshot path.

## Verification and limits

Checked all 29 local Markdown link targets in the three edited evergreen docs; every target exists. `git diff --check` passed for those files. Reviewed the changed claims against current source, rather than copying completion claims from the plan.

There is no physical root `AGENTS.md` in this checkout; the supplied session instructions were used alongside README navigation and the phase-12 contract. No product code, tests, build, runtime/server, production operation or commit was performed. Full runtime/test verification remains owned by the parent; this docs pass makes no full-green claim.

Unresolved questions: none for this documentation scope.

## Public-media cache clarification — follow-up

Updated only [API contract / Read và delete](../../../docs/api-contract.md#read-và-delete)
in this follow-up. Fresh media-service requests still require an active manifest
and return 404 after tombstoning. Previously cached public proxy responses, like
known direct-R2 copies, are not instantly revocable and do not establish current
manifest state. Existing retention, privacy and cache policies are unchanged.

Verified [getMedia and tombstoning](../../../src/lib/server/services/media.ts)
against the [active-manifest query](../../../src/lib/server/repositories/media-repository.ts).
The [cleanup diagnosis](./pdf-media-cleanup-260905.md) was read through EOF: exact
D1 queue/manifest tombstones had no cleanup error; ordinary GET retained its
pre-delete request ID with cache HIT, while same-URL `Cache-Control: no-cache`
returned 404 with a new request ID. That observed distinction supports the narrow
clarification, not an exception to fresh proxy authorization or privacy.

Direct dependency-source access was denied by the workspace hook and was not
bypassed. No adapter algorithm is asserted in the evergreen update. New local
source/report links resolve and scoped whitespace validation passes. Prior three
docs edits are preserved; PDF panel positioning restores the existing viewport
invariant and needs no further owning-doc change. No product/test/build/runtime
or production change was made here. Final aggregate verification and overall
acceptance remain pending with the controller; this note is not a full-green claim.
