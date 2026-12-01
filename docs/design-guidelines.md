# Design Guidelines

## Tổng Quan

Thiết kế của `Tu tập cùng Quang Từ` phải bám vào ownership hiện tại của SvelteKit shell, layout và shared components.

## Design System Sources

| Nguồn | Vai trò |
|---|---|
| `src/lib/styles/tokens.css` | palette, shadow, radius, layout tokens, dark-mode variables |
| `src/lib/styles/master-shell.css` | shared shell, sticky header, footer, bottom nav, skip link |
| `src/lib/styles/global.css` | app reset, focus-visible, shell defaults |
| `src/lib/styles/library.css` | library page layout, hero, cards, reader boundary |
| `src/routes/+layout.svelte` | production shell owner, PWA bootstrap and session hydration |

## Visual Direction

### Palette

| Token | Ý nghĩa |
|---|---|
| `--gold` / `--gold2` | sắc vàng sa-frăng, nhấn chính |
| `--gold-light` / `--gold-muted` | nền nhẹ, active state |
| `--brown` / `--brown2` / `--brown-dark` | nâu gỗ, chữ phụ, nền đậm |
| `--bg`, `--bg2`, `--bg3` | nền kem / nền tối / nền phụ |
| `--text`, `--text2`, `--muted` | chữ chính, phụ, mờ |
| `--border`, `--border2` | viền card và control |

Keep the cream-and-gold identity. Gold-filled controls need a stable, readable
foreground in both themes; use the `--on-gold` pairing owned by
[`tokens.css`](../src/lib/styles/tokens.css). Errors need semantic color and
explicit text or an announcement so failure is distinguishable from brand
emphasis; the same token owner defines `--danger-text`.

Annotation highlights need readable ink independently of the reader theme. Keep
their `--highlight-ink` pairing in the same token owner; text and PDF annotation
surfaces must not inherit light text onto pale highlights.

The purple meditation treatment is an intentional focused-session identity.
Preserve it in the [chooser](../src/lib/components/practice/dialog/MeditationChooser.svelte)
and [session screen](../src/lib/components/practice/meditation/MeditationScreen.svelte)
while keeping controls readable.

### Typography

- Toàn bộ giao diện SvelteKit dùng token `--font-app` với Be Vietnam Pro làm font chính. Các cột nội dung đọc bài, đọc sách và đọc nghi thức Tu Tập dùng token `--font-reader` với Bookerly; form controls kế thừa font giao diện.
- Be Vietnam Pro được tải từ bốn font đã đóng gói tại `/assets/fonts/` với `font-display: swap` và fallback system sans-serif, để UI hoạt động cả khi ngoại tuyến. Bookerly chỉ dùng bản cài trên thiết bị vì dự án không phân phối lại font độc quyền; thiết bị chưa có Bookerly sẽ dùng Georgia cho vùng đọc.
- Riêng canvas thẻ hồi hướng tải bốn weight Be Vietnam Pro đã đóng gói tại `/assets/fonts/` trước khi vẽ, nên ảnh xuất không phụ thuộc CDN; các file này đi kèm giấy phép SIL OFL 1.1.
- Do not introduce a new branding font without an explicit product decision.

### Layout

- Shared shell owns sticky header, mobile bottom nav and footer.
- `nav-h` is the actual vertical anchor for sticky bars.
- Content should breathe with rounded cards, soft shadows and comfortable spacing.
- Bottom nav remains the mobile-first navigation pattern.
- Personal progress and saved quotes need compact headers that prioritize the
  current task while keeping account access visible. Their header decision
  belongs to [`SiteHeader.svelte`](../src/lib/components/layout/SiteHeader.svelte);
  avoid adding catalog-authoring actions to these personal surfaces.

## Components

### Practice achievement halos

The achievement ladder has eleven tiers, with thresholds and names owned by
[`progress-achievements.ts`](../src/lib/domain/practice/progress-achievements.ts).
The last two milestones are 10,000 consecutive days (Vạn Nhật Liên Tâm) and
20,000 consecutive days (Hằng Tâm Diệu Hạnh). Unlocking continues to use the
longest accepted streak, not the total count of recitations.

[`avatar-rings.css`](../src/lib/components/practice/community/avatar-rings.css)
owns the shared profile, badge-preview and leaderboard halos. Keep the metallic
bands static, the avatar unobscured, and outer decoration within 4px. Higher
tiers use double bands or fine radial accents, without rainbow animation or
wide neon shadows. Locked previews retain the explicit lock and requirement text.

### Shared component feel

Mobile Top 10 uses [`TopTenDialog.svelte`](../src/lib/components/library/TopTenDialog.svelte)
with the shared native modal boundary, so it stays above navigation and the audio
player and restores keyboard focus when closed. Library desktop keeps its sidebar.
The unfiltered mobile All catalog promotes the ten most-viewed entries; remaining
entries keep recency order. Search and category filters retain their normal order.
Ranking ownership: [`popularity.ts`](../src/lib/domain/library/popularity.ts).

Admin members prioritize registration recency rather than names or last edits.
Owner: [`admin-members.ts`](../src/lib/server/services/admin-members.ts).

| Component | Expected feel |
|---|---|
| Card | soft border, gentle shadow, warm background |
| Button | rounded/pill, clear active state |
| Modal | overlayed, legible toolbar, easy close target |
| Tabs/Filter | strong active state, no ambiguity |
| Bottom nav | fixed bottom anchor, icon + label |
| Reader | large text, high legibility, stable controls |
| Admin panels | functional first, but still aligned with the same palette |
| Article/chapter editors | familiar document editing, compact toolbars, stable selection, clear active formatting and safe preview |

Article and chapter authoring need one interaction language so authors can move
between them without relearning the editor. The engine and serialization boundary
belong to [`ProfessionalRichTextEditor.svelte`](../src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte),
with entry points in [`ArticleContentEditor.svelte`](../src/lib/components/admin/articles/ArticleContentEditor.svelte)
and [`ChapterComposer.svelte`](../src/lib/components/admin/books/ChapterComposer.svelte).
The shared CKEditor wrapper must publish serialized edits through `onChange`
synchronously so saving or switching chapters cannot omit the latest visible
edit. Only its derived preview is debounced by 120ms; never debounce the
authoring state itself.

Homepage catalog loading uses card-shaped skeletons instead of a centered spinner: one full-width featured placeholder followed by four grid placeholders. The five slots reserve the measured production card heights on desktop and mobile, including thumbnail, metadata, title, summary, format, tags, and action regions. Loaded cards reveal with a short fade/translation so the swap does not flash; the animation and shimmer are disabled for `prefers-reduced-motion`. Decorative placeholders remain hidden from assistive technology behind one live status message.

Pháp Thoại catalog loading uses the production album grid skeleton: two-column desktop cards, one-column mobile fallback, and the same shimmer treatment. Tu Tập loading uses the practice catalog skeleton with the same parity-shaped placeholder flow. These are loading states, not empty states.

Login/logout must update in place inside the shared shell. Google and Facebook OAuth
use redirect flows, but successful login, logout, and CSRF refresh should stay within
the current shell context instead of forcing an unrelated page transition.

The desktop library sharing widget preserves the production two-action hierarchy: a primary Facebook share button followed by a secondary copy-link button. Copy feedback is announced without moving focus.

The “Xem nhiều nhất” widget ranks articles by descending view count, uses featured status only as a tie-breaker, and shows the compact `👁` count badge beside the category when the count is greater than zero. The first two ranks use the gold emphasis from production.

The “Chủ đề phổ biến” cloud ranks unique tags by descending occurrence across visible articles, keeps the first-seen order for ties, and renders at most 18 production-sized pills (`12px`, `4px 10px`).

### Article Authoring

Toolbar selects use the same 44px control height and Lucide chevron as the rest
of the editor. Give selected values enough horizontal room and avoid native
select chrome so font size, line height, and paragraph labels never clip.

Homepage, Tu Tập and admin content flows share
`src/lib/components/admin/articles/ArticleContentEditor.svelte`; do not create a
route-specific editor. The experience should behave like a familiar word
processor: toolbar actions apply to the selection without losing it, active
formatting remains visible, keyboard shortcuts work, and saved HTML can be
previewed before closing the modal. The shared surface follows a neutral document
visual language: one flat white toolbar, neutral outline icons, borderless
selectors, hairline group dividers, a quiet gray workspace, and a centered white
document page. Zoom is view-only and must never alter persisted content. Keep the
desktop toolbar compact and single-line; use contained horizontal overflow for
formatting and insertion groups, and allow the article toolbar to form two
seamless rows on narrow phones so document controls are not squeezed by view
actions. Do not split formatting and insertion into tabs or segmented capsules.
Paragraph styles, typography, alignment, spacing, lists, indentation, links,
images, tables, quotations and safe rich paste belong to this one authoring
surface.

Rich paste, links and inserted images must pass through the editor helper and
the shared sanitizer. Safe authoring takes priority over preserving unsupported
Word/browser markup. The executable behavior is covered by
`tests/unit/admin/article-content-editor.test.ts` and the article-editor case in
`tests/e2e/admin-content-managers.spec.ts`.

Chapter authoring uses the same neutral document-page language and compact toolbar,
but keeps its compatibility boundary under
`src/lib/components/admin/books/chapter-content-editor.ts`. Existing custom
chapter markup remains readable without a migration; opening a chapter alone
must not rewrite its source, while the first real WYSIWYG edit intentionally
upgrades that chapter to sanitized HTML. All direct chapter readers route
mixed-format content through the shared reader renderer so editors never need
to expose storage syntax such as alignment or emphasis tokens. Undo, redo and
core formatting remain on the primary strip; quick marks, clear formatting and
preview stay in the anchored overflow menu.

## Dark Mode

- Dark mode is token-driven via `data-theme="dark"`.
- Keep contrast high enough for reading surfaces and controls.
- Do not create a separate dark theme language; reuse the same palette semantics.

## Responsive Rules

| Breakpoint | Current behavior |
|---|---|
| `<= 900px` | sidebars collapse and layouts simplify |
| `<= 768px` | mobile bottom nav takes over, hero and toolbars tighten |
| `<= 380px` | narrow-phone fallbacks handle search and dense controls |

The application should honor these existing breakpoints unless a new one is justified by an actual layout failure.

At mobile widths, the full-screen article modal has three non-overlapping
regions: a fixed header, one vertically scrollable form body, and a fixed-flow
action footer that respects the device safe area. The form body owns the stacked
metadata and editor columns. Never make that same container own a sticky footer,
because it allows save actions to paint over labels, the document canvas, or the
editor status bar. Mobile action and close targets remain at least 44px high.

Quote editing and meditation must remain usable with long content and a short
landscape viewport: bound the dialog to the available height, give the content
its own scroll region, and keep header and footer actions reachable. The
[quote editor](../src/routes/trich-dan-cua-toi/+page.svelte) and
[meditation screen](../src/lib/components/practice/meditation/MeditationScreen.svelte)
own those layouts. Preserve the meditation screen's native dialog wrapper and
inner fullscreen target; the wrapper provides modality while the inner surface
keeps the browser fullscreen action available.

## Reader And Practice UX

- Mobile reader tools prioritize labeled actions over a horizontally swiped icon strip.
  [`ReaderToolsPanel.svelte`](../src/lib/components/reader/ReaderToolsPanel.svelte)
  owns the shared expandable surface for PDF and ebook; keep its floating trigger
  separate from comments. PDF navigation requires an explicit page submission:
  a scrubber risks jumping through a book while the reader is trying to reach tools.
  Bookmark lists must live outside toolbar overflow clipping. Owners and regression
  evidence: [`PdfCanvasReader.svelte`](../src/lib/components/reader/PdfCanvasReader.svelte)
  and [mobile reader tests](../tests/e2e/reader-mobile-tools.spec.ts).
- Display full Gregorian dates consistently as `DD/MM/YYYY`, including leading zeroes for both day and month; keep stored/API calendar values in their existing ISO form.
- Keep bookmark, resume, font size and background controls obvious.
- Keep the shared floating comment action and slide-up composer available in both text/EPUB and PDF readers; PDF comments appear below the rendered pages.
- The homepage master layout, normal reader toolbar/tags/related/comments/EPUB login gate, PDF toolbar/pages/tags/related/comments/download gate, nested login lock-in, Pháp Thoại catalog/album/download locks, and Tu Tập catalog/start confirmation are all verified states and should stay visually explicit.
- Listening is an application-wide activity: moving between content should not
  interrupt playback. [`MasterShell.svelte`](../src/lib/components/layout/MasterShell.svelte)
  owns mini-player placement; the [audio store](../src/lib/stores/audio-player.svelte.ts)
  and [controller](../src/lib/browser/audio-player-controller.ts) own its lifecycle
  and progress. Do not tie player teardown to the catalog route's lifetime.
- Below PDF pages, show at most five most-viewed articles: prefer the current category, exclude the open article, fall back to all categories only when that category has no alternatives, then place comments after the list.
- Practice flow should still feel calm, low-friction and one-handed on mobile.
- Present automatic session recording as the primary practice model and retain
  old manual entries for reference. The [tracker](../src/lib/components/practice/tracker/PracticeTracker.svelte)
  and [verified progress dashboard](../src/lib/components/practice/community/PracticeProgressDashboard.svelte)
  own that presentation; do not reintroduce the manual `Ghi nhận` form.
- The Tu Tập article preview follows the accepted `screenRead` contract: fixed `58px` route topbar with the active title and in-flow back action; centered `720px` reader wrap with `20px` side padding; no font/background toolbar before practice; a `680px` start card followed by the bordered table of contents. Multi-chapter articles remain blank below the table of contents until the reader chooses a chapter.
- When the global theme is dark, Tu Tập preview overrides any saved light reading paper to keep the preview legible; active Tu Tập practice still leaves the background controls user-selectable.
- Active Tu Tập practice follows the accepted `screenPractice` contract: fixed `58px` title header, compact reader toolbar, ruled paper surface, centered `680px` Bookerly reading column, and the draggable left-edge count/mõ/meditation controls. Preserve font, bold, background, auto-scroll, chapter navigation, focus, and reduced-motion behavior when refining this screen.
- Tu Tập auto-scroll must use explicit instant scroll steps because the global shell enables smooth anchor scrolling; manual wheel/touch input, page hiding and reaching the document end still stop the controller.
- The full-screen rosary keeps the production anatomy: `76–77px` warm header, inline direction/sound controls, `64px` count, centered `4px` cord, five `110px` beads spaced `140px`, and the animated bottom gesture hint. Preserve its light/dark tokens, semantic controls, and reduced-motion fallback.
- Rosary confirmations reuse the production modal contract: `.65` black scrim; `340px` warm surface with `20px` radius and `28px 24px 22px` padding; `40px` icon; `18px` Be Vietnam Pro title; `13px/1.6` supporting copy; horizontal `12px`-radius actions with the gold confirmation gradient. Cancel and Escape keep the rosary mounted and restore focus to the triggering control.
- PDF dark mode uses a near-black page bed and black paper; render canvases with the accepted `invert(1) hue-rotate(180deg)` treatment so white paper becomes dark while document colors remain usable. Light mode remains unchanged.
- Audio controls should stay readable and not fight the reader surface.
- The Pháp Thoại album editor follows the accepted `pt-edit-modal` contract: `.52` scrim with `4px` blur; a single-column bottom sheet capped at `580px` and `92vh`; `20px 20px 0 0` radius; sticky header and sticky action bar. Keep it as a bottom sheet, not a generic centered desktop dialog.
- TTS belongs to the reading experience, not the practice screen.
- Campaign management (`/admin/practice`) is an admin-only item labeled “Chiến dịch tu tập” in the admin sidebar/mobile drawer, not an account-modal shortcut.
- Admin and profile surfaces should stay functional first, but still use the same palette and shell language so they feel like part of the same product.
- Authenticated Admin/CTV sessions keep authoring affordances in context. Homepage and Tu Tập article cards open the shared full-screen article editor without navigation; Pháp Thoại exposes the Drive scan panel and opens album editing in the bottom-sheet editor. Only Admin sees Drive scanning and destructive delete controls, while Admin/CTV can edit. Every write still uses the protected SvelteKit API with session CSRF; the modal state never grants authorization by itself.
- The admin shell owns `/admin` chrome. Keep the desktop sidebar, mobile drawer, scrim, `inert` workspace, Escape close path, Tab trap and body-scroll lock intact. CTV should land on `/admin/books` and retain access to the other content-manager routes, while only Admin sees the dashboard overview, member-management surface and system cards.
- The admin dashboard is read-only and must stay legible on narrow screens. Cards should collapse to one column and the traffic chart should remain readable; `/admin/community` owns the detailed online visitors table, so keep its path labels human-readable instead of surfacing raw identifiers or hashes.
- The admin overview trio should feel like three linked surfaces, not three unrelated pages: `/admin` is the compact operations summary, `/admin/analytics` is one continuous long-form traffic view, and `/admin/community` is the live presence + ranking surface. Keep the first one dense and the other two readable, with empty states for missing analytics data instead of fake metrics. `/admin/members` and `/admin/settings` stay admin-only system surfaces, not part of the overview trio.
- The community ranking period uses one three-option segmented control for `Tuần này`,
  `Tháng này` and `Năm nay`. Preserve URL-backed links, visible focus, a distinct current
  state and 44px targets; keep all three options on one row at narrow widths.
- `/admin` and `/admin/analytics` share the same compact date-range menu immediately before `Làm mới`. The URL is the source of truth, `28 ngày gần nhất` is the default, rolling/calendar presets are bounded to the 400-day analytics retention, and the dashboard filter changes traffic summaries only—not realtime presence, inventory, members or system health. Do not repeat a section-anchor or quick-range strip below the page header.
- On `/admin/analytics`, the six headline metrics belong to the traffic chart rather than a
  separate card row. Render them as one responsive tablist above the plot; selecting a metric
  must update the line, axis units, accessible summary and detail table while preserving the
  chosen date range. Keyboard arrows and visible selected/focus states are required.
- For `12 tháng gần nhất`, plot exactly 12 monthly points with month/year labels and
  month-aware accessible table copy. Do not render hundreds of daily markers; shorter
  ranges continue to use daily points.
- For `Năm nay`, aggregate from January through the current month and plot one point per
  calendar month. The dashboard, analytics and community headers reuse the same refresh
  control so timestamp, loading state, icon and button treatment remain consistent.
- Traffic-chart points expose the exact metric, localized date and value through the shared
  dark tooltip. The nearest point may be inspected by mouse hover, keyboard focus or tap;
  keep the tooltip inside the chart viewport and retain the accessible detail table fallback.
- On `/admin/analytics`, source and environment breakdown rows use contextual icons while
  retaining visible text labels. Browser/OS/device share one keyboard-operable tabbed card;
  country/region/city share a second equal-width card. These cards stack at the mobile
  breakpoint, and the environment grouping does not repeat a visible section title above them.
- Analytics brand marks come from individually imported `@icons-pack/svelte-simple-icons`
  components; generic page, device and location glyphs come from individually imported
  `@lucide/svelte` components. Keep each breakdown row on one `48px` line in the order
  icon → label → optional visitor note → right-aligned value, with truncation instead of wrapping.
- Admin navigation, shared controls, dialogs and editor toolbars use individually imported
  `@lucide/svelte` outline icons with consistent size and stroke. Retain Simple Icons for brand
  marks and purpose-built SVG only for data visualizations such as charts.
- Source traffic and top pages use the same tab-header card language in a 50/50 grid, exposing
  only dimensions backed by real analytics data. Do not repeat the `Khám phá / Nguồn & nội dung`
  heading or its privacy description above these cards. Keep both cards at `440px` on desktop and
  `400px` on narrow screens, with the tab header fixed and the focusable list panel scrolling
  vertically; both cards stack at the mobile breakpoint.
- `/admin/members` paginates the filtered inventory at ten rows per page. Reset to page one
  when search/account-type/role filters change, clamp the current page after deletion, and
  retain 44px previous/next/page targets with a compact current-page treatment on mobile.
- Reuse the existing editor surfaces instead of forking new ones: homepage and Tu Tập continue to mount the shared article editor modal, `/admin/phap-thoai` uses the shared audio admin panel, `/admin/tu-tap` uses the shared article admin modal, and admin/books continues to use the book manager and chapter editor already in the codebase. The dashboard itself should not introduce a separate editor contract.
- Public `/phap-thoai` and `/tu-tap` still show inline admin editors to authenticated `ctv`/`admin` users, so the same authoring surface remains available without an admin-route hop.

## Accessibility Rules

- Keep `focus-visible` visible on every interactive control.
- Preserve `aria-label`, `aria-current`, `alt` and label/input associations.
- Use icons only when the label remains discoverable to assistive tech.
- The meditation chooser, session and quote editor use native modal dialogs to
  contain keyboard focus, prevent background interaction, and restore focus to a
  surviving opener when dismissed. Reuse
  [`modalDialog`](../src/lib/browser/modal-dialog.ts) for that boundary; each
  surface owns its cancellation meaning. Chooser-to-session handoff must not
  restore focus behind the successor dialog. An active meditation must retain its
  pause/resume path when Escape is used.
- Any animation must have a `prefers-reduced-motion` fallback.
- Don’t make the mobile bottom nav or modal close targets smaller or harder to hit.

## Assets

| Asset | Ghi chú |
|---|---|
| `assets/branding/tu-tap-logo.png` | favicon, apple touch icon, manifest icons |
| `assets/audio/tieng-mo.mp3` | tiếng mõ |
| `assets/audio/nhac-thien-01.mp3` đến `nhac-thien-03.mp3` | âm nhạc nền tu tập |
| `assets/fonts/be-vietnam-pro-{regular,medium,semibold,bold}.ttf` | font local cho canvas thẻ hồi hướng; SIL OFL 1.1 trong cùng thư mục |

Do not describe audio or branding assets as fully licensed unless the repo states that explicitly. The bundled Be Vietnam Pro files are the only assets in this table with an accompanying repository license record.

## Current Ownership

- Do not change palette, typography or spacing just because the backend changed.
- Keep the SvelteKit shell visually consistent with the accepted parity baseline.
- Reuse existing assets before adding new ones.
- Keep the shared shell in `src/routes/+layout.svelte`; nested routes should not duplicate it.
- Production owns the shell through `src/routes/+layout.svelte` and shared token/style modules.
- If a new interaction needs motion, add it sparingly and with a reduced-motion path.

## Anti-Patterns

- whole-site palette swap without product intent
- mobile navigation that becomes harder to tap
- decorative motion in long-reading surfaces
- CDN/font dependency added without a clear reason
- shell duplication inside nested routes
