# Sửa lỗi đăng nhập Google/Facebook native — 23/10/2026

## Triệu chứng và nguyên nhân xác minh

- Người dùng báo cả Google và Facebook hiện “Dịch vụ đăng nhập tạm thời không khả dụng”.
- Production POST /api/auth/native-verify với token chẩn đoán không hợp lệ trả 503 ở cả hai provider. Đường OAuth web bắt đầu chuyển hướng 302 bình thường; schema auth có các cột identity/session cần thiết.
- Hàm providerFetch dùng redirect:'error'. Test trong workerd tái hiện TypeError: chỉ hỗ trợ follow hoặc manual, lỗi xảy ra khi tạo Request trước khi gọi provider. Unit test chỉ mock fetch trên Node trước đó không bắt được khác biệt runtime này.

## Bản sửa

- Dùng redirect:'manual' và từ chối rõ ràng mọi response 3xx, không tự chuyển tiếp token sang host khác. Giữ timeout 12 giây và toàn bộ kiểm tra chữ ký/issuer/audience/expiry/app ID/subject.
- Trả đúng OAuthError (ví dụ link_required 409) thay vì gom thành 503. Không tự gộp danh tính dựa trên email và không thay đổi liên kết tài khoản hiện có.
- Log chẩn đoán chỉ gồm stage cố định, loại lỗi hữu hạn và requestId; không ghi token, URL provider, secret hoặc raw exception.
- Không thay đổi schema, khóa ký Android, ID ứng dụng, dữ liệu lịch hoặc session secret.

## Xác minh

- Test runtime đỏ: Request workerd từ chối redirect:error; sau sửa 2 test transport đạt, gồm chặn redirect.
- 28 test native auth đạt, gồm kiểm tra token sai, role/status, CSRF thật, không log bí mật và không tự liên kết tài khoản.
- 102 auth, 81 API và 117 server test đạt trong lượt kiểm tra; typecheck 0 lỗi, 116 cảnh báo hiện có.
- Build production bị khóa thư mục dist-sveltekit tạm thời (EPERM) ở lần đầu; retry thành công, không xóa dữ liệu hay dừng tiến trình dự án khác.
- Production version a73693d8-cf2f-40dd-9882-60773413db23 triển khai thành công cho quangtu.vn và Workers fallback.
- Cùng token thử không hợp lệ: Google và Facebook đều trả 401 sau triển khai, thay cho 503 trước đó.
- Chưa khẳng định đăng nhập thành công bằng tài khoản thật: token Google SDK lưu trên máy ảo đã hết hạn, không dùng nó để tạo phiên hoặc chuyển tài khoản. Cần người dùng chọn tài khoản và xác nhận Google/Facebook trên app.
- AAB 1.2.15 (18) đã giao không bị thay đổi; lỗi chính được sửa trên server nên bản AAB đó nhận bản sửa ngay.

## Đồng bộ Android theo yêu cầu tiếp theo

- Sao lưu app tại .cache/auth-fix-device/before.tar và snapshot lịch riêng before.json.
- Build lại web mobile, Capacitor sync và cập nhật debug bằng install -r; không uninstall hoặc clear storage. Kết quả cuối được bổ sung sau xác minh.
- Hoàn tất: 679 tài nguyên Android xác minh SHA-256; assembleDebug BUILD SUCCESSFUL (17 giây); install -r Success. Pixel 7 hiện chạy 1.2.15, versionCode 18.
- Đối chiếu snapshot events trước/sau giống nhau; lịch vẫn synced, pending=false. Backup và evidence giữ trong .cache/auth-fix-device/.
