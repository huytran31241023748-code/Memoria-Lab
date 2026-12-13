# Bàn giao UI Quản lý người dùng

**Cập nhật cuối 13/12/2026:** UI nghiệm thu ở http://127.0.0.1:3119/admin.html#dashboard. Đọc [bàn giao bản sạch](gd3-admin-integration-ready.md) để phân biệt source chuẩn bị commit và các PR còn chờ. Các lần thử/URL phía dưới là lịch sử.

Ngày13/12/2026, nhánh feature/admin-assets-gd3 tại D:\Memoria-Lab-admin-assets, HEADa42e977 không đổi. Liên quan FR-ADM-04. Chưa stage/commit/push/PR. Giữ toàn bộ thay đổi Đánh giá/SP7/local và sidebar; Người dùng vẫn thuộc Khách hàng.

## Phạm vi file trên nhánh chính

- admin.html: chỉ nội dung panel users và liên kết CSS/script Users; giữ panel Reviews và các màn khác.
- js/admin/users.js: triển khai manageAdminUsers/mountAdminUsers tương thích nền PR67; bảng desktop, iPad bỏ cột điện thoại/ngày tạo để giữ cột chính, mobile thẻ; các trường vẫn đầy đủ trong hộp xem nhanh.
- css/admin-users.css: CSS Users độc lập, font Việt đã có; skeleton, trạng thái, bảng/thẻ, dialog và reduced-motion.
- backend/tests/admin-users-ui.test.js:14test UI/mock.
- backend/tests/admin-users-local.integration.js: runner opt-in HTTP/Auth/SQL thật, không thuộc *.test.js mặc định.
- Tài liệu: file này, docs/ai-usage/lam-phu-cuong/gd3-admin-users.md, hai CSV kiểm thử chỉ nối dòng Users. docs/kiem-thu/bang-chung/admin-users/ có2JSON và9ảnh Chrome danh sách/chi tiết/xác nhận ở3viewport.

Chỉ có thẻ Tổng tài khoản lấy từ API total. API PR67 không có aggregate vai trò/tài khoản mới, tìm kiếm/lọc/sắp xếp toàn danh sách nên không dựng các ô/control đó; không suy số tổng từ20dòng hiện tại. Không có Thêm/Sửa tài khoản/đổi vai trò/mật khẩu hay ngày đăng nhập cuối không được API cung cấp. Mã ND001… là định dạng hiển thị từ user_id; PATCH dùng ID số thật. Avatar dùng chữ đầu của phần tên cuối có chữ cái; không dùng ảnh cá nhân/tài nguyên demo ngoài phạm vi.

Hộp Xem dùng đúng dữ liệu tài khoản đã tải, không gọi API chi tiết mới. Thao tác khóa/mở trên dòng hoặc trong hộp Xem đều mở xác nhận riêng. Chỉ cập nhật badge sau success và user_id/status trả về khớp yêu cầu; lỗi giữ giao diện cũ và cho thử lại/kiểm tra danh sách. Khi đang lưu khóa các nút liên quan; Hủy/Escape không gửi PATCH, Escape từ xác nhận quay lại hộp chi tiết. Không hiển thị password/hash/token; phần mật khẩu của ảnh mẫu được thay bằng trạng thái tài khoản.

## API và môi trường

PR67 **5a061bb6192d8b57b786d66c3a8592d6387ffd6e** chưa thuộc nhánh chính. Dùng tiếp worktree riêng D:\Temp\Memoria-Lab-pr67-reviews-test đã tích hợp tạm PR67, không đổi backend của PR. Không đưa route/model/service/migration của PR về nhánh chính.

Server http://127.0.0.1:3117, DB thử riêng MemoriaLab_CuongGD3_PR67Reviews_a01bebcd trên SQL2022 Express local PhuCuong\SQLEXPRESS02. Không migration mới cho Users vì schema PR67 đã sẵn trong DB thử. Không ghi R2, không sửa DB production hay DB SP7. Chỉ thêm21tài khoản QA riêng (20customer/1admin) bằng transaction, tài khoản đầu có ID3 (ND003) dùng thử khóa; trước đó DB có2tài khoản QA Reviews, sau thêm total23. Không thay mật khẩu/trạng thái/dữ liệu đánh giá của hai tài khoản Reviews cũ; không đổi R2 hoặc7đánh giá thử đã có. Không bật worker nền.

Thông tin QA target, mật khẩu và manifest ở TEMP, không trong repo/bằng chứng. Target ND003 khôi phục active, các phiên tự động target đều bị thu hồi sau thử. Phiên Admin của chính lượt thử/logout browser đã đăng xuất; phiên Admin đang dùng ở nơi khác không bị thu hồi. QA Admin cũ vẫn active để người dùng duyệt. Các tài khoản QA mới được giữ trên DB thử để đủ2trang cho duyệt UI, không phải người dùng thực.

## Kiểm thử

- Nhánh chính: node --test backend/tests/admin-users-ui.test.js backend/tests/admin-reviews-ui.test.js backend/tests/admin-shell.test.js: **44/44đạt** (14Users,16Reviews,14shell). Không đổi test/mã Reviews/shell.
- Worktree thử: admin-users-list.test.js + admin-users-reviews-ui.test.js + admin-users-ui.test.js + admin-reviews-ui.test.js: **39/39đạt**.
- **7/7nhóm HTTP/Auth/SQL thật đạt**, [JSON](../kiem-thu/bang-chung/admin-users/pr67-local-2026-12-13.json):
  - GET /api/admin/users?page=1&limit=20: Admin200, total23, trang1có20/trang2có3, ID không trùng, không có trường secret.
  - PATCH /api/admin/users/3/status: Admin200 với locked/active; hai lần từ nút xác nhận của module UI thực tế qua jsdom. Hủy xác nhận không gửi request, xem nhanh không gọi thêm GET.
  - Guest401/Customer403 cho GET/PATCH; Origin không tin cậy403, status không hợp lệ400.
  - Customer /api/auth/me trước khóa200; sau khóa401, SQL0phiên active, đăng nhập trong trạng thái locked401.
  - Mở khóa: phiên mới đăng nhập200; cookie cũ vẫn401. Không coi mở khóa là khôi phục phiên đã thu hồi.
- **Chrome headless với profile riêng và phiên Admin thật**, [JSON browser](../kiem-thu/bang-chung/admin-users/browser-2026-12-13.json):1440bảng đủ cột;1024giữ cột chính;390dùng thẻ; một thẻ tổng23; không tràn ngang, cả dialog trong viewport, có trạng thái/không mật khẩu, Escape quay lại chi tiết. Đây là viewport giả lập, chưa thiết bị thật.
- Script browser ban đầu dùng .click() tổng hợp làm hai dialog thuộc cùng nhóm CloseWatcher và chờ Escape không đúng. Đã đổi sang click chuột thật qua CDP, chạy lại cả3viewport đạt; không sửa module khác để né lỗi. Một lần Chrome cũ đang đóng làm target mất, đã chạy lại bằng profile riêng mới. Không tính các lần chưa hoàn tất là đạt.
- npm run check/build và git diff --check đạt. Build369file. Node26.13.1; chưa Node24/toàn suite. Đối chiếu hash bảo toàn Reviews/SP7/local; CSV cũ giữ nguyên bytes, chỉ nối ca Users.

## Tự xác nhận

**http://127.0.0.1:3117/admin.html#users**. Thông tin QA Admin tại **D:\Temp\memoria-pr67-users-review.txt**, ngoài Git (cùng Admin thử Reviews). Có thể dùng ND003 ở trang2 để thử khóa/mở. Hộp Xem chỉ đọc dữ liệu hiện có; điện thoại/ngày tạo được xem đầy đủ trong hộp ở iPad.

Runner worktree: .qa/config.cjs, .qa/users-instance.json, .qa/seed-users.cjs, .qa/run-users-local.cjs, .qa/capture-users.cjs. Không chạy lại seed khi manifest đã có. Test local opt-in yêu cầu ADMIN_USERS_QA_MANIFEST ngoài Git, ADMIN_USERS_REPORT, SQL_SERVER=127.0.0.1, SQL_DATABASE đúng DB thử PR67Reviews, APP_BASE_URLloopback. Guard kiểm tra email prefix và target customer riêng, không được chạy với tài khoản/DB production.

Không có ca API/local còn chờ; phần chờ là người dùng duyệt desktop/iPad/mobile thật và nhập backend PR67 theo quy trình sau đó. Nhánh chính hiện chỉ có UI Users mới, không tự có API Users nếu chưa tích hợp PR67 ở môi trường chạy.

## Bổ sung tìm kiếm toàn danh sách

Yêu cầu tiếp nối đã mở phạm vi sang API Users. Đã đưa đúng nền Users của PR67 (model, service, validator và hai route GET/PATCH) về nhánh chính cùng mở rộng q; không nhập API Reviews hay thay đổi auth khác của PR. Các câu “nhánh chính chỉ có UI”/“chưa tìm kiếm” ở phần bàn giao ban đầu phía trên là trạng thái trước lượt này.

- GET /api/admin/users thêm q tùy chọn tối đa200ký tự, trim; tìm mã NDxxx/họ tên/email/điện thoại bằng @q NVARCHAR(200) và CHARINDEX, không LIKE wildcard hoặc ghép SQL. Dùng cùng predicate cho total và rows trước OFFSET/FETCH. q rỗng giữ dữ liệu/thứ tự trước đây.
- Response thêm total_all (toàn hệ thống), total là tổng khớp q. Thẻ Tổng tài khoản dùng total_all, phân trang dùng total. UI debounce300ms, đổi từ khóa về trang1, xóa tải lại ngay, không khớp hiện Không tìm thấy người dùng phù hợp; bỏ phản hồi cũ khi đang nhập.
- File thêm/sửa cho lượt này: backend/src/models/auth/users-management.model.js; backend/src/services/auth/users-management.service.js; backend/src/validators/auth/users-management.validator.js; backend/src/routes/admin.routes.js; js/admin/users.js; css/admin-users.css; backend/tests/admin-users-ui.test.js; backend/tests/admin-users-list.test.js; backend/tests/admin-users-search.test.js; backend/tests/admin-users-search-local.integration.js; docs/api/admin-users.md; AI usage/CSV và bằng chứng tìm kiếm. Giữ nguyên admin.html, mã Reviews/SP7 và file local của lượt trước.
- 55/55test Users/search/Reviews/shell đạt trên nhánh chính.7/7nhóm tìm kiếm HTTP/Auth/SQL thật và module UI jsdom đạt; [JSON tìm kiếm](../kiem-thu/bang-chung/admin-users/search-local-2026-12-13.json). ND003 vốn nằm ở trang2 được tìm trên trang1: total1/total_all23. Tên, tên không dấu/hoa, email, điện thoại đạt;21kết quả QA phân trang20+1 trong hệ thống23; xóa về20bản ghi đầu đầy đủ; không khớp0/23; %, [_] và chuỗi SQL không mở rộng kết quả. Guest401/Customer403, q sai kiểu/quá dài400. Phiên test đã logout; không đổi dữ liệu/schema/R2.
- Chrome nhập bằng bàn phím thật ở1440/1024/390px tìm ND003, tổng23/kết quả1, xóa trả20dòng, không tràn ngang. [JSON browser tìm kiếm](../kiem-thu/bang-chung/admin-users/search-browser-2026-12-13.json);3ảnh users-search-*.png cùng thư mục. Node26.13.1; chưa thiết bị thật/Node24/production.

URL tự thử vẫn **http://127.0.0.1:3117/admin.html#users**, cùng QA Admin tại D:\Temp\memoria-pr67-users-review.txt. Đã restart riêng server3117 để nạp API tìm kiếm, không restart SQL hay server SP7. Nhánh vẫn HEADa42e977, chưa stage/commit/push/PR.

### Duyệt toolbar Người dùng

Ô Tổng tài khoản và tìm kiếm được đặt cùng hàng, cao56px; tìm kiếm tối đa520px. Mobile xuống hàng khi thiếu chỗ. Bỏ nút Xóa từ khóa riêng; kính lúp ở mép phải hoặc Enter áp dụng ngay và hủy debounce đang chờ. Nhập vẫn tự tìm sau300ms; xóa nội dung rồi Enter/kính lúp trả danh sách đầy đủ.17/17test UI và7/7nhóm search local thật đạt. Chrome1440/1024/390 đo hai ô cao56px, desktop/iPad cùng y, không tràn ngang; bằng chứng toolbar-browser-2026-12-13.json và users-toolbar-*.png trong thư mục bằng chứng Users. URL3117#users giữ nguyên, chưa stage/commit/push.


## Bản UI cuối và chuẩn bị commit — 13/12/2026

URL nghiệm thu hiện tại: http://127.0.0.1:3119/admin.html#dashboard (chọn màn tương ứng từ sidebar). Các URL 3116/3117 và Node26 phía trên là bằng chứng lịch sử của lần thử trước. Bản sạch, Node24, phần chờ PR, các patch điều kiện và bằng chứng UI cuối được mô tả tại [bàn giao tích hợp](gd3-admin-integration-ready.md). Không tự lấy backend thử vào commit UI.
