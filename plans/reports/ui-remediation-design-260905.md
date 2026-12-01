# Focused UI remediation design

Read-only source review, 2026-09-05. Scope: the feature/UI audit, current design rules, Facebook settings, personal-page header, community surfaces, guide styles, and the existing quote/meditation/dialog patterns. No product source changes. Runtime failures below are attributed to `qa-260905-feature-ui-audit.md`; additional source findings are distinguished from unverified visual hypotheses.

Keep the warm cream/gold/brown shell, Be Vietnam Pro/Bookerly ownership, current responsive anatomy, and intentional purple meditation scene. Preserve API payloads, authorization/request generations, stored dates, accepted practice-session calculations, consent defaults, and publication policy. This work needs no new design library or site redesign.

## Semantic foregrounds

`src/lib/styles/tokens.css:4` and `:34` — the gold fill remains bright in both themes, while `--text`, `--brown-dark`, and `--bg` switch their lightness. Consequently none of these is a reliable universal foreground for a gold-filled button.

Add a narrowly named shared foreground such as `--on-gold: #24180c`, with no dark override. This exact brown-black already appears on accepted gold confirmation buttons in `src/lib/components/practice/dialog/PracticeConfirmDialog.svelte:96` and the practice adoption action at `src/routes/tu-tap/+page.svelte:1744`.

| Pair | Calculated contrast |
|---|---:|
| `#24180c` on light gold `#c8963e` | 6.51:1 |
| `#24180c` on dark gold `#d4a84b` | 7.85:1 |
| `#24180c` on light hover gold `#e0ad5a` | 8.50:1 |
| Current `--red` (`#c05050`) on light `--bg2` | 4.20:1 |
| Light danger `#a1342a` on light `--bg2` | 6.22:1 |
| Dark danger `#e06060` on dark `--bg2` | 5.06:1 |
| Light `--brown` on light `--white` | 7.80:1 |
| Dark `--brown` on dark `--white` | 7.62:1 |

These are direct sRGB relative-luminance calculations from source colors, not browser-composited contrast measurements. Verify computed backgrounds, hover, disabled, and focus states in the browser after implementation.

- `src/lib/components/practice/community/PracticeCampaigns.svelte:99`, `PracticeProgressDashboard.svelte:328`, and `PracticeCommunityPublic.svelte:77` — use `--on-gold` for join, download, and login gold actions. The public login action has the same defect although it was omitted from the first audit's location list.
- `src/routes/trich-dan-cua-toi/+page.svelte:262` — use `--on-gold` on login/save, `--brown` for the orphan warning, and a semantic danger foreground with light `#a1342a` / dark `#e06060` for delete. Merely replacing delete with the existing `--red` leaves light mode below 4.5:1 on `--bg2`.
- `src/lib/components/practice/meditation/MeditationScreen.svelte:132` — gold primary action text is also white at only about 2.63:1. Use the stable dark foreground while preserving the purple scene and light secondary actions.
- `src/lib/styles/guide-page.css:6` — change `.guide-link-card a` to `--on-gold`. Its selector is grouped with `.guide-install-button`, which overrides its fill to blue at line 7. Split the foreground rules so the blue install action does not accidentally inherit gold-specific styling. The current blue `#087ed6` with white is approximately 4.23:1; a slightly darker local blue can repair that pair if the install action is included in this remediation.
- `src/lib/components/practice/community/PracticeHeatmap.svelte:98` and `:103` — the strongest cells/legend marks can use the same stable foreground. Keep the existing level scale and the non-color activity symbols.

## Facebook settings

`src/lib/components/admin/settings/FacebookImportSettings.svelte:366` — replace undefined `--admin-surface` and `--admin-border` with the actual shell semantics: input/select background `--card` or `--bg`, foreground `--text`, border `--border`. The source-aligned input pattern is `src/lib/styles/admin-content-management.css:77`; it already sets width, inherited font, padding, and explicit theme colors. `--admin-primary-bg` / `--admin-primary-text` are valid scoped action tokens defined at `src/lib/styles/admin-layout.css:1`; retain them for admin buttons.

`FacebookImportSettings.svelte:277` — the panel adopts the inventory card but leaves bare explanatory paragraphs and label typography mostly unstyled. Give its own body sections the existing 20–22px desktop / 14px mobile inset, and the established 12–13px explanatory text; align grid, explanatory copy, connection summary, and top actions. Keep the header's 17px title treatment from shared CSS. Reduce only this header's status wordmark from the shared inventory count size (24px) to the existing small status-badge treatment; status text is not an inventory count.

`FacebookImportSettings.svelte:367` — local `.admin-content-actions` applies 1rem padding to both top-level and per-row action groups. Move padding to the top-level action region; table cells already own row padding. Keep 44px mobile actions and the existing wrapping action layout.

`FacebookImportSettings.svelte:322` — populated mobile rows are missing their labels. Shared CSS at `admin-content-management.css:308` hides table headings below 700px and renders `td::before` from `data-label`; all Facebook data cells currently omit `data-label`. Supply the existing column labels, wrap plain identifier/fallback text in a span so it occupies the value column, and keep long identifiers breakable. Give the empty `colspan` cell a local full-width layout. This is source-proven missing mobile metadata; the original screenshot pass used empty data and did not demonstrate the populated state.

`FacebookImportSettings.svelte:284` — concise visible copy can say “Đường dẫn trang Facebook” and “Đường dẫn này chỉ để tham khảo. Nội dung được nhập từ tài khoản Facebook bạn kết nối.” Preserve the source-URL field's descriptive meaning; do not imply arbitrary URL scraping. “Thiếu quyền đọc bài viết” can replace raw `user_posts` in the visible status while retaining actual technical codes in secondary diagnostic text. Keep review/auto option values unchanged.

`FacebookImportSettings.svelte:309` — format connection timestamps for display with explicit two-digit Vietnamese date options and hour/minute when meaningful; keep stored values and missing-value copy intact. The same date-only rule applies to quotes. Reuse the repository's formatter if one owns this contract.

`FacebookImportSettings.svelte:233` / `:336` — guard only `remove` with a deliberate confirmation, matching the existing native confirmation pattern at `:225`. Suggested copy: “Xóa bản nhập này? Bài TuTam còn được đồng bộ từ Facebook và chưa chỉnh sửa cũng sẽ bị xóa. Bài đã chỉnh sửa được giữ lại và tách khỏi nguồn Facebook.” This matches `src/lib/server/services/facebook-integration.ts:569`: source ownership plus article fingerprint controls deletion. Leave review/publish/retry/detach requests and lifecycle checks unchanged. Add the active-principal guard before presenting a confirmation.

## Personal-page header

`src/lib/components/layout/SiteHeader.svelte:31` — classify `/tien-do-tu-tap` and `/trich-dan-cua-toi` explicitly; their route content already provides an h1. Reuse the compact return navigation anatomy from `:65` with the same brand, home link, notification host, theme action, and appropriate account access. Do not duplicate a second page title/hero or introduce a new header sizing system.

`SiteHeader.svelte:96` — scope homepage content-authoring actions to their actual owning route. They currently expand the mobile bar and their create/import links fall through to book-manager URLs away from `/`. Preserve homepage authoring event contracts and all existing practice/talks behavior.

`src/lib/styles/master-shell.css:294` — `.qts-route-auth-host` deliberately hides account content except the login overlay. If reusing this markup, consciously preserve accessible account/login access through the existing navigation; do not assume it renders a visible account button. Shared mobile header anatomy is at `:470` (56px base, logo truncation, hidden tagline). Avoid changing global `--nav-h` merely to conceal the excess toolbar.

## Quote dialog and meditation focus lifecycle

Existing source patterns are useful parts, not a complete shared modal helper:

- `src/lib/components/practice/dialog/PracticeConfirmDialog.svelte:31` — store explicit return target and prior body overflow; focus after `tick`; restore only a connected trigger. Its two-button trap is specific to that dialog.
- `src/lib/components/admin/articles/ArticleAdminModal.svelte:428` — collect enabled visible controls, including textarea/contenteditable, and handle Escape/Tab with cleanup. Do not import its editor-specific dirty or upload logic.
- `src/lib/components/admin/layout/AdminShell.svelte:54` — also catches focus outside the active surface before wrapping. Its `:110` shows scoped background inertness.
- `src/lib/components/practice/dialog/MeditationChooser.svelte:43` — currently restores background focus when closed; starting meditation triggers this cleanup. The receiving screen must claim focus after the chooser has unmounted.

For custom overlays, capture the original trigger, focus the title/container (`tabindex=-1`) or first meaningful control after rendering, contain Tab in both directions (including from the initially focused container or accidental outside focus), inert background siblings without inerting an ancestor of the active surface, and restore previous inert/overflow values on teardown before restoring connected focus. Disable this surface's key handling while a higher dialog owns focus. Native `<dialog>.showModal()` is another valid implementation only if native backdrop, fullscreen, close, and transition behavior is preserved and verified.

Native-dialog compatibility notes for implementation:

- `requestFullscreen()` cannot target a `<dialog>` element. If meditation uses a native outer dialog, retain an inner section as the fullscreen target and test entering/exiting fullscreen. [MDN compatible fullscreen elements](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen#compatible_elements).
- `showModal()` makes the rest of its document inert and places the dialog in the top layer. Existing custom confirmation overlays cannot rise above it using z-index alone; render a dependent confirmation inside the active dialog or as a later native modal. Do not pre-open the element with `open`/`show()` and then invoke `showModal()`. [MDN showModal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal).
- Keep application state in charge of dismissal: handle `cancel`, prevent its default dismissal when needed, and call the existing close/end callback once. Put explicit initial focus on an inner title or control rather than adding `tabindex` to the native dialog. Keep a visible close/end control. [MDN dialog accessibility](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog#accessibility).
- The existing `endGuidedMeditation()` at `src/routes/tu-tap/+page.svelte:868` finalizes evidence and leaves the cancelled phase visible; `closeGuidedMeditation()` at `:877` also removes the session. A generic native-dialog cancel action must not bypass that distinction. Preserve and restore the original practice trigger after the chooser transition, and restore body overflow on teardown.

`src/routes/trich-dan-cua-toi/+page.svelte:249` — preserve the 480px card width, 14px radius, and current quote/read fonts. Use a bounded flex/grid dialog with header → `min-height:0; overflow-y:auto; overscroll-behavior:contain` body → normal-flow footer. Cap the outer card at the available `100dvh` minus insets. Move the full quote, color fieldset, and note into the scroll body; leave Save/Cancel reachable. Add `overflow-wrap:anywhere` for long note/quote strings, 44px close/actions, and safe-area-aware outer padding. Escape, close, backdrop, and cancel should share one cleanup path. Preserve the current saved annotation contract and session invalidation behavior.

`src/lib/components/practice/meditation/MeditationScreen.svelte:132` — the grid's `1fr` has an automatic content minimum and the screen uses `min-height`, allowing its center to push the footer beyond a 390px-high viewport. Bound the screen to `100dvh`, use `grid-template-rows:auto minmax(0,1fr) auto`, and make the middle region scrollable with `min-height:0`. In the scrolling center, use an inner content wrapper or safe centering so tall content starts at the reachable top. Keep header/footer in separate normal grid tracks with safe-area padding.

Add a height-based compact mode justified by the reproduced landscape failure: reduce decorative lotus size and vertical gaps first, then time-label size, preserving text and 44px controls. A `dvh`-bounded lotus size is preferable to a width-only `42vw` visual on landscape phones. Keep the purple gradient, quiet secondary text, existing reduced-motion fallback, audio setup, and phase calculations.

`src/routes/tu-tap/+page.svelte:1721` — mount lifecycle must consider the entire shell, not only the `.tu-tap` content sibling; shared header/bottom-nav controls also sit behind the overlay. Ending or closing meditation must continue through existing callbacks. Escape during an active session must not invent an unconfirmed termination or discard progress; use the existing end flow if Escape should request completion, and allow native fullscreen Escape to exit fullscreen. Confirm the intended route behavior in the current controller implementation before binding Escape.

## Community semantics and constrained content

`src/lib/components/practice/community/PracticeHeatmap.svelte:59` — avoid partially implementing an ARIA grid. The smallest complete approach is a static decorative heatmap plus one keyboard/touch-operable “Chi tiết từng ngày” native disclosure containing a semantic date/session/count/duration table. It preserves the 12px visual density without creating 365 tiny sequential Tab stops. Reuse the detail-table anatomy at `src/lib/styles/admin-dashboard.css:229` and the traffic chart component's native `<details>` structure; use community tokens for appearance. All days, including inactive dates, must be available in the detail table, and the chart summary/time-zone context should remain accessible. If clickable cells are chosen instead, implement complete rows, roving focus, arrow navigation, focus-visible, tap detail, and a visible selected-date explanation; that is a larger change.

`src/lib/components/practice/community/PracticeCampaigns.svelte:49` / `:55` — give each campaign heading a unique id and use `aria-labelledby` on its progress control. An optional `aria-valuetext` may reuse the existing formatted contribution/goal strings so duration is read as time. Do not change goal clamping or campaign membership behavior.

`src/lib/components/practice/community/PracticeLeaderboard.svelte:100` — long presence names remain an unverified layout hypothesis. If reproduced, set each pill's `max-width:100%; min-width:0; flex-wrap:wrap`, allow the name `overflow-wrap:anywhere`, and preserve the short activity/time groups. The ranking-list identity already truncates at `:89`; do not change it without evidence.

`src/lib/styles/guide-page.css:4` — long search title/context remains an unverified hypothesis at 360–390px. If reproduced, let the title shrink/wrap (`min-width:0`, `overflow-wrap:anywhere`) and stack the short context using the existing mobile breakpoint rather than retaining a forced single row until 340px. Keep native disclosure, deep-link opening, focus transfer, and sticky-anchor offsets.

## Proportional acceptance checks

Recheck Facebook settings with both empty and populated imports at 390px and desktop in both themes; computed contrast must pass for inputs, statuses, and enabled actions. Verify canceling removal sends no request and confirming preserves the existing endpoint/CSRF lifecycle.

Reopen a very long quote at 390×844 and 844×390, enlarge text, then reach every field and both footer actions by keyboard. Check forward/reverse Tab, Escape, backdrop, return focus, and session change while editing. For meditation, verify preparing/active/paused/completed layouts at 844×390, entry from the chooser, background inertness, native fullscreen exit, and reachable pause/end controls.

Personal routes must retain compact shell navigation without homepage authoring actions; homepage admin/CTV actions still open their original editor/import flows. Community detail is available by keyboard and touch, progress controls have campaign names, and no storage/privacy/counting contract changes.

Update the smallest owning design-guideline sections for these durable interaction/token rules. The audit also identifies stale editor/audio/manual-log claims in `docs/design-guidelines.md`; reconcile them only against current source and accepted upgrade decisions, rather than treating the stale text as authority to revert behavior.

The review used the current [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md) for focus, semantics, theme, and content-overflow checks. Recommendations above follow local product/source evidence.

Unresolved questions: none blocking this design recommendation. Long presence-name and guide-search failures still require runtime reproduction; active-meditation Escape should preserve the controller's existing termination semantics.
