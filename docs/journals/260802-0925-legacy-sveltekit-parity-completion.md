---
title: Hoàn tất parity legacy SvelteKit
date: 2026-08-02 09:25
severity: Low
component: SvelteKit rewrite parity
status: Resolved
---

# Hoàn tất parity legacy SvelteKit

**Date**: 2026-08-02 09:25  
**Severity**: Low  
**Component**: SvelteKit rewrite parity  
**Status**: Resolved

## Context

Mục tiêu của đợt này là đóng toàn bộ reachable parity từ legacy sang rewrite, nhưng vẫn giữ nguyên master layout, kiến trúc Google Drive/R2, và các hardening bảo mật đã được chốt trước đó. Đây không phải đợt cutover, nên không có deploy production.

## What Happened

Reachable parity đã hoàn tất. Các lỗi lifecycle và data race ở boundary session, audio-controller cleanup, stale chapter/comment response guard, local-only cloud push, async admin target, offline SW upgrade và chapter upload đã được sửa cùng bộ regression. Gate cuối chốt ở 509 assertions: rewrite groups + E2E 181 + legacy 19/58.

Browser comparison cũng được làm bằng In-app Browser ở production và local cho homepage, reader thường, PDF, nested login, Pháp Thoại, và Tu Tập. Điểm quan trọng: compare này đủ để xác nhận hành vi thực tế, nhưng vẫn không kéo theo deploy.

## Reflection

Phần khó chịu nhất là parity này không vỡ vì một lỗi lớn, mà vì nhiều lệch nhỏ cộng dồn. Lifecycle cleanup và data race kiểu này rất dễ lọt qua nếu chỉ nhìn unit test. Đến lúc chạy thật trong browser mới thấy chúng là chỗ gây mùi nhất.

## Decisions

Giữ nguyên master layout, Google Drive/R2, và security hardening. Không quay lại Archive.org làm nguồn tác giả. Không deploy trong đợt này. Physical iOS QA được giữ như release step riêng, không tính là thiếu parity implementation.

## Next

Chuyển sang release prep: chạy physical iOS QA, giữ legacy production làm baseline cho đến cutover, và chỉ mở deploy sau khi release gates riêng đã xong.

Status: DONE  
Summary: Reachable parity đã đóng, gate cuối 509 assertions pass, compare browser production/local khớp, không deploy.  
Concerns: Physical iOS QA vẫn còn là bước release bắt buộc trước cutover.
