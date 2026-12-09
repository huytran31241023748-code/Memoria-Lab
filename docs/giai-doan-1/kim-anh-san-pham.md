# Kim Anh — Đặc tả sản phẩm và bàn giao giai đoạn 1

**Người phụ trách:** Kim Anh  
**Giai đoạn:** Giai đoạn 1 – Chuẩn bị yêu cầu, dữ liệu và đặc tả sản phẩm  
**File bàn giao:** `docs/giai-doan-1/kim-anh-san-pham.md`  
**Trạng thái:** Đã tổng hợp đặc tả 8 sản phẩm, thông tin giá và phụ kiện, thuộc tính lọc, yêu cầu trang sản phẩm và kết quả rà soát trực quan 24 ảnh. Một số nội dung về quyền sử dụng ảnh cần được nhóm xác nhận theo quy định chung.

---

## 1. Danh sách và đặc điểm 8 sản phẩm

### 1.1. Mục tiêu

Xây dựng danh mục thống nhất cho 8 sản phẩm của Memoria Lab để các thành viên sử dụng chung khi triển khai giao diện, cơ sở dữ liệu, chức năng quản lý sản phẩm, thiết kế Studio và giỏ hàng.

Mỗi sản phẩm cần có mã định danh, tên, loại sản phẩm, khổ in, chất liệu, số lượng ảnh có thể tải lên, thông tin cá nhân hóa, giá bán và quy tắc phụ kiện. Các mã `product_id` từ 1 đến 8 và mã `category` hiện tại được giữ nguyên để tránh sai lệch khi kết nối với các module khác.

### 1.2. Bảng tổng hợp sản phẩm

| ID | Tên sản phẩm | Category | Khổ và thành phần | Bố cục ảnh | Đặc điểm và cá nhân hóa |
|---|---|---|---|---|---|
| SP1 | Photostrip 1×3 – Hàn Quốc | `photostrip` | 5 × 15 cm | 3 ô ảnh theo chiều dọc | Chọn ảnh, mẫu thiết kế, chữ và sticker. Không có QR trong phiên bản đầu. |
| SP2 | Photostrip 1×4 – Vintage | `photostrip` | 5 × 15 cm | 4 ô ảnh theo chiều dọc | Phong cách Vintage, tùy chỉnh ảnh và lời nhắn. |
| SP3 | Postcard 2×2 – Y2K | `cards` | 10 × 15 cm, một mặt | 4 ô ảnh, bố cục 2×2 | Tùy chỉnh ảnh, nền, chữ và sticker theo chủ đề Y2K. |
| SP4 | Khung tranh Desktop Custom | `frames` | Ảnh 10 × 15 cm, khung để bàn | Từ 1 đến tối đa 4 ô ảnh | Khung gỗ MDF, mặt trong suốt; khách có thể tùy chỉnh ảnh và bố cục. |
| SP5 | Thiệp kỷ niệm cá nhân hóa | `cards` | A5, in một mặt | 1 ô ảnh mặt trước | Cá nhân hóa ảnh và lời chúc; có thể chọn phong bì kraft theo quy tắc phụ kiện. |
| SP6 | Scrapbook để bàn | `frames` | A5, in một mặt, kèm đế trưng bày | Từ 4 đến tối đa 8 ô ảnh | Scrapbook có đế trưng bày đi kèm; tùy chỉnh ảnh, chữ và sticker. |
| SP7 | Dải ảnh + QR Digital Keepsake | `photostrip` | Dải ảnh 5 × 15 cm | 3 ô ảnh và một vùng QR riêng | QR dẫn đến trang kỷ niệm số theo phạm vi nội dung được phép chia sẻ. |
| SP8 | Set quà combo Photostrip + Frame | `combo` | Dải ảnh 5 × 15 cm và ảnh khung 10 × 15 cm | 3 ô cho dải ảnh và 1 ô cho khung | Hai thiết kế thành phần riêng, đồng bộ phong cách; có thể chọn hộp quà kraft. |

### 1.3. Quy tắc riêng của từng sản phẩm

- **SP1:** Không tích hợp QR trong phiên bản đầu. Sản phẩm có ba ô ảnh theo bố cục photostrip 1×3.
- **SP2:** Sử dụng bố cục photostrip 1×4, định hướng phong cách Vintage.
- **SP3:** Sử dụng bố cục postcard 2×2, khổ 10 × 15 cm.
- **SP4:** Cho phép bố trí từ 1 đến tối đa 4 ảnh theo cấu hình thiết kế.
- **SP5:** Là thiệp kỷ niệm A5, một mặt; phong bì kraft được quản lý như phụ kiện có thể chọn thêm.
- **SP6:** Là scrapbook A5 một mặt và có đế trưng bày đi kèm. Đế không được tự động xem là phụ kiện tính phí riêng.
- **SP7:** Có ba ô ảnh và một vùng QR tách biệt. QR không được tính là một ô ảnh. Nội dung QR chỉ được chia sẻ theo quy định quyền truy cập trang kỷ niệm.
- **SP8:** Là combo gồm hai thành phần độc lập: photostrip 5 × 15 cm và ảnh khung 10 × 15 cm. Hai thành phần cần lưu thiết kế và file in riêng, không gộp thành một thiết kế duy nhất.

### 1.4. Quy cách ảnh và dữ liệu chuyển cho Studio

Số lượng ảnh tải lên ban đầu cần được thể hiện theo từng nhóm sản phẩm:

| Sản phẩm | Số ảnh ban đầu | Giới hạn |
|---|---:|---:|
| SP1 | 3 | 3 |
| SP2 | 4 | 4 |
| SP3 | 4 | 4 |
| SP4 | 1 | Tối đa 4 |
| SP5 | 1 | 1 |
| SP6 | 4 | Tối đa 8 |
| SP7 | 3 | 3 ảnh và vùng QR riêng |
| SP8 | 4 | 3 ảnh photostrip và 1 ảnh khung |

Với SP4 và SP6, giao diện cần cho phép thêm ảnh nhưng không vượt quá giới hạn tương ứng. Với SP8, hệ thống phải phân biệt nhóm ảnh dành cho photostrip và nhóm ảnh dành cho khung.

Thông tin sản phẩm cần được chuyển cho Vanh để thống nhất khổ thiết kế, số lượng ảnh, bố cục, vùng an toàn và quy cách xuất file in. Các giới hạn này cần được đối chiếu với tài liệu Studio tại `docs/giai-doan-1/vanh-thiet-ke-studio.md`.

### 1.5. Nguồn đối chiếu

- Danh mục và cấu hình sản phẩm: `js/products.js`.
- Quy cách thiết kế và xuất file: `docs/giai-doan-1/vanh-thiet-ke-studio.md`.
- Quy tắc QR: `docs/giai-doan-1/huy-qr-trien-khai.md`.
- Quyết định kỹ thuật dùng chung: `docs/quyet-dinh-ky-thuat.md`.

**Kết quả mục 1:** Đã tổng hợp danh mục 8 sản phẩm, giữ nguyên ID và mã category, làm rõ khổ in, bố cục, số lượng ảnh, phụ kiện và trường hợp sử dụng QR. Các thành viên có thể sử dụng bảng này làm căn cứ đối chiếu khi triển khai module sản phẩm, Studio, giỏ hàng và quản trị.

---

## 2. Lựa chọn, giá bán và phụ kiện

### 2.1. Nguyên tắc quản lý giá

Giá sản phẩm cần được quản lý thống nhất giữa trang chi tiết, giỏ hàng và đơn hàng. Mỗi sản phẩm có giá cơ bản; nếu có lựa chọn hoặc phụ kiện tính phí thì khoản điều chỉnh phải được thể hiện rõ.

Không sử dụng giá do trình duyệt gửi lên làm căn cứ cuối cùng để tạo đơn. Backend cần truy xuất giá theo mã sản phẩm và lựa chọn hợp lệ, sau đó tự tính lại thành tiền.

Đơn vị tiền tệ sử dụng là VNĐ.

### 2.2. Bảng giá cơ bản

| ID | Sản phẩm | Giá cơ bản |
|---|---|---:|
| SP1 | Photostrip 1×3 – Hàn Quốc | 89.000đ |
| SP2 | Photostrip 1×4 – Vintage | 99.000đ |
| SP3 | Postcard 2×2 – Y2K | 129.000đ |
| SP4 | Khung tranh Desktop Custom | 159.000đ |
| SP5 | Thiệp kỷ niệm cá nhân hóa | 69.000đ |
| SP6 | Scrapbook để bàn | 149.000đ |
| SP7 | Dải ảnh + QR Digital Keepsake | 119.000đ |
| SP8 | Set quà combo Photostrip + Frame | 249.000đ |

### 2.3. Bảng phụ kiện và phụ thu

| Sản phẩm | Phụ kiện | Cách áp dụng | Phụ thu |
|---|---|---|---:|
| SP1 | Không có phụ kiện tính phí được xác định | Theo sản phẩm | 0đ |
| SP2 | Không có phụ kiện tính phí được xác định | Theo sản phẩm | 0đ |
| SP3 | Không có phụ kiện tính phí được xác định | Theo sản phẩm | 0đ |
| SP4 | Khung để bàn là thành phần của sản phẩm | Đi kèm theo quy cách sản phẩm | 0đ |
| SP5 | Phong bì kraft | Tính theo mỗi thiệp được chọn phong bì | +5.000đ/thiệp |
| SP6 | Đế trưng bày | Đi kèm sản phẩm, không tính phụ thu riêng | 0đ |
| SP7 | Vùng QR và chức năng trang kỷ niệm | Theo cấu hình sản phẩm | 0đ phụ thu riêng |
| SP8 | Hộp quà kraft | Tính theo mỗi combo được chọn hộp quà | +20.000đ/combo |

**Lưu ý:** Phụ thu của SP5 và SP8 được tính theo từng đơn vị sản phẩm tương ứng. Đế trưng bày của SP6 là thành phần đi kèm, không được tính thành phụ kiện mua thêm. Các phụ kiện chưa được xác định giá không được tự ý tạo thêm khoản thu.

### 2.4. Quy tắc tính thành tiền

Công thức tính thành tiền cho một dòng sản phẩm:

`line_total = (unit_price + surcharge_per_unit) × quantity`

Trong đó:

- `unit_price`: giá cơ bản của sản phẩm.
- `surcharge_per_unit`: phụ thu theo từng sản phẩm, nếu khách chọn phụ kiện tính phí.
- `quantity`: số lượng sản phẩm khách đặt.
- `line_total`: thành tiền của dòng sản phẩm đó.

Ví dụ:

- SP5 có giá cơ bản 69.000đ. Nếu chọn phong bì kraft, đơn giá tính tiền là 74.000đ/thiệp.
- SP8 có giá cơ bản 249.000đ. Nếu chọn hộp quà kraft, đơn giá tính tiền là 269.000đ/combo.
- SP6 có giá 149.000đ và đã bao gồm đế trưng bày, không cộng thêm phụ thu đế.

Tổng tiền hàng được tính bằng tổng `line_total` của các dòng sản phẩm trong giỏ. Các khoản giảm giá hoặc phí giao hàng, nếu có, được xử lý riêng theo đặc tả giỏ hàng và đơn hàng của Quyên.

### 2.5. Trường dữ liệu lựa chọn và phụ kiện

| Trường | Ý nghĩa | Kiểu dữ liệu dự kiến | Quy tắc |
|---|---|---|---|
| `product_id` | Mã sản phẩm | INT | Tham chiếu đúng sản phẩm từ 1 đến 8 |
| `option_code` | Mã lựa chọn | String | Mã lựa chọn hợp lệ trong phạm vi sản phẩm |
| `option_name` | Tên lựa chọn | String | Hiển thị dễ hiểu cho khách hàng |
| `option_value` | Giá trị lựa chọn | String | Thuộc danh sách giá trị được phép |
| `base_price` | Giá cơ bản | INT | Không âm, đơn vị VNĐ |
| `accessory_code` | Mã phụ kiện | String | Xác định đúng phụ kiện |
| `accessory_name` | Tên phụ kiện | String | Mô tả đúng phụ kiện thực tế |
| `accessory_price` | Giá phụ kiện | INT | Không âm, tính theo đơn vị đã quy định |
| `quantity` | Số lượng | INT | Từ 1 đến 10 theo giới hạn giỏ hàng |
| `is_active` | Trạng thái lựa chọn | BOOLEAN | Chỉ lựa chọn đang hoạt động mới được sử dụng |

Thông tin lựa chọn và phụ kiện của từng dòng giỏ cần được lưu có cấu trúc, không chỉ lưu dưới dạng nội dung ghi chú tự do.

### 2.6. Phối hợp triển khai

- **Kim Anh:** Cung cấp danh mục sản phẩm, giá, lựa chọn và phụ kiện.
- **Quyên:** Sử dụng dữ liệu để triển khai lựa chọn, hiển thị giá, phụ thu và tính tiền giỏ hàng.
- **Yến:** Đối chiếu cấu trúc trường dữ liệu.
- **Cường:** Sử dụng cùng mã sản phẩm và giá khi triển khai quản trị sản phẩm.

**Kết quả mục 2:** Đã tổng hợp giá cơ bản của 8 sản phẩm, xác định phụ thu phong bì kraft SP5 và hộp quà kraft SP8, đồng thời làm rõ đế trưng bày SP6 là thành phần đi kèm. Quy tắc tính thành tiền và yêu cầu backend kiểm tra lại giá được mô tả để các module sử dụng thống nhất.

---

## 3. Thuộc tính lọc sản phẩm

### 3.1. Mục tiêu

Bộ lọc giúp khách hàng tìm sản phẩm phù hợp theo loại sản phẩm, khổ in, chất liệu, khoảng giá và chủ đề. Các thuộc tính lọc cần lấy từ dữ liệu sản phẩm thống nhất, tránh tình trạng thông tin hiển thị khác với thông tin được lưu trong hệ thống.

### 3.2. Bảng thuộc tính lọc

| Thuộc tính | Trường dữ liệu | Kiểu dữ liệu dự kiến | Ý nghĩa |
|---|---|---|---|
| Loại sản phẩm | `category` | String / Enum | Phân biệt photostrip, cards, frames và combo |
| Khổ sản phẩm | `physical_size` | String | Thể hiện kích thước in thực tế |
| Chất liệu | `material` | String / Enum | Phân loại chất liệu sản phẩm |
| Khoảng giá | `price` | INT | Lọc theo mức giá VNĐ |
| Chủ đề | `theme` | String / Enum | Lọc theo phong cách thiết kế |

### 3.3. Giá trị áp dụng theo sản phẩm

| Sản phẩm | Loại | Khổ | Chất liệu theo mô tả | Chủ đề |
|---|---|---|---|---|
| SP1 | `photostrip` | 5 × 15 cm | Giấy ảnh bóng hoặc giấy mỹ thuật nhám theo lựa chọn | Hàn Quốc |
| SP2 | `photostrip` | 5 × 15 cm | Giấy ảnh mờ | Vintage |
| SP3 | `cards` | 10 × 15 cm | Giấy ảnh | Y2K |
| SP4 | `frames` | 10 × 15 cm và khung để bàn | Khung gỗ MDF, mặt trong suốt | Cá nhân hóa |
| SP5 | `cards` | A5 | Giấy bìa mỹ thuật | Kỷ niệm |
| SP6 | `frames` | A5 | Giấy mỹ thuật nhám, có đế trưng bày | Scrapbook |
| SP7 | `photostrip` | 5 × 15 cm | Giấy ảnh bóng | Digital Keepsake |
| SP8 | `combo` | 5 × 15 cm và 10 × 15 cm | Dải giấy ảnh và khung gỗ MDF | Combo quà tặng |

### 3.4. Quy tắc lọc

1. Loại sản phẩm sử dụng mã `category` hiện có trong `js/products.js`, không tự ý đổi mã.
2. Khổ sản phẩm căn cứ vào kích thước in vật lý, không căn cứ vào kích thước ảnh hiển thị trên màn hình.
3. Chất liệu chỉ hiển thị các giá trị áp dụng thực tế cho từng sản phẩm.
4. Bộ lọc giá sử dụng giá bán có hiệu lực trong dữ liệu chung. Giá chưa được xác nhận hoặc không hợp lệ không được tự tạo thành mức giá chính thức.
5. Chủ đề được chuẩn hóa theo danh sách thiết kế và mẫu được nhóm sử dụng.
6. Khi khách chọn nhiều điều kiện lọc khác nhau, hệ thống kết hợp điều kiện để thu hẹp kết quả. Các lựa chọn trong cùng một nhóm có thể dùng điều kiện OR; giữa các nhóm dùng điều kiện AND.
7. Khi bỏ một điều kiện lọc, hệ thống cập nhật danh sách theo những điều kiện còn lại.
8. Kết quả lọc phải giữ đúng ID sản phẩm và liên kết tới trang chi tiết tương ứng.

### 3.5. Phối hợp triển khai

| Thành viên | Nội dung phối hợp |
|---|---|
| Kim Anh | Cung cấp thuộc tính và thông tin thực tế của sản phẩm |
| Vanh | Đối chiếu khổ in, bố cục và quy cách thiết kế |
| Yến | Chuẩn hóa cấu trúc dữ liệu |
| Quyên | Triển khai giao diện và hành vi bộ lọc |
| Cường | Đối chiếu dữ liệu sản phẩm trong chức năng quản trị |

**Kết quả mục 3:** Đã xác định năm thuộc tính lọc chính và quy tắc kết hợp điều kiện. Các giá trị thuộc tính được đối chiếu theo danh mục sản phẩm để đảm bảo kết quả lọc phù hợp với sản phẩm thực tế.

---

## 4. Yêu cầu trang chi tiết sản phẩm

### 4.1. Mục tiêu

Trang chi tiết sản phẩm cung cấp thông tin để khách hàng hiểu rõ sản phẩm, xem hình ảnh, lựa chọn phụ kiện, nhập thông tin cá nhân hóa và chuyển sang Studio hoặc giỏ hàng.

Thông tin cố định của sản phẩm cần được phân biệt với thông tin do khách hàng lựa chọn. Các lựa chọn ảnh hưởng đến giá phải được lưu dưới dạng dữ liệu có cấu trúc.

### 4.2. Các thành phần cần có trên trang

| Thành phần | Nội dung cần hiển thị |
|---|---|
| Tên sản phẩm | Tên đầy đủ và mã sản phẩm |
| Hình ảnh | Ảnh tổng quan, ảnh chi tiết và ảnh minh họa sử dụng |
| Mô tả | Đặc điểm, công dụng và phong cách sản phẩm |
| Quy cách | Khổ in, chất liệu, bố cục và thành phần |
| Giá | Giá cơ bản và phụ thu nếu khách chọn phụ kiện |
| Lựa chọn | Các lựa chọn hợp lệ của từng sản phẩm |
| Cá nhân hóa | Tải ảnh, chọn mẫu, nhập chữ và sticker theo khả năng sản phẩm |
| Số lượng | Cho phép chọn số lượng hợp lệ |
| QR | Chỉ hiển thị theo quy tắc riêng của SP7 |
| Nút thao tác | Chuyển sang Studio hoặc thêm sản phẩm vào giỏ hàng |
| Sản phẩm liên quan | Gợi ý các sản phẩm khác cùng nhóm hoặc chủ đề nếu có |

### 4.3. Quy tắc hiển thị theo sản phẩm

- SP1: Hiển thị ba ô ảnh, không hiển thị chức năng QR.
- SP2: Hiển thị bốn ô ảnh theo bố cục photostrip.
- SP3: Hiển thị bốn ô ảnh theo bố cục postcard 2×2.
- SP4: Hiển thị lựa chọn bố cục từ 1 đến 4 ảnh.
- SP5: Hiển thị một ô ảnh và lựa chọn phong bì kraft nếu khách muốn mua thêm.
- SP6: Thể hiện rõ scrapbook A5 một mặt và đế trưng bày đi kèm.
- SP7: Hiển thị ba ô ảnh và vùng QR riêng, không gộp QR vào số lượng ảnh tải lên.
- SP8: Hiển thị hai nhóm thiết kế riêng biệt, một nhóm cho photostrip và một nhóm cho khung ảnh; hộp quà kraft là lựa chọn phụ kiện tính phí.

### 4.4. Dữ liệu cần chuyển sang giỏ hàng

| Trường dữ liệu | Ý nghĩa | Kiểu dữ liệu dự kiến | Quy tắc |
|---|---|---|---|
| `product_id` | Mã sản phẩm | INT | Tham chiếu đúng sản phẩm |
| `design_id` | Mã thiết kế | INT | Lưu thiết kế được chọn |
| `version_id` | Phiên bản thiết kế | INT | Xác định phiên bản thiết kế tương ứng |
| `selected_options` | Các lựa chọn của khách | JSON / Object | Lưu các lựa chọn hợp lệ |
| `options_json` | Dữ liệu lựa chọn và phụ kiện | JSON | Chuyển lựa chọn có cấu trúc sang giỏ |
| `personal_note` | Ghi chú cá nhân hóa | String | Lưu nội dung khách nhập |
| `quantity` | Số lượng | INT | Từ 1 đến 10 |
| `memory_id` | Mã trang kỷ niệm | INT | Áp dụng cho SP7 |
| `combo_group_id` | Mã nhóm combo | INT | Áp dụng cho SP8 |
| `unit_price` | Đơn giá | INT | Backend tra cứu và xác định |
| `line_total` | Thành tiền | INT | Backend tính toán |

Đối với SP7, `memory_id` dùng để tham chiếu trang kỷ niệm tương ứng. Đối với SP8, `combo_group_id` dùng để liên kết hai thiết kế thành phần của cùng một combo.

`selected_options` và thông tin phụ kiện được ánh xạ vào `options_json`. Ghi chú cá nhân hóa được ánh xạ vào `personal_note`. Số lượng được lưu dưới dạng số nguyên.

### 4.5. Quy tắc kiểm tra dữ liệu

1. Không cho phép thêm sản phẩm khi chưa có mã sản phẩm hợp lệ.
2. Số lượng phải là số nguyên từ 1 đến 10.
3. Lựa chọn phụ kiện phải thuộc danh sách hợp lệ của sản phẩm.
4. SP7 phải có thông tin tham chiếu trang kỷ niệm theo yêu cầu chức năng QR.
5. SP8 phải giữ liên kết giữa hai thiết kế thành phần; không được làm mất một thành phần khi chuyển sang giỏ.
6. Giá và thành tiền phải được backend tính lại theo dữ liệu hiện hành.
7. Ghi chú cá nhân hóa không được thay thế các trường lựa chọn có cấu trúc.
8. Khi khách thay đổi lựa chọn hoặc phụ kiện, giá hiển thị cần cập nhật theo quy tắc đã xác định.

### 4.6. Phối hợp triển khai

- **Quyên:** Tiếp nhận yêu cầu trang chi tiết, lựa chọn, giá, số lượng và dữ liệu chuyển sang giỏ hàng.
- **Yến:** Đối chiếu các trường dữ liệu và cấu trúc lưu trữ.
- **Vanh:** Đảm bảo quy cách thiết kế và dữ liệu chuyển sang Studio phù hợp với từng sản phẩm.
- **Cường:** Đối chiếu mã sản phẩm và thông tin quản trị.

**Kết quả mục 4:** Đã xác định các thành phần chính của trang chi tiết, quy tắc hiển thị riêng cho 8 sản phẩm và các trường dữ liệu cần chuyển sang giỏ hàng. Các quy tắc này giúp đảm bảo thông tin sản phẩm, lựa chọn, thiết kế và giá được giữ nhất quán giữa các module.

---

## 5. Kiểm tra 24 ảnh sản phẩm và nguồn ảnh

### 5.1. Mục tiêu

Kiểm tra ảnh đang được sử dụng trong thư mục `images/products/gallery/` để đảm bảo ảnh mở được, phù hợp với sản phẩm và đúng vai trò hiển thị.

Mỗi sản phẩm có ba ảnh theo các vai trò:

- `overview`: ảnh tổng quan sản phẩm.
- `detail`: ảnh thể hiện chi tiết sản phẩm.
- `lifestyle`: ảnh minh họa sản phẩm trong không gian sử dụng.

### 5.2. Danh sách 24 ảnh

| STT | Sản phẩm | Đường dẫn ảnh | Vai trò | Kết quả kiểm tra trực quan |
|---:|---|---|---|---|
| 1 | SP1 | `images/products/gallery/photostrip-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 2 | SP1 | `images/products/gallery/photostrip-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 3 | SP1 | `images/products/gallery/photostrip-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 4 | SP2 | `images/products/gallery/vintage-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 5 | SP2 | `images/products/gallery/vintage-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 6 | SP2 | `images/products/gallery/vintage-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 7 | SP3 | `images/products/gallery/postcard-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 8 | SP3 | `images/products/gallery/postcard-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 9 | SP3 | `images/products/gallery/postcard-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 10 | SP4 | `images/products/gallery/frame-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 11 | SP4 | `images/products/gallery/frame-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 12 | SP4 | `images/products/gallery/frame-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 13 | SP5 | `images/products/gallery/card-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 14 | SP5 | `images/products/gallery/card-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 15 | SP5 | `images/products/gallery/card-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 16 | SP6 | `images/products/gallery/scrapbook-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 17 | SP6 | `images/products/gallery/scrapbook-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 18 | SP6 | `images/products/gallery/scrapbook-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 19 | SP7 | `images/products/gallery/keepsake-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 20 | SP7 | `images/products/gallery/keepsake-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 21 | SP7 | `images/products/gallery/keepsake-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |
| 22 | SP8 | `images/products/gallery/combo-overview.webp` | Tổng quan | Đạt theo kiểm tra trực quan |
| 23 | SP8 | `images/products/gallery/combo-detail.webp` | Chi tiết | Đạt theo kiểm tra trực quan |
| 24 | SP8 | `images/products/gallery/combo-lifestyle.webp` | Không gian sử dụng | Đạt theo kiểm tra trực quan |

### 5.3. Kết quả kiểm tra

Theo kết quả kiểm tra trực quan của Kim Anh, 24 ảnh đều được đánh giá là phù hợp, không ghi nhận lỗi hình ảnh rõ ràng cần thay thế hoặc bổ sung.

Các ảnh được phân nhóm theo đúng tên sản phẩm và vai trò tổng quan, chi tiết, không gian sử dụng. Danh sách đường dẫn được đối chiếu với cấu hình sản phẩm trong `js/products.js`.

**Kết quả:** Đạt về mặt kiểm tra trực quan theo đánh giá của người phụ trách.

### 5.4. Nguồn ảnh và quyền sử dụng

Theo [nhật ký AI về hoàn thiện website và ảnh sản phẩm](../ai-usage/huy/gd1-website-improvements.md), nhóm đã ghi nhận việc sử dụng AI để tạo ảnh minh họa sản phẩm trong thư mục `images/products/gallery/`.

Nhật ký dự án ghi nhận hai đợt tạo ảnh:

- Đợt đầu tạo 9 ảnh WebP minh họa cho các mẫu sản phẩm.
- Đợt tiếp theo bổ sung 15 ảnh WebP để hoàn thiện bộ ảnh cho toàn bộ danh mục.

Tổng cộng là 24 ảnh minh họa được ghi nhận trong nhật ký dự án.

Thông tin nguồn được ghi nhận như sau:

| Nội dung | Ghi nhận |
|---|---|
| Nguồn tạo ảnh | Ảnh minh họa được tạo bằng AI trong quá trình phát triển dự án |
| Tài liệu đối chiếu | [Nhật ký AI về ảnh sản phẩm](../ai-usage/huy/gd1-website-improvements.md) |
| Thư mục lưu ảnh | `images/products/gallery/` |
| Số lượng | 24 ảnh |
| Kiểm tra trực quan | Đạt theo đánh giá của Kim Anh |
| Nguồn ảnh bên ngoài | Không ghi nhận là nguồn chính trong nhật ký tạo ảnh |
| Quyền sử dụng | Cần đối chiếu điều khoản công cụ tạo ảnh và quy định chung của nhóm trước khi xác nhận hoàn tất |

Không ghi nguồn website hoặc tác giả bên ngoài nếu không có bằng chứng cụ thể. Việc ảnh được tạo bằng AI không đồng nghĩa tự động với việc đã hoàn tất xác nhận quyền sử dụng trong mọi trường hợp.

### 5.5. Kết luận rà soát ảnh

Bộ 24 ảnh hiện tại đáp ứng yêu cầu kiểm tra trực quan theo đánh giá của người phụ trách. Không có ảnh nào được đề xuất thay thế hoặc bổ sung tại thời điểm rà soát.

Phần cần tiếp tục xác nhận là điều kiện sử dụng ảnh theo công cụ AI và quy định chung của nhóm. Khi hoàn tất xác nhận này, nhóm có thể cập nhật trạng thái quyền sử dụng trong tài liệu bàn giao.

**Kết quả mục 5:** Đã rà soát trực quan 24 ảnh sản phẩm, ghi nhận đường dẫn, vai trò và nguồn tạo ảnh theo nhật ký dự án. Ảnh đạt về mặt nội dung trực quan; quyền sử dụng được ghi rõ là nội dung cần xác nhận theo quy định nhóm.

---

## 6. Bảng bàn giao và phối hợp

### 6.1. Danh sách nội dung bàn giao

| Nội dung bàn giao | Người tiếp nhận | Mục đích sử dụng |
|---|---|---|
| Danh mục 8 sản phẩm, ID và category | Yến, Quyên, Cường, Vanh | Thống nhất mã sản phẩm giữa các module |
| Khổ in, chất liệu và bố cục | Vanh | Thiết kế Studio và xuất file in |
| Giá cơ bản và phụ kiện | Quyên, Yến, Cường | Hiển thị giá, tính tiền và quản trị |
| Thuộc tính lọc | Quyên, Yến | Triển khai bộ lọc và chuẩn hóa dữ liệu |
| Yêu cầu trang chi tiết sản phẩm | Quyên | Xây dựng giao diện và luồng chuyển sang giỏ |
| Danh sách 24 ảnh | Quyên, Cường, Vanh | Sử dụng ảnh đúng sản phẩm và đúng vị trí |
| Quy tắc QR của SP7 | Huy và thành viên liên quan | Đảm bảo QR đúng phạm vi chia sẻ |
| Quy tắc combo SP8 | Quyên, Vanh, Yến | Giữ hai thiết kế thành phần độc lập |
| Quy tắc tính giá và phụ thu | Quyên, Yến | Đồng bộ giá giữa sản phẩm, giỏ hàng và đơn hàng |

### 6.2. Trạng thái thực hiện

| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| Danh mục 8 sản phẩm | Hoàn thành đặc tả | Giữ nguyên ID 1–8 |
| Khổ in và bố cục | Đã tổng hợp | Đối chiếu tài liệu Studio |
| Quy tắc SP1 không QR | Đã xác định | Không tích hợp QR ở phiên bản đầu |
| Quy tắc SP7 có QR | Đã xác định | Có vùng QR riêng |
| Quy tắc SP6 có đế | Đã xác định | Đế đi kèm, không tính phụ thu riêng |
| Quy tắc combo SP8 | Đã xác định | Hai thiết kế thành phần riêng |
| Giá 8 sản phẩm | Đã tổng hợp | Theo bảng giá tại mục 2 |
| Phụ kiện và phụ thu | Đã tổng hợp | SP5 và SP8 có phụ thu |
| Thuộc tính lọc | Hoàn thành đặc tả | 5 thuộc tính chính |
| Yêu cầu trang sản phẩm | Hoàn thành đặc tả | Có quy tắc chuyển dữ liệu sang giỏ |
| Kiểm tra trực quan 24 ảnh | Đạt theo đánh giá của Kim Anh | Không ghi nhận ảnh cần thay thế |
| Ghi nhận nguồn ảnh | Đã đối chiếu nhật ký AI | [Nhật ký AI về ảnh sản phẩm](../ai-usage/huy/gd1-website-improvements.md) |
| Xác nhận điều kiện quyền sử dụng | Cần xác nhận | Theo điều khoản công cụ và quy định nhóm |
| Cập nhật báo cáo Word | Cần đồng bộ vào đúng mục | Theo mục lục báo cáo của nhóm |
| Kiểm tra tích hợp liên module | Phối hợp các thành viên | Không thay thế kiểm thử thực tế |

### 6.3. Đường dẫn tài liệu liên quan

- Đặc tả sản phẩm: `docs/giai-doan-1/kim-anh-san-pham.md`.
- Đặc tả giỏ hàng và đơn hàng: `docs/giai-doan-1/quyen-gio-hang-don-hang.md`.
- Đặc tả Studio: `docs/giai-doan-1/vanh-thiet-ke-studio.md`.
- Đặc tả QR: `docs/giai-doan-1/huy-qr-trien-khai.md`.
- Cấu hình sản phẩm: `js/products.js`.
- Nhật ký sử dụng AI: [nhật ký AI về ảnh sản phẩm](../ai-usage/huy/gd1-website-improvements.md).
- Kế hoạch giai đoạn 1: `docs/ke-hoach/giai-doan-1.md`.
- Quyết định kỹ thuật dùng chung: `docs/quyet-dinh-ky-thuat.md`.

### 6.4. Kết luận bàn giao

Kim Anh đã tổng hợp đặc tả danh mục 8 sản phẩm, thông tin giá và phụ kiện, thuộc tính lọc, yêu cầu trang chi tiết và danh sách kiểm tra 24 ảnh sản phẩm.

Các nội dung này là đầu vào để Quyên triển khai giao diện mua sắm và giỏ hàng, Yến chuẩn hóa dữ liệu, Vanh đối chiếu quy cách thiết kế, Huy kiểm tra quy tắc QR và Cường sử dụng dữ liệu trong chức năng quản trị.

Những nội dung còn cần xác nhận được ghi rõ trong tài liệu, đặc biệt là điều kiện quyền sử dụng ảnh theo công cụ tạo ảnh và quy định chung của nhóm. Việc hoàn thành đặc tả không đồng nghĩa các chức năng tích hợp đã được kiểm thử hoặc nghiệm thu.

**Trạng thái bàn giao:** Hoàn thành nội dung đặc tả và rà soát trực quan; tiếp tục phối hợp xác nhận quyền sử dụng ảnh, đồng bộ báo cáo Word và kiểm tra tích hợp theo phân công.

---

**Người phụ trách:** Kim Anh  
**Tài liệu:** `docs/giai-doan-1/kim-anh-san-pham.md`  
**Repository:** Memoria-Lab
