# Bàn giao giao diện Quản lý đánh giá

**Cập nhật cuối 13/12/2026:** UI nghiệm thu ở http://127.0.0.1:3119/admin.html#dashboard. Đọc [bàn giao bản sạch](gd3-admin-integration-ready.md) để phân biệt source chuẩn bị commit và các PR còn chờ. Các lần thử/URL phía dưới là lịch sử.

Ngày13/12/2026. Nhánh feature/admin-assets-gd3, HEADa42e977 không đổi. Giữ toàn bộ bản sửa SP7, file local và sidebar hiện tại; Voucher vẫn ở Bán hàng (nhãn hiện tại Khuyến mãi). Không stage/commit/push/PR.

## Phạm vi trên nhánh chính

- admin.html: chỉ nội dung panel reviews và link CSS/script của module; không đổi sidebar/panel khác.
- js/admin/reviews.js: tái sử dụng export manageAdminReviews/mountAdminReviews và hợp đồng PR67. Desktop danh sách trái/chi tiết phải, rộng<=1200px dùng danh sách toàn chiều rộng và chọn để mở chi tiết/quay lại. Có lọc sản phẩm/trạng thái, đặt lại, phân trang6dòng; sao, người đánh giá, sản phẩm, trích đoạn và badge; ngày/nội dung đầy đủ/ảnh; phản hồi tối đa1.000ký tự và nútẨn/Hiện độc lập. Trạng thái tải/rỗng/lỗi/lưu; chống phản hồi cũ ghi đè; giữ bản nháp khi chuyển lựa chọn/lưu lỗi; không hiển thị HTML từ khách hoặc lỗi SQL thô.
- css/admin-reviews.css: CSS chỉ phạm vi Reviews, font Việt có sẵn trong repo, màu theo shell. Mobile nhỏ dùng bộ lọc toàn chiều rộng để nhãn không bị cắt.
- backend/tests/admin-reviews-ui.test.js:16ca UI/mock. backend/tests/admin-reviews-local.integration.js: runner opt-in dùng HTTP/auth/SQL/R2 thật, không chạy mặc định trong *.test.js.
- Tài liệu/bằng chứng: file này; docs/ai-usage/lam-phu-cuong/gd3-admin-reviews.md; hai CSV kiểm thử chỉ nối dòng Reviews; docs/kiem-thu/bang-chung/admin-reviews/ chứa2JSON và5ảnh Chrome.

Dropdown sản phẩm lập chỉ mục ID/tên từ danh sách Admin Reviews, đọc trang50bản ghi và giữ lại tên sản phẩm, gồm cả sản phẩm đã ngừng bán có đánh giá. Không cần API/schema sản phẩm phụ, không hardcode tên/mã sản phẩm. Khi API lập chỉ mục lỗi, hiển thị lỗi có Thử lại; không báo đã tải thành công giả. Các trang đánh giá/lọc vẫn lấy từ server.

## PR67 và môi trường thử

Fetch refs/pull/67/head được **5a061bb6192d8b57b786d66c3a8592d6387ffd6e**. PR chưa thuộc nhánh chính. Worktree D:\Temp\Memoria-Lab-pr67-reviews-test detached từa42e977, tích hợp PR tạm chưa commit. Hai xung đột admin.html/admin.routes.js chỉ hòa giải file trong worktree: giữ shell chính, thêm Reviews; giữ route Assets/Print và route Users/ảnh/reply từ PR. Không stage để kết thúc merge; index trial vẫn là index của phép thử merge. Không đưa backend/migration/Users/Account của PR về nhánh chính.

DB mới **MemoriaLab_CuongGD3_PR67Reviews_a01bebcd**, SQL Server2022 Express instancePhuCuong\SQLEXPRESS02. Tạo bằng backup COPY_ONLY/restore sang tên/file mới từ DB tổng hợp PR49; không đổi dữ liệu/schema/password/cấu hình của DB SP7 hoặc production. DB clone giữ schema nền đang có; bổ sung đúng **review-images.sql**, **review-admin-reply.sql**.0FK/CHECK disabled/untrusted. Login SQL mới chỉ datareader/datawriter trên DB Reviews. Cấu hình/manifest/mật khẩu ở TEMP ngoài Git.

7đánh giá QA thuộc các dòng đơn thử có thật trong clone; đặt các đơn thử đó completed/paid chỉ trong DB Reviews. Paid là fixture, không thu tiền.2ảnh PNG tổng hợp sao chép từ object QA được phép sang prefix qa/admin-reviews/<run>/riêng, tạo metadata source và review_images mới; không thay/xóa object SP7 gốc. Không ảnh/người dùng/đơn thật, không DB/R2 production. Không bật worker email/print.

Lần seed đầu bị UNIQUE storage_key chặn và SQL đã rollback; không bỏ ràng buộc. Chạy lại với hai bản sao R2 riêng thành công. Lần login đầu fixture password quá dài bị400; sau chỉnh fixture, câu lệnh STDIN bị encoding tên tiếng Việt làm Customer chưa cập nhật nên login401; đã sửa guard theo đúng ID/email và xác nhận affected rows, không sửa/bỏ auth/validation. Kết quả cuối không tính các lần chưa đạt này là thành công.

## Kết quả đã chạy

- Trên nhánh chính: node --test backend/tests/admin-reviews-ui.test.js backend/tests/admin-shell.test.js: **30/30đạt** (16Reviews+14shell). Kiểm tra breadcrumb/sidebar desktop/mobile không đổi.
- Worktree thử: admin-review-reply.test.js + admin-users-reviews-ui.test.js + admin-reviews-ui.test.js: **21/21đạt**, gồm test nền PR67 không đổi.
- **7/7nhóm local thật đạt** tại [JSON API](../kiem-thu/bang-chung/admin-reviews/pr67-local-2026-12-13.json):
  - GET /api/admin/reviews: Admin200, lọc product_id/status và phân trang7bản ghi/2trang.
  - PATCH /api/admin/reviews/:reviewId/status: Admin200, ẩn/hiện lưu thật, không ghi phản hồi nháp.
  - PUT /api/admin/reviews/:reviewId/reply: Admin200, tạo/sửa/trim/đọc lại đúng; rỗng/>1000ký tự400.
  - GET /api/admin/reviews/images/:fileId: Admin200 cả đánh giá ẩn,2PNG9813/13887byte đúng hash; IDkhông tồn tại404; no-store.
  - Cả4API Guest401/Customer403; hai mutation từ Origin không tin cậy403.
  - Module UI thật qua jsdom gọi PUT/PATCH tách riêng và phản hồi lưu vào SQL. Khôi phục reply/status sau thử, logout/khóa QA.
- **Chrome headless thật** với profile riêng, đăng nhập Admin qua HTTP:1440px hai cột544.5px;1024px/390px danh sách toàn chiều rộng, chọn/quay lại đúng; ảnh R2 tải thật; không tràn ngang; menu Đánh giá aria-current=page. [JSON browser](../kiem-thu/bang-chung/admin-reviews/browser-2026-12-13.json). Đây là mô phỏng viewport, chưa phải iPad/điện thoại thật.
- npm run check:572JS/1051links đạt. npm run build:368file đạt. Node26.13.1; chưa chạy Node24/theo engines hoặc toàn suite.
- git diff --check đạt. Index nhánh chính rỗng; bảo toàn hash SP7/local, các CSV chỉ nối bằng chứng Reviews.

## Tự xác nhận

**http://127.0.0.1:3117/admin.html#reviews** — server thử đang chạy. Đăng nhập với thông tin QA Admin riêng tại **D:\Temp\memoria-pr67-admin-review.txt** (không đưa file này vào Git). QA Admin mở lại chỉ trên DB Reviews để người dùng duyệt, Customer vẫn khóa; các phiên tự động đã logout. Thử bộ lọc, trang2, chọn/quay lại trên màn hẹp, ảnh, lưu/sửa phản hồi và ẩn/hiện riêng.

Runner thực tế trong worktree: .qa/config.cjs, .qa/seed-reviews.cjs, .qa/server.cjs, .qa/run-reviews-local.cjs, .qa/capture-reviews.cjs. Không chạy lại seed nếu manifest đã có. Test local opt-in yêu cầu ADMIN_REVIEW_QA_MANIFEST ngoài Git, ADMIN_REVIEW_REPORT, SQL_SERVER=127.0.0.1, SQL_DATABASE đúng prefixPR67Reviews, APP_BASE_URLloopback và ADMIN_REVIEW_TEST_BUCKET_CONFIRMED=true. Mở lại đúng hai QA riêng nếu chạy lại runner vì runner khóa QA ở cuối. Không dùng .env.auth-local của nhánh chính để chạy migration/test ghi.

Nhánh chính chưa có backend PR67 nên không dùng URL3114/3116 để kết luận ảnh/reply sẵn sàng. API/environment trên3117 đã thử đủ4endpoint; không có ca local nào còn chờ. Phần chờ: người dùng duyệt desktop/iPad/điện thoại và tích hợp PR67/migration theo quy trình dự án sau đó.

Liên quan FR-PRD-09 (review/rating), NFR-SEC-01 và phạm vi quản trị đã giao/PR67; không tự đặt mã yêu cầu FR-ADM mới cho thao tác phản hồi.


## Bản UI cuối và chuẩn bị commit — 13/12/2026

URL nghiệm thu hiện tại: http://127.0.0.1:3119/admin.html#dashboard (chọn màn tương ứng từ sidebar). Các URL 3116/3117 và Node26 phía trên là bằng chứng lịch sử của lần thử trước. Bản sạch, Node24, phần chờ PR, các patch điều kiện và bằng chứng UI cuối được mô tả tại [bàn giao tích hợp](gd3-admin-integration-ready.md). Không tự lấy backend thử vào commit UI.

## Tương thích khi #67 chưa merge

Lượt sau a23c36d: thiếu admin_reply thì khóa phản hồi, 404/405/501 giữ bản nháp và không chặn Ẩn/Hiện. Ảnh chưa tải được hiện thông báo riêng. Danh sách/Ẩn/Hiện đã thử qua API/SQL thật trên bản main chưa có #67; form phản hồi thành công vẫn còn chờ API mở rộng. Xem [cập nhật PR69](gd3-admin-pr69-review.md).
