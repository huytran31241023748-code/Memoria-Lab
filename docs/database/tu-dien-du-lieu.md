# Từ điển dữ liệu — Huy tiếp nhận từ Yến

Điều chỉnh 07/12: giữ nguyên nội dung và đóng góp Yến đã bàn ở GĐ1. Huy quản lý bản cấu trúc chung từ GĐ2; chủ module cung cấp trường, ràng buộc và script của mình theo [quy trình SQL](../../backend/database/migrations/README.md). ERD nháp ghi người xây ban đầu không tự chuyển thành ERD đã nghiệm thu. Yến chuẩn bị lớp kết nối mssql và phụ trách dữ liệu file của module upload. Huy cấu hình kết nối thực tế.

**Loại:** Cả hai. **Giai đoạn 1:** Bản bàn giao dữ liệu dùng chung. Các bảng dưới đây ghi tên và quy tắc để các module đối chiếu trước khi viết SQL. ERD và bộ script được xác nhận riêng bằng kết quả chạy trên CSDL thử.

## 1. Tài khoản và phiên đăng nhập

**Phương án đã chọn:** Phiên máy chủ qua cookie. Trình duyệt giữ mã phiên ngẫu nhiên. Backend tra phiên trong SQL Server và dùng khóa tài khoản cùng vai trò từ bảng người dùng để tạo `req.user = { id, role }`. `req.user.id`, `account.id` trong đặc tả và `users.user_id` chỉ cùng một định danh.

| Bảng | Cột | Kiểu SQL dùng để đối chiếu | NULL hoặc mặc định | Khóa và quy tắc |
| --- | --- | --- | --- | --- |
| `users` | `user_id` | `INT` | Bắt buộc | PK. Nguồn của `user_id` và `owner_user_id` ở các module sử dụng. |
| `users` | `email`, `password_hash`, `role`, `status` | Chuỗi theo đặc tả tài khoản | Bắt buộc | Email duy nhất sau chuẩn hóa. Vai trò là `customer` hoặc `admin`. Mật khẩu lưu dạng băm. |
| `auth_sessions` | `session_token_hash` | `BINARY(32)` | Bắt buộc | PK. Bản băm SHA-256 của mã phiên. |
| `auth_sessions` | `user_id` | `INT` | Bắt buộc | FK → `users.user_id`. Một tài khoản có thể có nhiều phiên. |
| `auth_sessions` | `created_at`, `expires_at`, `absolute_expires_at` | `DATETIME2` theo UTC | Bắt buộc | Thời điểm tạo, hạn theo hoạt động và hạn tối đa. Backend kiểm tra cả hai hạn. |
| `auth_sessions` | `revoked_at` | `DATETIME2` theo UTC | `NULL` khi chưa thu hồi | Đăng xuất thu hồi phiên hiện tại. Khóa tài khoản hoặc đổi/đặt lại mật khẩu thu hồi các phiên của tài khoản. |

Sổ địa chỉ dùng `address.account_id` để chỉ chủ tài khoản. Khi chuyển sang checkout, ánh xạ `address.phone` → `recipient_phone` và `address.detail` → `address_detail`. Số điện thoại lưu dạng chuỗi 10 chữ số bắt đầu bằng `0`. `district` để `NULL` nếu địa danh không có cấp quận/huyện. Đơn giữ bản lưu địa chỉ tại thời điểm đặt.

Nguồn đối chiếu: [Tài khoản và phân quyền của Quang](../giai-doan-1/quang-tai-khoan-phan-quyen.md), [giỏ và đơn của Quyên](../giai-doan-1/quyen-gio-hang-don-hang.md), [vận chuyển của Vũ Huy](../giai-doan-1/vu-huy-thanh-toan-van-chuyen.md).

## 2. Sản phẩm, thiết kế, giỏ, đơn và QR

| Bảng hoặc nhóm dữ liệu | Cột dùng chung | Kiểu SQL hoặc dữ liệu logic | Khóa và quy tắc |
| --- | --- | --- | --- |
| `products` | `product_id` | `INT` | PK. Danh mục GĐ1 giữ ID 1–8. Chỉ SP7 có QR. |
| `designs`, `design_versions` | `design_id`, `version_id`, `version_no` | `INT` | `version_id` phải thuộc đúng `design_id`. Số phiên bản duy nhất theo thiết kế. Studio tham chiếu ảnh riêng bằng `file_id`. |
| `designs` | `user_id`, `product_id`, `template_id`, `combo_group_id`, `component_no` | `INT`, `INT`, `VARCHAR(50)`, `INT NULL`, `TINYINT NULL` | PK `design_id INT IDENTITY`; FK `user_id → users.user_id`, `product_id → products.product_id`; combo SP8 dùng FK ghép theo nhóm/chủ/sản phẩm và thành phần 1 hoặc 2. |
| `design_versions` | `design_id`, `version_no`, `canvas_json`, `preview_url`, `png_url` | `INT`, `INT`, `NVARCHAR(MAX)`, `VARCHAR(255)`, `VARCHAR(255)` | PK `version_id INT IDENTITY`; FK `design_id`; UNIQUE `(design_id, version_no)`; `canvas_json` là JSON Konva Stage. SQL dùng tên `version_no`, API trả `version_number`. |
| `design_combos` | `combo_group_id`, `user_id`, `product_id` | `INT`, `INT`, `INT` | PK `combo_group_id INT IDENTITY`; chỉ nhận `product_id=8`, FK owner/product. Thiết kế thành phần liên kết bằng khóa ghép để ngăn trộn chủ sở hữu/nhóm. |
| Dòng giỏ và `order_items` | `quantity`, `options_json`, `options_snapshot`, `personal_note` | `INT` cho số lượng, JSON cho lựa chọn, chuỗi Unicode cho ghi chú | Số lượng 1–10. Lựa chọn/phụ kiện lưu có cấu trúc trong giỏ và sao chép thành `options_snapshot` khi đặt. `personal_note` là ghi chú dòng giỏ. |
| Dòng giỏ và `order_items` | `design_id`, `version_id` | `INT` | Dùng cặp trực tiếp cho sản phẩm một thiết kế. SP8 lấy cặp thiết kế/phiên bản từ hai dòng thành phần. Dòng đơn giữ phiên bản lúc đặt và cập nhật qua luồng gửi bản sửa có ghi lịch sử. |
| Dòng giỏ và `order_items` | `memory_id` | `INT` | Bắt buộc với SP7, `NULL` với sản phẩm khác. Kiểm tra cùng chủ sở hữu, sản phẩm, thiết kế và phiên bản trước khi ghi. |
| `cart_item_components`, `order_item_components` | Khóa dòng cha, `component_no`, `design_id`, `version_id` | `TINYINT` cho `component_no`, `INT` cho các mã | Đúng hai thành phần cho mỗi dòng SP8. Thành phần 1 là photostrip, thành phần 2 là frame. Bản lưu trong đơn giữ riêng hai cặp thiết kế/phiên bản để duyệt và xuất hai PNG. |
| Dòng giỏ và `order_items` của SP8 | `combo_group_id` | `INT` | Liên kết hai thành phần của cùng nhóm thiết kế. |
| Trang kỷ niệm SP7 | `memory_id`, `owner_user_id`, `design_id`, `version_id` | `INT` | Trang có định danh riêng, thuộc tài khoản và liên kết đúng thiết kế SP7. Quyền quản lý lấy từ phiên đăng nhập. |
| Chia sẻ QR | `public_code`, `share_status` | Chuỗi và tập giá trị | Mã công khai duy nhất và giữ nguyên khi sửa hoặc tạm tắt/bật lại. Trạng thái dùng `draft`, `active`, `disabled`. `share_url` là URL dẫn xuất từ mã công khai. |
| Đơn và thanh toán | `order_id`, `payment_method`, `grand_total` | `INT` cho mã đơn, chuỗi mã cho phương thức, `DECIMAL(19,0)` cho tổng VND | `COD`/`VNPAY`. `orders.grand_total` là nguồn duy nhất của `amount_due` trong module thanh toán. Một đơn có thể có nhiều lần thanh toán VNPay. |

Với QR, nháp chưa gắn đơn hết hạn sau 7 ngày từ lần cập nhật cuối. Trang đã kích hoạt có hiệu lực 180 ngày từ lần bật đầu. Đơn hủy hoặc trang hết hạn thì khóa chia sẻ và quyền đọc tài nguyên ngay. Phân biệt ảnh được chia sẻ với ảnh nguồn riêng tư. File in lấy phiên bản đã được duyệt của dòng đơn.

Nguồn đối chiếu: [danh mục Kim Anh](../giai-doan-1/kim-anh-san-pham.md), [Studio của Vanh](../giai-doan-1/vanh-thiet-ke-studio.md), [giỏ và đơn của Quyên](../giai-doan-1/quyen-gio-hang-don-hang.md), [QR của Huy](../giai-doan-1/huy-qr-trien-khai.md), [thanh toán của Vũ Huy](../giai-doan-1/vu-huy-thanh-toan-van-chuyen.md).

## 3. Dữ liệu thử dùng để đối chiếu

| Ca | Tham chiếu | Kết quả cần đối chiếu |
| --- | --- | --- |
| SP7 | `product_id=7`, `design_id=101`, `version_id=501`, `memory_id=71` | Giỏ, dòng đơn và file in dùng đúng trang kỷ niệm của phiên bản đã duyệt. |
| SP8 | `product_id=8`, `combo_group_id=301`, thành phần 1 `(201, 601)`, thành phần 2 `(202, 602)` | Dòng đơn lưu cố định cả hai cặp `(design_id, version_id)`. Mỗi thành phần truy vết được file in riêng. |

Các số trên là dữ liệu thử từ đặc tả Quyên. Kết quả kiểm tra schema, seed và quan hệ được ghi sau khi chạy script trên CSDL thử theo [quy trình SQL](../../backend/database/migrations/README.md).
