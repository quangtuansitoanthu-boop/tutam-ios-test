# Phase 10 editor audit and native guide report

## Status

DONE_WITH_CONCERNS

## Outcome

Audited the shared CKEditor article/chapter workflow and changed editor behavior only for one reproduced Word-paste regression. Replaced the public guide's raw HTML injection with one native Svelte owner backed by typed software and doctrinal content, accessible search/hash navigation, a sticky jump bar, and responsive layouts down to 320 px. The PWA install event flow remains available in the native guide.

## Editor behavior matrix

| Behavior | Article editor | Chapter composer | Evidence and action |
|---|---|---|---|
| Shared formatting | CKEditor toolbar supports undo/redo, headings, color, bold/italic/underline/strike, alignment, lists, indentation, links, image upload, tables, media and block quotes. | Uses the same `ProfessionalRichTextEditor.svelte` owner and toolbar. | Existing component/source coverage passed; no regression reproduced, so no change. |
| Word smart paste | Word metadata and font cleanup, heading recognition and prose/verse heuristics are active. | Same shared paste pipeline. | Reproduced a bug where explicit `text-align:center` and `text-align:left` were overwritten by justify heuristics. Added a failing regression first, then preserved all four valid alignments (`left`, `center`, `right`, `justify`) in DOM and regex paths. |
| Images | Upload adapter, sanitized persisted output and responsive rendering remain intact. | Same shared editor plus chapter serialization. | Existing helper/component coverage passed; no change. |
| Links | Link editing remains available; rendering/sanitization retains the established safe URL policy. | Same shared link behavior. | Existing article helper/content-rendering tests passed; no change. |
| Lists, tables, headings | Toolbar and paste normalization retain these structures. | Same shared behavior. | Focused editor tests passed; no regression reproduced, so no change. |
| Persisted chapter bytes | Not applicable. | Opening and closing without an edit preserves the original chapter payload; the first real edit upgrades it to sanitized HTML. | Focused Playwright regression passed; no change. |
| Preview/split | A preview panel exists inside the shared editor, but `ArticleContentEditor.svelte` does not enable `showSplit`. | The composer also does not expose the split panel. | Audited as a dormant internal capability, not a regression with an accepted expected behavior; no speculative change. |
| Zoom | No editor zoom control is exposed in the current article/chapter contract. | Same. | Audited as absent; no reproducible regression or approved new behavior, so no change. |
| Mobile containment | Toolbar/editable surface remains contained on narrow viewports. | Composer remains usable at 320 px and 375 px. | Focused mobile Playwright checks passed; no change. |

The code is CKEditor 5 in both workflows; no editor framework migration was attempted.

## Native guide delivery

- Deleted `src/lib/content/guide-page.html` and removed the `?raw` import, manual HTML boundary extraction and `{@html}` rendering from `/huong-dan`.
- Added typed sections, topics, blocks, FAQs, stable IDs and keywords. Software instructions and doctrinal/practical copy are separate modules.
- Added accent-insensitive instant search. Selecting a result expands its section and FAQ ancestor, updates a shareable hash, scrolls to the target and moves keyboard focus. Direct hash navigation performs the same expansion/focus path.
- Added a sticky, horizontally scrollable jump bar; native `details`/`summary`, labels, status text and focus targets support keyboard and screen-reader use. Responsive CSS and Playwright coverage exercise 320 px without horizontal page overflow.
- Preserved `beforeinstallprompt`, `appinstalled`, standalone detection, iOS “Thêm vào Màn hình chính” guidance and the manual browser-menu fallback.
- Documented the shipped rosary, draggable FAB, Google sync, reading progress/annotations/My Quotes/offline/TTS, practice timers/goals/recommendations/progress/community, audio persistence/saved state/filters, and Facebook connect/import/admin ledger. Facebook instructions explicitly state the Meta `user_posts` Advanced Access activation dependency and prohibit scraping.
- Added the requested practical topics: fear/misconceptions, drowsiness/distraction, bowing, 108 bows and dedication texts, plus the five FAQ subjects extracted from the supplied DOCX.
- Every doctrinal section and FAQ is structurally marked `pending-doctrinal-review`, and the UI explicitly says human doctrinal approval has not yet been confirmed.

## Validation

- Red/green regression: `preserves intentional Word paragraph alignment instead of replacing it with heuristics` failed before the fix (`center`/`left` became `justify`) and passed afterward.
- Focused Vitest: 6 files, 52 tests passed across guide ownership/content/search, PWA path assertions, paste cleanup, article editor helpers, content rendering and chapter parity.
- PWA policy Vitest: 2 files, 9 tests passed.
- Focused guide Playwright: search/topic focus, FAQ focus, hash preservation, sticky navigation, 320 px layout, install behavior and guide baseline checks passed.
- Focused editor Playwright: 4 scenarios passed for the rich-text toolbar, 320/375 px chapter containment and untouched chapter byte preservation.
- E2E discovery listed the expected guide/install coverage.
- `npm run check`: passed with 0 errors. It still reports 26 existing unused-selector warnings in CKEditor dark-theme CSS.
- `npm run build`: passed; the existing large-chunk advisory remains.
- `git diff --check`: passed.

## Concerns/Blockers

Human doctrinal/editorial approval is still an external product step. The content is intentionally publishable only as a visibly pending draft and does not claim approval. A separate tester/reviewer subagent could not be started because all collaboration slots were occupied; the implementation received focused unit, PWA, build, typecheck and browser-flow verification plus a direct source review.
