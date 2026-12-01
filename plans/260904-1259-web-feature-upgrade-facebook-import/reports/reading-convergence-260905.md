# Reading convergence browser verification — 05 September 2026

## Summary

The new [reading-convergence suite](../../../tests/e2e/new-feature-reading-convergence.spec.ts) targets the two remaining local reading paths from [coverage priority 1](../../reports/feature-coverage-260905.md): another signed-in context resumes a real saved position, and a changed source safely orphans a real saved quote while preserving its note.

The final shared-runtime browser run passed **2/2 cases in 9.6 seconds, exit 0**, including the complete orphan filter/reload/source/persisted-GET path. [Raw final log](./reading-convergence-final-260905.log). Test discovery and the scoped whitespace/diff check passed. No product change, runtime rebuild, SQL fixture, or production operation was made by this task.

## Final executed evidence

- [Resume JSON](../../../test-results/reading-convergence-final-260905/new-feature-reading-conver-70708-d-resumes-at-the-saved-text-desktop-1440-light/authenticated-reading-resume.json): A's accepted initial write had revision 1, `scrollTop: 1400`, and `percent: 46.3`. Its final close write was revision 2. The independent signed-in B context received that same A device identity and revision 2 via both list and individual GET; the actual resumed reader measured **1400 CSS pixels**, exactly matching the server position. [Resume screenshot](../../../test-results/reading-convergence-final-260905/new-feature-reading-conver-70708-d-resumes-at-the-saved-text-desktop-1440-light/authenticated-reading-resume.png).
- [Orphan reconciliation JSON](../../../test-results/reading-convergence-final-260905/new-feature-reading-conver-d05a6-text-and-preserves-its-note-desktop-1440-light/source-revision-orphan-reader.json): the actual UI annotation changed from `active` at source `2026-09-05T01:35:23.416Z:root` to `orphaned` at revised source `2026-09-05T01:35:24.239Z:root`, preserving its quote, note, color, offsets, and creation time. The reader displayed replacement content with **zero annotation marks** and an explicit orphan notice. [Reader screenshot](../../../test-results/reading-convergence-final-260905/new-feature-reading-conver-d05a6-text-and-preserves-its-note-desktop-1440-light/source-revision-orphan-reader.png).
- The case then passed active-filter exclusion, orphan-filter inclusion, reload persistence, source-link navigation, no false highlight on the revised source, and a final real annotation GET preserving orphan status/note/quote/current version. [Reloaded My Quotes screenshot](../../../test-results/reading-convergence-final-260905/new-feature-reading-conver-d05a6-text-and-preserves-its-note-desktop-1440-light/source-revision-orphan-quotes.png) and [quote evidence JSON](../../../test-results/reading-convergence-final-260905/new-feature-reading-conver-d05a6-text-and-preserves-its-note-desktop-1440-light/source-revision-orphan-quotes.json).

All final-run exact fixture cleanup assertions completed. Independent test-source review found no actionable finding or weakened oracle. Both reader and My Quotes screenshots were visually inspected after the passing run.

## Assertion scope

### Authenticated reading position and Continue Reading

- Create a unique published article with substantial text through the real authenticated article API.
- Context A opens its actual reader and scrolls using the mouse wheel. Require a successful real progress PUT with a noninitial scroll position, positive revision, and partial percentage.
- A new independent context starts with no origin storage, signs in to the same account, and receives A's position and device identity from the real progress-list GET.
- Require the matching Continue Reading card and its persisted percentage. Click its Continue button, inspect the reader's real progress GET, and require the visible reader scroll position to match within 2 CSS pixels, with the resume notice.

### Actual source revision and orphaned quote

- Create another unique article through the real API, select its rendered text, enter a note, and save through the reader's annotation composer.
- Require the accepted annotation to be active and visibly highlight the intended quote.
- Update only that owned article's content through the actual admin API, removing the quoted text entirely. Require the stored content and source version to change.
- Reopen the real reader and wait for its own annotation reconciliation PATCH. No test writes `anchorStatus` or private queues.
- Require orphan status, original quote/note, current source version, no highlight on replacement text, and the honest orphan notice.
- My Quotes must retain the original text and note, exclude the card from the active filter, include it in the orphan filter after reload, and open the revised source without a false highlight.

## Isolation and evidence

Both cases use the existing local authenticated session/CSRF contract. Fixtures are created through supported APIs, identified by returned UUID article IDs, and cleaned through exact annotation/progress/article API deletions. Shared seed articles and unrelated account records are not changed. The second browser context is closed in `finally`; progress deletion handles only a causal final-unmount revision conflict for that owned article.

The tests attach file-backed structured accepted-write/read evidence and screenshots for resume, orphan reader, and reloaded orphan quotes. Reader animations must settle before capture. No response mocking, progress injection, storage copying, or simulated orphan status is used.

## First executions and test corrections

The shared runtime owner executed both reading cases alongside two PDF cases. [First run log](./required-local-paths-first-260905.log): 3 passed, 1 failed, 12.9 seconds; the reading subset was 1 passed, 1 failed. Resume passed. The orphan test stopped before source mutation because it expected the raw article timestamp, while the accepted annotation correctly contained `2026-09-05T01:29:09.293Z:root`. [ReaderBoundary](../../../src/lib/components/library/ReaderBoundary.svelte) deliberately appends the section identity to annotation content versions. All three expectations now require the exact `${updated_at}:root` value; this was a test expectation defect, not a product regression.

[Second run log](./required-local-paths-final-260905.log): 3 passed, 1 timed out, 1.2 minutes; the reading subset again passed resume and timed out in orphan filtering. [Preserved trace](../../../test-results/required-local-paths-final-260905/new-feature-reading-conver-d05a6-text-and-preserves-its-note-desktop-1440-light/trace.zip) proves the source mutation, automatic orphan reconciliation, no false highlight, reader warning, My Quotes navigation, original quote/note and orphan warning all passed. Its last pending call was `pw:api@102` / `call@461`: `getByLabel('Liên kết', { exact: true }).selectOption('active')`. The observed accessibility tree exposed the filter as `combobox "Liên kết"`; all three calls now target that exact semantic role/name, preserving the filter assertions. No timeout was increased and no product code was changed.

The second run's exhausted browser context caused final cleanup navigation to mask the primary locator timeout. Cleanup now records exact remaining fixture IDs without replacing an existing test failure; cleanup failure after a successful test still fails. The interrupted disposable fixture was identity-checked and cleaned via actual APIs: article `40ffe347-e740-4da3-b292-2cc6586a441f`, annotation `d101b057-4972-4d8c-8266-5c2fcf3847d5`, and that article's reading progress. Follow-up reads returned `[]`, `annotation: null`, and `progress: null`. No shared seed article or unrelated record was removed.

Discovery command:

```sh
npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/new-feature-reading-convergence.spec.ts --project desktop-1440-light --list
```

Handed to the shared-runtime owner for first execution against current product:

```sh
SVELTEKIT_BASE_URL=http://localhost:8787 npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/new-feature-reading-convergence.spec.ts --project desktop-1440-light --output test-results-reading-convergence
```

## Next steps and boundaries

The two required local article paths are verified. The new test file is source-stable for the parent's final integrated checks. These cases establish representative local Chromium article behavior only, not physical-device or cross-engine coverage. There is no unresolved product defect from this bounded reading verification.
