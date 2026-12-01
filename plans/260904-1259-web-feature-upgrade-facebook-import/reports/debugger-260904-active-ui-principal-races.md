# Active UI principal races - Debugger Report

## Executive Summary

- **Pháp thoại issue:** A favorite/listen-later toggle captured account A's optimistic snapshot, but its deferred response used the mutable global audio namespace. After A→B, a successful A response could hydrate B with A's remote library; a failed A response could roll A's captured snapshot into B.
- **Tu Tập issue:** Account switching needed to settle every live automatic producer while the old outbox/storage still owned the page, and a delayed account A cloud pull needed a generation boundary before it could update the new principal's storage or UI. Guided meditation and scripture startup also had awaited continuations that could reacquire resources after a switch.
- **Status:** Resolved. Both active pages now capture immutable principal generations, synchronously settle/clear old-principal state, abort or ignore stale continuations, and hydrate only the selected principal.

## Root Cause Evidence

### Pháp thoại collection toggles

1. `toggleCollection` captured `previous` from the active namespace and optimistically changed it before awaiting `/api/player-sync`.
2. The request originally read session credentials from mutable state, while both `applyRemotePlayerSync(remote)` and `replaceStoredLibraryState(previous)` ran without proving that the initiating principal still owned the page.
3. The page had no collection-request generation or abort owner. Its session-change path therefore could not cancel account A's request before selecting account B/guest storage.
4. Deterministic deferred-success and deferred-failure tests reproduce the critical ordering: begin as A, transition to B, then resolve or reject A. Neither A callback may run in B.

### Tu Tập producer and pull lifecycle

1. The practice outbox is principal-scoped, so active evidence must finish before `setSession` selects the next namespace. Finishing afterward would enqueue the completion under B/guest.
2. Parent implementation had the correct high-level order: increment the practice generation, settle active work, then assign `syncSession`, select storage/outbox, and pull the new principal. The missing proof was deterministic coverage across scripture, model chant, guided meditation, and rosary.
3. The cloud pull used an awaited coordinator. Without checking the captured generation, principal, and storage instance at publication time, delayed A logs could update the mutable B `logs` projection or be re-merged through B storage.
4. `startGuidedMeditation` awaited `audio.setMeditationTrack()` and then unconditionally refreshed audio state, requested a wake lock, and scheduled animation. A session switch during the media promise could therefore restart stale A resources. `startPractice` had the same class of continuation after chapter loading and Svelte `tick()`.
5. The practice audio controller marked media active when a pending `play()` resolved, even if principal cleanup had called `stopAll()` in the meantime.

## Implemented Boundaries

### Pháp thoại

- Added a collection-request lifecycle with one `AbortController` per toggle and an immutable `{ principalId, generation }` token.
- Each toggle captures its session/CSRF token, previous payload, optimistic payload, and collection generation before awaiting.
- Success and rollback execute only while the token is current. An A response settling after A→B returns `stale`; it cannot apply or roll back in B.
- The route's session-change listener transitions the collection principal, aborts pending requests, clears busy/status UI, increments the collection generation, and reloads the newly selected namespace. Delayed offline reads are fenced by the same generation.
- Route teardown aborts outstanding work and permanently closes the lifecycle, preventing new post-destroy requests. The root layout remains the sole owner of the persistent audio player principal; this route listener owns only collection-toggle UI.

### Tu Tập

- Centralized producer settlement in this order: save reader position, finish scripture evidence, stop model chant, close/finish guided meditation, finish rosary evidence, then release shared resources.
- `applySession` invokes that settlement before assigning the next `syncSession`, storage, or outbox. Actual outbox/evidence tests prove all four starts and completions remain in A and B receives no operations.
- Cloud pulls capture the generation, principal, and storage instance. The coordinator may safely finish its account-A merge in A's own scoped storage, but the route updates storage/UI only when all captured owners remain current. Route teardown also invalidates the generation.
- Guided meditation captures its generation, principal, and evidence handle across deferred media setup. Stale completion returns before refreshing state, reacquiring wake lock, or scheduling animation. The audio controller uses its own media generations so `stopAll()` prevents a delayed `play()` from reactivating audio.
- Scripture startup now applies the same generation/principal/article fences after asynchronous chapter loading and after `tick()`, before starting evidence or acquiring resources.

## Regression Coverage

- `audio-library-request-lifecycle.test.ts` covers deferred A success, deferred A failure, current-principal rollback, abort-on-transition, and permanent teardown.
- `practice-principal-lifecycle.test.ts` uses the real practice evidence controller/outbox to prove scripture, model chant, meditation, and rosary are completed in A before B is selected. It also proves a deferred A pull cannot mutate B storage or interim UI and verifies the route's settlement/teardown order.
- `practice-audio.test.ts` defers media `play()`, performs principal cleanup, and proves the promise cannot reactivate playback. It also verifies the route fence precedes wake-lock and animation acquisition.
- Audio catalog and root-ownership component contracts verify the collection listener is installed/removed without reintroducing a duplicate persistent-player principal owner.
- Browser coverage logs in as A, defers A's cloud pull, performs the real logout flow, and observes the guest UI before releasing the request. The late response updates only A's scoped storage; guest storage and the visible guest tracker remain unchanged.

## Verification

- Focused unit/component command covering audio collection lifecycle, audio sync, practice principal settlement, practice audio, practice outbox, catalog integration, and root ownership: **7 files, 50 tests passed**.
- Focused Playwright, `desktop-1440-light`, real A→guest logout with deferred account-A cloud pull: **1 passed**.
- `npm run check`: **0 errors**; 26 pre-existing unused-selector warnings remain in `ProfessionalRichTextEditor.svelte`.
- `git diff --check`: passed.
- Playwright released port 8787; no task-owned server was left running.

## Concerns

- None in the scoped behavior. The worktree contains extensive concurrent phase work; no unrelated changes were reverted, committed, deployed, or sent to a remote database.

Status: DONE
Summary: Deferred Pháp thoại collection results and Tu Tập producer/cloud/media continuations are now principal-fenced; automatic evidence settles into the old namespace before the new session is selected, and a real A→guest browser transition preserves guest-only UI and storage.
Concerns/Blockers: None.
