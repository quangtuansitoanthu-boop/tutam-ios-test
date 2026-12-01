# Chapter navigation parity

Status: completed

## Goal

Match the SvelteKit chapter navigation to the legacy `quangtu.vn` reader without changing chapter-loading or modal-back behavior.

## Source of truth

- Screenshot: `CleanShot 2026-08-02 at 13.57.32@2x.png`
- Legacy DOM: `tutam-old/index.html` (`chap-nav-bar`)
- Legacy CSS: `tutam-old/src/styles/main.css` (`.chap-nav-*`)
- Legacy behavior: `tutam-old/src/scripts/main-application.js` (`tocOpenChapter`)

## Implementation

1. Keep only the two legacy navigation buttons and the centered chapter title.
2. Prefix the title with the one-based chapter index (`4. 01. ...`).
3. Hide unavailable previous/next buttons with `visibility: hidden` so the title stays centered.
4. Port the exact legacy spacing, background, border, typography, radius, hover, and mobile sizes.
5. Preserve the existing reader back button as the route back to the table of contents.

## Verification

- Component contract asserts legacy DOM/CSS and boundary behavior.
- Playwright verifies first and last chapter state, title numbering, and previous/next transitions.
- Run Svelte check, focused reader tests, and SvelteKit build.
- Verify staging visually at desktop and mobile widths.

## Acceptance criteria

- No extra “Mục lục” control in the chapter bar.
- Bar geometry and styling match the legacy screenshot.
- Chapter title remains centered at every chapter.
- First/last chapter controls are hidden exactly like legacy.
- Keyboard and accessible labels remain valid.
