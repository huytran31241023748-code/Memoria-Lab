# Quyên — Đầu vào giai đoạn 1

**Trạng thái: đã điền đặc tả mục 1–6 (07/12). Phí giao 30.000đ là số tạm, chờ Vũ Huy/Huy chốt biểu phí. Combo lưu cố định 2 cặp design_id/version_id ở cart_item_components và order_item_components, khớp mục 3.2 tệp Vanh và mục 5.3 tệp Cường.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Dòng giỏ hàng

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vanh, Huy**

Lập bảng mã dòng, sản phẩm/lựa chọn, số lượng, phụ kiện, mã thiết kế, phiên bản, preview, ghi chú và liên kết QR nếu có. Viết ví dụ cùng sản phẩm nhưng khác thiết kế thành hai dòng; combo giữ cả hai thiết kế. Không dùng productId đơn độc làm khóa dòng.

**Kết quả cần điền:**

Căn cứ: REQUIREMENTS.md (FR-CART-01/03, Guest phải đăng nhập mới thêm giỏ); dữ liệu thiết kế của Vanh; bảng sản phẩm của Kim Anh.

| Tên trường | Nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| cart_item_id | Mã dòng giỏ | INT | Có | Tự tăng, duy nhất | 1001 |
| user_id | Chủ giỏ | INT | Có | Là tài khoản đang đăng nhập | 25 |
| product_id | Sản phẩm | INT | Có | 1–8, có trong bảng products | 5 |
| options_json | Lựa chọn và phụ kiện khách chọn | JSON | Không | Chỉ nhận giá trị có trong bảng sản phẩm (VD phong bì SP5, hộp quà SP8) | {"envelope":"kraft"} |
| quantity | Số lượng | INT | Có | Số nguyên 1–10 | 2 |
| design_id | Thiết kế (sản phẩm thường) | INT | Có, trừ combo | Thuộc đúng user và đúng product_id | 101 |
| version_id | Phiên bản thiết kế đang dùng | INT | Có, trừ combo | Thuộc design_id; đã có preview và print_file_url | 501 |
| combo_group_id | Nhóm 2 thiết kế của combo (mục 3.2 tệp Vanh) | INT | Chỉ SP8 | Thuộc đúng user; 2 cặp thiết kế/phiên bản lưu ở cart_item_components | 301 |
| preview_url | Ảnh xem trước | — | — | Không lưu riêng, đọc theo version_id từ design_versions | /uploads/previews/d101_v1.png |
| memory_id | Trang kỷ niệm QR | INT | Bắt buộc với SP7, để trống với SP khác | Trang phải khớp chủ sở hữu, sản phẩm và cặp thiết kế/phiên bản theo [đặc tả QR của Huy](huy-qr-trien-khai.md) | 71 |
| personal_note | Ghi chú của khách | NVARCHAR(500) | Không | Tối đa 500 ký tự | "In đậm tên" |
| created_at / updated_at | Thời điểm tạo/sửa | DATETIME | Có | Hệ thống ghi | 07/12/2026 10:30 |

Quy tắc:
- Khóa nhận diện dòng = user_id + product_id + options_json + (design_id, version_id), hoặc với combo là 2 cặp (design_id, version_id) trong cart_item_components. Không dùng productId đơn độc.
- Trùng toàn bộ khóa thì cộng số lượng (không vượt 10); khác thiết kế thì tách dòng.
- Giá không lưu trong giỏ: hiển thị theo giá hiện hành, máy chủ tính lại khi đặt hàng.
- Combo là 1 dòng giữ cả 2 thiết kế; số lượng tính theo bộ. Mỗi dòng combo có đúng 2 bản ghi trong cart_item_components (1 photostrip, 1 frame). Khách mở combo từ giỏ và sửa trong Studio thì thành phần được sửa nhận version_id mới; dòng giỏ chỉ đổi sang version mới khi khách bấm cập nhật giỏ.

**Bảng cart_item_components (thành phần combo trong giỏ, chỉ SP8)**

| Tên trường | Nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| cart_item_id | Dòng giỏ combo | INT | Có | Có trong cart_items, product_id = 8 | 1003 |
| component_no | Thứ tự thành phần | TINYINT | Có | 1 = photostrip 5 × 15 cm (design_id_1), 2 = frame 10 × 15 cm (design_id_2); khớp file combo_item1/combo_item2 của Vanh | 1 |
| design_id | Thiết kế của thành phần | INT | Có | Thuộc đúng user và đúng combo_group_id | 201 |
| version_id | Phiên bản đang dùng | INT | Có | Thuộc design_id; đã có preview và print_file_url | 601 |

Khóa chính (cart_item_id, component_no). Thiếu 1 trong 2 thành phần thì không cho thêm vào giỏ.
- Guest giữ bản nháp trong phiên Studio theo Q07. Khi bấm “Thêm vào giỏ”, yêu cầu đăng nhập. Backend lấy danh tính từ phiên đã xác thực, kiểm tra lại chủ sở hữu và dữ liệu thiết kế rồi mới tạo dòng giỏ. Nếu phiên hết hạn hoặc đổi tài khoản, yêu cầu xác nhận lại dữ liệu nháp. Đối chiếu mục 4 của [đặc tả tài khoản trên main](quang-tai-khoan-phan-quyen.md). Giỏ localStorage của bản nền được thay bằng SQL.

Ví dụ cùng sản phẩm khác thiết kế:

| cart_item_id | product_id | design_id | version_id | quantity |
| --- | --- | --- | --- | --- |
| 1001 | 1 | 101 | 501 | 1 |
| 1002 | 1 | 102 | 505 | 1 |

Hai dòng không được gộp dù cùng sản phẩm 1.

## 2. Đơn và chi tiết đơn

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vũ Huy, Cường, Quang**

Tách bảng đơn/chi tiết. Xác định bản lưu tại lúc đặt của sản phẩm, lựa chọn, giá, phụ thu, giảm giá, phí, địa chỉ, thiết kế và phiên bản. Khách sửa giỏ hoặc cửa hàng đổi giá sau đó không tự đổi đơn cũ. Ghi quan hệ với lần thanh toán/giao hàng.

**Kết quả cần điền:**

Khi đặt hàng, dữ liệu giỏ được chép sang đơn và giữ cố định. Khách sửa giỏ/thiết kế hoặc cửa hàng đổi giá sau đó không làm đổi đơn cũ.

**Bảng orders (đầu đơn)**

| Tên trường | Nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| order_id | Mã nội bộ | INT | Có | Tự tăng | 5001 |
| order_code | Mã đơn cho khách | VARCHAR(20) | Có | Duy nhất, máy chủ tạo | ML20261207-0001 |
| user_id | Người đặt | INT | Có | Tài khoản đang đăng nhập | 25 |
| order_status | Trạng thái đơn | VARCHAR(30) | Có | Chỉ giá trị ở mục 4 | pending_review |
| payment_method | Phương thức | VARCHAR(10) | Có | Dùng chung mã `COD` hoặc `VNPAY` với module thanh toán | COD |
| recipient_name, recipient_phone | Người nhận | NVARCHAR | Có | SĐT 10 số | Nguyễn An, 0901234567 |
| province, ward, address_detail | Tỉnh/thành, phường/xã và địa chỉ chi tiết trong bản lưu của đơn | NVARCHAR | Có | Khớp danh mục địa chỉ và có số nhà/đường hoặc địa chỉ chi tiết tương đương | TP.HCM, Bến Nghé, 12 Lê Lợi |
| district | Quận/huyện trong bản lưu của đơn | NVARCHAR | Không | Lưu khi nguồn địa chỉ có cấp này, dùng NULL khi không có | Q1 |
| subtotal | Tiền hàng (đã gồm phụ thu) | DECIMAL | Có | ≥ 0 | 238000 |
| voucher_code, discount_total | Voucher và tiền giảm | VARCHAR, DECIMAL | Không | Theo quy tắc của Cường | MEMORIA10, 23800 |
| shipping_fee | Phí giao | DECIMAL | Có | ≥ 0; lấy theo biểu phí của Vũ Huy, lưu cố định khi tạo đơn | 30000 (số tạm) |
| grand_total | Tổng phải trả do backend chốt khi tạo đơn | DECIMAL(19,0), VND | Có | Theo công thức mục 3, ≥ 0. Là nguồn số tiền của thanh toán và thu COD. `amount_due` trong đặc tả Vũ Huy đọc trực tiếp từ trường này. | 244200 |
| customer_note | Ghi chú đơn | NVARCHAR(500) | Không | ≤ 500 ký tự | |
| cancel_reason | Lý do hủy | NVARCHAR(300) | Khi hủy | Bắt buộc khi hủy | |
| created_at, updated_at | Thời điểm | DATETIME | Có | Hệ thống ghi | |

**Ánh xạ từ sổ địa chỉ.** Giỏ, checkout, đơn và vận chuyển dùng `recipient_phone` và `address_detail`. Với tên trong [đặc tả tài khoản trên main](quang-tai-khoan-phan-quyen.md), ánh xạ `address.phone` → `recipient_phone` và `address.detail` → `address_detail` ở ranh giới checkout. `recipient_name`, `province`, `ward` và `district` giữ cùng tên. Lưu số điện thoại dạng chuỗi 10 chữ số bắt đầu bằng `0`.

**Bảng order_items (dòng đơn)**

| Tên trường | Nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra | Ví dụ |
| --- | --- | --- | --- | --- | --- |
| order_item_id | Mã dòng đơn | INT | Có | Tự tăng | 8001 |
| order_id | Thuộc đơn | INT | Có | Có trong orders | 5001 |
| product_id | Sản phẩm | INT | Có | 1–8 | 7 |
| product_name_snapshot, spec_snapshot | Tên, khổ, chất liệu lúc đặt | NVARCHAR | Có | Chép từ products | Dải ảnh + QR, 5×15 cm giấy ảnh bóng |
| options_snapshot | Lựa chọn lúc đặt | JSON | Không | Chép từ dòng giỏ | {"envelope":"kraft"} |
| unit_price | Đơn giá lúc đặt | DECIMAL | Có | Lấy từ products, không lấy từ trình duyệt | 119000 |
| surcharge_per_unit | Phụ thu mỗi món | DECIMAL | Có | Theo bảng phụ thu mục 3 | 0 |
| quantity | Số lượng | INT | Có | 1–10 | 2 |
| line_total | Thành tiền dòng | DECIMAL | Có | (unit_price + surcharge_per_unit) × quantity | 238000 |
| design_id, version_id | Thiết kế bị khóa theo đơn | INT | Có, trừ combo | Phiên bản đủ điều kiện đặt | 101, 501 |
| combo_group_id | Nhóm thiết kế combo | INT | Chỉ SP8 | 2 cặp thiết kế/phiên bản bị khóa ở order_item_components | 301 |
| design_status | Trạng thái duyệt thiết kế của dòng | VARCHAR(30) | Không | NULL khi đơn còn awaiting_payment; pending_review / needs_revision / approved theo mục 5.3 tệp Cường. Với combo là trạng thái tổng hợp: approved khi cả 2 thành phần approved | pending_review |
| memory_id | Trang kỷ niệm QR gắn với dòng đơn | INT | Bắt buộc với SP7, để trống với SP khác | Lưu tham chiếu của trang đã kiểm tra cùng thiết kế và phiên bản tại lúc đặt. Sửa giỏ sau đó không đổi liên kết của dòng đơn đã tạo. | 71 |

**Bảng order_item_components (thành phần combo trong đơn, chỉ SP8)**: order_item_id, component_no (1 photostrip, 2 frame), design_id, version_id, design_status, admin_feedback, reviewed_by, reviewed_at. Chép từ cart_item_components khi tạo đơn, cùng giao dịch DB với orders và order_items. Admin duyệt riêng từng thành phần theo mục 5.3 tệp Cường; thành phần đã approved giữ nguyên version, chỉ thành phần needs_revision được gửi bản sửa.  **Bảng order_status_history (lịch sử)**: history_id, order_id, order_item_id (nếu chỉ đổi một dòng), from_status, to_status, actor (customer/admin/system), reason, created_at.

Quy tắc:
- Khóa phiên bản : order_items lưu cặp (design_id, version_id) lúc đặt; combo lưu 2 cặp ở order_item_components. Khách sửa trong Studio thì tạo version mới, đơn giữ bản cũ. Dòng đơn chỉ đổi sang version mới qua quy trình "gửi bản sửa" khi Admin yêu cầu (mục 4), mỗi lần đổi ghi lịch sử.
- Tạo đơn trong một giao dịch DB: orders, order_items, giữ lượt voucher và xóa các dòng giỏ đã đặt. Lỗi một bước thì hoàn tác toàn bộ.
- Quan hệ thanh toán/giao hàng: payments và shipments (Vũ Huy) liên kết qua order_id; một đơn có thể có nhiều lần thanh toán VNPay. Đơn không tự ghi "đã trả".

## 3. Cách tính tiền

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vũ Huy, Cường**

Bảng khoản tiền/nguồn/công thức/nơi lưu. Nhận giá Kim Anh, voucher Cường, phí Vũ Huy. Ghi phụ kiện theo đơn hay số lượng, thứ tự giảm giá/phí/làm tròn và xử lý đổi giá trước đặt. Backend tính lại; không tin tổng client.

**Kết quả cần điền:**

**Giá và phụ thu**

Giá 8 sản phẩm chốt theo giá đang có trong js/products.js: SP1 89.000đ; SP2 99.000đ; SP3 129.000đ; SP4 159.000đ; SP5 69.000đ; SP6 149.000đ; SP7 119.000đ; SP8 249.000đ.

| Sản phẩm | Phụ kiện | Phụ thu | Tính theo |
| --- | --- | --- | --- |
| 5. Thiệp kỷ niệm | Phong bì kraft | +5.000đ | Mỗi thiệp (theo số lượng) |
| 8. Combo | Hộp quà kraft | +20.000đ | Mỗi combo (theo số lượng) |
| 6. Scrapbook | Chân đế | 0đ | Đã gồm trong giá 149.000đ |

**Các khoản tiền theo thứ tự tính**

| Thứ tự | Khoản | Nguồn | Công thức | Nơi lưu |
| --- | --- | --- | --- | --- |
| 1 | Đơn giá | Bảng sản phẩm  | Giá hiện hành tại lúc đặt | order_items.unit_price |
| 2 | Phụ thu | Bảng phụ thu trên | Theo options khách chọn | order_items.surcharge_per_unit |
| 3 | Thành tiền dòng | — | (đơn giá + phụ thu) × số lượng | order_items.line_total |
| 4 | Tiền hàng | — | Tổng line_total | orders.subtotal |
| 5 | Giảm giá | Voucher  | Cơ sở tính = tiền hàng của các dòng thuộc phạm vi voucher (scope all thì cả đơn; combo được tính như SP8). percent: min(cơ sở × value%, max_discount); fixed: min(value, cơ sở). Phải đạt min_order. Một voucher mỗi đơn | orders.discount_total |
| 6 | Phí giao | Vũ Huy | Tạm 30.000đ đồng giá, chờ Vũ Huy chốt. Voucher không giảm phí giao | orders.shipping_fee |
| 7 | Tổng phải trả | Quyên | Tiền hàng − giảm giá + phí giao, không âm. Chốt theo đồng VND nguyên khi tạo đơn. Thanh toán đọc giá trị này. | orders.grand_total |

Quy tắc:
- Làm tròn: tiền theo đồng, không số lẻ; giảm giá percent làm tròn xuống.
- Backend tính lại toàn bộ, không tin tổng từ client.
- Đổi giá trước khi đặt: nếu tổng máy chủ khác tổng khách đã thấy, hiển thị số mới để khách xác nhận rồi mới tạo đơn (FR-ORD-02).
- Voucher hết hạn/không đủ điều kiện lúc đặt: bỏ voucher, báo lý do, không tự tạo đơn.
- Lượt voucher (Cường): giữ lượt khi tạo đơn; COD trừ lượt khi tạo đơn thành công, VNPay trừ khi thanh toán thành công; giữ chỗ qua lần VNPay thất bại, bị hủy tại cổng hoặc hết hạn nếu đơn còn được thử lại. Trả lượt khi đơn bị hủy trước sản xuất hoặc hết hạn chờ thanh toán. Đồng bộ với [quy tắc voucher của Cường](cuong-admin-voucher-tai-nguyen.md#1-voucher).

## 4. Trạng thái và thao tác với đơn

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Cường, Vanh, Vũ Huy, Quang**

Bảng trạng thái hiện tại/thao tác/người làm/điều kiện/trạng thái mới/lỗi. Ghi lúc sửa, hủy, gửi bản sửa và duyệt lại. Không gộp đơn, duyệt thiết kế, thanh toán và giao hàng vào một trạng thái.

**Kết quả cần điền:**

Không gộp 4 nhóm trạng thái: đơn (orders.order_status, Quyên), duyệt thiết kế (order_items.design_status, Cường/Vanh), thanh toán (payments, Vũ Huy), giao hàng (shipments, Vũ Huy).

**4.1. Trạng thái đơn**

| Mã | Tên hiển thị | Ý nghĩa |
| --- | --- | --- |
| awaiting_payment | Chờ thanh toán | Chỉ đơn VNPay, đã tạo chưa trả |
| pending_review | Chờ duyệt thiết kế | COD vừa đặt hoặc VNPay đã trả |
| needs_revision | Cần sửa thiết kế | Admin yêu cầu sửa ít nhất 1 dòng |
| approved | Đã duyệt, chờ sản xuất | Mọi dòng đã duyệt |
| in_production | Đang sản xuất | Đã bắt đầu in |
| handed_over | Đã giao cho vận chuyển | Chi tiết giao xem ở shipments |
| completed | Hoàn thành | Giao thành công và đã thu tiền (COD) |
| cancelled | Đã hủy | Có lý do hủy |

**4.2. Chuyển trạng thái**

| # | Hiện tại | Thao tác | Người làm | Điều kiện | Trạng thái mới | Khi không đạt |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Giỏ hàng | Đặt hàng COD | Khách | Đã đăng nhập; thiết kế hợp lệ; đủ địa chỉ; máy chủ tính xong tiền | pending_review | Không tạo đơn, báo lỗi |
| 2 | Giỏ hàng | Đặt hàng VNPay | Khách | Như dòng 1 | awaiting_payment | Không tạo đơn |
| 3 | awaiting_payment | VNPay báo thành công | Hệ thống | Vũ Huy xác thực chữ ký và số tiền | pending_review | Giữ nguyên |
| 4 | awaiting_payment | Lần thử VNPay thất bại, bị hủy tại cổng hoặc hết hạn | Hệ thống | Đơn còn hiệu lực | Giữ awaiting_payment, giữ lượt voucher và cho thanh toán lại | — |
| 5 | awaiting_payment | Quá 24 giờ chưa trả hoặc khách hủy đơn | Hệ thống/Khách | — | cancelled, trả lại lượt voucher đã giữ | — |
| 6 | pending_review | Duyệt | Admin | Tất cả dòng approved | approved | Còn dòng chưa duyệt thì giữ nguyên |
| 7 | pending_review | Yêu cầu sửa | Admin | Bắt buộc nhập lý do | needs_revision | Không có lý do thì không gửi được |
| 8 | needs_revision | Gửi bản sửa | Khách | Version mới của đúng thiết kế bị yêu cầu sửa | pending_review (duyệt lại) | Sai thiết kế thì từ chối |
| 9 | approved | Bắt đầu sản xuất | Admin | File in từ đúng version đã duyệt | in_production | — |
| 10 | in_production | Bàn giao vận chuyển | Admin | — | handed_over | — |
| 11 | handed_over | Hoàn tất | Admin/Hệ thống | Giao thành công và đã thu tiền (COD) | completed | Giao lỗi: giữ nguyên, Vũ Huy xử lý |
| 12 | pending_review / needs_revision / approved | Khách hủy | Khách | Chưa sản xuất; có lý do | cancelled; trả lại lượt voucher; VNPay đã trả thì ghi "cần hoàn tiền" cho Vũ Huy | — |
| 13 | Trước in_production | Admin hủy | Admin | Có lý do | cancelled, xử lý như dòng 12 | — |
| 14 | Từ in_production | Hủy | — | Không cho hủy vì sản phẩm cá nhân hóa đã in | — | Báo "đơn đã vào sản xuất, không thể hủy" |

**4.3. Khách được sửa/hủy khi nào**

| Việc | Được làm khi |
| --- | --- |
| Sửa địa chỉ, ghi chú | awaiting_payment, pending_review, needs_revision |
| Sửa thiết kế | Chỉ needs_revision, chỉ dòng bị yêu cầu |
| Hủy đơn | Trước in_production (dòng 5, 12) |

Mọi lần chuyển đều ghi order_status_history (mục 2).

**4.4. Trạng thái dùng chung với thanh toán, vận chuyển và duyệt thiết kế**
- Duyệt thiết kế theo [mục 5.3 tệp Cường](cuong-admin-voucher-tai-nguyen.md): pending_review → approved hoặc needs_revision; gửi bản sửa thì về pending_review. Combo duyệt riêng từng thành phần ở order_item_components.
- Thanh toán theo [mục 1.4 và 2.2 của Vũ Huy](vu-huy-thanh-toan-van-chuyen.md). Trạng thái tổng hợp của đơn dùng `unpaid`, `paid`, `needs_review`, `refund_requested`, `refunded`. `failed` thuộc lần thử VNPay. COD mới dùng `payment_status=unpaid`, `collection_status=not_collected`. Chỉ service thanh toán/COD chuyển sang `paid` sau khi xác nhận thu đủ.
- Vận chuyển lấy mã từ [mục 3.5 của Vũ Huy](vu-huy-thanh-toan-van-chuyen.md): `not_ready`, `ready_to_ship`, `shipping`, `delivered`, `delivery_failed`. Dùng nhãn “Chưa giao” cho `not_ready` và `ready_to_ship` nếu màn hình cần gộp. Việc giao thành công không tự xác nhận đã thu COD.
- Trả lời Cường: đơn không được hủy sau khi vào sản xuất nên không phát sinh hoàn lượt voucher cho trường hợp này.

## 5. Ví dụ dữ liệu xuyên suốt

**Loại: GitHub** · **DL: 03/12** · **Bàn giao: Cả nhóm, dùng từ 04/12**

Một sản phẩm cá nhân hóa và một combo: đầu vào từ sản phẩm/thiết kế, dòng giỏ, các khoản tiền và đơn đầu ra. Đánh dấu số minh họa. Đặc tả 02/12 phải đủ cho Yến tạo SQL, không đợi ví dụ 03/12.

**Kết quả cần điền:**

Số minh họa: giá đã chốt ở mục 3, voucher mẫu MEMORIA10 của Cường (10%, tối đa 50.000đ, đơn từ 200.000đ), phí giao tạm 30.000đ.

**Ví dụ A – Sản phẩm cá nhân hóa có QR, COD**

| Bước | Dữ liệu |
| --- | --- |
| Thiết kế | design_id 101, version_id 501, 3 ảnh, qr_zone bật; memory_id 71 (Huy) |
| Dòng giỏ | product_id 7, quantity 2, design_id 101, version_id 501, memory_id 71 |
| Tiền hàng | 119.000 × 2 = 238.000đ |
| Voucher | MEMORIA10 đủ điều kiện: giảm 23.800đ |
| Phí giao | 30.000đ |
| Tổng | 238.000 − 23.800 + 30.000 = 244.200đ |
| Đơn đầu ra | ML20261207-0001, `payment_method=COD`, `order_status=pending_review`, `payment_status=unpaid`, dòng đơn khóa version 501 |

**Ví dụ B – Combo hai thiết kế, VNPay**

| Bước | Dữ liệu |
| --- | --- |
| Thiết kế | combo_group_id 301: photostrip 201/v601 (3 ảnh) và khung 202/v602 (1 ảnh) |
| Dòng giỏ | 1 dòng cart_item_id 1003: product_id 8, quantity 1, combo_group_id 301, {"gift_box":"kraft"}; cart_item_components: (1, 201, 601) và (2, 202, 602) |
| Tiền hàng | (249.000 + 20.000) × 1 = 269.000đ |
| Voucher | Không dùng |
| Phí giao | 30.000đ |
| Tổng | 299.000đ |
| Đơn đầu ra | ML20261207-0002, `payment_method=VNPAY`, `order_status=awaiting_payment`; VNPay thành công thì pending_review; dòng đơn khóa 2 cặp 201/v601 và 202/v602 ở order_item_components; Admin duyệt riêng từng thành phần |

## 6. Sitemap và liên kết màn hình

**Loại: Cả hai** · **DL: 03/12** · **Bàn giao: Yến, Kim Anh, Quang, Vanh**

Figma trang 02 – Mua sắm: home/catalog/detail/cart/checkout, bản desktop/mobile. Nút có điểm đến và dữ liệu gửi; checkout có địa chỉ/payment/voucher/ship/tổng/lỗi. Ghi sơ đồ và link frame tại đây.

**Kết quả cần điền:**

**Luồng mua hàng**

```mermaid
flowchart LR
  A[Trang chủ] --> B[Danh sách sản phẩm] --> C[Chi tiết sản phẩm]
  C -->|Tùy chỉnh| D[Photobooth hoặc tải ảnh] --> E[Custom Studio / Xem trước]
  E -->|Thêm vào giỏ, chưa đăng nhập thì đăng nhập| F[Giỏ hàng]
  F --> G[Checkout]
  G -->|COD| H[Kết quả đặt hàng]
  G -->|VNPay| I[Cổng VNPay] --> J[Kết quả thanh toán]
  H --> K[Chi tiết đơn]
  J --> K
  K -->|Cần sửa| E
```

**Bảng trang**

| Trang | Vào từ | Nút chính → điểm đến | Dữ liệu gửi | Vai trò | Hiện trạng | Phụ trách |
| --- | --- | --- | --- | --- | --- | --- |
| Trang chủ | Menu, logo | Xem sản phẩm, Tạo quà | — | Tất cả | Đã có (index.html) | Kim Anh |
| Danh sách sản phẩm | Menu Sản phẩm | Thẻ → Chi tiết | Bộ lọc, từ khóa | Tất cả | Đã có (products.html) | Kim Anh |
| Chi tiết sản phẩm | Thẻ sản phẩm | Tùy chỉnh → Photobooth/Studio | product_id, options | Tất cả | Đã có; nút chưa mở Studio | Kim Anh, Quyên, Vanh |
| Photobooth, Studio, Xem trước | Nút Tùy chỉnh | Thêm vào giỏ → Giỏ | design_id, version_id hoặc combo_group_id, quantity, options | Guest thử, Customer lưu | Dự kiến | Kim Anh, Vanh |
| Giỏ hàng | Biểu tượng giỏ | Thanh toán → Checkout | cart_item_id đã chọn | Customer | Bản nền dùng localStorage | Quyên |
| Checkout | Giỏ | Đặt hàng → Kết quả hoặc VNPay | Người nhận, địa chỉ, voucher_code, payment_method | Customer | Dự kiến | Quyên |
| Kết quả đặt hàng/thanh toán | Sau đặt hoặc VNPay trả về | Xem đơn → Chi tiết đơn | order_code | Customer | Dự kiến | Quyên, Vũ Huy |
| Đơn của tôi, Chi tiết đơn | Menu tài khoản | Sửa thiết kế → Studio; Hủy đơn | order_id, lý do hủy | Customer | Dự kiến | Quyên, Quang |
| Đăng nhập, Tài khoản | Biểu tượng tài khoản | Quay lại trang đang làm | — | Tất cả | Dự kiến | Quang |
| Trang kỷ niệm QR | Quét QR | Không có menu | — | Người xem QR | Dự kiến | Huy |
| Admin | Đường dẫn riêng | Menu riêng | — | Admin | Dự kiến | Cường |

**Checkout gồm:** thông tin người nhận và địa chỉ (tỉnh/thành, phường/xã, địa chỉ chi tiết và quận/huyện nếu danh mục có cấp này); danh sách dòng kèm preview; ô voucher và thông báo kết quả; phí giao; chọn COD hoặc VNPay; tiền hàng, giảm giá, phí, tổng; thông báo lỗi (thiếu trường, voucher không hợp lệ, giá thay đổi, thiết kế chưa hợp lệ, lỗi tạo đơn).

**Quy tắc điều hướng:** menu chính chỉ có Trang chủ, Sản phẩm, Tạo quà, Giới thiệu, Liên hệ, biểu tượng Giỏ và Tài khoản. Checkout, Kết quả, Studio không đưa lên menu. Người xem QR chỉ thấy trang kỷ niệm; Admin có khu vực riêng.

**Figma:** trang "02 – Mua sắm" trong file chung (Trang chủ, Danh mục, Chi tiết, Giỏ, Checkout; desktop và mobile). Chờ Yến tạo file chung, link frame bổ sung sau.

## Nội dung báo cáo riêng

**Loại: Báo cáo** · **DL: 03/12**

Viết 2.5.4; 2.6.3–2.6.4; đầu vào 2.4.1 trong [tài liệu nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit). Không chỉ dán đường dẫn tệp GitHub.
Nêu yêu cầu/quy trình/căn cứ, có bảng/sơ đồ phù hợp; phân biệt thiết kế dự kiến và hiện trạng.
Ghi link tới đúng mục đã viết khi bàn giao. Các ảnh/bảng kỹ thuật cần cả sản phẩm GitHub lẫn diễn giải trong Word được xếp **Cả hai**.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
| --- | --- | --- | --- | --- |
| Mục 1–2: Dòng giỏ, đơn và chi tiết đơn | [quyen-gio-hang-don-hang.md](https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/docs/giai-doan-1/quyen-gio-hang-don-hang.md) | Yến, Vanh, Vũ Huy, Cường, Quang | 07/12 | Đã khớp combo với Vanh (3.2) và Cường (5.3) |
| Mục 3: Cách tính tiền | Cùng tệp | Yến, Vũ Huy, Cường, Kim Anh | 07/12 | Phí giao 30.000đ là số tạm, chờ Vũ Huy/Huy chốt |
| Mục 4: Trạng thái đơn | Cùng tệp | Cường, Vanh, Vũ Huy, Quang | 07/12 | Đã khớp mục 5.3 tệp Cường |
| Mục 5: Hai ví dụ | Cùng tệp | Cả nhóm | 07/12 | Số minh họa |
| Mục 6: Sitemap | Cùng tệp | Yến, Kim Anh, Quang, Vanh | 07/12 | Link Figma chờ file chung của Yến |

Phần Figma/sitemap: GitHub giữ link và phiên bản; báo cáo viết 2.5.4/3.1 theo đúng người và giai đoạn trong bảng mục lục. Hạn bản thiết kế không tự biến thành hạn hoàn thiện toàn bộ Chương 3.

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
