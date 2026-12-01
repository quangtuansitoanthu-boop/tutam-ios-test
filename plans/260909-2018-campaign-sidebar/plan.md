---
title: Campaign management sidebar
status: in-progress
---

# Campaign management sidebar

Outcome: move campaign management from the account modal into the admin sidebar. Admin-only visibility and server authorization stay unchanged. No deployment, database, public campaign page or other navigation redesign in scope.

Scout: Svelte 5/TypeScript; AdminSidebar owns grouped navigation and mobile close behavior, SessionStatus owns account links. AdminShell already has the campaign title/topbar shortcut. Existing component tests render AdminSidebar for roles. No API/schema impact.

Reviewed plan: add the existing campaign route to the admin-only overview group with the existing practice icon; remove only its account link. Retain existing sidebar selection/mobile behavior and the topbar shortcut. Verify admin and collaborator rendering, account-link removal, check and build. This is a scoped relocation using existing patterns.

- [x] Implement relocation and regression checks.
- [x] Verify focused tests, types and build; inspect final diff.

Verification: 26 focused admin/account component tests passed; check and production build exited successfully. Existing editor CSS/build warnings remain. Source inspection confirms admin-only grouping, existing current-page and mobile-close behavior, unchanged server guards. No deployment performed. No subagents used because current runtime requires explicit user delegation authorization.

Deployment authorized 2026-09-09. Release 1.2.9 follows the existing PR/main production workflow with core checks, verified private backup, deployment and post-verification. No new migrations. Release is pending until CI succeeds.
