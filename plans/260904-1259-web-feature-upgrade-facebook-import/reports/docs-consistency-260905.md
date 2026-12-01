# Design documentation consistency — 05 September 2026

## Scope

Updated only the owning [design guidelines](../../../docs/design-guidelines.md)
and this stateful report. The README routes UI and authoring decisions to that
document. Existing unrelated edits, the cream/gold identity, typography, and the
purple meditation treatment were preserved.

The documentation skill informed the change: obsolete implementation prose was
replaced with design rationale and executable owner links, without adding another
evergreen authority or copying test totals into guidance.

## Reconciled guidance and source evidence

| Guidance | Inspected owner |
| --- | --- |
| Removed the obsolete Tiptap engine claim and retained a shared authoring experience. | [ProfessionalRichTextEditor](../../../src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte) imports the CKEditor decoupled-document build; [ArticleContentEditor](../../../src/lib/components/admin/articles/ArticleContentEditor.svelte) and [ChapterComposer](../../../src/lib/components/admin/books/ChapterComposer.svelte) use that owner. |
| Removed route-only audio and navigation-stop guidance; retained listening continuity across content. | [MasterShell](../../../src/lib/components/layout/MasterShell.svelte), [audio store](../../../src/lib/stores/audio-player.svelte.ts), and [controller](../../../src/lib/browser/audio-player-controller.ts). |
| Removed the manual practice-log form contract; retained automatic recording and access to old entries. | [PracticeTracker](../../../src/lib/components/practice/tracker/PracticeTracker.svelte) and [PracticeProgressDashboard](../../../src/lib/components/practice/community/PracticeProgressDashboard.svelte). |
| Added stable gold foreground, semantic error, and theme-independent annotation ink constraints. | [Tokens](../../../src/lib/styles/tokens.css), [ReadingAnnotations](../../../src/lib/components/reader/ReadingAnnotations.svelte), [PdfAnnotations](../../../src/lib/components/reader/PdfAnnotations.svelte), and [FacebookImportSettings](../../../src/lib/components/admin/settings/FacebookImportSettings.svelte). |
| Added compact personal headers with visible account access. | [SiteHeader](../../../src/lib/components/layout/SiteHeader.svelte). |
| Added viewport bounds, content scrolling, reachable actions, focus containment/restoration, and the meditation wrapper/fullscreen boundary. | [Quote editor](../../../src/routes/trich-dan-cua-toi/+page.svelte), [modalDialog](../../../src/lib/browser/modal-dialog.ts), and [MeditationScreen](../../../src/lib/components/practice/meditation/MeditationScreen.svelte). |

## Validation and evidence boundary

- Read the complete affected document, README navigation, and the relevant source
  boundaries before editing. Checked the new links against the worktree and
  reviewed the scoped diff for whitespace and obsolete guidance.
- No dedicated documentation validator was found in the package scripts or the
  searched script/test paths. No source, tests, configuration, or plan status was
  changed by this documentation task.
- This pass performed source and documentation checks only. At review time,
  [browser regression evidence](ui-regressions-260905.md) recorded pre-fix failures
  and pending verification of the corrected runtime. Consult that report and the
  [focused spec](../../../tests/e2e/new-feature-accessibility.spec.ts) for
  subsequent execution evidence; this report does not assert browser passes.

## Unresolved questions

None for the documentation scope. Runtime verification remains with the
coordinated implementation and testing work.
