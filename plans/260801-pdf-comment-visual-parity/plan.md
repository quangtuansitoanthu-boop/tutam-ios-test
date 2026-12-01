# PDF Comment Visual Parity

## Status

Proposed — read-only design/implementation plan. No product code changed by this plan.

## Goal

Restore the complete production PDF comment experience: the inline **“Bình luận & Góp ý”** thread at the end of the PDF, the floating **“Viết bình luận”** action, and its slide-up composer. Reuse the existing comments contract and component; do not create a PDF-specific API or duplicate form implementation.

## Evidence And Root Cause

- Reference screenshot: `/Users/chien/Library/Application Support/CleanShot/media/media_Mk5AcxXpWc/CleanShot 2026-08-01 at 15.00.22@2x.png`.
- Live baseline measured on `https://quangtu.vn` with a PDF open at desktop `1280×577` and mobile `375×812`.
- Legacy DOM/CSS source: `index.html:873`, `src/styles/main.css:3877`, `src/styles/main.css:3989`, `src/scripts/main-application.js:3019`.
- SvelteKit root cause: `src/lib/components/library/ReaderBoundary.svelte` renders `<CommentsPanel>` only inside the non-PDF `<article>` branch. The `article.pdfUrl` branch renders only `<PdfCanvasReader>`, so the inline thread, FAB, and composer are all absent.
- `src/lib/components/comments/CommentsPanel.svelte` already owns comment loading/submission, CSRF selection, validation, focus restoration, escape handling, FAB, and composer. Reuse it as the single implementation.

## Production Geometry

### Floating action

| State | Production specification |
|---|---|
| Desktop | `50×50px`; visual right edge `16px` from modal; visual bottom edge `80px` from modal; gold `rgb(200,150,62)`; white 22px outline speech-bubble SVG; circular `50%`; shadow `0 4px 18px rgba(200,150,62,.45)`; layer above PDF canvas/tooling |
| Desktop measured | viewport `1280×577`; button rect `x=1214, y=447, w=50, h=50`; right `1264`; bottom `497` |
| Mobile | `46×46px`; legacy wrapper right `16px`, bottom `80px`, padding `10px 0 14px 14px`; measured visual button rect at `375×812`: `x=313, y=672, w=46, h=46`; therefore visual right inset `16px`, bottom inset `94px` before safe-area adjustment |
| Interaction | hover `translateY(-2px)` + stronger gold shadow; active `scale(.96)`; pointer cursor; no layout shift; reduced-motion removes transitions |

The SvelteKit implementation may omit legacy drag behavior unless parity testing proves it is still a required product interaction. Click/tap behavior, geometry, focus, and safe-area clearance are required. Do not place the FAB inside the PDF page-width (`820px`) container; anchor it to the full reader modal/viewport.

### Composer

| State | Production specification |
|---|---|
| Closed | off-canvas with `translateY(100%)`, hidden and non-interactive; FAB visible |
| Open desktop | full modal width; anchored `left:0; right:0; bottom:0`; measured `1280×463.75px`, `y=113.25`, bottom `577`; 2px gold top border; upward shadow; legacy bottom radius `0 0 14px 14px` |
| Open mobile | full width; top radius `14px 14px 0 0`; bottom `72px + env(safe-area-inset-bottom)` above mobile navigation; measured rect `x=0, y=178.06, w=375, h=561.94, bottom=740`; scrollable with sticky actions |
| Motion | 300ms transform slide using production cubic-bezier; opacity/transform only; no motion under `prefers-reduced-motion` |

## Implementation Plan

### 1. Reuse the complete shared comments component in the PDF footer

Files:

- `src/lib/components/comments/CommentsPanel.svelte`
- `tests/component/reader/reader-phase5.test.ts`

Changes:

1. Keep one shared inline thread, FAB, and composer implementation for both reader types; no `floatingOnly`/`showThread=false` variant is needed because production shows the thread below the related list at the end of the PDF.
2. Mount the existing full `CommentsPanel` inside a dedicated PDF footer flow after the related-articles block. The footer must be inside `.pdf-viewer` after `.pdf-pages`, so users reach it by continuing to scroll past the final PDF page.
3. Wrap the PDF footer at `820px` maximum with `30px` desktop horizontal padding, yielding the measured `760px` content width; use full width on mobile as production does.
4. Preserve the initial comments GET because the inline count/list is visible in PDF mode.
5. Preserve all existing fields and production copy:
   - Họ tên, required, max 80, `autocomplete="name"`.
   - Số điện thoại, optional, type `tel`, max 15, `autocomplete="tel"`.
   - Email, optional, type `email`, max 100, `autocomplete="email"`, `spellcheck="false"`.
   - Nội dung góp ý, required, max 1000, live `0/1000` counter.
6. On open: set `aria-expanded=true`, hide the FAB from pointer interaction, focus name on desktop; on touch/mobile avoid forced viewport/keyboard jumps if automated verification shows regression.
7. On close by close button, cancel, or `Escape`: clear transient error, restore focus to FAB, keep entered draft unless submission succeeded.
8. On submit: disable only after request begins, show “Đang gửi…”, prevent duplicate POST, surface inline API error, and restore the button state.
9. On success: clear fields, close composer, restore focus, append the returned item to the visible PDF thread, and announce `Bình luận của bạn đã được gửi` through a visible toast or `role="status" aria-live="polite"`.
10. Add explicit `:focus-visible` states for FAB, close, cancel, submit, inputs, and textarea. Maintain at least a `44×44px` effective target, including the visually 28px close control via its existing expanded pseudo hit area.

### 2. Mount comments in the PDF reader branch

Files:

- `src/lib/components/library/ReaderBoundary.svelte`
- `tests/component/reader/reader-phase5.test.ts`

Changes:

1. In the `article.pdfUrl` branch, render exactly one full `<CommentsPanel articleId={article.id} />` in the footer rendered after the final PDF page and after “Bài viết được xem nhiều”.
2. Keep the existing full-thread `<CommentsPanel>` for HTML/EPUB content; never render two instances for one article.
3. Keep the inline thread in PDF scroll flow, but anchor only the FAB/form to the reader modal so PDF scrolling, zoom rerender, page width, and canvas replacement do not move or clip those controls.
4. Ensure the PDF canvas remains the sole flexible scrolling surface; the footer comments integration must not change `.pdf-controls` (`49px` desktop), header, page width, zoom, or scroll position.
5. Closing the reader while the form is open must unmount the form cleanly, restore body scrolling, and restore focus to the element that opened the reader.

### 3. Match production responsive positioning

Files:

- `src/lib/components/comments/CommentsPanel.svelte`
- optionally shared tokens only if an existing variable already represents mobile bottom-navigation height

Changes:

1. Desktop: `50×50px`, `right:16px`, `bottom:80px`, z-index above PDF toolbar/pages and below any global login dialog.
2. Mobile: `46×46px`, visual right inset `16px`, visual bottom inset `94px + env(safe-area-inset-bottom)` to match the legacy wrapper and clear the 72px bottom navigation.
3. Composer mobile bottom: `72px + env(safe-area-inset-bottom)`; desktop bottom `0`.
4. Use existing gold/border/background tokens; no new palette or font.
5. Preserve the 22px stroke SVG from production. Do not replace it with an emoji.

## API Contract

- List: `GET /api/articles/:articleId/comments`.
- Create: `POST /api/articles/:articleId/comments` with JSON `{ ten, dien_thoai, email, noi_dung }`.
- CSRF: use authenticated session token when present; otherwise send the existing public token `public`.
- Success: HTTP `201`, response contains public fields only; append returned comment locally.
- Validation: UI requires name/content; backend verifies article existence and sanitizes plain text. UI remains at 1000 characters for parity although backend accepts up to 5000.
- Privacy: guest responses must never expose `email` or `dien_thoai`; admin-only contact projection remains backend-owned.
- Failure paths: 400 validation, 403 origin/CSRF, 404 article missing, 429 rate limit, and 5xx all remain in composer with a concrete retry message; do not close the form or clear draft on failure.

## Test Plan

### Component/static contract

Extend `tests/component/reader/reader-phase5.test.ts` to assert:

- PDF branch contains one complete `CommentsPanel` in the PDF footer after related articles.
- Non-PDF branch still contains exactly one full thread.
- PDF footer retains inline thread, FAB, and form without duplicating the component.
- SVG, aria label, `aria-expanded`, form labels, `maxlength="1000"`, focus restoration, success live region, reduced-motion rule, desktop/mobile geometry tokens are present.

Run:

```bash
npx vitest run --config tests/unit/vitest.config.ts tests/component/reader/reader-phase5.test.ts
```

### E2E behavior and visual geometry

Extend `tests/e2e/reader-admin-books.spec.ts`:

1. Open `Bài PDF kiểm thử E2E` as guest.
2. Assert one `Viết bình luận` button is visible and the inline comment thread appears after the related list at the end of PDF scrolling.
3. Desktop geometry at canonical viewport: `50×50`, right `16`, bottom `80`.
4. Click FAB; assert full-width composer, bottom aligned to viewport, FAB hidden/non-interactive, name field focus, Escape/cancel focus restoration.
5. Intercept POST, fill name/content, submit, verify `x-csrf-token: public`, one request only, success announcement, form closes, fields clear.
6. Repeat authenticated path and verify session CSRF token.
7. Repeat API failure: form stays open, values retained, inline actionable error visible.
8. Mobile `375×812`: button `46×46`, right `16`, visual bottom `94` plus safe area; composer bottom `72` plus safe area; no overlap with bottom nav; keyboard/focus causes no horizontal overflow.
9. Assert PDF toolbar remains `49px` desktop and page remains scrollable after opening/closing comments.

Run focused then broad:

```bash
npx playwright test tests/e2e/reader-admin-books.spec.ts --config tests/e2e/playwright.config.ts
npm run check:sveltekit
npm run build:sveltekit
```

### Manual parity

- Capture desktop and mobile screenshots of closed FAB and open composer on local SvelteKit.
- Compare against production and the supplied screenshot at 1× CSS scale.
- Verify light/dark tokens, 200% browser zoom, keyboard-only flow, reduced motion, and Vietnamese diacritics.

## Acceptance Criteria

- Every PDF reader shows one production-matching comment FAB.
- Clicking it opens the same shared composer used by HTML/EPUB reader content.
- Guest and authenticated submission use the existing API and correct CSRF token.
- Successful PDF submission produces perceivable confirmation and appends the new comment to the visible inline thread.
- Failure retains the draft and explains the next action.
- Desktop/mobile geometry matches the measured production values above.
- FAB/form do not alter PDF toolbar, canvas dimensions, zoom, scrolling, download gate, or reader close behavior.
- All focused tests, Svelte check, and SvelteKit production build pass.

## Risks And Rollback

- Risk: mounting `.comments` beside the PDF flex shell shrinks or displaces the canvas. Mitigation: render it in the dedicated footer inside `.pdf-viewer`, after `.pdf-pages`, rather than as a sibling flex item.
- Risk: fixed layers escape the modal stacking context or appear above login. Mitigation: anchor to reader modal and verify z-index against global auth modal.
- Risk: mobile FAB overlaps bottom navigation. Mitigation: use production visual bottom inset plus safe area and test `320`, `375`, and `768px` widths.
- Risk: footer ordering differs from production. Mitigation: assert `PDF pages → related articles → comments thread` in DOM and E2E.
- Rollback: remove the PDF-footer `CommentsPanel` mount; existing HTML/EPUB comment behavior and backend contract remain untouched.

## Unresolved Questions

- None blocking. Legacy FAB dragging is intentionally optional because the request and screenshot require the send action, while drag adds pointer complexity; retain it only if product explicitly requires drag parity.
