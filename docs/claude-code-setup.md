# Skills Capacitor cho tutam-mobile

Cập nhật ngày 23/10/2026 theo yêu cầu thay bộ skills tổng quát bằng bộ chuyên
cho app đa nền tảng. Chỉ thay trong tutam-mobile; tutam-main giữ cấu hình riêng.

## Nguồn và phạm vi

| Nguồn | Skills hoạt động |
|---|---|
| [Capawesome](https://github.com/capawesome-team/skills) | capacitor-app-development, capacitor-plugins |
| [Capgo](https://github.com/Cap-go/capgo-skills) | debugging-capacitor, ios-android-logs, capacitor-testing, capacitor-security, capacitor-offline-first |

Đây là skills do các nhà phát triển hệ sinh thái Capacitor cung cấp, không phải
skills do Anthropic hoặc Ionic viết. Đã đối chiếu [kho chính thức Ionic](https://github.com/ionic-team/capacitor-skills);
bộ hiện tại của Ionic chủ yếu phục vụ tạo/migrate plugin và CI nên chưa cần cài.
Không cài skill desktop Electron/Tauri vì app hiện chỉ có Android/iOS/PWA.

Đã ghim commit nguồn; 292 tệp upstream và giấy phép được kiểm tra SHA-256 bằng
`.claude/sources.lock.json`. Giấy phép nằm ở `.claude/vendor-licenses/`.
Các thư mục references được giữ nguyên. Không chạy script upstream khi tải.

Bản 7 skills cũ và lock được giữ ở `output/skills-before-capacitor-20261023/`
để khôi phục; thư mục này không nằm trong vùng tự nạp skills. `AGENTS.md` và
`CLAUDE.md` đã đổi sang bộ mới cho cả Claude Code lẫn Codex.

## Áp dụng

Mở phiên Claude mới tại repository bằng `claude`. Skills có thể gọi trong menu `/`:

```text
/debugging-capacitor Điều tra lỗi theo web layer, bridge, native và backend.
/capacitor-plugins Kiểm tra cấu hình và API plugin theo phiên bản đã cài.
/capacitor-testing Viết test hồi quy và kiểm tra binary Android.
/capacitor-security Kiểm tra ranh giới token, cookie và session.
```

Giữ Capacitor 7, Svelte 5/SvelteKit 2, Node 24 và các npm script có sẵn. Ví dụ
Capacitor 8/9 trong nguồn chỉ áp dụng sau khi đối chiếu phiên bản thực tế.
Không đổi SDK đăng nhập, nâng major hoặc thêm framework UI chỉ vì skill có ví dụ.
Không log token, client secret hoặc thông tin cá nhân. Không chạy scanner hoặc
dịch vụ cloud ngoài phạm vi tác vụ. Codex đọc file SKILL.md trực tiếp theo AGENTS.md;
việc cài file không tự thêm MCP vào phiên Codex đang mở.

## MCP và kiểm tra

Giữ ba MCP đã cấu hình trong `.mcp.json`: Svelte chính thức, Cloudflare Docs
chính thức và Microsoft Playwright `@playwright/mcp@0.0.83`. Playwright chạy
qua cmd/npx trên Windows, dùng headless, profile cô lập và CA hệ thống.

```powershell
node scripts/ai/verify-claude-setup.mjs
node --use-system-ca scripts/ai/verify-claude-setup.mjs --connect
claude mcp list
```

Verifier kiểm tra đúng tập file, hash, nguồn và phiên bản MCP; `--connect` gọi
initialize/tools/list mà không đăng nhập hay thao tác dữ liệu app. Phiên Claude
mới có thể yêu cầu trust workspace và chấp thuận MCP trong `/mcp`.

Không sửa lock để bỏ qua lỗi toàn vẹn. Khi cập nhật, chọn commit mới, xem diff,
kiểm tra tương thích Capacitor 7 và giấy phép, rồi mới cập nhật bộ file và lock.
