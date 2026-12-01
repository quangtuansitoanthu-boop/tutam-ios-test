# UI regression evidence — 05 September 2026

## Scope and runtime

[Focused Playwright spec](../../../tests/e2e/new-feature-accessibility.spec.ts) covers long quote dialog geometry and keyboard behavior, meditation chooser/session focus and landscape controls, Facebook input contrast, and personal-route navigation. The web-testing skill informed the keyboard and rendered-color assertions.

Executed against the repository's disposable local Wrangler/D1 runtime on `http://localhost:8787`, with Chromium, one worker, real seeded authentication, and real annotation create/delete API calls. No API mocks, remote writes, or importer activation. Each quote has its own UUID and cleanup deletes that exact ID in `finally`; all four cleanup assertions passed.

The runtime built the unchanged affected UI before the parent began fixes. Source edits began only after the first failing assertion was reported; the remaining red checks used the same compiled runtime. No core/build suite overlapped the runtime build. Playwright shut down the owned runtime (`workerd` PID 41562); `lsof` verified that port 8787 had no listener afterward.

## Red execution

```sh
npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/new-feature-accessibility.spec.ts --project=desktop-1440-light
```

Exit 1: **9 failed, 1 passed**, approximately 1.5 minutes including runtime startup. Eight failures demonstrated UI defects. The ninth initially used an incorrect chooser preset selector (`5 phút` instead of the existing `15 phút`); this test-authoring mistake was corrected and rerun against the same compiled runtime, without rebuilding:

```sh
SVELTEKIT_BASE_URL=http://localhost:8787 npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/new-feature-accessibility.spec.ts --project=desktop-1440-light --grep 'meditation chooser and session' --output test-results-ui-meditation-red
```

The corrected run exited 1 on actual session focus, Tab containment, and restoration assertions. The chooser itself correctly moved focus inside, wrapped Tab, closed on Escape, and restored its catalog opener before starting the session.

| Case | Measured result before fixes | Required result |
| --- | --- | --- |
| Quote at 320×844 | Dialog bottom 2903.671875; action bottom 2885.671875 | Both ≤844 |
| Quote at 390×844 | Dialog bottom 2323.078125; action bottom 2305.078125 | Both ≤844 |
| Quote at 844×390 | Dialog bottom 1742.484375; action bottom 1724.484375 | Both ≤390 |
| Quote initial focus | `inside: false`; active text `Sửa` | Focus inside dialog |
| Quote Tab / Shift+Tab | Both leave the dialog | Both wrap between dialog controls |
| Quote Escape / restoration | Dialog count remains 1; opener inactive | Dialog removed; opener focused |
| Meditation initial focus | `inside: false`; active text `🪷 Thiền có hướng dẫn` on catalog button | Focus inside session |
| Meditation Tab / Shift+Tab | Both leave session | Both wrap within session |
| Meditation completion | Session removed; original catalog opener inactive | Opener focused |
| Meditation at 844×390 | Footer top 632.171875; bottom 720.171875 | Footer inside 390px viewport |
| Facebook dark INPUT and SELECT | `rgb(237,232,223)` on `rgb(255,255,255)`; **1.2202851341891678:1** | ≥4.5:1 |
| Facebook light INPUT and SELECT | `rgb(28,26,21)` on white; **17.384657759225345:1** | Pass |
| `/trich-dan-cua-toi` as admin at 390px | 1 “Thêm bài viết” link and 1 “Import JSON” link | Both absent |
| `/tien-do-tu-tap` as admin at 390px | 1 “Thêm bài viết” link and 1 “Import JSON” link | Both absent |

## Preserved evidence

The [red artifact directory](ui-regressions-260905-red/) retains Playwright traces with DOM snapshots, measurements, and screenshots. Representative traces:

- [390px quote geometry](ui-regressions-260905-red/new-feature-accessibility--59b97-ons-in-the-390x844-viewport-desktop-1440-light/trace.zip)
- [Quote keyboard](ui-regressions-260905-red/new-feature-accessibility--dc461-ape-and-restores-its-opener-desktop-1440-light/trace.zip)
- [Corrected meditation keyboard run](ui-regressions-260905-red/corrected-meditation/new-feature-accessibility--1e677-cancel-start-and-completion-desktop-1440-light/trace.zip)
- [Meditation landscape](ui-regressions-260905-red/new-feature-accessibility--0886a-tating-to-844x390-landscape-desktop-1440-light/trace.zip)
- [Facebook dark contrast](ui-regressions-260905-red/new-feature-accessibility--e0cca-readable-text-in-dark-theme-desktop-1440-light/trace.zip)

Open a trace using `npx playwright show-trace <path>`.

## Follow-up verification

After recording red results, the spec was extended to exercise available browser fullscreen entry/exit and the agreed meditation Escape behavior: pause an active session, retain it, then resume and finish explicitly. A further quote test checks discard/cancel, close-button and backdrop restoration, blocked background focus, unchanged notes, and restored body scrolling. The landscape test requires a passing footer bound before clicking pause/resume/end controls. These extra assertions are pending execution against the corrected sources; they are not represented as already-tested red findings.

`npm run check` executed after the parent wrote the first quote/meditation/header fixes: exit 0, **0 errors and 26 existing unused-selector warnings in the CKEditor component**. The new spec was successfully collected by Playwright.

Chromium evidence does not establish physical-device or other-browser fullscreen, motion, or screen-reader behavior.

## Verification after the UI corrections

Focused component execution passed: **3 files, 21 tests** (`facebook-import-settings`, `practice-community`, and `reader-principal-isolation`). The accompanying `npm run check` passed with 0 errors and the same 26 existing CKEditor selector warnings.

The existing populated Facebook renderer tests verify Vietnamese connection/import states, two-digit dates, and all four mobile table labels. This is component-rendered fixture evidence; the disposable browser runtime has no populated Facebook ledger or import-seeding API. No live import or browser deletion-confirmation claim is made.

The spec now collects **13 tests**, including read-only daily-details interactions and a separate campaign test using a real local campaign create/join/leave/delete lifecycle. The latter uses a unique title and cleans only its own ID.

The first corrected-browser run reused the feature tester's already-built runtime, without starting or rebuilding a server. Its command excluded the campaign test to avoid concurrent campaign mutation:

```sh
SVELTEKIT_BASE_URL=http://localhost:8787 npx playwright test --config tests/e2e/playwright.config.ts tests/e2e/new-feature-accessibility.spec.ts --project desktop-1440-light --grep-invert 'long campaign title' --output test-results-ui-green
```

Result: **11 passed, 1 failed**, exit 1, 27.1 seconds. All original high-priority regressions passed:

- Quote dialog/action bottoms: 830/811 at 320px and 390px portrait; 376/357 at 844×390. Initial focus is the dialog heading. Tab, Escape, cancel, close-button, backdrop restoration, blocked background focus, and discarded-note checks pass.
- Meditation focus, both Tab boundaries, actual Chromium fullscreen entry/exit, Escape pause/resume, explicit completion, and focus restoration pass. Landscape footer occupies y330–390 and all controls operate.
- Facebook dark inputs now use `rgb(237,232,223)` on `rgb(28,24,18)`, measuring **14.476466322805358:1**. Light inputs remain **17.384657759225345:1**.
- Both personal routes have zero create/import links; the account button still opens its dialog and exposes the admin link.
- Daily details open with Enter, close with Space, reopen with touch, expose all 365 row headers, match actual progress values, and support keyboard scrolling. The subsequent page-width assertion found a new layout failure described below.

### Additional heatmap overflow: failure and cause-aligned fix

The daily-details test measured `document.body.scrollWidth = 910` at a 390px viewport. A read-only browser diagnosis also reproduced this before opening details, so the details toggle was not the cause. The dashboard root was 366px wide, but its implicit grid column expanded to **898.0625px** because the heatmap card used `min-width:auto` and contributed the full calendar width.

Temporary browser style isolation proved that `.practice-heatmap { min-width:0 }` alone reduced the root column to **366px** and page width to **390px**, both with details closed and open. No data, table semantics, calendar cells, or scroll regions were removed.

The permanent change adds `min-width:0` to the existing root `.practice-panel` rule in [PracticeHeatmap.svelte](../../../src/lib/components/practice/community/PracticeHeatmap.svelte). The failed daily-details regression is unchanged. [Preserved failure trace](ui-regressions-260905-heatmap-red/new-feature-accessibility--a6b05-ils-from-real-progress-data-desktop-1440-light/trace.zip).

The permanent heatmap fix and the isolated campaign test still need the coordinated rebuilt-browser run. Successful screenshot observations now write explicit PNG paths so final passing screenshots survive Playwright's failure-only trace retention.
