# Reader mobile tools verification

Scope: user-approved mobile tools redesign and PDF bookmark clipping repair. Local only.

## Findings and outcome

- PDF scrubber removed; numeric page entry requires submit and browser validity checks.
- Mobile PDF/ebook tools share a labeled floating toggle and vertical scrollable panel.
- Bookmark list moved outside horizontal overflow. Real browser clicks save, open, navigate, reload and remove bookmarks.
- Escape closes the focused subpanel, preserving the reader; desktop controls remain available.
- Screenshot review found a sticky-header stacking issue; corrected and re-tested close-button action.

## Evidence

- `npm run test:core`: 1,015 passed; build passed; 0 typecheck errors, 26 existing editor CSS warnings.
- Reader/admin/default/mobile Playwright selection: 23 passed.
- Final mobile/bookmark/orientation/speech Playwright selection: 5 passed.
- `git diff --check`: passed. No remaining owned browser-test servers.

## Release boundary

No deployment, commit, production data writes or API/storage contract changes. Earlier unrelated audio edits and DOCX retained. Physical-device Safari is not verified. Evergreen rationale is linked from `docs/design-guidelines.md`.
