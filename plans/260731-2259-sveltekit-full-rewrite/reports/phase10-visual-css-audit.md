# Phase 10 visual CSS audit

> Historical pre-remediation audit. Final in-app Browser evidence and disposition are recorded in [`browser-baseline/README.md`](./browser-baseline/README.md). The master-layout difference was an explicit user decision; final desktop/mobile checks found no overflow, duplicate shell, or reader clipping.

Compared checked-in production viewport captures (`1274×717`) with the local SvelteKit captures from `reports/browser-baseline/`. This audit is screenshot evidence only; no production traffic or deployment mutation.

## High deltas

### Shared shell versus route-specific legacy headers

- Production `/huong-dan` and `/phap-thoai` use a compact route-specific header with `Trang chủ` and theme actions. Production `/tu-tap` uses a dedicated centered `Chế Độ Tu Tập` bar.
- SvelteKit uses the full master navigation on all routes. This is internally consistent with the approved master-layout architecture, but visibly differs from production and consumes about 60 px more horizontal/vertical attention on secondary routes.
- Release owner must explicitly accept master-layout consistency as the replacement behavior; otherwise this is a High parity gap, not a CSS rounding difference.

### Tu Tập hierarchy and order

- Production order: dedicated header → compact prayer hero → tracker → gold rosary CTA → search/tabs.
- Local order: shared header → tracker → large editorial hero → search/tabs; the rosary CTA falls below the first viewport.
- Hero height, section order and primary CTA visibility differ materially. At `1154×660`, production exposes the rosary action and search, while local does not expose the rosary action.

### Pháp Thoại hierarchy

- Production hero is a compact left-aligned gold gradient with `Kho Pháp Thoại` around 36 px and search immediately below.
- Local hero is centered, substantially taller and uses an editorial heading around 70 px. Search/catalog starts about 150 px lower.
- This changes content density and above-the-fold album discovery.

## Medium deltas

### Homepage

- Production positions the solar/lunar date on the right side of the hero; local places it below the intro copy on the left.
- Local hero is taller and the search/catalog begins lower. Local adds visible section tabs before catalog content.
- The captured local logo image was broken while the production logo rendered. Current runtime must be recaptured to determine whether this was a transient asset-path issue.
- Local catalog/sidebar content is real fixture data while production capture was still loading, so card density cannot be pixel-compared from these two frames.

### Hướng Dẫn

- Production uses prayer emoji, a smaller title and longer two-line intro. Local uses lotus emoji, a larger title and shorter copy.
- Accordion labels/copy changed (`Cài đặt ứng dụng lên màn hình` versus `Cài ứng dụng trên điện thoại`).
- Local accordion cards are more strongly bordered/shadowed and start closer to the hero.

## Mobile evidence gap

- Checked-in baseline folder has desktop-sized viewport captures only; it does not contain matching production images at 320 or 375 px.
- Playwright now verifies 320/375 layout, touch target height, reader dismissal and horizontal overflow, but visual acceptance still requires root Browser recaptures at matching widths.

## Automated evidence added

- Every canonical route captures a full-page artifact in Playwright.
- Every canonical route asserts non-transparent theme background and no horizontal overflow.
- Dedicated 320/375 tests assert shared bottom navigation, 44 px targets and full-width reader modal.

## Release decision needed

- Decide whether the explicitly requested master layout supersedes legacy route-specific headers.
- Decide whether Tu Tập and Pháp Thoại editorial redesign/content order is accepted. If exact production preservation remains mandatory, these two routes require layout/CSS rework before cutover.

## Unresolved questions

- No matching mobile production screenshots exist in the checked-in baseline.
- Reader/admin modal screenshots are not present in the checked-in production baseline.
