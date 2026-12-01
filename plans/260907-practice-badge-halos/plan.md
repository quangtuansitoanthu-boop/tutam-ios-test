# Practice achievement tiers and halos

Status: complete locally; not committed or deployed.

Release follow-up: user subsequently authorized production delivery; included in the community-popularity release tracked by issue #33. Original local-only scope below describes the earlier task, not the later release authorization.

Outcome: add 10,000 and 20,000 consecutive-day achievements with names, and refine avatar halos on existing profile, preview and leaderboard surfaces.

Constraints: preserve nine existing IDs and thresholds, current earned/selected validation, avatar dimensions and existing page layout. No production data changes, deployment, new dependencies or unrelated Drive-import edits.

Direction: preserve the product's typography and gold identity; static metallic bands with fine radial accents for long-term tiers. No perpetual animation or oversized glow.

Acceptance: eleven ordered tiers; exact threshold boundaries; unearned selections rejected; shared CSS covers all tiers; light/dark and small-width ring rendering; focused practice tests, typecheck and build pass.

Verification: threshold tests passed (8); repository API tests passed (9); typecheck passed with 26 pre-existing editor CSS warnings; build passed. Isolated Chromium halo preview inspected at 375px and checked at 768/1440px, light/dark, with no horizontal overflow or animation. Preview: `.artifacts/badge-halos-mobile.png`. This isolated preview does not replace a full signed-in page browser test.

Focused practice unit/component suite: 131 tests passed, plus 9 repository API tests. Local review confirmed all ring consumers share the stylesheet, server selection uses the shared earned-badge definitions, no schema whitelist needs migration, and unrelated Drive edits remain intact. No background process was left running.

Rollback: revert only the achievement definition, halo stylesheet, associated tests and documentation changes; no migration needed.
