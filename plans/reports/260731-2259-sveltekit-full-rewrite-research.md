---
type: research
date: 2026-07-31
status: complete
---

# Research Report: Full rewrite QuangTu.vn sang SvelteKit

## Summary

Kết luận kỹ thuật là **nên rewrite toàn bộ sang SvelteKit**, nhưng chỉ khi giữ nguyên Cloudflare Workers làm runtime chính. Lý do không phải "SvelteKit tự nhanh hơn", mà là dự án hiện có quá nhiều page-level state, inline handlers và browser-heavy flows; SvelteKit cho cấu trúc route/component/server rõ hơn, nên giảm chi phí bảo trì và giảm rủi ro khi thêm tính năng mới.

Không nên đổi sang Cloudflare Pages hay Vercel. Worker hiện tại đã có API/auth/D1/R2/Drive boundary rõ, và SvelteKit adapter Cloudflare phù hợp nhất với kiến trúc này. Phần rủi ro nằm ở service worker, audio/offline state, và cutover một lần. Vì vậy plan phải chia phase nội bộ nhưng deploy production chỉ khi staging đã đạt parity.

## Sources consulted

- `README.md`
- `docs/system-architecture.md`
- `docs/api-contract.md`
- `docs/deployment-guide.md`
- `docs/codebase-summary.md`
- `docs/project-roadmap.md`
- SvelteKit Cloudflare adapter: <https://svelte.dev/docs/kit/adapter-cloudflare>
- SvelteKit service workers: <https://svelte.dev/docs/kit/service-workers>
- SvelteKit single-page apps: <https://svelte.dev/docs/kit/single-page-apps>
- Cloudflare Workers framework guides: <https://developers.cloudflare.com/workers/framework-guides/>
- Cloudflare Workers web apps guide: <https://developers.cloudflare.com/workers/framework-guides/web-apps/>
- Cloudflare D1 + SvelteKit example: <https://developers.cloudflare.com/d1/examples/d1-and-sveltekit/>
- Cloudflare Workers bindings: <https://developers.cloudflare.com/workers/runtime-apis/bindings/>

## Key findings

### 1. Architecture fit

SvelteKit fits the current project because the app already has a clear same-origin API boundary and a Cloudflare runtime. The main cost is not adapter setup; it is rewriting the current large vanilla browser app into components, route modules and server endpoints.

### 2. Rendering strategy

Use hybrid rendering:

- prerender for static guides and stable public content,
- SSR for session-aware, SEO-relevant pages,
- client-only components for PDF/audio/IndexedDB/Wake Lock/Media Session flows.

Full SPA is a bad default here; it sacrifices SvelteKit’s SSR/prerender value without reducing the hardest browser-state risk.

### 3. Runtime strategy

Keep Cloudflare Workers as the runtime. Use one SvelteKit Worker for web/API and a separate small Worker for scheduled jobs if scheduling is required. That is simpler than forcing cron logic into the same generated entrypoint.

### 4. Risk ranking

Highest risk:

1. service worker cutover and stale cache,
2. Pháp thoại audio/offline resume,
3. Tu tập local state migration,
4. auth/cookie/CSRF parity,
5. browser/device parity.

### 5. Recommendation

Ranked choice:

1. Full rewrite to SvelteKit on Cloudflare Workers with one production cutover. Best long-term fit.
2. Incremental route migration. Lower risk, but conflicts with the approved product decision.
3. Keep vanilla and modularize. Lowest risk, but not aligned with the chosen direction.

## Trade-offs

| Option | Performance | Complexity | Maintenance | Risk |
|---|---:|---:|---:|---:|
| Full SvelteKit rewrite | Good | High upfront | Best long term | High cutover risk |
| Incremental migration | Good | Very high ongoing | Medium | Medium |
| Keep vanilla | Stable short term | Low now | Poor long term | Low technical risk, high product debt |

## Adoption risk

SvelteKit and Cloudflare adapter are mature enough for this use case. The adoption risk is mainly project-specific: one large rewrite with browser-heavy features, not framework immaturity.

## Limitations

- I did not benchmark the repo against a real SvelteKit prototype.
- I did not verify current package versions against a live lockfile update.
- I did not design the exact migration of IndexedDB/localStorage keys; that should be phase-level work.

## Next step

Start Phase 1 plan execution only after confirming package baseline and target repo layout.
