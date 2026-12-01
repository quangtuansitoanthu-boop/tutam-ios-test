# Kiểm tra tính năng và UI — 05/09/2026

## Kết luận

**Chưa đạt mức hoàn thiện UI hoặc đủ bằng chứng để gọi toàn bộ tính năng sẵn sàng production.** Các bộ test hiện có đều đạt sau khi chạy lại phần bị gián đoạn, nhưng kiểm tra tương tác bổ sung tái hiện lỗi mà suite chưa bắt được. Đây là kết quả kiểm tra/đánh giá, không phải đợt sửa sản phẩm.

Phạm vi: worktree hiện tại, đối chiếu toàn bộ nhóm chức năng của [kế hoạch nâng cấp](../260904-1259-web-feature-upgrade-facebook-import/plan.md), chạy các suite local và đánh giá giao diện. Không deploy, migration production, commit/push hoặc bật Facebook importer. Các thay đổi sản phẩm có sẵn được giữ nguyên.

## Kết quả tự động

| Bộ kiểm tra | Đạt |
|---|---:|
| Migration | 11 |
| Parity | 14 |
| Unit/component | 507 |
| Auth | 80 |
| API | 59 |
| Server | 89 |
| PWA | 14 |
| Jobs | 14 |
| Deployment | 25 |
| Worker | 45 |
| **Tổng core** | **858** |
| E2E Chromium | **206** |

- E2E: 217 trường hợp được liệt kê, 206 đạt, 11 skip theo điều kiện của ma trận; thời gian 6,9 phút. Không sửa test hoặc thêm skip để đạt.
- `check` và build đạt; còn 26 cảnh báo selector CSS CKEditor không được dùng và cảnh báo bundle lớn. Không xem đây là build không cảnh báo.
- Lượt `test:core` đầu tiên **exit 1**: khi E2E dựng lại chung `dist-sveltekit`, server tests gặp `ENOENT` tại `_app`/`vendor`, sau đó timeout đóng Vite. Đây là xung đột do cách điều phối lượt kiểm tra. Đã chạy lại unit/auth/API và server/PWA/jobs/deployment/worker thành công, không rebuild chồng lên nhau. Không tuyên bố lệnh core ban đầu exit 0.
- Không thu thập phần trăm line/branch coverage, Core Web Vitals hay bộ đo hiệu năng PDF lớn trong lượt này; số test đạt không thay thế các chỉ số đó.

## Kiểm tra trực quan và tương tác thật

- 13 route × 4 chế độ = 52 ảnh: desktop 1440×1000, mobile 390×844, sáng/tối.
- Route: trang chủ, Pháp thoại, Tu tập, Hướng dẫn, Tiến độ, Trích dẫn; admin tổng quan, settings, practice, books, analytics, community, members.
- Cả 52 lượt có HTTP 200, không phát sinh `pageerror`, không tràn ngang toàn trang. Dữ liệu lấy từ D1 local dùng một lần; trạng thái rỗng không chứng minh trạng thái nhiều dữ liệu.
- Thử thêm sửa trích dẫn dài và thiền ở 844×390; kiểm tra vị trí focus và Escape. Trích dẫn tạo riêng cho kiểm tra đã xóa qua API thành công (200).
- [Quan sát route](ui-audit-260905/observations.json), [quan sát tương tác](ui-audit-260905/interaction-observations.json).
- [Ảnh tổng hợp 1](ui-audit-260905/contact-sheet-1.png), [2](ui-audit-260905/contact-sheet-2.png), [3](ui-audit-260905/contact-sheet-3.png), [4](ui-audit-260905/contact-sheet-4.png).

## Lỗi ưu tiên

| Mức | Vấn đề và bằng chứng | Hướng xử lý đề xuất |
|---|---|---|
| Cao | Facebook settings tối: chữ `#ede8df` trên nền trắng, tương phản khoảng 1,22:1. [Ảnh](ui-audit-260905/mobile-dark-admin-settings.png); `FacebookImportSettings.svelte:366` dùng token `--admin-surface` chưa định nghĩa. | Dùng token nền/chữ/viền hiện hữu của admin và kiểm tra cả hai theme. |
| Cao | Hộp sửa trích dẫn dài cao 1570px ở viewport 844px, đẩy thao tác ra ngoài màn hình; không chuyển focus vào hộp, Escape không đóng. [Ảnh](ui-audit-260905/mobile-quote-dialog-long.png); `trich-dan-cua-toi/+page.svelte:249`. | Giới hạn chiều cao, nội dung cuộn, giữ footer truy cập được; bổ sung vòng đời dialog/focus/bàn phím. |
| Cao | Thiền khi xoay ngang: footer bắt đầu ở y632 trong viewport cao390, nên không thấy nút điều khiển; focus vẫn ở nút nền. [Ảnh](ui-audit-260905/landscape-meditation.png); `MeditationScreen.svelte:81,132`. | Bố cục thích ứng chiều cao ngắn, có cuộn dự phòng; chuyển focus và khóa tương tác nền. |
| Vừa | Tiến độ/Trích dẫn kế thừa header trang chủ với “Thêm bài viết”, “Import JSON”; mobile quá cao và thao tác không phù hợp ngữ cảnh. `SiteHeader.svelte:31–33,86,96`. | Khai báo biến thể header cho route cá nhân, giữ nhịp bố cục chung. |
| Vừa | Nút chữ sáng trên nền vàng và chữ cảnh báo/xóa trong Trích dẫn tối thiếu tương phản. Heatmap thiếu cấu trúc hàng của grid, chi tiết chỉ qua title; progress chiến dịch thiếu tên truy cập. | Sửa token tương phản, tên điều khiển và cách truy cập chi tiết bằng bàn phím/chạm. |
| Vừa | “Xóa” bài nhập gọi thao tác trực tiếp, có thể xóa bài nguồn chưa được chỉnh sửa, không xác nhận/undo. Bằng chứng nguồn, **chưa thử xóa bài Facebook thật**. | Thêm xác nhận mô tả đúng ảnh hưởng trước thao tác phá hủy. |

Chi tiết nguồn, vị trí và các giả thuyết chưa kiểm chứng: [UI consistency audit](ui-consistency-260905.md). Hai giả thuyết trích dẫn dài/thiền landscape trong báo cáo đó đã được xác nhận bằng probe ở trên; các giả thuyết tên dài/tìm kiếm dài chưa được xác nhận là lỗi.

## Đánh giá thẩm mỹ và nhất quán

Nền kem, màu vàng/nâu và Be Vietnam Pro tạo nhận diện khá rõ; trang chủ, Pháp thoại, Tu tập và phần lớn admin có cấu trúc nhất quán. Hướng dẫn phân nhóm dễ theo dõi, hỗ trợ liên kết sâu và disclosure bản địa. Đây là nhận xét trực quan, không phải chứng nhận accessibility.

Phần mới chưa đồng đều: khối Facebook lệch padding/cỡ chữ so với khối settings phía trên, nhãn kỹ thuật khó hiểu; trang cá nhân dùng header sai ngữ cảnh; modal và chiều cao màn hình nhỏ chưa được xử lý đầy đủ. Thiền màu tím có thể là chủ ý tạo không gian riêng, không tự coi đó là lỗi để đổi palette.

`docs/design-guidelines.md` còn mô tả Tiptap, dừng audio khi chuyển trang và nhập tu tập thủ công, không khớp CKEditor và các quyết định nâng cấp hiện tại. Cần cập nhật tài liệu sở hữu khi sửa; lượt audit này không sửa ngầm thiết kế hoặc tài liệu sản phẩm.

## Giới hạn kiểm chứng tính năng

Đã đối chiếu từng nhóm phase 02–10 trong [ma trận coverage](feature-coverage-260905.md). Không có đủ bằng chứng cho tuyên bố “100% tính năng chạy thật”:

1. Chưa có luồng E2E đầy đủ chọn văn bản/PDF → highlight/ghi chú → tải lại → Trích dẫn → sửa/xóa/đi nguồn, hoặc đồng bộ tiến độ giữa hai trình duyệt. Probe audit chỉ bổ sung sửa trích dẫn đã tạo qua API.
2. Test PDF hiện có lưu/xóa bản offline nhưng chưa chứng minh mở lại lạnh khi mất mạng; TTS chưa được nghe thật, PDF 50–80MB/quota chưa được đo.
3. Các lớp practice/API có test mạnh nhưng chưa chứng minh mỗi hoạt động từ UI được server chấp nhận rồi cập nhật dashboard/campaign/public opt-in xuyên suốt.
4. Test tên “complete rich-text toolbar” thực tế chỉ kiểm tra editor/toolbar xuất hiện, không thao tác định dạng. Không dùng kết quả đó làm bằng chứng toàn bộ ma trận toolbar/Word paste đã đạt.
5. Chưa xác minh Facebook OAuth/import Graph live của tài khoản được cấp quyền; nội dung giáo lý vẫn cần người biên tập duyệt. Chưa có ma trận Firefox/WebKit/thiết bị thật cho speech, Media Session và DeviceMotion.

Thiếu E2E không tự chứng minh tính năng hỏng; các kiểm tra unit/API hiện có vẫn có giá trị đúng phạm vi. Những điều kiện bên ngoài vẫn giữ nguyên, không bật importer hoặc công bố nội dung chưa duyệt vì test local đạt.

## Bước tiếp theo

Ưu tiên sửa ba lỗi mức cao đã tái hiện, thêm regression thực thi hành vi, rồi xử lý token/header/accessibility. Tiếp theo bổ sung các luồng persistence/offline/practice/editor còn thiếu trong ma trận. Meta live và duyệt nội dung là các cổng riêng.

Skill kiểm thử giúp tách kết quả suite khỏi kiểm chứng thực tế; skill UI cung cấp tiêu chí về tương phản, focus và bố cục. Chỉ tạo script/ảnh/báo cáo audit, không sửa source sản phẩm. E2E đã kết thúc, port8787 không còn listener; không dừng tiến trình Vite dự án khác của người dùng.

### Câu hỏi còn mở

- Ai phụ trách duyệt giáo lý và kết nối Meta live?
- Những trình duyệt/thiết bị vật lý nào là bắt buộc cho nghiệm thu phát hành?

Hai mục này không ngăn hoàn thành báo cáo audit, nhưng ngăn kết luận sẵn sàng production trên mọi môi trường.
