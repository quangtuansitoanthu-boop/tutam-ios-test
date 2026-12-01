# Frozen publication review inventory

Snapshot: 2026-09-05 13:28 +07. Both HEAD and local origin/main are
`8f2eed51c901216a8de1c24dd8700dfd8eb6778e`. No reviewer fetch/merge occurred.

This is the path inventory supporting [the release review](./code-review-260905-ship.md),
not a separate acceptance verdict. It combines every tracked code/config/test delta
against that local base with untracked source, tests, migrations and deployment
scripts. New files are not silently omitted from the review. Deleted files remain
listed to account for the retired manual form and raw guide.

- 79 tracked `src/` deltas + 64 new `src/` paths (including the jobs test).
- 40 tracked `tests/` deltas + 49 new `tests/` paths/fixtures.
- Five new migrations, three new release-safety scripts, and shared build/deploy
  configuration complete the 247-path executable/verification inventory.
- Supplementary owning README/docs changes, font README/license and four bundled
  font assets were inspected separately; they are outside this code fingerprint.
  Plans, curated screenshots, raw logs and report-only edits are evidence, not
  application source. Private backups are neither published nor inspected here.

Fingerprint: SHA-256 of sorted path, NUL, exact current bytes, NUL, repeated for
all paths below; a deleted path uses literal `<deleted>` bytes.

Current publication fingerprint after the approved 13:42 whitespace-only delta:

`8d04dd275454535ca025d3d08d7cdff28a75ff6712e078ab9dfc6da640635190`

The fully tested 13:28 source fingerprint was
`96119a93ad3d3ada3055abc503b0eafb12d4da424278fcd6612e1621f62e0cd8`.
The only code-byte changes are removal of two spaces from ten otherwise blank
CSS lines in `MeditationScreen.svelte` (179, 182, 184, 186, 188, 190, 192, 194,
196, 198) and the otherwise blank CSS line 334 in the My Quotes route. Restoring
those exact spaces in memory reconstructs the full earlier 247-path fingerprint.
The [review addendum](./code-review-260905-ship.md#publication-whitespace-addendum--2026-09-05-1342-07)
records the fresh check and retained functional-test evidence. The path set is
unchanged; removal of this inventory's extra EOF blank line is report-only.

```text
.github/workflows/deploy-cloudflare-worker.yml
migrations/0017-user-activity-foundations.sql
migrations/0018-audio-library-and-speaker.sql
migrations/0019-facebook-auth-import.sql
migrations/0020-practice-community-achievements.sql
migrations/0021-facebook-import-scan-continuation.sql
package-lock.json
package.json
scripts/deploy/backup-production-d1.js
scripts/deploy/migrate-production.js
scripts/deploy/release-preflight.js
scripts/dev/start-sveltekit-local.mjs
src/hooks.server.ts
src/jobs/index.test.ts
src/jobs/index.ts
src/lib/browser/audio-library-request-lifecycle.ts
src/lib/browser/audio-player-controller.ts
src/lib/browser/audio-sync.ts
src/lib/browser/cloud-sync-coordinator.ts
src/lib/browser/content-catalogs.ts
src/lib/browser/dedication-card.ts
src/lib/browser/media-session.ts
src/lib/browser/modal-dialog.ts
src/lib/browser/offline-pdf-database.ts
src/lib/browser/offline-pdf-library.ts
src/lib/browser/offline-pdf-resolver.ts
src/lib/browser/pdf-offline-downloads.ts
src/lib/browser/practice-audio.ts
src/lib/browser/practice-community.ts
src/lib/browser/practice-evidence-controller.ts
src/lib/browser/practice-meditation.ts
src/lib/browser/practice-motion.ts
src/lib/browser/practice-principal-lifecycle.ts
src/lib/browser/practice-reader-progress.ts
src/lib/browser/practice-recommendations.ts
src/lib/browser/practice-session-outbox.ts
src/lib/browser/practice-storage.ts
src/lib/browser/presence.ts
src/lib/browser/principal-storage.ts
src/lib/browser/private-reading-principal-lifecycle.ts
src/lib/browser/reader-bookmarks.ts
src/lib/browser/reading-activity-client.ts
src/lib/browser/rosary-bead-controller.ts
src/lib/browser/server-state.ts
src/lib/browser/session-content-guard.ts
src/lib/browser/storage-contract.ts
src/lib/components/admin/community/AdminCommunity.svelte
src/lib/components/admin/dashboard/OnlineVisitorsTable.svelte
src/lib/components/admin/editor/ProfessionalRichTextEditor.svelte
src/lib/components/admin/editor/paste-cleaner.ts
src/lib/components/admin/layout/AdminShell.svelte
src/lib/components/admin/members/AdminMemberDialog.svelte
src/lib/components/admin/members/AdminMemberManager.svelte
src/lib/components/admin/members/admin-member-types.ts
src/lib/components/admin/practice/AdminPracticeCampaigns.svelte
src/lib/components/admin/settings/AdminSettingsTable.svelte
src/lib/components/admin/settings/FacebookImportSettings.svelte
src/lib/components/admin/talks/AdminTalkManager.svelte
src/lib/components/audio/AudioAdminEditor.svelte
src/lib/components/audio/AudioAdminPanel.svelte
src/lib/components/audio/AudioCatalog.svelte
src/lib/components/audio/AudioMiniPlayer.svelte
src/lib/components/auth/SessionStatus.svelte
src/lib/components/comments/CommentsPanel.svelte
src/lib/components/guide/GuideBlocks.svelte
src/lib/components/guide/GuideInstallSection.svelte
src/lib/components/guide/GuideSection.svelte
src/lib/components/layout/SiteHeader.svelte
src/lib/components/library/ContinueReadingShelf.svelte
src/lib/components/library/ReaderBoundary.svelte
src/lib/components/library/continue-reading-removal.ts
src/lib/components/practice/catalog/PracticeCatalog.svelte
src/lib/components/practice/catalog/PracticeRecommendations.svelte
src/lib/components/practice/community/PracticeCampaigns.svelte
src/lib/components/practice/community/PracticeCommunityPublic.svelte
src/lib/components/practice/community/PracticeHeatmap.svelte
src/lib/components/practice/community/PracticeLeaderboard.svelte
src/lib/components/practice/community/PracticeProgressDashboard.svelte
src/lib/components/practice/dialog/MeditationChooser.svelte
src/lib/components/practice/dialog/PracticeConfirmDialog.svelte
src/lib/components/practice/meditation/MeditationScreen.svelte
src/lib/components/practice/reader/PracticeFloatingControls.svelte
src/lib/components/practice/reader/PracticeSession.svelte
src/lib/components/practice/rosary/RosaryScreen.svelte
src/lib/components/practice/tracker/PracticeLogModal.svelte
src/lib/components/practice/tracker/PracticeTracker.svelte
src/lib/components/reader/PdfAnnotations.svelte
src/lib/components/reader/PdfCanvasReader.svelte
src/lib/components/reader/ReadingAdoptionPrompt.svelte
src/lib/components/reader/ReadingAnnotations.svelte
src/lib/components/reader/orphan-annotation-reconciliation.ts
src/lib/components/reader/pdf-page-text.ts
src/lib/components/reader/pdf-reading-model.ts
src/lib/components/reader/reader-text-to-speech.ts
src/lib/content/guide-content.ts
src/lib/content/guide-doctrinal-content.ts
src/lib/content/guide-page.html
src/lib/domain/library/homepage-visibility.ts
src/lib/domain/practice/guided-sessions.ts
src/lib/domain/practice/progress-achievements.ts
src/lib/domain/practice/recommendations.ts
src/lib/domain/practice/sessions.ts
src/lib/domain/reading/activity.ts
src/lib/domain/reading/annotation-anchors.ts
src/lib/pwa/service-worker-policy.ts
src/lib/server/auth/facebook-oauth.ts
src/lib/server/auth/google-oauth.ts
src/lib/server/auth/oauth-state.ts
src/lib/server/auth/sessions.ts
src/lib/server/auth/types.ts
src/lib/server/cloudflare-context.ts
src/lib/server/domain/data-contract.ts
src/lib/server/http/api-handler.ts
src/lib/server/http/runtime.ts
src/lib/server/integrations/facebook-graph.ts
src/lib/server/integrations/facebook-token-crypto.ts
src/lib/server/repositories/admin-community-repository.ts
src/lib/server/repositories/facebook-repository.ts
src/lib/server/repositories/practice-community-repository.ts
src/lib/server/repositories/practice-session-repository.ts
src/lib/server/repositories/presence-repository.ts
src/lib/server/repositories/reading-activity-repository.ts
src/lib/server/repositories/sync-repository.ts
src/lib/server/services/admin-community.ts
src/lib/server/services/admin-dashboard.ts
src/lib/server/services/admin-members-input.ts
src/lib/server/services/admin-members.ts
src/lib/server/services/articles.ts
src/lib/server/services/book-import.ts
src/lib/server/services/facebook-integration.ts
src/lib/server/services/practice-community-gate.ts
src/lib/server/services/practice-community.ts
src/lib/server/services/practice-sessions.ts
src/lib/server/services/presence.ts
src/lib/server/services/reading-activity.ts
src/lib/server/services/sync.ts
src/lib/stores/audio-player.svelte.ts
src/lib/stores/session.svelte.ts
src/lib/styles/guide-page.css
src/lib/styles/tokens.css
src/routes/+layout.svelte
src/routes/+page.svelte
src/routes/admin/practice/+page.server.ts
src/routes/admin/practice/+page.svelte
src/routes/admin/settings/+page.server.ts
src/routes/admin/settings/+page.svelte
src/routes/huong-dan/+page.svelte
src/routes/phap-thoai/+page.svelte
src/routes/tien-do-tu-tap/+page.server.ts
src/routes/tien-do-tu-tap/+page.svelte
src/routes/trich-dan-cua-toi/+page.svelte
src/routes/tu-tap/+page.svelte
src/service-worker.ts
src/worker/api/data.js
src/worker/domain/data-contract.js
tests/api/api-contract.test.js
tests/api/practice-community-repository.test.js
tests/api/user-activity-repositories.test.js
tests/auth/auth-lifecycle.test.js
tests/auth/facebook-auth.test.js
tests/component/admin-content-managers.test.ts
tests/component/admin-dashboard.test.ts
tests/component/admin/professional-rich-text-editor-line-height.test.ts
tests/component/audio/audio-admin-editor-parity.test.ts
tests/component/audio/audio-admin-panel-parity.test.ts
tests/component/audio/audio-catalog-parity.test.ts
tests/component/auth/session-status-visual.test.ts
tests/component/facebook-import-settings.test.ts
tests/component/guide-page.test.ts
tests/component/library/library-components.test.ts
tests/component/library/reader-principal-isolation.test.ts
tests/component/performance/navigation-data-performance.test.ts
tests/component/practice/practice-community.test.ts
tests/component/reader/reader-phase5.test.ts
tests/component/reader/reading-adoption-prompt.test.ts
tests/deployment/release-safety.test.ts
tests/deployment/sveltekit-dev-platform-config.test.ts
tests/e2e/admin-content-managers.spec.ts
tests/e2e/audio.spec.ts
tests/e2e/facebook-integration.spec.ts
tests/e2e/fixtures/image-only.pdf
tests/e2e/fixtures/local-runtime-seed.sql
tests/e2e/guide.spec.ts
tests/e2e/library.spec.ts
tests/e2e/new-feature-accessibility.spec.ts
tests/e2e/new-feature-journeys.spec.ts
tests/e2e/new-feature-reading-convergence.spec.ts
tests/e2e/practice-progress-convergence.spec.ts
tests/e2e/reader-admin-books.spec.ts
tests/e2e/runtime-helpers.ts
tests/e2e/tracker-visual.spec.ts
tests/e2e/tu-tap.spec.ts
tests/e2e/visual-baseline.spec.ts
tests/e2e/wrangler.sveltekit.jsonc
tests/migration/schema-and-import.test.js
tests/parity/storage-contract.test.ts
tests/pwa/cache-policy.test.ts
tests/pwa/shared/service-worker-harness.ts
tests/server/domain-compat.test.js
tests/server/facebook-integration.test.js
tests/server/practice-sessions.test.js
tests/server/reading-outbox-convergence.test.js
tests/server/runtime-services.test.js
tests/unit/admin/paste-cleaner.test.ts
tests/unit/audio/audio-library-request-lifecycle.test.ts
tests/unit/audio/audio-player-controller.test.ts
tests/unit/audio/audio-player-store.test.ts
tests/unit/audio/audio-sync.test.ts
tests/unit/audio/media-session.test.ts
tests/unit/content-catalogs.test.ts
tests/unit/guide/guide-content.test.ts
tests/unit/homepage-visibility.test.ts
tests/unit/practice/guided-sessions.test.ts
tests/unit/practice/practice-audio.test.ts
tests/unit/practice/practice-community-client.test.ts
tests/unit/practice/practice-evidence-controller.test.ts
tests/unit/practice/practice-motion.test.ts
tests/unit/practice/practice-principal-lifecycle.test.ts
tests/unit/practice/practice-reader-progress.test.ts
tests/unit/practice/practice-recommendations.test.ts
tests/unit/practice/practice-session-outbox.test.ts
tests/unit/practice/practice-sync-client.test.ts
tests/unit/practice/progress-achievements.test.ts
tests/unit/practice/recommendations.test.ts
tests/unit/practice/sessions.test.ts
tests/unit/presence-principal-lifecycle.test.ts
tests/unit/principal-storage.test.ts
tests/unit/pwa/service-worker-policy.test.ts
tests/unit/reader/book-import.test.ts
tests/unit/reader/pdf-offline-storage.test.ts
tests/unit/reader/pdf-page-text.test.ts
tests/unit/reader/pdf-reading-model.test.ts
tests/unit/reader/reader-bookmarks.test.ts
tests/unit/reader/reader-text-to-speech.test.ts
tests/unit/reading/activity.test.ts
tests/unit/reading/annotation-anchors.test.ts
tests/unit/reading/continue-reading-removal.test.ts
tests/unit/reading/offline-pdf-library.test.ts
tests/unit/reading/orphan-annotation-reconciliation.test.ts
tests/unit/reading/private-reading-principal-lifecycle.test.ts
tests/unit/reading/reading-activity-client.test.ts
tests/unit/server-state.test.ts
tests/unit/session-content-guard.test.ts
tests/worker/runtime-api.test.js
vite.config.ts
wrangler.jobs.jsonc
wrangler.sveltekit.jsonc
```
