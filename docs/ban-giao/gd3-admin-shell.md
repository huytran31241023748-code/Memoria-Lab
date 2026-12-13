# Bàn giao khung Admin GĐ3

Người phụ trách khung là Lâm Phú Cường. Bản này dựa trên `main` tại `5796999`.

## Điểm ghép màn

Mở `admin.html#<mục>`. Mỗi màn thay nội dung trong container của mình, giữ section,
heading và thuộc tính `hidden` do khung quản lý.

| Mục | Container | Module | Người nhận |
| --- | --- | --- | --- |
| `dashboard` | `#admin-dashboard-content` | `js/admin/dashboard.js` | Cường |
| `products` | `#admin-products-content` | `js/admin/products.js` | Kim Anh |
| `users` | `#admin-users-content` | `js/admin/users.js` | Quang |
| `reviews` | `#admin-reviews-content` | `js/admin/reviews.js` | Quang |
| `contacts` | `#admin-contacts-content` | `js/admin/contacts.js` | Trần Lâm Huy |
| `orders` | `#admin-orders-content` | `js/admin/orders.js` | Quyên |
| `payments` | `#admin-payments-content` | `js/admin/payments.js` | Vũ Huy |
| `shipping` | `#admin-shipping-content` | `js/admin/shipping.js` | Vũ Huy |
| `vouchers` | `#admin-vouchers-content` | `js/admin/vouchers.js` | Cường |
| `assets` | `#admin-assets-content` | `js/admin/assets.js` | Cường |
| `print` | `#admin-print-content` | `js/admin/print.js` | Cường, nhận Vanh/Yến/Quyên/Huy |

Menu file sản xuất dùng `#print`. Liên kết `#approval` cũ được chuyển thành `#print`
bằng `replaceState`. Panel duyệt cũ được bỏ khỏi HTML hiện hành. API và module
lịch sử chưa được sửa trong bản khung này. Cường xử lý điểm nối tải file ở bước
file sản xuất, phối hợp chủ đơn và thiết kế.

## Khởi tạo và điều hướng

`shell.js` tự khởi tạo khi trang nạp và tránh gắn listener lần hai. Màn Voucher
tự gắn vào container hiện có. Module chuyên môn tự kiểm tra đã mount trước khi
gắn event hoặc gọi API. Với module tự mount, thêm một script `type="module"` trong
`admin.html`; với module chỉ export hàm, dùng một điểm gọi hàm khởi tạo tương ứng.

Khung phát `admin:pagechange` từ panel đang chọn, sự kiện nổi lên document.
`event.detail.page` là mục đang mở. Khung phát sự kiện cả khi khởi tạo. Module
đăng ký sau sự kiện đầu tiên cần đọc panel hiện tại bằng thuộc tính `hidden`.

Ví dụ điểm ghép cho một module có hàm `mountScreen` riêng của chủ màn:

```js
const panel = document.querySelector('[data-admin-panel="orders"]');
const container = document.querySelector("#admin-orders-content");

function openScreen() {
  if (!panel.hidden && container.dataset.mounted !== "true") {
    mountScreen(container);
  }
}

document.addEventListener("admin:pagechange", openScreen);
openScreen();
```

Chủ màn cài `mountScreen` và cơ chế retry/refresh theo nghiệp vụ của mình. Menu
chỉ đổi panel; không tự cập nhật payment, order hoặc trạng thái file.

## Trạng thái giao diện

- `.admin-state` với `data-admin-state="pending"`, `loading`, `empty` hoặc `error`
  trình bày trạng thái toàn vùng. Dùng `role="status"` cho tải/rỗng và `role="alert"`
  cho lỗi. Nội dung và nút thử lại do module tạo theo phản hồi thật.
- `.admin-message` dùng cho thông báo thao tác; để rỗng thì tự ẩn. Voucher sử dụng
  lớp chung này cùng lớp hiện có.
- `.admin-table-scroll` bao quanh bảng rộng để cuộn trong vùng nội dung.
- Khi gọi API, module đặt `aria-busy="true"` trên vùng đang xử lý và `disabled`
  trên nút gửi. Kết thúc trong `finally` để khôi phục trạng thái.
- Thuộc tính `hidden` luôn thắng CSS hiển thị trong Admin. Nút phụ đang hoạt động
  chuyển sang nền accent, chữ trắng khi hover/focus. Nút disabled có trạng thái riêng.
- Header trắng cao 64px chạy toàn chiều ngang. Lockup thương hiệu dùng
  `images/favicon-style-2.png` bên trái và `images/logo-memoria-header.png` bên
  phải trong vùng rộng 220px; `ADMIN PANEL` nằm dưới wordmark. Sidebar trắng
  rộng 220px bắt đầu dưới header và luôn hiển thị trên desktop. Nền nội dung
  hồng/kem nhẹ. Thương hiệu là `role="img"` tĩnh có accessible name, không phải
  liên kết và không nằm trong thứ tự Tab. Header tài khoản dùng
  `js/account/header.js` gọi `auth/me`; `js/account/avatar.js` tải avatar qua
  `auth/avatar`, lỗi/không có ảnh dùng fallback. Cả tên và avatar nằm trong cùng
  link `account.html`, không dropdown. Tên “Quản trị” không còn ở header.
- Dashboard trình bày tiêu đề `DASHBOARD` và thông báo hoàn thiện gọn trên nền
  gradient, không có khung trắng bao quanh. Các form, bảng và hộp thoại của màn
  khác vẫn giữ nền/bề mặt để nội dung dễ đọc.
- Trên mobile, header chỉ hiện logo M bên trái; wordmark và `ADMIN PANEL` ẩn.
  Bên phải là nút ba gạch rồi cụm tài khoản, căn giữa trên cùng một hàng. Logo
  và tài khoản luôn nằm ngoài sidebar; mở menu không tạo thêm hàng thương hiệu.
  Menu mở trong luồng ngay dưới header. Chọn mục đóng menu và focus heading;
  Escape đóng menu, trả focus về nút. Khi chuyển sang desktop sidebar luôn hiện,
  nút mobile ẩn; Escape không đóng sidebar.
- Mục `Yêu cầu liên hệ` nằm trong nhóm `Chăm sóc khách hàng`, dùng link
  `#contacts`, `data-admin-link="contacts"`, panel `data-admin-panel="contacts"`
  và container `#admin-contacts-content`. Module hoạt động
  `js/admin/contacts.js` và các thuộc tính `data-contact-*` giữ theo contract
  từ main. Hash cũ `#contact-requests` được chuẩn hóa sang `#contacts`; chỉ có
  một mục menu và một panel liên hệ.

Quyền thực thi do API xác nhận trên server. Placeholder thể hiện chức năng đang
hoàn thiện; không dùng nó làm bằng chứng nghiệp vụ đã hoạt động.

## Kiểm tra và phạm vi bàn giao

```sh
node --test backend/tests/admin-shell.test.js backend/tests/frontend.test.js backend/tests/auth-header.test.js backend/tests/auth-avatar.test.js backend/tests/contact.test.js
npm.cmd run check
npm.cmd run build
npm.cmd test
git diff --check
git diff --cached --check
```

Các ca DOM kiểm tra chuyển panel, skip link, hash cũ, menu mobile/desktop,
focus/Escape, đổi breakpoint, thứ tự nhóm/liên hệ, vị trí thương hiệu,
tài khoản/avatar và khởi tạo lặp. Trên `http://127.0.0.1:3001/admin.html`,
HTML/CSS GET khớp worktree này sau chuẩn hóa xuống dòng. Đã kiểm tra 390×844,
768×900 và 1366×900: không tràn ngang; mobile logo M, nút và avatar cùng hàng,
wordmark ẩn; đóng/mở menu đều giữ logo và tài khoản. Chọn mục đóng menu và focus
heading, Escape trả focus về nút; chuyển sang desktop khôi phục sidebar 220px
ngay dưới header 64px. Đã chụp desktop 1366×900, mobile 390×844 đóng menu và
mobile 390×844 mở menu. `#approval` vẫn chuyển đến `#print`.

Không có phiên Admin hợp lệ: API xác thực trả 401, nên UI dùng tên/avatar fallback
`Tài khoản` và chưa xác minh dữ liệu avatar hoặc nghiệp vụ Voucher với phiên thật.
Kiểm thử mô phỏng xác nhận tên lấy từ profile, role Admin và avatar HTTPS hiển thị;
không phải kiểm chứng tài khoản thật. Backend local trong repo phục vụ file nguồn;
build tạo `public/admin.html`. Cổng 3000 được ghi nhận trước đây đang phục vụ
checkout từ `D:\Memoria-Lab`; không dùng cổng đó làm bằng chứng cho workspace sửa.

Đối chiếu giao diện với Figma Admin đang chờ Yến hoàn thành Figma; chưa xác nhận
visual parity. Dashboard giữ placeholder hiện tại; tài nguyên Studio và file sản
xuất vẫn thuộc bước tiếp theo. Các màn nghiệp vụ còn placeholder/đang hoàn thiện;
khung không triển khai nghiệp vụ Dashboard, tài nguyên, xuất file hay Voucher.

## Kiểm chứng lượt cập nhật giao diện 12/12

- Node thực tế `v26.13.1`; repo yêu cầu `24.x`, do đó kết quả chạy ngoài dải
  engines đã khai báo.
- Bộ test liên quan: 45 đạt, 0 lỗi/bỏ qua/todo. `npm.cmd test`: 398 ca, 392 đạt,
  0 lỗi, 4 bỏ qua (SQL local/integration và quyền tạo symlink trên Windows),
  2 todo (cart service chưa triển khai), exit 0. `npm.cmd run check` đạt:
  462 tệp JavaScript, 1010 liên kết; build đạt: 278 tệp công khai.
  `git diff --check` và `git diff --cached --check` đạt; 13 file khung Admin
  đang staged.
- Hai ảnh logo đã có sẵn; không cần thêm hoặc chép file ảnh. Không nhận/cherry-pick
  toàn bộ main vào worktree.
- Browser tại `http://127.0.0.1:3001/admin.html?layout=header-20261212#dashboard` xác nhận
  HTML/CSS mới của worktree Admin. Cổng 3001 (PID 12868;
  `node --env-file-if-exists=.env src/server.js`) phục vụ; 401 từ API phiên
  khiến header dùng fallback. Cổng 3000 trước đó vẫn là
  checkout `D:\Memoria-Lab`, không dùng để xác nhận bản sửa.
- Các thay đổi khung Admin được stage cùng nhau; bộ verify tài nguyên Studio
  bước 2 còn tách riêng unstaged/untracked. Không commit/push trong lượt này.

## Kiểm chứng lượt thương hiệu tĩnh 12/12

- Thương hiệu đổi từ anchor thành phần tử `div[role="img"]` có nhãn
  `Logo Memoria Lab - ADMIN PANEL`; không có `href`, `tabindex` hoặc cursor
  liên kết. Click không đổi URL; Tab bỏ qua thương hiệu. Account vẫn là một link
  chứa tên/avatar đến `account.html`.
- Test liên quan sau sửa: 45 đạt, 0 lỗi/skip/todo. `npm.cmd run check` đạt
  (462 tệp JavaScript, 1010 liên kết), build đạt (278 tệp); `git diff --check`
  và `git diff --cached --check` đạt. Full suite không chạy lại trong lượt này:
  kết quả gần nhất trước khi thương hiệu tĩnh là 398 ca, 392 đạt, 0 lỗi,
  4 bỏ qua, 2 todo, exit 0.
- Browser `http://127.0.0.1:3001/admin.html?brand=static-20261212#dashboard`:
  desktop 1366×900 và mobile 390×844; chụp desktop, mobile menu đóng/mở.
  Thương hiệu có cursor `auto`, không link; trên mobile logo, menu và avatar
  cùng hàng, không tràn ngang.
- Fetch cập nhật `origin/main` tới `066a3d302f90e978bf18cdd27d5f3954302fe7d1`;
  branch không ahead và 194 commit behind. Main cũng sửa `admin.html`/`css/admin.css`,
  thêm hộp thư `#contacts` và `js/admin/contacts.js`; phải hòa giải với contract
  `#contact-requests` khi tích hợp. Không merge trong lượt này.

## Tích hợp màn liên hệ từ origin/main 12/12

- Hòa giải giữ nguyên header/sidebar, logo tĩnh, menu responsive và các điểm ghép
  từ khung Admin; giữ markup, `data-contact-*`, CSS, `js/admin/contacts.js` và
  contract API của màn liên hệ từ main. Chỉ còn một mục `Yêu cầu liên hệ` trong
  nhóm `Chăm sóc khách hàng` và một panel `contacts`.
- Contract hiện hành là `#contacts`, `data-admin-link="contacts"`,
  `data-admin-panel="contacts"` và `#admin-contacts-content`. Shell chuẩn hóa
  hash cũ `#contact-requests` sang `#contacts`; module liên hệ vẫn nhận hash mới
  để tải/dừng yêu cầu theo panel.
- Kiểm thử liên quan sau tích hợp: 51 ca đạt, 0 lỗi/skip/todo. Full suite:
  484 ca, 478 đạt, 0 lỗi, 4 bỏ qua, 2 todo, exit 0. Bốn skip là kiểm tra cần
  SQL local/integration chưa cấu hình và quyền tạo symlink Windows; hai todo
  cart service chưa triển khai. `npm.cmd run check` đạt (490 tệp JS, 1010 liên
  kết); build đạt (291 tệp công khai).
- Browser tại `http://127.0.0.1:3001/admin.html?merge=834854c#dashboard` xác nhận
  390×844, 768×900 và 1366×900 không tràn ngang; logo/account giữ vị trí, menu
  hiện chỉ ở mobile, sidebar luôn hiện từ 768px. Mobile mở menu rồi chọn liên hệ
  đóng menu và mở đúng panel. Truy cập trực tiếp `#contact-requests` chuyển sang
  `#contacts`, chỉ một panel hiển thị.
- Không có phiên Admin hợp lệ: API trả 401, màn liên hệ hiển thị yêu cầu đăng
  nhập. Test backend kiểm tra validation/quyền truy cập bằng mock phiên; không
  kiểm chứng truy vấn hoặc dữ liệu SQL thật. Runtime Node v26.13.1 nằm ngoài
  `engines.node: 24.x`.


## UI cuối và bản chuẩn bị commit — 13/12/2026

URL nghiệm thu cuối: http://127.0.0.1:3119/admin.html#dashboard, dùng sidebar đến màn tương ứng. Giữ Voucher thuộc Bán hàng, nhãn Voucher/#vouchers, không breadcrumb; tiêu đề đồng bộ font/màu/cỡ/vị trí theo Voucher. Tài nguyên có thống kê gọn/cách mô tả; các nút Voucher và tiêu đề dialog dùng màu đậm đã duyệt. Bản sạch, cách tách PR phụ thuộc và bằng chứng cuối: [bàn giao tích hợp](gd3-admin-integration-ready.md). Chưa stage/commit/push.

## Cập nhật sidebar theo ảnh tham chiếu

Nhóm Bán hàng: Đơn hàng → Thanh toán → Vận chuyển → Khuyến mãi → Voucher. Nhóm Danh mục: Danh mục sản phẩm → Sản phẩm. Tiêu đề hai trang categories/promotions đồng bộ tên mới; URL #categories và #promotions giữ nguyên. Icon SVG đứng trước nhãn, tương ứng ảnh tham chiếu; không thêm thư viện icon. Hai trang chưa có nghiệp vụ vẫn giữ thông báo đang hoàn thiện.

Đã chạy 40/40 test shell/frontend trên Node 24 và git diff --check. Chưa commit/push.

### Chuyển động trong Admin

Shell dùng `css/admin-motion.css` và `js/admin/motion.js`. Dashboard chỉ chạy hiệu ứng mở đầu sau khi nhận số liệu. Tìm kiếm và phân trang giữ danh sách ở vị trí hiện tại. Bộ test frontend dùng DOM giả lập cho số tiền lớn, giảm chuyển động và đổi trang giữa lúc đếm.

Kiểm tra bằng tay tại `http://localhost:3140/admin.html#dashboard`.

- Desktop 1366/1024 px — chọn KPI, xem tooltip bằng chuột và bàn phím, kiểm tra hai hàng 2:1 và 1:1 cùng chiều cao hai card mỗi hàng.
- iPad 768 px — mở chi tiết tài nguyên và voucher, kiểm tra nút đóng, ESC, vị trí focus và bảng khi cuộn.
- Điện thoại 390 px — mở menu, chạm nền để đóng, chọn trang rồi kiểm tra ảnh xem trước và ba nhóm trạng thái file. Bật giảm chuyển động và kiểm tra lại.

Trình duyệt quyết định hỗ trợ hiệu ứng đóng với `allow-discrete`. Danh sách chọn native dùng giao diện hệ điều hành. Voucher hiện có trạng thái hết lượt, chưa có trạng thái sắp hết lượt hoặc ngưỡng cảnh báo.
