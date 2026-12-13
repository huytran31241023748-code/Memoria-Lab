# GĐ3 — Admin Studio Assets

Kết quả hiện hành bổ sung: người dùng đã cấu hình R2 local và xác nhận đủ các ca upload/retry file, tạo phiên bản template mới và chặn thay file đã có lịch sử đạt. Codex hỗ trợ khởi động lại đúng Assets 3114 và kiểm tra kết nối R2 bằng PNG 68 byte: ghi/đọc khớp/xóa/xác minh đã xóa; ca tự động không ghi SQL. Các thao tác qua UI do người dùng tự thử và xác nhận trong hội thoại; không có ảnh mới hoặc ID/response chi tiết, Codex không điều khiển browser. Lượt ghi nhận chỉ sửa tài liệu, không chạy lại test mã/build. Các ghi chú thiếu R2/chưa nghiệm thu bên dưới thuộc mốc trước lần cấu hình và xác nhận này; không áp dụng Azure hoặc suy ra mọi định dạng/ca phân quyền đều đã thử.

- Công cụ: Codex.
- Yêu cầu: triển khai quản lý tài nguyên Studio theo schema, manifest và ảnh giao diện do người dùng cung cấp.
- AI hỗ trợ: rà dữ liệu, viết UI/API, migration nháp, seed/verify, kết nối catalog Studio, điều tra SQL local sau gián đoạn và sửa metadata upload ảnh/font; sửa năm tên template Unicode trên DB riêng; thống nhất header Orders theo Assets và chuyển chuông thông báo cùng hàng tiêu đề sát phải.
- Đã kiểm chứng: verifier manifest 7 template/29 asset/9 mapping; migration và seed hai lượt trên DB Assets local, verify SQL chỉ đọc và ca metadata ảnh/font rollback; API Guest/Admin thật; Cốc Cốc 1366/768/390 px, tìm kiếm, form, drawer, tắt/bật và sửa rồi khôi phục dữ liệu. 10/10 test Assets, check dự án và build đạt. Suite chung 610 pass/4 skip/2 TODO; hai TODO giỏ hàng còn ném lỗi, không coi toàn suite sạch lỗi.
- Giới hạn: chưa truy cập trực tiếp Figma; Customer chỉ do người dùng tự xác nhận, chưa kiểm tra độc lập API 403; R2 thật và tạo file/template mới chưa thử vì local thiếu cấu hình. Chưa áp dụng Azure. Chi tiết môi trường, script và lỗi nằm trong bàn giao và sổ kiểm thử.

- Kiểm chứng bổ sung ngày 12/12/2026: sửa đúng 5 tên trên SQL Assets local rồi chạy lại 0 dòng; SQL/API và tìm kiếm tiếng Việt đạt; cấu hình/mapping/asset giữ nguyên. 40/40 ca liên quan và 1/1 ca SQL/API thật đạt; suite 614 pass/4 skip/2 TODO DB_NOT_CONFIGURED; check/build/diff check đạt ở mốc sửa tên/header. Sau chuyển vị trí nút chạy lại 12/12 ca header/Orders; sau đổi chữ thành SVG chuông chỉ kiểm tra diff. Không coi suite trước là kết quả chạy trên bản SVG cuối.
- Kiểm tra giao diện cuối: người dùng tự thử theo checklist 390/768/1366 px và xác nhận “test đạt rồi” trong hội thoại. Codex không dùng browser hoặc chụp ảnh trong đợt sửa này. Kết quả tự động và xác nhận người dùng được ghi riêng tại docs/kiem-thu; R2/upload thật và phiên bản template mới vẫn chưa nghiệm thu.

- Sửa bổ sung sau rà soát: Codex hỗ trợ ánh xạ marker sticker legacy sang mã seed khi ghi tham chiếu; chặn đổi file của asset đã có lịch sử trong transaction; gắn cache upload với đúng file đang chọn và chặn lưu nếu lựa chọn đổi khi đang upload. Bốn ca tái hiện đỏ rồi xanh; nhóm liên quan 33/33 và SQL/API local 2/2 đạt; fixture lịch sử rollback và không tạo object R2. Suite cuối 622 pass/4 skip/2 TODO DB_NOT_CONFIGURED; check/build/diff check đạt. Không đổi bố cục đã xác nhận hoặc backfill snapshot. Sau đợt bổ sung này người dùng tiếp tục xác nhận giao diện đạt trong hội thoại; Codex không dùng browser hoặc chụp ảnh mới. Phản hồi không nêu chi tiết từng ca/viewport; không suy ra upload R2 thật hoặc tạo phiên bản template mới đã nghiệm thu. Lượt ghi nhận chỉ sửa tài liệu và không chạy lại các test mã nêu trên. Upload thật vẫn chưa nghiệm thu vì thiếu R2 local.

### Review PR #69 — 13/12/2026

Codex hỗ trợ hòa giải main, kiểm tra giao tiếp nguồn/sticker, chuẩn bị migration/giữ license pending và tương thích phụ thuộc Users/Reviews/Dashboard theo yêu cầu. Node 24.24.0; đã kiểm chứng unit, SQL local và HTTP/R2 tổng hợp theo [bàn giao review](../../ban-giao/gd3-admin-pr69-review.md). Chưa kiểm tra Azure hoặc bổ sung ảnh browser thật; license template và hai PR phụ thuộc còn chờ. Không push, giữ các chức năng chưa hoàn thành.

### Tiếp tục review sau a23c36d

Codex hỗ trợ đồng bộ main #73, sửa trạng thái khả dụng Users/Reviews, kiểm tra UI tải PNG và Studio với mẫu QA đủ điều kiện. Node 24; phân biệt mock/jsdom và HTTP/SQL/R2 thật trong [bàn giao PR69](../../ban-giao/gd3-admin-pr69-review.md). Không xác nhận license thay nhóm, không chạy Azure hoặc push; các phụ thuộc/chức năng chưa hoàn thành được giữ rõ.
