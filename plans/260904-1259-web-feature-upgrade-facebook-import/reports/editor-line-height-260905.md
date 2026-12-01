# Saved editor line-height import — 05 September 2026

## Cause and repair

Saved line height now survives loading and reopening in the shared professional editor used by articles and chapters. The repair is limited to the line-height upcast matcher in [ProfessionalRichTextEditor.svelte](../../../src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte). The existing downcast, sanitizer, serialization contract, and concurrent synchronous `onChange` / debounced-preview repair are unchanged.

The application browser trace showed that the article POST retained `<p style="line-height:1.8;text-align:justify">`, but reopening lost the paragraph's inline `lineHeight` while retaining justification. The isolated regression reproduced this with the installed CKEditor engine, without an API, server, or timing dependency.

The old converter passed `key: 'style'` and a regular expression for a serialized `line-height:...` declaration. CKEditor normalizes this special key to a `styles` matcher, not a raw attribute-text matcher. The regular expression was therefore applied in the wrong shape. The fix matches the named CSS property with `view.styles['line-height']` and retains the existing value callback. This follows the exact line-height example and key-normalization implementation in the [official CKEditor v41.4.2 source](https://github.com/ckeditor/ckeditor5/blob/v41.4.2/packages/ckeditor5-engine/src/conversion/upcasthelpers.ts#L270).

## Red / green evidence

[Component regression](../../../tests/component/admin/professional-rich-text-editor-line-height.test.ts) runs the component's actual plugin function, extracted with the TypeScript parser, against the installed decoupled CKEditor build in an isolated Chromium page. It does not simulate the conversion API or alter the live application. Every page, editor, and browser is closed after testing. Chromium is already part of the repository's documented setup and CI prerequisite.

Before the source patch:

```sh
npm run test:unit -- tests/component/admin/professional-rich-text-editor-line-height.test.ts -t 'reopens saved 1.8'
```

Exit 1: 1 failed, 8 intentionally unselected. The sanitizer-preservation and `modelAlignment === 'justify'` assertions passed; `modelLineHeight` was `null`, expected `'1.8'`.

After the matcher-only patch:

```sh
npm run test:unit -- tests/component/admin/professional-rich-text-editor-line-height.test.ts tests/unit/admin/article-content-editor.test.ts
```

Exit 0: 15 tests passed across 2 files. The 9 converter cases cover every non-default toolbar line-height value, sanitizer-supported boundaries `0.8`, `2.75`, and `3`, and an unstyled paragraph. Both initial import and serialized-data reimport preserve model line height, the editing paragraph's inline line height, serialized line height, justified alignment, and bold content. Unstyled paragraphs remain unstyled.

The final broadened focused run also passed:

```sh
npm run test:unit -- tests/component/admin/professional-rich-text-editor-line-height.test.ts tests/unit/admin/article-content-editor.test.ts tests/unit/admin/paste-cleaner.test.ts tests/unit/practice/content-rendering.test.ts
# 40 tests passed across 4 files
```

`git diff --check` passed for the scoped source and test. The source-ready handoff was sent to the feature tester and reviewer; the existing strict article E2E assertion was not edited or delayed. No application build, runtime changes, production changes, or commit were performed by this task.

## Shared verification status

The first post-fix `npm run check` found no editor/test type errors, but did report 4 errors in the concurrently edited `src/routes/+page.svelte`: `offlineCatalog` was used before declaration/assignment in `canManage` and `canDelete`. Those errors were promptly sent to the parent owner and corrected there. The subsequent check passed with **0 errors and 26 existing CKEditor unused-CSS-selector warnings**.

Independent bounded review found no actionable regression in the matcher or real-engine tests. Both local report links were verified. Final rebuilt application E2E verification belongs to the feature tester.
