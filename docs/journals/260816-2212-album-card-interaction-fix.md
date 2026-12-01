---
title: "Album Card Interaction Fix"
date: "2026-08-16 22:12"
severity: "Medium"
component: "Pháp Thoại album card"
status: "Resolved"
---

# Sửa tương tác album card

## Context

Drive và catalog đều sạch, không phải lỗi dữ liệu. Vấn đề nằm ở UI Svelte: body card album gần như inert, trong khi legacy card cũ vẫn mở toàn thẻ. Người dùng bấm vào vùng nội dung thì không ra detail như mong đợi.

## What Happened

Tôi tách tương tác ra theo đúng vùng. Body card giờ có native button trong suốt, label riêng, chỉ phụ trách mở detail. Thumbnail, `Edit`, và `Phát ngay` vẫn là sibling độc lập, không bị nuốt chung một click target nữa.

Sau đó tôi chặn luôn bug phụ: global player shortcut đang ăn `Space` sau khi playback, nên bấm trên button lại kích hoạt player thay vì action của card. Guard mới loại trừ native và custom interactive controls trước khi xử lý phím cách.

## Reflection

Bug này khó chịu vì nhìn giống data flow hay catalog hỏng, nhưng thật ra là lỗi layering tương tác. Mất thời gian ở chỗ diagnosis ban đầu, rồi mới chốt được rằng backend khỏe, UI mới là chỗ nát. Đây là kiểu lỗi rất dễ tự lừa mình nếu chỉ nhìn triệu chứng.

## Decisions

- Dùng native `button` transparent cho body, không bọc cả card vào một click handler mơ hồ nữa.
- Gắn accessible label riêng để screen reader hiểu hành động mở detail.
- Giữ các action khác tách vùng, tránh đè lên nhau.
- Sửa guard `Space` ở player để bỏ qua `button`, `a`, role button/link, và editable target.
- Chỉ chốt khi desktop/mobile E2E focused chạy qua, audit 6 project xong, `svelte-check` `0/0`, build pass.
- Không deploy, không đụng API/schema/env, không cần evergreen docs update.

## Next

Theo dõi thêm nếu có report tương tác trên mobile Safari hoặc keyboard-only. Nếu không có tín hiệu mới, việc này coi như đóng.

## Unresolved Questions

- Cần thêm copy/visual cue nào cho body opener không.
- Có đường nào khác để make Space handling toàn cục ít brittle hơn không.
