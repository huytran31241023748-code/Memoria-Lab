# Cường — Đầu vào giai đoạn 1

Trạng thái: đã điền đủ mục 1-5 (đã đồng bộ theo Tab 32, QUY ƯỚC CHUNG và file của Vanh).

## 1. Voucher
Loại: GitHub · DL: 02/12 · Bàn giao: Quyên, Yến, Vũ Huy

Bảng mã/loại/giá trị/đơn tối thiểu/trần/thời gian/sản phẩm/lượt/giới hạn khách/cộng dồn. Ghi lúc giữ/trừ/hoàn lượt, áp dụng lên khoản nào và hủy đơn. Chưa duyệt số nào thì đánh dấu, không tự chốt.

**Kết quả cần điền:**

### Bảng trường dữ liệu (`vouchers`)

| Tên trường | Nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra | Ví dụ |
|---|---|---|---|---|---|
| voucher_id | Khóa chính | INT | Có | Tự tăng | `1` |
| code | Mã khách nhập | VARCHAR | Có | Duy nhất, không phân biệt hoa thường | `MEMORIA10` |
| type | Loại giảm | VARCHAR (`percent` / `fixed`) | Có | Chỉ hai giá trị này | `percent` |
| value | Giá trị giảm | `DECIMAL(5,2)` (percent) / `DECIMAL(19,0)` (fixed) | Có | `> 0`; `percent ≤ 100` | `10` |
| min_order | Tiền hàng tối thiểu | `DECIMAL(19,0)` | Không | `≥ 0` | `200000` |
| max_discount | Trần giảm (cho `percent`) | `DECIMAL(19,0)` | Không | `> 0` nếu có | `50000` |
| start_at / end_at | Thời gian hiệu lực | `DATETIME2` (UTC) | Có | `end_at > start_at` | `2026-12-01` – `2026-12-31` |
| scope | Phạm vi áp dụng | VARCHAR (`all` / `product`) | Có | Nếu `product`, map qua `voucher_products` | `all` |
| usage_limit | Tổng lượt dùng | INT | Không | `≥ 1` | `100` |
| per_user_limit | Lượt tối đa mỗi khách | INT | Không | `≥ 1` | `1` |
| status | Trạng thái | VARCHAR (`active` / `paused`) | Có | Không dùng `expired` (hạn xét theo `end_at`) | `active` |

**Bảng liên kết & theo dõi lượt dùng (bổ sung theo Tab 32 & QUY ƯỚC CHUNG):**
- `voucher_products(voucher_id, product_id)`: danh sách sản phẩm (`1-8`) được áp dụng khi `scope = product`.
- `voucher_redemptions(voucher_id, order_id UNIQUE, user_id, state, reserved_at, consumed_at, released_at)`: theo dõi vòng đời giữ/trừ/hoàn lượt cho từng đơn với `state` ∈ `{reserved, consumed, released}`.

### Hai mã demo đã chốt (QUY ƯỚC CHUNG)

| Mã (`code`) | Loại (`type`) | Giá trị (`value`) | Đơn tối thiểu (`min_order`) | Trần giảm (`max_discount`) | Giới hạn | Sản phẩm áp dụng |
|---|---|---|---|---|---|---|
| `MEMORIA10` | `percent` | `10` (`10%`) | `200.000đ` | `50.000đ` | `100` lượt tổng, `1` lượt/tài khoản | Toàn bộ (`all`, gồm SP8) |
| `MEMORIA20K` | `fixed` | `20000` (`20.000đ`) | `250.000đ` | Không | `100` lượt tổng, `1` lượt/tài khoản | Toàn bộ (`all`, gồm SP8) |

### Quy tắc nghiệp vụ

| Nội dung | Quy tắc đã thống nhất |
|---|---|
| Áp dụng lên khoản nào | Chỉ tiền hàng (sau phụ thu, trước phí giao hàng); không giảm phí giao hàng. Điều kiện miễn phí vận chuyển (`free_threshold = 300.000đ`) được xét trên giá trị đơn **sau khi đã trừ voucher** |
| Áp dụng cho combo | Có, combo được tính như SP8 (theo Quyên mục 3 và QUY ƯỚC CHUNG) |
| Cộng dồn | Không, mỗi đơn tối đa một voucher |
| Giữ lượt | Khi tạo đơn (`voucher_redemptions.state = reserved`) |
| Trừ lượt | COD: khi tạo đơn thành công (`consumed`). VNPay: giữ chỗ khi tạo đơn, chuyển `consumed` khi thanh toán thành công |
| Trả lượt | Chuyển `released` khi đơn bị hủy trước sản xuất hoặc hết hạn chờ thanh toán (`24 giờ`). Một lần VNPay thất bại, bị hủy tại cổng hoặc hết hạn URL vẫn giữ chỗ nếu đơn còn được thử lại; lần thử lại dùng cùng lượt đã giữ của đơn |
| Hủy sau khi vào sản xuất | Không được hủy đơn sau khi vào sản xuất (`in_production`), nên không phát sinh hoàn lượt voucher (theo Quyên mục 4.4) |
| Tính lại & lưu snapshot | Backend tính lại giảm giá khi checkout, không tin số từ giao diện; bảng `orders` chụp lại `voucher_id`, `voucher_code`, `voucher_type_snapshot`, `voucher_value_snapshot`, `discount_total` |

**Đã chốt:** hai mã demo `MEMORIA10`, `MEMORIA20K`, cấu trúc 3 bảng voucher và quy tắc xét miễn phí ship sau giảm theo `QUY ƯỚC CHUNG`.

## 2. Chức năng Admin
Loại: GitHub · DL: 02/12 · Bàn giao: Yến, Quang và chủ module

Bảng màn hình/thông tin/nút/điều kiện/quyền/API-người cung cấp. Đủ sản phẩm/tài nguyên/users/đơn/duyệt/payment/ship/voucher/review. Ghi duyệt phiên bản nào, yêu cầu sửa có lý do, duyệt lại và tải đúng file; dùng service của chủ module.

**Kết quả cần điền:**

| Màn hình | Thông tin hiển thị | Nút / thao tác | Điều kiện | Quyền | Chủ API (service) |
|---|---|---|---|---|---|
| Dashboard | Xem mục 3 — Định nghĩa chỉ số Dashboard | Lọc theo thời gian (hôm nay/7 ngày/30 ngày/tùy chọn) | — | Admin | Cường, nhận dữ liệu từ Quyên/Vũ Huy |
| Quản lý sản phẩm | Danh sách 8 sản phẩm: mã, tên, loại, khổ, giá, biến thể, trạng thái ẩn/hiện (`is_active`) | Thêm/sửa/ẩn sản phẩm, sửa giá/biến thể | Không xóa sản phẩm đã có trong đơn, chỉ ẩn (`is_active = 0`) | Admin | Kim Anh |
| Quản lý tài nguyên Studio | Danh sách template (`templates`), sticker/nền/font (`assets`), preview, trạng thái dùng được | Thêm/sửa/gỡ tài nguyên | Sửa mẫu tạo dòng phiên bản mới (`template_version`), không sửa đè dòng cũ; gỡ tài nguyên đang dùng trong `design_version_assets` phải cảnh báo | Admin | Vanh + Cường |
| Quản lý người dùng | Danh sách tài khoản, email, vai trò, trạng thái khóa | Khóa/mở tài khoản | Không tự khóa chính mình | Admin | Quang |
| Quản lý đơn hàng | Danh sách đơn: mã đơn, khách, tổng tiền (`grand_total`), trạng thái đơn/payment/ship, ngày tạo | Xem chi tiết, lọc theo trạng thái/ngày | Cập nhật trạng thái theo đúng luồng mục 5, không nhảy bước | Admin | Quyên |
| Chi tiết đơn | Dòng đơn, sản phẩm, biến thể, bản thiết kế, địa chỉ snapshot, phí ship đã lưu, lịch sử trạng thái | Hủy đơn (có lý do), xác nhận thu COD | Đọc `shipping_fee`, `shipping_zone`, `rate_version` đã lưu trên đơn; hủy khi đã sản xuất cần chính sách riêng | Admin (thu COD cần phân quyền thanh toán/đơn) | Quyên + Vũ Huy |
| Duyệt thiết kế | Ảnh thiết kế, phiên bản (`version_id`), đơn liên quan, trạng thái chờ duyệt | Duyệt / Yêu cầu sửa (nhập lý do) / Duyệt lại | Chỉ duyệt khi đủ điều kiện hoàn thiện | Admin | Vanh |
| Tải file in | Danh sách file in (`print_file_id`) theo đơn đã duyệt | Tải file in qua URL ký có hạn | Chỉ tải đúng bản (`version_id`) đã `approved` | Admin | Vanh |
| Thanh toán & vận chuyển | Trạng thái VNPay/COD (`payment_status`, `collection_status`), mã vận đơn, phí đã lưu | Đánh dấu đã giao, ghi nhận giao thất bại, xác nhận thu COD | Không tự sửa số tiền hay tự tính lại phí vận chuyển thủ công | Admin | Vũ Huy |
| Quản lý voucher | Danh sách mã, loại, giá trị, lượt đã dùng/còn lại, trạng thái | Thêm/sửa/tắt voucher | Không xóa voucher đã dùng, chỉ tắt (`paused`) | Admin | Cường |
| Quản lý đánh giá | Danh sách review (1-5 sao) theo sản phẩm, khách, dòng đơn, nội dung, trạng thái ẩn/hiện | Ẩn/hiện review vi phạm | Chỉ khách đã mua và dòng đơn đã `completed` mới được đánh giá (`UNIQUE(user_id, order_item_id)`) | Admin | Quang + Kim Anh |

**Quy trình duyệt thiết kế:**
1. Khách gửi thiết kế (đơn COD hợp lệ hoặc đơn VNPay đã `paid`) → trạng thái `pending_review`.
2. Admin xem → **Duyệt** (`approved`) hoặc **Yêu cầu sửa** (`needs_revision`, bắt buộc nhập lý do vào `admin_feedback`).
3. Khách sửa, lưu phiên bản mới (`version_no` tăng) và gửi lại → `pending_review`.
4. Admin duyệt lại → chỉ bản mới nhất được `approved` mới cho tải file in.
5. File in (`print_file_id`) luôn gắn đúng phiên bản thiết kế (`version_id`) đã duyệt.

**Đã chốt:** tên trạng thái đơn/thiết kế/payment/ship đã đồng bộ theo mục 5 và `QUY ƯỚC CHUNG`; quyền xác nhận thu COD thuộc Admin được phân quyền thanh toán/đơn.

## 3. Định nghĩa chỉ số Dashboard
Loại: GitHub · DL: 02/12 · Bàn giao: Yến, Quyên, Vũ Huy

Mỗi chỉ số có công thức, nguồn, thời gian, trạng thái tính/loại. Tách giá trị đơn, tiền thu và Sandbox; không cộng toàn bộ trạng thái thành doanh thu.

**Kết quả cần điền:**

| Nhóm | Chỉ số | Công thức | Nguồn | Thời gian | Trạng thái tính / loại |
|---|---|---|---|---|---|
| Đơn hàng | Tổng số đơn | Đếm đơn tạo trong kỳ | `orders` | Ngày/tuần/tháng | Gồm mọi trạng thái, hiển thị riêng số đơn `cancelled` |
| | Đơn theo trạng thái | Đếm nhóm theo `order_status` | `orders` | Hiện tại | Biểu đồ cột |
| | Tỷ lệ hủy | Đơn `cancelled` / tổng đơn | `orders` | Theo kỳ | — |
| Tiền | Giá trị đơn | Tổng `grand_total` | `orders` | Theo kỳ | Đơn chưa `cancelled`; không gọi là doanh thu |
| | Tiền đã thu (VNPay) | Tổng `payment_attempts` `succeeded` (môi trường thật) | `payment_attempts` | Theo kỳ | Tách riêng với giao dịch Sandbox |
| | Tiền COD đã thu | Tổng `cod_collections.collected_amount` | `cod_collections` | Theo kỳ | Chỉ tính khi `collection_status = collected` (và tách riêng COD mô phỏng với doanh thu thực) |
| | COD chờ thu | Tổng `grand_total` đơn COD đã `delivered` nhưng chưa thu | `orders` + `shipments` + `cod_collections` | Hiện tại | `payment_status = unpaid`, `collection_status = not_collected`; hiển thị riêng |
| | Giao dịch Sandbox | Tổng giao dịch VNPay Sandbox `succeeded` | `payment_attempts` | Theo kỳ | Tách riêng, không cộng vào doanh thu thực |
| | Tổng giảm giá | Tổng `discount_total` từ voucher | `orders` | Theo kỳ | Đơn chưa `cancelled` |
| | Giá trị đơn trung bình | Giá trị đơn / số đơn | `orders` | Theo kỳ | Đơn chưa `cancelled` |
| Thiết kế | Chờ duyệt thiết kế | Đếm thiết kế/thành phần `pending_review` | `order_items` / `order_item_components` | Hiện tại | Theo trạng thái `design_status` |
| | Đang yêu cầu sửa | Đếm thiết kế/thành phần `needs_revision` | `order_items` / `order_item_components` | Hiện tại | Chờ khách gửi bản sửa mới |
| | Sẵn sàng sản xuất | Đơn `approved` đủ file in đúng bản duyệt | `orders` + `design_versions` | Hiện tại | Phân biệt "đủ điều kiện" với "đã thu tiền" |
| Giao hàng | Chờ giao / đang giao / giao thất bại | Đếm theo `shipments.status` | `shipments` | Hiện tại | `ready_to_ship` / `shipping` / `delivery_failed` |
| Sản phẩm | Bán chạy | Tổng số lượng theo sản phẩm | `order_items` | Theo kỳ | Đơn chưa `cancelled`; **SP8 đếm là 1 combo** theo QUY ƯỚC CHUNG |
| | Tỷ lệ đơn có QR | Đơn có sản phẩm 7 / tổng đơn | `order_items` | Theo kỳ | Tùy chọn |
| Voucher | Lượt dùng | Số lượt ở trạng thái `consumed` theo mã | `voucher_redemptions` | Theo kỳ | Không tính lượt đã `released` |
| Khách | Khách mới | Tài khoản tạo trong kỳ (`created_at`) | `users` | Theo kỳ | Chỉ `role = customer` |

Bộ lọc thời gian: hôm nay, 7 ngày, 30 ngày, tùy chọn — cố định mốc ngày (`created_at` hay `paid_at` / `collected_at`) theo UTC cho từng chỉ số.

## 4. Danh sách mẫu, sticker, nền và phông chữ
Loại: GitHub · DL: 02-03/12 · Bàn giao: Vanh, Kim Anh

Ngày 02 lập mã/tên/loại/sản phẩm/đường dẫn/nguồn/người chuẩn bị; ngày 03 đối chiếu định dạng/khổ/vùng theo Vanh. Tài nguyên thật có manifest/preview/cấu hình/nguồn giao 05/12 cho Studio 06; không dùng gallery thay mẫu chỉnh sửa.

**Kết quả cần điền:**

### Cấu trúc dữ liệu tài nguyên & phiên bản mẫu (bổ sung theo Tab 32)
- `templates(template_id, template_code, template_version, name, physical_size, config_json, preview_file_id, is_active)` và `template_products(template_id, product_id, component_no)`: khi sửa mẫu phải tạo dòng `template_version` mới, không sửa đè dòng cũ để đơn cũ không đổi.
- `assets(asset_id, code, type, name, file_id, license_source, is_active)` và `design_version_assets(version_id, asset_id)`: lưu liên kết tài nguyên theo từng phiên bản thiết kế để kiểm tra cảnh báo trước khi gỡ tài nguyên.

### Template (mẫu chỉnh sửa được)

| Mã (`template_code`) | Tên | Sản phẩm áp dụng | Khổ vật lý | Đường dẫn dự kiến | Nguồn | Người chuẩn bị |
|---|---|---|---|---|---|---|
| `TPL-PS-01` | Photostrip cơ bản (không QR) | SP1 (Photostrip 1×3), thành phần 1 của SP8 | `5x15` (`591×1772 px`) | `assets/studio/templates/ps-01.json` | Tự thiết kế | Cường |
| `TPL-PS-02` | Photostrip chủ đề 1×4 | SP2 (Photostrip 1×4) | `5x15` (`591×1772 px`) | `assets/studio/templates/ps-02.json` | Tự thiết kế | Cường |
| `TPL-PC-01` | Postcard / Thiệp 2×2 | SP3 (bổ sung theo Tab 32 A12) | `10x15` (`1181×1772 px`) | `assets/studio/templates/pc-01.json` | Tự thiết kế | Cường |
| `TPL-CD-01` | Thiệp kỷ niệm | SP5 (bổ sung theo Tab 32 A12) | `A5` (`1748×2480 px`) | `assets/studio/templates/cd-01.json` | Tự thiết kế | Cường |
| `TPL-QR-01` | Photostrip kèm vùng QR | SP7 (Photostrip QR) | `5x15` (`591×1772 px`) | `assets/studio/templates/qr-01.json` | Tự thiết kế, `qr_zone` bị khóa | Cường + Vanh |
| `TPL-SB-01` | Scrapbook A5 một mặt | SP6 (Scrapbook) | `A5` (`1748×2480 px`) | `assets/studio/templates/sb-01.json` | Tự thiết kế | Cường |
| `TPL-FR-01` | Ảnh trong khung | SP4 và thành phần 2 của SP8 (Combo) | `10x15` (`1181×1772 px`) | `assets/studio/templates/fr-01.json` | Tự thiết kế | Cường |

### Sticker, nền, phông (`assets`)

| Mã (`code`) | Loại (`type`) | Nội dung | Định dạng | Đường dẫn dự kiến | Nguồn |
|---|---|---|---|---|---|
| `stk_*` (ví dụ `stk_heart_01`, `stk_star_01`...) | `sticker` | Trái tim, ngôi sao, hoa, chữ trang trí | PNG trong suốt / SVG | `assets/studio/stickers/` | Cần ghi `license_source` |
| `BG-01..n` | `background` | Màu trơn, họa tiết giấy, gradient | PNG/JPG đúng khổ in (`300 ppi`, lề `3 mm`) | `assets/studio/backgrounds/` | Cần ghi `license_source` |
| `FNT-01..n` | `font` | Phông có dấu tiếng Việt | WOFF2/TTF | `assets/studio/fonts/` | Google Fonts (ghi `license_source`) |

**Cần bổ sung:** file tài nguyên thật (manifest/preview/font/ảnh) trong `assets/studio/`; chuẩn mã template, mã sticker (`stk_*`), khổ vật lý (`5x15`, `10x15`, `A5`) và mã sản phẩm `1-8` đã chốt đồng bộ theo `QUY ƯỚC CHUNG` và file của Vanh.

## 5. Đối chiếu trạng thái trong Admin
Loại: GitHub · DL: 03/12 · Bàn giao: Yến, Quyên, Vanh, Vũ Huy, Huy

Nhận trạng thái đơn từ Quyên, thiết kế từ Vanh, payment/ship từ Vũ Huy, QR từ Huy. Tổng hợp cách hiển thị/nút mà không tạo quy trình khác. Gửi bảng hạn chế chức năng/dữ liệu cho Quang viết 2.4.2.

**Kết quả cần điền:**

### 5.1. Tổng hợp mã trạng thái theo các nhóm nghiệp vụ

| Nhóm trạng thái | Mã trạng thái | Ý nghĩa | Nguồn dữ liệu / Chủ nghiệp vụ |
| :--- | :--- | :--- | :--- |
| **Đơn hàng (`orders.order_status`)** | `awaiting_payment` | Chờ thanh toán (áp dụng cho đơn VNPay chưa xác thực `paid`) | Quyên (`quyen-gio-hang-don-hang.md`) |
| | `pending_review` | Chờ Admin duyệt thiết kế (COD mới tạo hoặc VNPay đã `paid`) | Quyên |
| | `needs_revision` | Có ít nhất 1 thiết kế trong đơn bị yêu cầu chỉnh sửa | Quyên |
| | `approved` | Toàn bộ thiết kế trong đơn đã được duyệt, chờ chuyển sản xuất | Quyên |
| | `in_production` | Đang sản xuất (đã bàn giao file in chuẩn; khách không được hủy) | Quyên |
| | `handed_over` | Đã bàn giao cho đơn vị vận chuyển | Quyên |
| | `completed` | Đơn hoàn tất | Quyên |
| | `cancelled` | Đơn đã hủy | Quyên |
| **Duyệt thiết kế (`design_status`)** | *(Chưa vào luồng duyệt)* | Bản nháp/trong giỏ hoặc thuộc đơn VNPay đang `awaiting_payment` | Cường chốt (Vanh follow) |
| | `pending_review` | Đã vào hàng đợi chờ Admin kiểm duyệt | Cường chốt (Vanh follow) |
| | `needs_revision` | Admin yêu cầu khách sửa (bắt buộc có `admin_feedback`) | Cường chốt (Vanh follow) |
| | `approved` | Thiết kế đạt yêu cầu, được phép xuất/tải file in | Cường chốt (Vanh follow) |
| **Thanh toán đơn (`orders.payment_status`)** | `unpaid` | Chưa thanh toán (áp dụng cho cả đơn VNPay chưa trả và đơn COD mới tạo) | Quyên & Huy (chốt tại Tab 32 A2) |
| | `paid` | Đã thanh toán thành công qua VNPay hoặc COD đã xác nhận thu đủ | Quyên & Huy / Vũ Huy |
| | `needs_review` | Giao dịch cần đối soát (thanh toán về sau khi đơn đã hủy hoặc lệch số tiền) | Quyên & Huy / Vũ Huy |
| | `refund_requested` | Đang yêu cầu / chờ xử lý hoàn tiền | Quyên & Huy / Vũ Huy |
| | `refunded` | Đã hoàn tiền thực tế (có chứng từ/mã đối soát) | Quyên & Huy / Vũ Huy |
| **Thu tiền COD (`cod_collections.collection_status`)** | `not_collected` | Chưa thu tiền COD (khởi tạo khi tạo đơn COD; giao `delivered` vẫn giữ `not_collected`) | Tab 32 A2 & QUY ƯỚC CHUNG |
| | `collected` | Đã xác nhận thu đủ tiền COD kèm căn cứ đối soát (đồng thời cập nhật `orders.payment_status = paid`) | Tab 32 A2 & QUY ƯỚC CHUNG |
| **Lần thanh toán (`payment_attempts.status`)** | `pending` | Đang chờ cổng VNPay phản hồi | Vũ Huy (`vu-huy-thanh-toan-van-chuyen.md`) |
| | `succeeded` | Lần giao dịch VNPay thành công | Vũ Huy |
| | `failed` | Giao dịch VNPay thất bại | Vũ Huy |
| | `cancelled` | Khách hủy giao dịch tại cổng VNPay | Vũ Huy |
| | `expired` | Quá hạn giao dịch VNPay | Vũ Huy |
| | `needs_review` | Giao dịch cần đối soát | Vũ Huy |
| **Vận chuyển (`shipments.status`)** | `not_ready` | Chưa sẵn sàng giao (đang chờ duyệt/sản xuất) | Vũ Huy |
| | `ready_to_ship` | Đã sản xuất xong, sẵn sàng giao hàng | Vũ Huy |
| | `shipping` | Đang vận chuyển | Vũ Huy |
| | `delivered` | Giao thành công (không tự động chuyển `unpaid` / `not_collected` thành đã thu) | Vũ Huy |
| | `delivery_failed` | Giao thất bại (ghi nhận lý do và lần giao) | Vũ Huy |
| | `returning` | Đang hoàn hàng (kích hoạt khi quy trình hoàn hàng được chốt) | Vũ Huy |
| | `returned` | Đã hoàn hàng về cửa hàng | Vũ Huy |
| **Trang kỷ niệm QR (`memories.share_status`)** | `draft` | Bản nháp chưa kích hoạt chia sẻ công khai | Huy (`huy-qr-trien-khai.md`) |
| | `active` | Đang mở chia sẻ công khai qua link/QR | Huy |
| | `disabled` | Đã tắt chia sẻ (lưu `locked_reason`: `owner` / `order_cancelled` / `expired`) | Huy |

### 5.2. Quy tắc hiển thị và nút thao tác trong Admin

| Nhóm / Màn hình | Trạng thái đầu vào | Nút thao tác hiển thị trên Admin | Điều kiện & Quyền thực hiện (kiểm tra ở server) |
| :--- | :--- | :--- | :--- |
| **Danh sách chờ duyệt** | Đơn `awaiting_payment` | **Ẩn khỏi hàng đợi duyệt** (chỉ xem ở danh sách đơn) | Không cho Admin duyệt thiết kế khi đơn VNPay chưa `paid`. |
| **Duyệt thiết kế** | Dòng đơn / thành phần `pending_review` | **Duyệt (`approved`)** / **Yêu cầu sửa (`needs_revision`)** | Vai trò `Admin` (`requireRole('admin')`). Chọn `needs_revision` bắt buộc nhập `admin_feedback` khác rỗng; lưu `reviewed_by`, `reviewed_at`. |
| **Chuyển sản xuất & Tải file in** | Đơn `approved` (mọi thành phần đã `approved`) | **Tải file in PNG** / **Chuyển sang `in_production`** | Chỉ lấy file từ `print_file_id` (qua URL ký có hạn) của đúng `version_id` đã `approved`. Với VNPay bắt buộc `payment_status = paid`; với COD (`payment_status = unpaid`, `collection_status = not_collected`) không cần thu tiền trước. |
| **Vận chuyển** | Đơn `in_production` → `ready_to_ship` → `shipping` | **Cập nhật vận đơn & trạng thái giao** | Vai trò `Admin`. Nhập đơn vị vận chuyển, mã vận đơn, ghi nhận lý do nếu `delivery_failed`. |
| **Xác nhận thu COD** | Đơn COD (`orders.payment_status = unpaid`, `cod_collections.collection_status = not_collected`) | **Xác nhận đã thu COD (`collected` / `paid`)** | **Admin được giao tác vụ thanh toán/đơn** (theo chốt quyền của Quang). Bắt buộc nhập số tiền thực thu và căn cứ/mã đối soát (`evidence_ref`); nếu lệch số tiền ghi `orders.payment_status = needs_review`. Giao `delivered` không tự chuyển thành đã thu. |
| **Hủy đơn & Hoàn tiền** | Trước `in_production` (hoặc theo Q11) | **Hủy đơn** / **Tạo yêu cầu hoàn tiền** / **Xác nhận đã hoàn** | `refund_requested` → `refunded` chỉ thực hiện khi có chứng từ/mã hoàn thực tế (`evidence_ref`). |
| **Trang kỷ niệm QR (SP7)** | `draft` / `active` / `disabled` | **Chỉ xem trạng thái liên kết** (không có nút bật/tắt) | Admin không có thao tác bật/tắt QR thủ công ở bản đầu; quyền bật/tắt thuộc chủ trang hoặc tự khóa (`locked_reason = order_cancelled`) khi hủy đơn. |

### 5.3. Quy tắc bổ sung cho duyệt thiết kế & Combo SP8 (Cường chốt cho Vanh & Quyên)

- **Kích hoạt duyệt:** Dòng đơn chỉ chuyển sang `pending_review` khi đơn COD hợp lệ được tạo hoặc đơn VNPay đã nhận kết quả `paid`.
- **Phản hồi sửa lỗi (`admin_feedback`):** Bắt buộc nhập lý do khi chuyển sang `needs_revision`; xóa trống hoặc không bắt buộc khi `approved`. Studio của Vanh đọc trạng thái `needs_revision` và `admin_feedback` mới nhất để hiển thị cảnh báo lỗi cho khách; khách chỉ được gửi bản sửa mới khi dòng đơn ở trạng thái `needs_revision`.
- **Duyệt và sửa từng phần đối với Combo (SP8):** Admin duyệt độc lập từng thành phần (`design_id_1`, `design_id_2` trong `combo_group_id`). Nếu chỉ 1 thành phần bị đánh `needs_revision`, thành phần còn lại giữ nguyên `approved` và khóa chỉnh sửa; đơn chỉ chuyển sang `approved` khi cả 2 thành phần đều đạt.

### 5.4. Bảng hạn chế chức năng/dữ liệu bàn giao Quang viết mục 2.4.2

| Hạng mục | Hiện trạng bản nền (`e2ed963`) | Ảnh hưởng & Hướng khắc phục ở phiên bản mới |
| :--- | :--- | :--- |
| **Xác thực & phân quyền** | Chưa có tài khoản, đăng nhập hay phân vai Admin/Customer. | Xây dựng auth/role middleware trên SQL Server (phiên `30 phút` không hoạt động, tối đa `24 giờ`); kiểm tra quyền sở hữu và vai trò tại API. |
| **Lưu trữ dữ liệu nghiệp vụ** | Sản phẩm đọc từ mảng JS (`window.products`); giỏ hàng lưu `localStorage`. | Chuyển toàn bộ dữ liệu sản phẩm, giỏ, thiết kế, đơn, thanh toán sang SQL Server qua `mssql`. |
| **Công cụ cá nhân hóa & QR** | Chưa có Photobooth, Custom Studio, quản lý phiên bản và trang kỷ niệm QR. | Xây Photobooth + Studio Konva.js (ảnh nguồn `≤ 10 MB`), quản lý `version_id` bất biến và luồng trang QR cho SP7 (nháp `7 ngày`, đã bật `180 ngày`). |
| **Đặt hàng, thanh toán & Admin** | Chưa có checkout, VNPay/COD, vận chuyển, voucher và khu vực quản trị. | Xây checkout tính tiền ở server, tích hợp VNPay Sandbox/COD, voucher và trang quản trị duyệt mẫu/đơn. |
| **Điểm chính sách còn chờ chốt** | Chưa có quy định chi tiết cho hoàn hàng, thu/đối soát chênh lệch COD và hoàn tiền (Q10-Q11). | Ghi nhận rõ phạm vi chờ quyết định trong tài liệu để kiểm thử và cập nhật ở giai đoạn 2-3. |

## Nội dung báo cáo riêng
Loại: Báo cáo · DL: 03/12

Viết 2.6.7; đầu vào 2.4.2 cho Quang trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit).

**Trạng thái:** Đã viết 2.6.7, bảng hiện trạng/hạn chế cho Quang viết 2.4.2 đã có tại 5.4.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
|---|---|---|---|---|
| Mục 1 — Voucher | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Quyên, Yến, Vũ Huy | 03/12 | Đã chốt `MEMORIA10`, `MEMORIA20K` và quy tắc miễn ship sau giảm |
| Mục 2 — Admin | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Yến, Quang | 03/12 | Đã chốt theo mục 5 và QUY ƯỚC CHUNG |
| Mục 3 — Dashboard | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Yến, Quyên, Vũ Huy | 03/12 | Đã chốt đếm SP8 là 1 combo và tách Sandbox |
| Mục 4 — Tài nguyên Studio | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Vanh, Kim Anh | 03/12 | File tài nguyên thật trong `assets/studio/` (đã đồng bộ chuẩn `stk_*` và khổ in theo Vanh) |
| Mục 5 — Đối chiếu trạng thái | *[link commit](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/cuong-admin-voucher-tai-nguyen.md)* | Yến, Quyên, Vanh, Vũ Huy, Huy | 08/12 | Đã đồng bộ theo Tab 32 và QUY ƯỚC CHUNG |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
