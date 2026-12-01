# Giao việc cho Antigravity CLI

Codex điều phối, Antigravity nhận đầu việc độc lập qua CLI `agy`; Codex review
kết quả/diff và chạy gate trước khi tích hợp. Không cần Computer Use hoặc mở IDE.
Runner dùng Node 24 và Git có sẵn, không thêm dependency vào ứng dụng.

## Kiểm tra và đăng nhập

```powershell
node scripts/ai/antigravity.mjs doctor
```

Runner tìm `agy.exe` tại `%LOCALAPPDATA%\agy\bin` trên Windows,
`~/.local/bin/agy` trên macOS/Linux rồi PATH. Có thể đặt `ANTIGRAVITY_CLI`
trỏ trực tiếp tới binary chính thức. Không dùng launcher `antigravity-ide.cmd`.
`doctor` chỉ kiểm tra khả năng headless; chưa chứng minh đăng nhập hoặc quyền dùng model.

Nếu cần đăng nhập, chạy CLI tương tác trong terminal của bạn:

```powershell
& "$env:LOCALAPPDATA\agy\bin\agy.exe"
```

CLI có thể dùng phiên Google đang lưu trong keyring. Nếu yêu cầu OAuth, người dùng
tự hoàn tất. Không đưa token/API key vào repo hoặc file giao việc. Không thay
settings hay bỏ qua quyền để chữa lỗi đăng nhập.

## Review hoặc nghiên cứu

Tạo file UTF-8 local trong `tmp/` (đã được gitignore), ví dụ `tmp/agy-review.txt`:

```text
Mục tiêu: review scripts/ai/antigravity.mjs.
Phạm vi: chỉ script này và test tương ứng; không thay đổi file.
Tiêu chí: tìm lỗi transport stdin, nhận kết quả và kiểm tra worktree.
Đầu ra: phát hiện có bằng chứng file/line, mức ảnh hưởng, đề xuất sửa; hoặc không có phát hiện.
Không chạy build/test và không đọc secret.
```

```powershell
node scripts/ai/antigravity.mjs run --task-file tmp/agy-review.txt --dry-run
node scripts/ai/antigravity.mjs run --task-file tmp/agy-review.txt
```

Mặc định là `review`, dùng chế độ CLI `plan` cùng yêu cầu chỉ đọc. Đây là giới hạn
qua chế độ/prompt, **không phải sandbox hệ điều hành**. Chỉ giao nội dung được phép
gửi tới tài khoản Antigravity của bạn. Không đưa dữ liệu cá nhân, thông tin đăng
nhập hoặc nội dung `.env` vào task/context. Không cho agent đi theo symlink ra ngoài owner.

## Giao sửa code

Codex chuẩn bị worktree riêng bằng công cụ quản lý worktree sẵn có, giao một owner
cho một agent, rồi gọi runner từ checkout điều phối:

```powershell
node scripts/ai/antigravity.mjs run --mode edit --workspace 'D:\path\to\dedicated-worktree' --task-file tmp/agy-edit.txt --dry-run
node scripts/ai/antigravity.mjs run --mode edit --workspace 'D:\path\to\dedicated-worktree' --task-file tmp/agy-edit.txt
```

`edit` yêu cầu worktree sạch, đăng ký với cùng Git repository và khác checkout
điều phối. Không dùng thư mục `tutam-mobile` làm workspace của `tutam-main`, hoặc
ngược lại. Runner không tạo worktree, copy WIP, cài dependencies, commit/cherry-pick
hay tự tích hợp. **Worktree từ HEAD không tự chứa các thay đổi chưa commit.**
Codex phải kiểm tra baseline và đưa đúng những thay đổi được phép vào worktree
trước đó; nếu baseline chưa sẵn sàng thì chỉ giao review/nghiên cứu ở checkout hiện tại.

Task sửa code cần ghi: owner/file được ghi, hành vi/contract phải giữ, tiêu chí đạt,
baseline, kiểm tra coordinator sẽ chạy, và tham chiếu UI đã duyệt nếu áp dụng.
Agent phụ không chạy build/core gate/dev server/cap sync; coordinator phân lịch
kiểm tra để tránh tranh chấp output hoặc database. Quy tắc `AGENTS.md` của checkout
điều phối được gửi cùng task; agent vẫn phải đọc quy tắc lồng tại owner.

Runner giữ nguyên quyền CLI hiện có, không dùng `--dangerously-skip-permissions`,
không tự approve lệnh hay sửa user settings. Nếu CLI cần quyền mà headless không
xin được, phải báo blocker; coordinator thực hiện phần được phép hoặc người dùng
duyệt quyền cụ thể. Không retry mù thao tác edit.

## Kết quả và giới hạn

- Mỗi lần chạy lưu `events.ndjson`, `stderr.txt`, `run.json`, và khi thành công
  `result.json` trong `.artifacts/antigravity/<run-id>/` đã được gitignore.
- Task đi qua stdin NDJSON, không nội suy qua shell. Có thể chọn `--model <slug>`
  từ `agy models`; mặc định giữ model tài khoản. `--timeout-ms` mặc định 900000,
  tối đa 3600000. Không resume cuộc hội thoại gần nhất để tránh lẫn task/repo.
- Runner kiểm tra exit code, một `result SUCCESS`, nội dung phản hồi và dấu hiệu
  từ chối quyền/blocker. Exit 0 hoặc lời agent nói “xong” không chứng minh code đúng.
- Timeout dừng tiến trình CLI do runner tạo; tiến trình do agent tự khởi chạy có
  thể còn sống. Kiểm tra PID/command line/cwd trước khi xử lý, không kill theo port.
- Artifacts là dữ liệu local có thể chứa code/kết quả riêng tư; không tự commit
  hoặc chia sẻ raw logs. Ghi tóm tắt kiểm chứng vào nhật ký phiên đúng repo.
- Công cụ phát triển này không thay runtime web/PWA/native, không thêm API ứng dụng
  hoặc SQL D1. UI/native QA N/A; không cần deploy hay cap sync cho tích hợp này.

Kiểm tra runner không gọi model:

```powershell
node --test scripts/ai/antigravity.test.mjs
```

Nguồn chính thức: [cài đặt](https://antigravity.google/docs/getting-started?tab=cli),
[headless/stdin/kết quả/quyền](https://antigravity.google/docs/cli/headless/),
[đăng nhập](https://antigravity.google/docs/install?tab=cli).
