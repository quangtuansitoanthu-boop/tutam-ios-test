# Cập nhật rà soát — CKEditor, âm thanh và sách Nguyên Phong (22/10/2026)

## CKEditor

Đã thay ProfessionalRichTextEditor bằng editor dựa trên contenteditable của trình duyệt, bỏ hai dependency CKEditor và các dependency bắc cầu khỏi package-lock/node_modules. Không còn CKEditor trong package.json/package-lock/bun.lock hoặc mã runtime src. Giữ CSS định dạng nội dung lưu trước đây; bỏ CSS popup chỉ phục vụ engine cũ.

Editor thay thế có định dạng cơ bản, danh sách, tiêu đề, căn lề, liên kết, bảng cố định 3×3, tải ảnh và xem trước. Không phải thay thế toàn bộ tính năng nâng cao CKEditor. Browser API execCommand được dùng cho định dạng/undo; cần kiểm tra thêm trên thiết bị iOS/Android trước phát hành.

Kiểm tra: npm run check đạt 0 lỗi (116 cảnh báo trong 12 file khác); 15 test liên quan đạt, gồm mount component thật trong Chromium, giữ style đã lưu, nhập nội dung, lọc paste và xem trước; npm run build đạt. Chưa build lại APK/AAB/iOS, chưa triển khai. File phát hành có sẵn chưa nhận thay đổi này.

## Âm thanh

Đã kiểm tra metadata 11 file hiện có bằng ffprobe và bốn file MP3 trước chuyển đổi trong Git commit a368662. Metadata hiện tại không có bằng chứng cho phép tái phân phối. Dữ liệu chi tiết và SHA256 nằm trong audio-metadata-audit.json.

| File hiện tại | Dấu vết artist/title trong MP3 cũ | Kết quả |
|---|---|---|
| nhac-thien-01.m4a | Phật Pháp Nhiệm Màu Audio / Nhạc Thiền Tĩnh Tâm, An Tĩnh Giữa Dòng Đời… | Chưa xác minh giấy phép |
| nhac-thien-02.m4a | Lê Tân Vlogs / Nhạc Thiền Phật Giáo Hay, #06 | Có video khớp metadata: https://www.youtube.com/watch?v=1sOyvaMRgw4 ; chưa chứng minh bằng fingerprint hoặc có quyền dùng trong app |
| nhac-thien-03.m4a | Nhạc Thiền Tịnh Tâm / Khúc Nhạc An Nhiên, Thấm Đẫm Triết Lý Nhân Sinh… | Có video khớp tên: https://www.youtube.com/watch?v=ciqJpsyWAB0 ; chưa chứng minh bằng fingerprint hoặc có quyền dùng trong app |
| tieng-mo.m4a | TỊNH TÂM / TIẾNG GÕ MÕ (NHANH) DÙNG ĐỂ TỤNG KINH… | Chưa xác minh giấy phép |
| chu-lang-nghiem.mp3 và 6 ambient MP3 | Không thấy artist/title/giấy phép trong metadata đã trích | Chưa xác minh nguồn |

Tên kênh trong metadata không chứng minh kênh sở hữu bản nhạc hoặc cho phép đóng gói app. Không có kết quả Content ID không phải bằng chứng sạch bản quyền; đợt kiểm tra này không có quyền truy cập cơ sở Content ID hay công cụ fingerprint toàn cầu. Chưa thay hoặc gỡ âm thanh.

## Tiền lệ sách Nguyên Phong

Tìm kiếm web công khai bằng tên Việt, tên tiếng Anh Many Lives Many Times, tên tác giả John Vu/Nguyen Phong, First News và từ khóa kiện/khởi kiện/copyright/lawsuit; có tìm kiếm giới hạn domain công bố bản án Việt Nam. Không phải tra cứu đầy đủ mọi tòa án trên thế giới và không thể chứng minh không tồn tại vụ việc.

1. First News công bố nộp đơn kiện Lazada ngày 04/09/2020, họp báo 09/09/2020. Muôn Kiếp Nhân Sinh có trong danh sách sách bị tố làm giả. Nguồn trực tiếp phía First News: https://firstnews.vn/san-lazada-bi-first-news-chinh-thuc-khoi-kien-vi-tiep-tay-tieu-thu-sach-gia-n2417.html ; đối chiếu https://vietnamnet.vn/first-news-chinh-thuc-kien-lazada-vi-ban-sach-vi-pham-ban-quyen-i263652.html .
2. VietTimes ngày 24/05/2021 đưa tin tòa triệu tập phiên họp kiểm tra chứng cứ/hòa giải dự kiến 21/05/2021, phía Lazada xin hoãn. Đây là tin về tố tụng, không phải bản án thắng kiện: https://viettimes.vn/vu-first-news-kien-lazada-ra-toa-san-thuong-mai-dien-tu-vang-mat-post146017.html . Chưa tìm thấy bản án có hiệu lực xác định kết quả cuối cùng trong phạm vi tìm kiếm.
3. Ngày 07/01/2025 First News thông báo khởi kiện Shopee, nêu Muôn Kiếp Nhân Sinh trong nhóm sách giả đã mua và lập vi bằng. Chỉ xác nhận thông báo từ bên khởi kiện qua báo chí, chưa xác minh số thụ lý hoặc kết quả: https://phunuvietnam.vn/first-news-thong-bao-khoi-kien-shopee-vi-ban-sach-gia-20250107200319771.htm .
4. Waka công bố ngày 04/07/2023 hợp tác First News phát hành độc quyền ebook Muôn Kiếp Nhân Sinh 3: https://waka.vn/ebook-doc-quyen-waka-first-news-chinh-thuc-ra-mat-doc-quyen-phien-ban-sach-dien-tu-muon-kiep-nhan-sinh-3-Ngy . Đây là tuyên bố của bên cung cấp, không phải kết luận về hiệu lực/phạm vi độc quyền tại thời điểm hiện tại.
5. First News có thông báo sách nói Muôn Kiếp Nhân Sinh trên Voiz FM, tặng quyền nghe theo chương trình cụ thể năm 2020: https://firstnews.vn/ky-niem-26-nam-thanh-lap-first-news-tang-thu-vien-sach-noi-podcast-n2433.html . Không phải giấy phép cho ứng dụng khác sao chép.
6. Với Trở Về Từ Xứ Tuyết: chưa tìm thấy vụ kiện công khai nêu riêng tựa sách này; chưa xác minh hợp đồng quyền đối với đúng ấn bản app đang sử dụng. Không suy từ các vụ Muôn Kiếp Nhân Sinh rằng tựa này cũng đã bị kiện.

Kết luận: Muôn Kiếp Nhân Sinh có tiền lệ thực tế đơn vị phát hành chủ động thực thi quyền, nhưng các vụ tìm thấy chủ yếu liên quan sách in giả trên sàn, không phải phán quyết đối với app Phật pháp miễn phí. Chưa tìm thấy vụ ở nước ngoài hoặc vụ một app miễn phí bị kiện riêng vì hai tựa này trong phạm vi tìm kiếm; điều đó không cho phép suy ra quyền sử dụng. Hướng phù hợp cho app là xin xác nhận quyền đọc/nghe, offline và dịch; nếu chưa có thì tạm ngừng phân phối nội dung đầy đủ liên quan. Chưa tự ý gỡ sách.
