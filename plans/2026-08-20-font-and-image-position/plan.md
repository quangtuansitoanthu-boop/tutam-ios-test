# Font and article image positioning

Status: completed

## Phases

1. Update shared typography tokens and reader-only font scopes. (completed)
2. Add draggable cover-image positioning to the article authoring modal. (completed)
3. Run Svelte checks and focused tests; review docs and update user-visible typography guidance. (completed)

## Acceptance criteria

- Public/admin UI uses Be Vietnam Pro through the shared font token.
- Article reading content, book reading, and Tu Tập practice reading content use Bookerly.
- Article cover preview can be dragged after either upload or URL input, updates object-position, and saves the encoded position.
- Manual position input and existing cover URL compatibility remain intact.
- Svelte check and relevant unit/component tests pass.

## Scope boundary

Do not change API schemas, media upload contracts, chapter editor behavior, or legacy rollback runtime unless a shared production contract requires it.

## Touchpoints

- src/lib/styles/master-shell.css
- src/lib/styles/tokens.css
- src/styles/main.css
- src/lib/components/reader/*
- src/lib/components/practice/reader/*
- src/lib/components/admin/articles/ArticleAdminModal.svelte
- src/lib/components/admin/articles/article-admin-modal.css
- docs/design-guidelines.md, docs/project-overview-pdr.md, docs/system-architecture.md
