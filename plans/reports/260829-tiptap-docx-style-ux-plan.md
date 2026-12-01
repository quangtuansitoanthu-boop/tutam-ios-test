# Tiptap DOCX-style shared editor UX plan

## Design read

Reading this as: a document editor for Admin/CTV authors, with a quiet utility language, leaning Tiptap DOCX minimal product UI.

**Aesthetic thesis:** restrained document utility for frequent authors: neutral white and gray surfaces, light outline icons, a continuous horizontal command rail, and one clearly elevated white page. The form comes directly from the reference's physical-document metaphor: controls live on a desk-like toolbar, while content lives on paper.

Reference: `CleanShot 2026-08-29 at 09.42.46@2x.png`, 2480×228 pixels. Treat its apparent dimensions as @2x capture values; reproduce hierarchy and proportions without shrinking interactive targets below the project's 44px contract.

## Outcome

Restyle `ProfessionalRichTextEditor.svelte`, shared by article and chapter authoring, to resemble the supplied Tiptap DOCX chrome while preserving every existing command, state transition, sanitizer boundary, upload flow, preview mode, and responsive modal contract.

## Visual contract

### Desktop hierarchy

1. **Editor frame:** one quiet rounded container, approximately 12–16px radius, with a single neutral hairline. Avoid a warm boxed-card appearance.
2. **Toolbar:** one flat white strip, approximately 56–60px high so 44px targets fit with 6–8px vertical breathing room. Use no capsule around the entire toolbar and no boxed background on inactive controls.
3. **Selectors:** block type, font family, font size, and line height read as flat text plus a small Lucide chevron. Borders appear only on hover/focus/active state. Keep labels untruncated at normal desktop widths.
4. **Command groups:** separate semantic groups with 1px vertical hairlines and 8–12px spacing. Icons use the existing Lucide set at 18–20px and a consistent 1.8 stroke.
5. **Workspace:** a continuous cool/neutral light-gray canvas immediately below the toolbar. Do not introduce cream or a competing card surface.
6. **Page:** centered white sheet, `min(100%, 816px)`, with 10–12px radius and one restrained neutral shadow. Retain the existing reader font, safe HTML, image, table, and preview styling.
7. **Status bar:** a thin white footer rail for word count, character count, and “HTML an toàn”; visually subordinate to the document.

Suggested light tokens, expressed in the existing OKLCH token system rather than scattered literals:

- toolbar/paper: near-white neutral (`L≈0.99`, chroma `≤0.003`)
- canvas: neutral gray (`L≈0.955`, chroma `≤0.004`)
- hairline: neutral gray (`L≈0.88`)
- primary icon/text: neutral charcoal (`L≈0.33`)
- muted icon: neutral gray (`L≈0.50`)
- product accent: retain Tutam gold only for focus, active state, and safe-status semantics

Dark mode should map the same hierarchy to elevated dark surfaces; it must not become a separate visual language.

### Toolbar information architecture

Keep the existing handlers and Tiptap commands; only reorder markup and restyle chrome:

1. history: undo, redo
2. paragraph/block selector
3. font family and font size selectors
4. core marks: bold, italic, underline, strike
5. text color and highlight
6. link, unlink, image
7. unordered list, ordered list, indent decrease/increase
8. alignment and line-height selector
9. table insertion
10. view utilities: edit, split when supported, preview, more, expand for article

The existing “more” panel retains clear formatting, superscript, subscript, blockquote, code block, horizontal rule, case conversion, paragraph split, heading shortcut, and checklist insertion. Link and table context panels remain anchored below the main strip and retain their current validation and submission behavior.

### Zoom decision

The reference prominently shows `− 100% +`, but zoom is not a current editor function. Do not add decorative or inert controls. Choose one of these before implementation:

- **Recommended for strict behavior preservation:** omit zoom controls and match the remaining toolbar hierarchy.
- **If product explicitly wants reference-level parity:** implement real view-only zoom with bounded steps, no serialized HTML changes, keyboard/focus support, and geometry tests. Treat this as a separate behavior addition with its own acceptance criteria; do not hide it inside a CSS restyle.

## Responsive contract

### 320px and 375px article editor

- Preserve the current non-overlapping article modal regions: fixed-flow header, one scrolling `.article-admin-body`, fixed-flow safe-area footer.
- Keep the article editor's two-tier mobile adaptation inside one visual toolbar surface: a full-width horizontally scrollable formatting rail, then the full-width mode/action row. Do not force every command into the viewport at once.
- Formatting controls remain `flex: none` and at least 44×44px. Selectors may use compact widths, but their selected values must remain readable.
- Keep `.command-scroll` at the editor's full inner width with `overflow-x: auto`; contain horizontal overscroll and hide only the scrollbar, never commands.
- Keep mode actions visible and evenly distributed; icon labels may hide at the existing breakpoint while accessible titles/pressed states remain.
- The editor, workspace, canvas, status bar, and any context panel must satisfy `scrollWidth <= clientWidth + 1` at page level. Only the command rail may overflow internally.
- Preserve the 440px article editor minimum and 360px document minimum unless browser evidence shows a better value; the visible canvas must not collapse below a usable writing region after both toolbar rows and status bar are accounted for.
- Retain 16px form input text and footer `max(8px, env(safe-area-inset-bottom))` padding.

### Chapter editor

- Share colors, typography, icon treatment, selector treatment, groups, canvas, page, and status bar.
- Preserve the accepted compact single-row chapter toolbar at `<=560px`; do not inherit article-only two-row geometry.
- Keep the chapter editor's existing height/min-height and compatibility behavior unchanged.

### Desktop and intermediate widths

- Preserve `.article-admin-body` desktop grid, resizable divider, right-column flex sizing, and `min-width: 0` containment.
- At narrower desktop/tablet widths, allow the command rail to scroll internally before shrinking selectors into unreadable boxes.
- Keep view utilities in a stable trailing cluster on desktop. They may visually merge into the flat strip, but remain a distinct semantic group.

## Implementation phases

### Phase 1 — Lock behavioral inventory and visual tokens

Files:

- `src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte`
- `src/lib/components/admin/articles/ArticleContentEditor.svelte` (verification only unless a shared prop is genuinely needed)
- `docs/design-guidelines.md`

Steps:

- Record every current command, panel, state, conditional article/chapter action, and keyboard path before moving markup.
- Replace warm/boxed editor surface tokens with the neutral toolbar/canvas/paper hierarchy.
- Define selector, icon, divider, focus, active, hover, disabled, and dark-mode states through existing editor tokens.
- Resolve the zoom decision explicitly.

Gate: no handler, prop, serialization path, upload callback, or conditional command is removed or renamed.

### Phase 2 — Recompose shared desktop chrome

Primary owner: `ProfessionalRichTextEditor.svelte`.

Steps:

- Reorder existing toolbar groups into the document-editor sequence above without duplicating commands.
- Flatten inactive buttons/selectors; retain 44px hit areas while using 18–20px icon visuals.
- Use hairline group dividers and a white continuous toolbar.
- Tune neutral workspace and elevated page surfaces; retain split/preview/editor sizing semantics.
- Restyle context panels to belong to the same flat chrome without changing form behavior.

Gate: every current command remains reachable and active/disabled/pressed state stays synchronized with Tiptap selection.

### Phase 3 — Protect mobile and variant geometry

Files:

- `ProfessionalRichTextEditor.svelte`
- `src/lib/components/admin/articles/article-admin-modal.css` (only if browser evidence identifies a containing-layout issue)

Steps:

- Keep article-only two-row rules scoped under `.professional-editor.article-editor`.
- Preserve generic chapter `command-bar` height and single-row layout.
- Verify selector widths, toolbar internal scrolling, mode-row allocation, page/canvas height, context-panel stacking, and safe-area footer at 320px and 375px.
- Verify expanded article editor at `inset: 0` on mobile and current desktop inset/radius.

Gate: no horizontal page overflow, no clipped command group, no footer/body overlap, and all actionable controls are at least 44px.

### Phase 4 — Regression tests and visual verification

Update the narrowest owning tests:

- `tests/component/admin-books-parity.test.ts`
- `tests/e2e/mobile-layout.spec.ts`
- existing article editor unit/E2E cases referenced by `docs/design-guidelines.md`

Assertions:

- source inventory or role-based assertions prove every current command remains present
- desktop toolbar, command rail, workspace, page, and trailing actions have ordered, non-overlapping geometry
- 320px/375px page width does not exceed viewport; command rail may have `scrollWidth > clientWidth`
- toolbar buttons/selects and mobile mode actions are at least 44px
- article formatting rail remains above the action row; chapter toolbar remains one row
- document canvas has a usable positive height and editor status remains below it
- modal body ends before safe-area footer begins
- link/table/more panels remain reachable without viewport overflow
- dark mode preserves readable foreground/background contrast

Run focused component tests first, then `npm run check`, build, relevant E2E, and screenshot comparison at desktop plus 320px/375px. Browser verification should inspect console errors as well as geometry.

## Risks and controls

| Risk | Control |
|---|---|
| Visual reordering drops or duplicates a command | inventory handlers and rendered controls before/after; test by accessible name |
| Flat inactive controls become undiscoverable | visible group dividers, hover/focus states, titles, stable icon family |
| Desktop density forces clipped selectors | preserve intrinsic selector widths; contained rail scrolling before truncation |
| Mobile redesign regresses the recently fixed section flow | keep modal/body/footer ownership unchanged; reuse existing geometry assertions |
| Article rules leak into chapter composer | scope two-row and reduced-page-height rules to `.article-editor`; assert chapter row geometry |
| Reference zoom becomes fake UI or corrupts content | omit it unless approved; if approved, real view-only state with serialization invariance test |
| Neutral redesign erases Tutam identity | reserve existing gold for active/focus/safe semantic states, not inactive chrome |

## Acceptance checklist

- [ ] Desktop visually reads as one flat Tiptap DOCX-style toolbar above a gray desk and white page.
- [ ] Selectors are flat, readable, and use Lucide chevrons.
- [ ] Icons are light and consistent; inactive controls are not boxed.
- [ ] Every existing editor command and mode remains available and functional.
- [ ] Article and chapter share the visual system without sharing incompatible mobile geometry.
- [ ] 320px and 375px have no page-level horizontal overflow.
- [ ] All actionable controls retain 44px minimum targets and visible focus.
- [ ] Canvas/page remain usable, footer respects safe area, and modal sections never overlap.
- [ ] Dark mode, expanded mode, split/preview, upload, link, table, sanitizer, and persistence behavior remain intact.

## Unresolved questions

- Is functional zoom explicitly desired, or is the screenshot only a visual-language reference? This is the only scope decision that changes behavior rather than appearance.
