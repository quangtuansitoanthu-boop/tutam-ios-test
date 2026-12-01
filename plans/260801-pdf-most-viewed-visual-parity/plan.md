# PDF Most-Viewed Visual Parity

## Status

Completed — implemented and verified on 2026-08-01.

- Component contract: 18/18 passed.
- Reader/admin browser suite: 8/8 passed.
- Svelte check: 0 errors, 0 warnings.
- Production build: passed.
- Browser measurement matches production geometry: 760px block, 68px item, 36px rank strip, 32px top margin, 24px top padding and 2px divider.

## Goal

Restore the production **“Bài viết được xem nhiều”** block after the final PDF page in the SvelteKit reader, including ranking, fallback behavior, exact card anatomy, and same-modal article navigation.

## Production Evidence

- Live baseline measured on `https://quangtu.vn` with a PDF open at desktop `1280×577` and mobile `375×812`.
- Legacy render logic: `src/scripts/main-application.js:716-753` (`renderRelatedArticles`).
- Legacy markup host: `index.html:854-856` (`#modalRelated`).
- Legacy styles: `src/styles/main.css:3476-3567`.
- Current SvelteKit PDF path: `src/lib/components/library/ReaderBoundary.svelte` → `src/lib/components/reader/PdfCanvasReader.svelte`; neither renders related articles.
- Article/view data already exists in `data.articles`: `src/routes/+page.server.ts` maps visible `baiviet` rows and joins D1 `luot_xem` into `LibraryArticle.viewCount`.

## Exact Data Contract

Given current article `current` and the role-filtered homepage article collection:

1. Exclude any item whose string ID equals `current.id`.
2. First select articles where `article.category === current.category`.
3. Sort descending by `viewCount ?? 0`; break ties with `featured` descending; preserve source order as the final stable tie-breaker.
4. Take at most 5.
5. If the same-category set is empty, repeat over all categories, still excluding current, sorting identically, and taking at most 5.
6. If no candidates remain, render no heading, divider, or empty container.
7. Header copy follows legacy behavior:
   - Same-category candidates exist: `Bài viết xem nhiều — ${current.category}`.
   - Same-category candidates do not exist and global fallback is used: `Bài viết được xem nhiều`.
8. Header icon always reflects the current article category via `categoryIcon(current.category)`, including global fallback.
9. Show eye metadata only when `viewCount > 0`; always show formatted Vietnamese publication date when valid.

Use only the already role-filtered `data.articles`; do not fetch admin-only/draft articles and do not add a new related endpoint.

## Exact Production Anatomy And CSS

### DOM semantics

Use semantic controls while preserving legacy anatomy:

```html
<section class="reader-related" aria-labelledby="reader-related-title">
  <h2 class="related-header" id="reader-related-title">
    <span class="related-icon" aria-hidden="true">…</span>
    <span>…label…</span>
  </h2>
  <div class="related-list">
    <button class="related-item" type="button">
      <span class="related-num">1</span>
      <span class="related-body">
        <strong class="related-title">TITLE UPPERCASE</strong>
        <span class="related-meta">
          <span>👁 314</span>
          <time datetime="2026-07-05">Chủ nhật, ngày 5/7/2026</time>
        </span>
      </span>
      <svg class="related-arrow" width="14" height="14" …></svg>
    </button>
  </div>
</section>
```

Production uses clickable `<div>` elements; SvelteKit must use `<button>` for keyboard/assistive-tech behavior, resetting native button typography and alignment so visual output remains identical.

### Section

- Desktop content width: `760px` inside the `820px` PDF/footer column (`30px` horizontal inset).
- Mobile measured width: full `375px`, no horizontal inset at the `375px` viewport.
- `margin-top:32px`; `padding-top:24px`; `border-top:2px solid var(--border2)`.
- Empty state removes margin, padding, and border entirely.

### Header

- Flex row, center aligned, gap `8px`.
- Margin bottom `16px`.
- `12px`, weight `700`, uppercase, letter spacing `1px`, muted color.
- Category icon `15px`, decorative.
- Live fallback measurement: header rect `760×24px` desktop.

### List and item

- Vertical list with `10px` gap.
- Item: full width; flex stretch; `1.5px` border; `10px` radius; `var(--bg2)`; clipped overflow.
- Desktop typical item: `760×66.89px`.
- Mobile first item: `375×66.89px`; long two-line title may produce `87.19px`.
- Hover: gold border + `0 3px 14px rgba(200,150,62,.13)`.
- Active: `scale(.985)` + `var(--bg3)`.
- Focus-visible: 2–3px gold outline/ring with offset; must remain visible outside clipped item.
- Transition only `border-color .18s`, `box-shadow .18s`, `transform .15s`; disable transform motion under reduced-motion.

### Rank strip

- Width `36px`, non-shrinking; mobile production remains `36px`.
- Gold-muted background, brown text, `14px`, weight `800`, letter spacing `-.5px`, centered vertically/horizontally.
- Ranks 1 and 2: solid `var(--gold)` with white text.

### Body, metadata and arrow

- Body: flex 1, `min-width:0`, padding `11px 12px`.
- Title: system UI stack; `14px`, weight `600`, line-height `1.45`; uppercase; maximum 2 lines using line clamp; overflow hidden.
- Metadata: flex, gap `10px`, margin-top `5px`, `11px`, muted. Use `<time datetime>`.
- Arrow: `14×14px`, stroke width `2`, non-shrinking, centered, right margin `12px`, opacity `.45`; hover changes to gold and opacity `1`.

## Architecture Plan

### 1. Extract pure ranking and date helpers

Files:

- Create `src/lib/components/reader/related-articles.ts` or place alongside the component according to local convention.
- Add focused unit/component tests.

Implement a pure helper returning `{ items, label, icon }`. It must not mutate the source array; use a stable decorated sort or rely on stable ECMAScript sort with explicit source-index tie-breaker. Factor the existing reader date formatting into one shared helper rather than duplicating weekday arrays. Preserve exact Vietnamese production copy.

### 2. Add a reusable related-articles component

Files:

- Create `src/lib/components/reader/ReaderRelatedArticles.svelte`.
- `tests/component/reader/reader-phase5.test.ts` or a focused component test.

Responsibilities:

- Render only when items exist.
- Own the semantic heading/list/buttons and exact production styles above.
- Accept already ranked items plus `onOpen(article)`; no network calls.
- Uppercase visually rendered titles as legacy does without mutating article data.
- Provide keyboard activation through native buttons, visible focus, decorative SVG labeling, long-title clamping, reduced motion, and dark-mode token compatibility.

### 3. Compose the PDF footer in the internal PDF scroll surface

Files:

- `src/lib/components/library/ReaderBoundary.svelte`
- `src/lib/components/reader/PdfCanvasReader.svelte`
- `src/routes/+page.svelte`

Changes:

1. Extend `ReaderBoundary` with the role-filtered article collection and an `onOpenArticle` callback.
2. Derive the related result from current article + articles.
3. Give `PdfCanvasReader` a footer snippet/render prop, or an equivalently narrow footer contract, and render that footer inside `.pdf-viewer` immediately after `.pdf-pages`.
4. Footer DOM order must be:
   - PDF document header
   - PDF pages
   - related-articles block
   - complete `CommentsPanel` thread/FAB/form
5. Wrap related + comments in a `.pdf-reader-footer` with max width `820px`, desktop horizontal padding `30px`, white/token background, and mobile edge-to-edge behavior. Do not place the footer as a flex sibling of `.pdf-shell`; that would shrink or displace the canvas.
6. In `+page.svelte`, pass `data.articles` and handle related selection by replacing `selectedArticle` while preserving the open reader modal.

### 4. Make same-modal navigation remount PDF state safely

`PdfCanvasReader` initializes PDF.js in `onMount`, so changing only props will not load a different PDF document. Key the PDF reader by `article.id` (or implement an explicit URL-change teardown/reload) so clicking a related item:

- destroys the previous PDF loading/render tasks and observers;
- opens the chosen article in the same modal;
- runs the existing view increment for the chosen article;
- refreshes title/meta/related list/comment article ID;
- resets the new document scroll to its saved bookmark/page when present, otherwise page 1;
- keeps canonical page URL unchanged;
- moves focus to the reader dialog/back control or announces the new title, avoiding focus loss when the clicked button unmounts.

Do not close/reopen the modal with a visible flash and do not leave two PDF.js documents active.

## Test Plan

### Unit and component

Add tests for:

- current article excluded by string ID;
- same-category candidates preferred;
- global fallback only when same-category list is empty;
- descending `viewCount`, featured tie-break, stable source tie-break;
- top 5 cap;
- zero/missing view count ordering and hidden eye label;
- empty candidates render nothing;
- exact header copy/icon for both selection paths;
- semantic buttons, rank 1/2 classes, date `<time>`, arrow SVG, 2-line clamp, focus-visible, and reduced-motion CSS;
- PDF footer DOM order places related before comments.

Suggested run:

```bash
npx vitest run --config tests/unit/vitest.config.ts tests/component/reader/reader-phase5.test.ts
```

### E2E

Extend `tests/e2e/reader-admin-books.spec.ts` using seeded articles/view counts:

1. Open `Bài PDF kiểm thử E2E`.
2. Scroll `.pdf-viewer` to its bottom; assert the block is after `.pdf-pages` and before comments.
3. Assert current `e2e-pdf` is absent, `e2e-public` is selected first as the only same-category item, and the header is `Bài viết xem nhiều — CHUYỆN NHÂN QUẢ`.
4. Add a controlled fixture or component path proving global fallback, ordering, featured tie, and top-5 cap.
5. Assert eye count and exact Vietnamese date.
6. Desktop: related width `760px`, typical card height about `67px`, rank strip `36px`, gaps `10px`.
7. Mobile `375×812`: block/card width `375px`, rank strip `36px`, long titles wrap to at most 2 lines, no horizontal scroll.
8. Click related item; verify same dialog remains, title changes, chosen article view POST occurs once, previous PDF tasks are gone, comments use new article ID, and URL remains canonical `/`.
9. Navigate through multiple related PDFs/articles to detect stale derived lists and lifecycle leaks.
10. Keyboard: Tab reaches each item, Enter activates, focus remains meaningful after content replacement.

Run focused then gates:

```bash
npx playwright test tests/e2e/reader-admin-books.spec.ts --config tests/e2e/playwright.config.ts
npm run check:sveltekit
npm run build:sveltekit
```

### Manual visual parity

- Compare local vs production at desktop `1280×577` and mobile `375×812`.
- Validate hover, active, focus-visible, dark mode, 200% zoom, reduced motion, and very long Vietnamese titles.
- Confirm PDF zoom/rendering remains stable when the footer enters the viewport.

## Acceptance Criteria

- “Bài viết được xem nhiều” appears after the last PDF page and before comments whenever candidates exist.
- Selection exactly matches legacy: exclude current, same category first, global fallback, views descending, featured tie-break, top 5.
- DOM/card geometry and interactive states match production measurements.
- Clicking an item opens it in the same reader modal without route change, stale PDF state, duplicated view POST, or leaked render tasks.
- The block is accessible by keyboard and screen reader and remains edge-safe on mobile.
- Existing PDF toolbar (`49px` desktop), canvas dimensions, zoom, bookmark, download gate, comments, and close behavior do not regress.
- Focused tests, Svelte check, and SvelteKit production build pass.

## Risks And Rollback

- Risk: footer rendered outside `.pdf-viewer` is unreachable through PDF scrolling or alters flex sizing. Mitigation: render after `.pdf-pages` inside the internal viewer.
- Risk: changing selected article updates props but not the mounted PDF.js instance. Mitigation: key by article ID and verify teardown/remount.
- Risk: related data exposes drafts. Mitigation: use only role-filtered `data.articles` from `+page.server.ts`.
- Risk: native button defaults break visual parity. Mitigation: explicit reset plus measured geometry tests.
- Rollback: remove footer composition and related props/component; article cards/sidebar and backend remain unaffected.

## Unresolved Questions

- None blocking.
