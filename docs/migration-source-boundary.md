# Migration Source Boundary

## Phạm Vi

Nguồn migration lịch sử được giữ protected off-repo và không phải runtime/build input.
Không gọi Supabase live và không cố đồng bộ thay đổi phát sinh sau thời điểm snapshot.
Trong checkout hiện tại không nên giả định `supabase/` hay `supabase/storage/` tồn tại.
Các snapshot-coupled rehearsal tests đã được gỡ sau khi cutover hoàn tất; `npm test`
chỉ giữ các test migration tổng quát dùng fixture tạm, D1 schema và importer contracts.
Production hiện đang live, còn staging đã retired sau cutover 2026-08-04; mọi rehearsal tương lai phải provision lại tài nguyên isolated từ đầu.

## Quy Tắc An Toàn

- `supabase/`, `supabase/storage/`, `.migration-work/` và `.wrangler/` bị loại khỏi git.
- Manifest chỉ lưu metadata, counts, byte sizes và digests cần cho verifier.
- Không đưa row values, mật khẩu, token, email, account ID hoặc secret vào report.
- `.DS_Store` và filesystem metadata bị loại, không upload.

## Dated Baseline Evidence

| Nhóm | Giá trị |
|---|---:|
| Target tables | 11 |
| Imported rows | 844 |
| R2 objects | 103 |
| R2 bytes | 226.096.964 |
| Ghi chú | baseline lịch sử, không phải live totals hiện tại |

## Điều Kiện Bind

Worker chỉ phục vụ dữ liệu khi migration run đã qua import, D1/R2 verification và có seal.
Remote staging đã retired; production live, local deploy thủ công vẫn cần guard approval rõ ràng.
