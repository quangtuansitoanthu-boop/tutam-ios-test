---
title: Rà soát secret local và production
date: 2026-08-28
summary: Chuyển required-secret gate về production và giữ local defaults đúng phạm vi.
---

# Rà soát secret local và production

## What happened
Wrangler cảnh báo thiếu sáu secret khi chạy production-remote vì danh sách required được gắn vào environment dev, trong khi ba khóa nội bộ đã có local defaults và environment production chưa sở hữu hard gate.

## Decision
Giữ SESSION_SECRET, OAUTH_STATE_SECRET và RATE_LIMIT_SALT dưới dạng giá trị chỉ dùng local; bỏ required declaration khỏi production-remote; chuyển đủ sáu required names sang production. Google OAuth pair và Drive Service Account vẫn do người vận hành cung cấp theo tính năng.

## Evidence
Deployment config tests pass 18/18, Svelte check sạch, và build production-remote pass khi cả sáu process variables bị unset mà không còn cảnh báo cũ.

## Next steps
Người vận hành chỉ thêm Google credentials cần dùng vào file local phù hợp; production vẫn phải cấu hình đủ sáu secret thật trên Cloudflare.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
