# Kim Anh — Đầu vào giai đoạn 1

**Trạng thái: mẫu để thực hiện; chưa xác nhận đặc tả hoàn chỉnh.**

Phần kỹ thuật điền trực tiếp vào các mục dưới. Mỗi bảng trường có tên, nghĩa, kiểu dự kiến, bắt buộc, kiểm tra và ví dụ. Mỗi mục ghi link PR/commit người nhận dùng được.

## 1. Danh sách sản phẩm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Yến, Vanh, Quyên, Cường**

Giữ ID 1–8. Từng sản phẩm có tên, loại, khổ vật lý, chất liệu, số ảnh, cá nhân hóa, QR, chủ đề, mô tả. Sản phẩm 1 không QR; sản phẩm 7 QR; Scrapbook A5 một mặt có đế; combo hai thiết kế 5×15 và 10×15.

**Kết quả cần điền:**

**Bản đối chiếu tạm do Huy bổ sung, chờ Kim Anh xác nhận.** Giữ nguyên `product_id` 1–8 và mã `category` trong dữ liệu hiện tại. Tên, khổ vật lý và phạm vi QR theo quy cách nhóm đã thống nhất. Với các sản phẩm ghi “hiện có”, số ô lấy từ cấu hình trên website để đối chiếu, giới hạn của template Studio chờ Kim Anh và Vanh xác nhận.

| `product_id` | Tên sản phẩm | `category` | Khổ in và thành phần | Ảnh và bố cục | Chất liệu theo mô tả website | Cá nhân hóa và QR |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Photostrip 1×3 – Hàn Quốc | `photostrip` | 5 × 15 cm | 3 ô, một cột | Giấy ảnh bóng hoặc giấy mỹ thuật nhám | Chọn ảnh, mẫu, chữ và sticker. Bản đầu không có QR. |
| 2 | Photostrip 1×4 – Vintage | `photostrip` | 5 × 15 cm | 4 ô, một cột | Giấy ảnh mờ | Ảnh và lời nhắn theo tông vintage. Bản đầu không có QR. |
| 3 | Postcard 2×2 – Y2K | `cards` | 10 × 15 cm, một mặt | 4 ô, bố cục 2×2 | Giấy ảnh | Tùy chỉnh nền, chữ và sticker. Bản đầu không có QR. |
| 4 | Khung tranh Desktop Custom | `frames` | Ảnh 10 × 15 cm, khung để bàn | 1 ô ban đầu, thêm tối đa đến 4 ô. | Khung gỗ MDF, mặt trong suốt | Cá nhân hóa ảnh hoặc bố cục. Bản đầu không có QR. |
| 5 | Thiệp kỷ niệm cá nhân hóa | `cards` | A5, thiệp phẳng in một mặt | 1 ô ảnh mặt trước. | Giấy bìa mỹ thuật | Ảnh và lời chúc. Bản đầu không có QR. |
| 6 | Scrapbook để bàn | `frames` | A5, in một mặt, kèm đế trưng bày | 4 ô ban đầu, thêm tối đa đến 8 ô. | Giấy mỹ thuật nhám | Chọn mẫu, ảnh, chữ và sticker. Bản đầu không có QR. |
| 7 | Dải ảnh + QR Digital Keepsake | `photostrip` | Dải ảnh 5 × 15 cm, có vùng QR | 3 ô ảnh. Vùng QR tách riêng khỏi các ô ảnh. | Giấy ảnh bóng | QR dẫn tới trang kỷ niệm chứa nội dung được phép chia sẻ theo đặc tả của Huy. |
| 8 | Set quà combo Photostrip + Frame | `combo` | Một dải 5 × 15 cm và một ảnh 10 × 15 cm trong khung | 3 ô cho dải và 1 ô cho ảnh khung. Hai thiết kế thành phần riêng. | Dải giấy ảnh bóng và khung gỗ MDF | Đồng bộ phong cách cho hai thành phần. Bản đầu không có QR. |

**Đầu vào cho Vanh:** dùng các ID, loại sản phẩm và khổ in đã được nhóm thống nhất. `photoUploadGroups[].count` là số ô ban đầu của cấu hình đang hiển thị. Với SP4 và SP6, `allowMore` cho biết có thể thêm ảnh. SP4 và SP6 giới hạn lần lượt 4 và 8 ô. Camera, tải ảnh và Studio áp dụng cùng giới hạn theo [bảng template và file in của Vanh](vanh-thiet-ke-studio.md#3-thông-số-mẫu-và-xuất-in). Phần này chưa xác nhận Kim Anh đã bàn giao mục 1.

**Đối chiếu giao diện:** `js/products.js` áp dụng SP1 không QR, SP6 có đế và cùng giới hạn ô ảnh cho SP4/SP6 như bảng trên. Giá, phụ thu và mã biến thể xử lý tại mục 2 khi có dữ liệu được xác nhận.

Đối chiếu [quy cách đã thống nhất](../quyet-dinh-ky-thuat.md#quy-cách-sản-phẩm-để-đối-chiếu), [cấu hình website hiện tại](../../js/products.js) và [bảng template của Vanh](vanh-thiet-ke-studio.md).

## 2. Lựa chọn, giá và phụ kiện

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến, Cường**

### 2.1. Nguyên tắc quản lý lựa chọn và giá

Dữ liệu lựa chọn của sản phẩm cần được quản lý tách biệt với phần mô tả hiển thị. Mỗi lựa chọn phải xác định được sản phẩm áp dụng, mã lựa chọn, thuộc tính thay đổi, giá bán và trạng thái áp dụng.

Hiện tại, danh mục sản phẩm trên website đã có dữ liệu giá hiển thị trong `js/products.js`. Tuy nhiên, các mức giá này chưa được xác nhận là giá bán cuối cùng của nhóm. Vì vậy, không sử dụng trực tiếp các giá trị đang hiển thị làm căn cứ tính tiền chính thức cho giỏ hàng hoặc đơn hàng khi chưa có quyết định chung.

Các khoản phụ thu của phụ kiện cũng chưa được xác nhận. Cần phân biệt phụ kiện đi kèm mặc định với phụ kiện khách có thể chọn mua thêm. Nếu phụ kiện được tính phí, nhóm cần xác định rõ phí được tính theo sản phẩm hay theo đơn hàng.

### 2.2. Bảng lựa chọn và thông tin giá cần quản lý

| Trường dữ liệu | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
|---|---|---|---|---|---|
| `product_id` | ID sản phẩm áp dụng | Integer | Có | Chỉ nhận ID từ 1 đến 8 theo danh mục hiện tại | `1` |
| `option_code` | Mã lựa chọn/biến thể | String | Có khi có biến thể | Duy nhất trong phạm vi sản phẩm; chưa tự tạo mã chính thức khi nhóm chưa thống nhất | `SP1-...` |
| `option_name` | Tên lựa chọn hiển thị | String | Có khi có lựa chọn | Không để trống; tên phải dễ hiểu với khách hàng | `Giấy ảnh bóng` |
| `option_value` | Giá trị cụ thể của lựa chọn | String | Có khi có lựa chọn | Phải thuộc danh sách giá trị được nhóm duyệt | `Bóng` |
| `base_price` | Giá cơ bản của sản phẩm | Decimal / Integer | Có | Không âm; đơn vị VNĐ; chờ xác nhận giá cuối cùng | Chưa xác nhận |
| `option_price` | Giá trị điều chỉnh do lựa chọn | Decimal / Integer | Khi lựa chọn ảnh hưởng giá | Không âm; xác định rõ là cộng thêm hay thay thế giá cơ bản | Chưa xác nhận |
| `accessory_code` | Mã phụ kiện | String | Khi có phụ kiện | Mã duy nhất trong danh mục phụ kiện | Chưa xác nhận |
| `accessory_name` | Tên phụ kiện | String | Khi có phụ kiện | Tên mô tả đúng phụ kiện thực tế | `Hộp quà` |
| `accessory_type` | Cách áp dụng phụ kiện | Enum / String | Khi có phụ kiện | Phân biệt `included` và `optional` | `optional` |
| `accessory_price` | Giá phụ kiện | Decimal / Integer | Khi phụ kiện có tính phí | Không âm; cần xác nhận cách tính | Chưa xác nhận |
| `price_unit` | Đơn vị tính giá | String | Có | Thống nhất theo sản phẩm hoặc theo đơn hàng | `per_product` |
| `is_active` | Trạng thái được phép lựa chọn | Boolean | Có | Chỉ lựa chọn đang hoạt động mới hiển thị cho khách | `true` |

### 2.3. Danh sách lựa chọn và phụ kiện cần xác nhận

| Sản phẩm | Lựa chọn / phụ kiện đang ghi nhận | Cách xử lý dữ liệu | Trạng thái |
|---|---|---|---|
| SP1 – Photostrip 1×3 | Giấy ảnh bóng hoặc giấy mỹ thuật nhám; mẫu, chữ, sticker | Cần xác nhận các lựa chọn có ảnh hưởng giá hay không | Chờ xác nhận |
| SP2 – Photostrip 1×4 | Giấy ảnh mờ; mẫu và lời nhắn | Cần xác nhận có các biến thể giấy khác hay không | Chờ xác nhận |
| SP3 – Postcard 2×2 | Nền, chữ, sticker | Ghi nhận là nội dung cá nhân hóa; chưa xác định phụ thu | Chờ xác nhận |
| SP4 – Khung tranh Desktop Custom | Khung gỗ MDF, mặt trong suốt; số ảnh tùy cấu hình | Cần xác nhận có lựa chọn màu khung/kích thước khác hay không | Chờ xác nhận |
| SP5 – Thiệp kỷ niệm | Phong bì được ghi nhận trong dữ liệu hiện tại | Xác nhận phong bì đi kèm hay là phụ kiện mua thêm và giá tương ứng | Chờ xác nhận |
| SP6 – Scrapbook để bàn | Sổ scrapbook A5 một mặt, có đế trưng bày | Đế trưng bày phải được thể hiện đúng trong mô tả và dữ liệu; chưa tự tách thành phụ kiện tính phí | Chờ xác nhận |
| SP7 – Dải ảnh + QR | QR dẫn tới trang kỷ niệm số | Xác nhận phạm vi nội dung, thời hạn lưu trữ và điều kiện chia sẻ QR | Chờ xác nhận |
| SP8 – Set quà combo | Dải ảnh và ảnh khung; hộp quà được ghi nhận trong dữ liệu hiện tại | Xác nhận hộp quà đi kèm hay mua thêm; giá và cách tính | Chờ xác nhận |

### 2.4. Quy tắc tính giá

Giá hiển thị trên website chỉ là dữ liệu giao diện cho đến khi được nhóm xác nhận. Khi triển khai tính tiền chính thức, backend phải là nơi kiểm tra lại giá sản phẩm, giá lựa chọn và phụ kiện theo dữ liệu đang có hiệu lực.

Công thức dự kiến:

`Thành tiền sản phẩm = Giá cơ bản + Tổng điều chỉnh giá của lựa chọn + Phí phụ kiện tính theo sản phẩm`

`Tổng tiền hàng = Tổng thành tiền của các sản phẩm trong giỏ`

Nếu phụ kiện được tính theo đơn hàng, khoản phí đó phải được cộng riêng ở cấp đơn hàng, không nhân theo số lượng sản phẩm.

Không sử dụng giá do trình duyệt gửi lên làm căn cứ cuối cùng. Backend cần truy xuất giá theo mã sản phẩm và lựa chọn hợp lệ, kiểm tra trạng thái áp dụng rồi tính lại tổng tiền trước khi tạo đơn.

### 2.5. Nội dung cần nhóm xác nhận

- Giá bán cuối cùng của 8 sản phẩm.
- Các lựa chọn nào làm thay đổi giá.
- Phong bì SP5 và hộp quà SP8 là phụ kiện đi kèm hay mua thêm.
- Đế của SP6 có luôn đi kèm sản phẩm hay có lựa chọn khác.
- Phụ kiện tính phí theo từng sản phẩm hay theo toàn đơn.
- Quy tắc làm tròn và đơn vị tiền tệ.
- Người phụ trách cập nhật dữ liệu giá chính thức vào nguồn dữ liệu chung.

**Bàn giao:** Kim Anh cung cấp danh mục lựa chọn và các thông tin giá đã được xác nhận; Quyên sử dụng để xây dựng phần lựa chọn, hiển thị giá và giỏ hàng; Yến đối chiếu cấu trúc dữ liệu; Cường sử dụng cùng mã sản phẩm khi xây dựng chức năng quản trị.

**Trạng thái:** Đã xác định các nhóm thông tin cần quản lý; giá bán, phụ thu và mã biến thể chính thức vẫn chờ nhóm xác nhận.

**Kết quả cần điền:**
**Kết quả:** Đã xây dựng danh mục các lựa chọn, thông tin giá và phụ kiện cần quản lý cho 8 sản phẩm. Các quy tắc tính giá và nguyên tắc kiểm tra giá tại backend đã được mô tả ở mức đặc tả nghiệp vụ. Giá bán chính thức, phụ thu, mã biến thể và cách tính phí phụ kiện vẫn chờ nhóm xác nhận.

**Người phối hợp:** Kim Anh cung cấp thông tin sản phẩm; Quyên phụ trách phần lựa chọn, giá hiển thị và giỏ hàng; Yến đối chiếu cấu trúc dữ liệu; Cường phối hợp phần quản trị sản phẩm.
## 3. Thuộc tính lọc

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến**

### 3.1. Mục tiêu bộ lọc

Bộ lọc sản phẩm giúp khách hàng thu hẹp danh sách theo đặc điểm của sản phẩm vật lý và khả năng chi trả. Bộ lọc cần hoạt động độc lập với tìm kiếm từ khóa và phân loại danh mục.

Năm thuộc tính lọc dự kiến gồm: loại sản phẩm, khổ sản phẩm, chất liệu, khoảng giá và chủ đề. Đây là các thuộc tính được đề xuất cho danh mục Memoria Lab; miền giá trị cuối cùng cần được đối chiếu với dữ liệu sản phẩm đã duyệt.

### 3.2. Bảng đặc tả thuộc tính lọc

| Trường dữ liệu | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
|---|---|---|---|---|---|
| `category` | Loại sản phẩm | String / Enum | Có | Dùng đúng mã danh mục hiện tại, không tự đổi mã | `photostrip` |
| `physical_size` | Khổ vật lý của sản phẩm | String | Có nếu sản phẩm có khổ xác định | Chuẩn hóa cách ghi đơn vị cm, A5; combo có thể có nhiều thành phần | `5x15 cm` |
| `material` | Chất liệu sản phẩm | String / Enum | Có nếu đã xác định | Chỉ ghi chất liệu được mô tả hoặc xác nhận | `Giấy ảnh bóng` |
| `price` | Giá bán được dùng để lọc | Decimal / Integer | Có khi giá đã được xác nhận | Lấy từ dữ liệu giá có hiệu lực; không lấy giá do người dùng tự gửi | Chưa xác nhận |
| `theme` | Chủ đề thiết kế | String / Enum | Có nếu sản phẩm có chủ đề | Chuẩn hóa tên chủ đề; một sản phẩm có thể có nhiều chủ đề | `Vintage` |

### 3.3. Miền giá trị đề xuất

| Thuộc tính | Miền giá trị / cách biểu diễn | Ghi chú |
|---|---|---|
| Loại sản phẩm | `photostrip`, `cards`, `frames`, `combo` | Giữ nguyên mã category hiện tại |
| Khổ sản phẩm | `5 × 15 cm`, `10 × 15 cm`, `A5`, hoặc tổ hợp khổ đối với combo | Combo cần thể hiện cả hai khổ thành phần |
| Chất liệu | Giấy ảnh bóng, giấy ảnh mờ, giấy mỹ thuật nhám, giấy bìa mỹ thuật, khung gỗ MDF | Chỉ áp dụng đúng sản phẩm; cần xác nhận vật liệu cuối cùng |
| Giá | Khoảng giá tối thiểu – tối đa theo VNĐ | Chỉ bật lọc giá chính thức sau khi nhóm duyệt giá |
| Chủ đề | Hàn Quốc, Vintage, Y2K, kỷ niệm, cá nhân hóa và các chủ đề khác được duyệt | Đây là danh sách đề xuất, cần chuẩn hóa với thư viện template |

### 3.4. Quy tắc lọc

1. Bộ lọc loại sản phẩm sử dụng mã `category` hiện có trong dữ liệu, không tạo thêm mã thay thế.
2. Bộ lọc khổ sản phẩm dựa trên khổ in vật lý, không dựa trên kích thước ảnh xem trước trên giao diện.
3. Bộ lọc chất liệu chỉ hiển thị giá trị thực sự áp dụng cho sản phẩm.
4. Bộ lọc giá sử dụng giá bán có hiệu lực. Khi giá chưa được duyệt hoặc không có dữ liệu hợp lệ, không hiển thị sản phẩm với mức giá giả định.
5. Bộ lọc chủ đề có thể hỗ trợ nhiều giá trị trên một sản phẩm nếu sản phẩm thực sự có nhiều mẫu thuộc các chủ đề đó.
6. Khi người dùng chọn nhiều thuộc tính khác nhau, hệ thống kết hợp điều kiện để thu hẹp kết quả. Trong cùng một thuộc tính nhiều lựa chọn, có thể áp dụng điều kiện OR; giữa các thuộc tính áp dụng điều kiện AND.
7. Khi xóa bộ lọc, danh sách sản phẩm trở về trạng thái tương ứng với các điều kiện còn lại.
8. Kết quả lọc phải giữ đúng ID sản phẩm và đường dẫn chi tiết của sản phẩm.

### 3.5. Dữ liệu cần bổ sung và người phối hợp

| Nội dung | Người phối hợp | Kết quả cần có |
|---|---|---|
| Xác nhận khổ, chất liệu và chủ đề từng sản phẩm | Kim Anh, Vanh | Bảng thuộc tính sản phẩm thống nhất |
| Chuẩn hóa danh mục và miền giá trị | Yến | Cấu trúc dữ liệu thống nhất để lưu trữ |
| Hiển thị bộ lọc và kết quả lọc | Quyên | Giao diện và hành vi lọc đúng dữ liệu |
| Kiểm tra dữ liệu quản trị và danh mục | Cường | Dữ liệu sản phẩm có thể quản lý nhất quán |

**Trạng thái:** Đã xác định 5 thuộc tính lọc và quy tắc xử lý dự kiến. Miền giá trị chính thức, đặc biệt là khoảng giá và danh sách chủ đề, cần được xác nhận trước khi xem là dữ liệu hoàn chỉnh.

**Kết quả cần điền:**
**Kết quả:** Đã xác định 5 thuộc tính lọc gồm loại sản phẩm, khổ sản phẩm, chất liệu, giá và chủ đề; đồng thời mô tả kiểu dữ liệu, miền giá trị dự kiến và quy tắc kết hợp điều kiện lọc. Danh sách giá trị chính thức cần được đối chiếu và thống nhất trước khi triển khai hoàn chỉnh.

**Người phối hợp:** Kim Anh và Vanh xác nhận thông tin sản phẩm; Yến chuẩn hóa dữ liệu; Quyên phụ trách giao diện và hành vi lọc.

## 4. Yêu cầu trang sản phẩm

**Loại: GitHub** · **DL: 02/12** · **Bàn giao: Quyên, Yến**

### 4.1. Mục tiêu

Trang chi tiết sản phẩm giúp khách hàng hiểu rõ sản phẩm vật lý, lựa chọn các thông tin cá nhân hóa, kiểm tra giá và chuyển cấu hình hợp lệ sang Custom Studio hoặc giỏ hàng.

Trang cần phân biệt thông tin cố định của sản phẩm với thông tin do khách hàng lựa chọn. Không được coi nội dung mô tả hoặc ghi chú tự do là dữ liệu thay thế cho các lựa chọn có cấu trúc.

### 4.2. Các nhóm thông tin trên trang

| Nhóm thông tin | Nội dung | Nguồn dữ liệu / cách xử lý | Trạng thái |
|---|---|---|---|
| Thông tin cơ bản | Tên, hình ảnh, mã sản phẩm, mô tả | Danh mục sản phẩm theo `product_id` | Có dữ liệu giao diện |
| Phân loại | Mã loại sản phẩm | Dùng `category` hiện tại | Có dữ liệu |
| Quy cách | Khổ in, chất liệu, thành phần | Dữ liệu đặc tả sản phẩm | Cần đối chiếu |
| Giá | Giá cơ bản, điều chỉnh giá, phụ kiện | Dữ liệu giá đã được duyệt | Chờ xác nhận giá |
| Lựa chọn | Mẫu, loại giấy, phụ kiện nếu có | Danh sách lựa chọn hợp lệ của sản phẩm | Cần hoàn thiện |
| Cá nhân hóa | Ảnh, chữ, sticker và nội dung thiết kế | Chuyển sang Studio theo sản phẩm | Theo phạm vi chức năng |
| Số lượng | Số sản phẩm khách muốn mua | Giá trị số nguyên dương | Cần kiểm tra |
| QR | Chức năng QR đối với SP7 | Liên kết trang kỷ niệm theo quy tắc chia sẻ | Chỉ SP7 trong phạm vi đầu |
| Đánh giá | Nội dung đánh giá nếu chức năng được triển khai | Dữ liệu đánh giá hợp lệ | Cần xác nhận trạng thái triển khai |
| Sản phẩm liên quan | Các sản phẩm cùng nhóm hoặc chủ đề | Dữ liệu danh mục | Có thể đề xuất |

### 4.3. Bảng trường dữ liệu và kiểm tra đầu vào

| Trường dữ liệu | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
|---|---|---|---|---|---|
| `product_id` | ID sản phẩm | Integer | Có | Phải tồn tại trong danh mục 1–8 | `1` |
| `category` | Loại sản phẩm | String | Có | Phải trùng mã category của sản phẩm | `photostrip` |
| `quantity` | Số lượng đặt mua | Integer | Có khi thêm giỏ | Số nguyên lớn hơn 0; giới hạn theo quy định hệ thống nếu có | `1` |
| `selected_options` | Các lựa chọn của khách | Object / Array | Theo sản phẩm | Chỉ chấp nhận lựa chọn hợp lệ của sản phẩm | Chưa chốt schema |
| `accessories` | Phụ kiện được chọn | Array | Không | Chỉ nhận phụ kiện được phép áp dụng; kiểm tra trạng thái và giá | `[]` |
| `design_id` | ID thiết kế đã lưu | String / ID | Khi thêm sản phẩm cần thiết kế | Thiết kế phải thuộc người dùng/phiên hợp lệ và đúng sản phẩm | Chưa chốt schema |
| `design_data` | Dữ liệu cấu hình thiết kế | Object | Theo luồng Studio | Chỉ lưu theo cấu trúc Studio được nhóm thống nhất | Chưa chốt schema |
| `qr_enabled` | Trạng thái QR | Boolean | Có thể suy ra theo sản phẩm | Chỉ bật với SP7 trong phạm vi đầu; SP1 không có QR | `false` với SP1 |
| `quantity_price` | Thành tiền theo số lượng | Decimal / Integer | Khi tính giỏ | Backend tính lại; không tin giá gửi từ trình duyệt | Chưa xác nhận |
| `note` | Ghi chú của khách | String | Không | Giới hạn độ dài, loại bỏ nội dung không hợp lệ | `Lời nhắn...` |

Các trường `selected_options`, `design_id` và `design_data` là tên mô tả ở mức đặc tả để giải thích dữ liệu cần trao đổi. Cấu trúc API và tên trường triển khai cuối cùng phải tuân theo tài liệu kiến trúc và quyết định chung của nhóm; không tự ý thêm cột hoặc thay đổi schema chỉ dựa trên bảng này.

### 4.4. Quy trình thao tác của khách hàng

1. Khách truy cập trang danh sách sản phẩm và chọn sản phẩm muốn xem.
2. Hệ thống hiển thị đúng thông tin, hình ảnh, quy cách và trạng thái sản phẩm.
3. Khách lựa chọn các tùy chọn được hỗ trợ, nếu sản phẩm có lựa chọn.
4. Khách nhập số lượng hợp lệ.
5. Nếu sản phẩm hỗ trợ cá nhân hóa, khách chọn thao tác mở Studio hoặc tiếp tục theo luồng phù hợp.
6. Trong Studio, khách chụp ảnh hoặc tải ảnh, chỉnh sửa nội dung trong phạm vi công cụ được hỗ trợ và xem trước.
7. Khách lưu thiết kế hoặc xác nhận thiết kế theo luồng hệ thống.
8. Hệ thống kiểm tra sản phẩm, lựa chọn, số lượng và dữ liệu thiết kế trước khi cho phép thêm giỏ.
9. Backend kiểm tra lại giá và các điều kiện liên quan trước khi cập nhật giỏ hàng.

### 4.5. Yêu cầu đối với nút và trạng thái

| Thành phần | Hành vi mong muốn | Điều kiện / xử lý |
|---|---|---|
| Chọn sản phẩm | Mở đúng trang chi tiết | `product_id` phải tồn tại |
| Chọn mẫu | Cập nhật lựa chọn đang chọn | Chỉ nhận mẫu hợp lệ |
| Tải ảnh / chụp ảnh | Mở chức năng tương ứng | Kiểm tra quyền truy cập và định dạng ảnh |
| Tùy chỉnh thiết kế | Mở đúng Studio và đúng sản phẩm | Không chỉ chuyển tới ô ghi chú |
| Xem trước | Hiển thị bản xem trước thiết kế | Phải phản ánh đúng dữ liệu đang chỉnh sửa |
| Lưu thiết kế | Lưu cấu hình theo phiên/người dùng | Thông báo rõ thành công hoặc lỗi |
| Thêm vào giỏ | Tạo hoặc cập nhật dòng giỏ tương ứng | Kiểm tra dữ liệu, số lượng, giá và thiết kế |
| Tăng/giảm số lượng | Cập nhật số lượng | Không cho phép số lượng bằng 0 hoặc âm |
| Mua ngay | Chuyển đến luồng đặt hàng theo quy định | Chỉ thực hiện khi cấu hình hợp lệ |

### 4.6. Quy tắc đối với giỏ hàng và thiết kế

- Hai cấu hình thiết kế khác nhau phải được quản lý thành hai dòng giỏ riêng, kể cả khi cùng một `product_id`.
- Một dòng giỏ cần liên kết được với sản phẩm, số lượng, lựa chọn và thiết kế tương ứng.
- Khi khách chỉnh sửa thiết kế trong giỏ, hệ thống phải cập nhật đúng cấu hình của dòng giỏ đó.
- Khi đơn hàng đã được tạo, dữ liệu thiết kế của đơn phải được lưu độc lập để việc chỉnh sửa giỏ sau đó không làm thay đổi nội dung đơn cũ.
- Backend phải tính lại giá, phụ phí và voucher theo dữ liệu có hiệu lực.
- Không cho phép thêm giỏ nếu sản phẩm không tồn tại, lựa chọn không hợp lệ hoặc dữ liệu thiết kế bắt buộc bị thiếu.

### 4.7. Trạng thái lỗi và trường hợp đặc biệt

| Trường hợp | Cách xử lý dự kiến |
|---|---|
| Không tìm thấy sản phẩm | Hiển thị thông báo sản phẩm không tồn tại và đường dẫn quay lại danh sách |
| Không tải được ảnh | Hiển thị ảnh thay thế, không làm vỡ bố cục |
| Không có sản phẩm liên quan | Ẩn khu vực hoặc hiển thị thông báo phù hợp |
| Số lượng không hợp lệ | Không cho thêm giỏ, hiển thị hướng dẫn sửa |
| Lựa chọn không còn hiệu lực | Yêu cầu khách chọn lại |
| Studio chưa sẵn sàng | Không hiển thị thông báo hoàn tất giả; hướng dẫn khách theo luồng được hỗ trợ |
| Lưu thiết kế thất bại | Giữ trạng thái đang thao tác nếu có thể và thông báo lỗi |
| Thêm giỏ thất bại | Không báo thành công; giữ thông tin khách đã nhập khi có thể |
| Giá thay đổi | Backend trả giá mới và yêu cầu xác nhận lại trước khi đặt hàng nếu cần |

### 4.8. Quy tắc riêng theo sản phẩm

- SP1 là Photostrip cơ bản, không có QR.
- SP7 là sản phẩm có QR trong phạm vi đầu; QR chỉ dẫn đến trang kỷ niệm và nội dung được phép chia sẻ.
- SP6 là Scrapbook A5 in một mặt và có đế trưng bày.
- SP8 là combo gồm hai thành phần có hai thiết kế riêng: photostrip 5 × 15 cm và ảnh khung 10 × 15 cm.
- SP4 và SP6 có cấu hình cho phép thêm ảnh theo giới hạn tương ứng đã đối chiếu; giới hạn Studio cần được Vanh xác nhận.

**Bàn giao:** Kim Anh cung cấp nội dung sản phẩm, lựa chọn và quy tắc hiển thị; Quyên phối hợp phần thao tác mua hàng, lựa chọn và giỏ; Yến đối chiếu dữ liệu; Cường đối chiếu dữ liệu quản trị.

**Trạng thái:** Đặc tả nghiệp vụ ở mức đầu vào đã được mô tả. Cấu trúc API, schema cuối cùng và tình trạng triển khai từng chức năng phải được kiểm tra với tài liệu kỹ thuật và mã nguồn.

**Kết quả cần điền:**
**Kết quả:** Đã mô tả các nhóm thông tin trên trang sản phẩm, dữ liệu đầu vào, quy trình thao tác của khách hàng, yêu cầu đối với các nút chức năng, quy tắc giỏ hàng và các trường hợp lỗi. Đây là đặc tả nghiệp vụ đầu vào, chưa phải xác nhận toàn bộ chức năng đã được triển khai. Cấu trúc API và schema cuối cùng cần tiếp tục đối chiếu với tài liệu kiến trúc của nhóm.

**Người phối hợp:** Quyên phối hợp phần giao diện mua hàng và giỏ hàng; Yến đối chiếu dữ liệu; Cường đối chiếu phần quản trị.

## 5. Danh sách tài nguyên và nguồn

### 5.1. Mục tiêu kiểm kê

Danh mục tài nguyên hình ảnh cần bảo đảm mỗi sản phẩm có hình ảnh đại diện và hình ảnh gallery phù hợp với nội dung mô tả. Việc kiểm kê phải dựa trên file thực tế trong repository, không chỉ dựa vào tên ảnh trong bảng hoặc ảnh hiển thị trên giao diện.

Theo bảng kiểm kê hiện có, gallery gồm 24 ảnh, dự kiến phân bổ 3 ảnh cho mỗi sản phẩm. Cần mở và kiểm tra từng file để xác nhận đường dẫn, khả năng tải, nội dung ảnh và mức độ phù hợp với sản phẩm.

Việc một ảnh đã tồn tại trong repository không đồng nghĩa nhóm đã xác minh được quyền sử dụng ảnh. Nguồn ảnh và giấy phép sử dụng cần được ghi riêng.

### 5.2. Bảng kiểm kê gallery

| `product_id` | Số ảnh dự kiến đối chiếu | Vai trò ảnh cần có | Nội dung cần kiểm tra | Trạng thái |
|---|---:|---|---|---|
| 1 | 3 | Ảnh đại diện, ảnh cận chi tiết, ảnh minh họa bố cục | Đúng Photostrip 5 × 15 cm, 3 ô, không có QR | Cần đối chiếu file |
| 2 | 3 | Ảnh đại diện, ảnh chi tiết, ảnh minh họa phong cách | Đúng Photostrip 5 × 15 cm, 4 ô, phong cách Vintage | Cần đối chiếu file |
| 3 | 3 | Ảnh đại diện, ảnh bố cục, ảnh chi tiết | Đúng Postcard 10 × 15 cm, bố cục 2 × 2 | Cần đối chiếu file |
| 4 | 3 | Ảnh đại diện, ảnh khung, ảnh minh họa sử dụng | Phải thể hiện đúng khung để bàn và khả năng tùy chỉnh | Cần đối chiếu file |
| 5 | 3 | Ảnh đại diện, ảnh mặt trước, ảnh chi tiết | Đúng thiệp A5 một mặt; đối chiếu phong bì | Cần đối chiếu file |
| 6 | 3 | Ảnh đại diện, ảnh trang scrapbook, ảnh sản phẩm kèm đế | Phải có ảnh thể hiện đế trưng bày | Cần đối chiếu file |
| 7 | 3 | Ảnh đại diện, ảnh dải ảnh, ảnh minh họa QR | Phải thể hiện vùng QR riêng; không nhầm với SP1 | Cần đối chiếu file |
| 8 | 3 | Ảnh combo tổng thể, ảnh photostrip, ảnh khung | Phải thể hiện đủ hai thành phần và hai khổ riêng | Cần đối chiếu file |

### 5.3. Các trường cần quản lý cho từng tài nguyên

| Trường dữ liệu | Ý nghĩa | Kiểu dự kiến | Bắt buộc | Kiểm tra / quy tắc | Ví dụ |
|---|---|---|---|---|---|
| `product_id` | Sản phẩm liên quan | Integer | Có | Phải thuộc danh mục 1–8 | `1` |
| `image_path` | Đường dẫn file ảnh | String | Có | File phải tồn tại, đường dẫn tương đối đúng với repository | `images/...` |
| `image_role` | Vai trò của ảnh | Enum / String | Có | Phân biệt ảnh đại diện, gallery, chi tiết, minh họa | `gallery` |
| `alt_text` | Mô tả thay thế cho ảnh | String | Có | Mô tả đúng nội dung ảnh, không nhồi từ khóa | `Photostrip 5 × 15 cm` |
| `source_name` | Tên nguồn ảnh | String | Có khi xác định được | Ghi tên tác giả/website/đơn vị cung cấp | Chưa xác minh |
| `source_url` | Đường dẫn nguồn | String / URL | Có khi ảnh lấy từ web | URL phải truy cập được và đúng ảnh | Chưa xác minh |
| `license_status` | Tình trạng quyền sử dụng | Enum / String | Có | Ghi rõ đã xác minh, cần xin phép hoặc chưa rõ | `unverified` |
| `is_active` | Trạng thái cho phép hiển thị ảnh | Boolean | Có | Chỉ bật khi file hợp lệ và đã xác minh quyền sử dụng | `false` |
### 5.4. Checklist kiểm tra tài nguyên

- [ ] Đối chiếu đủ 24 ảnh gallery với file thực tế trong repository.
- [ ] Kiểm tra đường dẫn ảnh trong `js/products.js` hoặc nguồn dữ liệu đang được website sử dụng.
- [ ] Kiểm tra ảnh không bị lỗi tải, sai định dạng hoặc sai đường dẫn.
- [ ] Kiểm tra ảnh đại diện đúng sản phẩm và không bị gán nhầm ID.
- [ ] Kiểm tra ảnh SP6 thể hiện đúng sản phẩm có đế trưng bày.
- [ ] Kiểm tra ảnh SP8 thể hiện đầy đủ hai thành phần của combo.
- [ ] Kiểm tra SP7 có hình ảnh minh họa QR đúng phạm vi.
- [ ] Kiểm tra logo, hình ảnh liên hệ và các tài nguyên dùng chung.
- [ ] Ghi nguồn và tình trạng giấy phép của từng ảnh.
- [ ] Thay ảnh không phù hợp bằng ảnh được phép sử dụng và cập nhật lại đường dẫn.
- [ ] Kiểm tra lại giao diện sau khi thay ảnh ở cả desktop và mobile.

### 5.5. Nguyên tắc về nguồn và quyền sử dụng

Không tự ghi một ảnh là ảnh tự chụp, ảnh được cấp phép hoặc ảnh miễn phí nếu chưa có căn cứ. Đối với ảnh lấy từ website bên ngoài, cần ghi URL nguồn và điều kiện sử dụng tương ứng. Đối với ảnh do thành viên tự tạo hoặc chụp, cần ghi người cung cấp và xác nhận quyền sử dụng trong dự án.

Nếu chưa xác minh được nguồn hoặc quyền sử dụng, trạng thái phải là `unverified` hoặc “Chưa xác minh”, không đưa ra kết luận đã đủ quyền sử dụng.

### 5.6. Bàn giao tài nguyên

| Nội dung | Người phối hợp | Kết quả cần có |
|---|---|---|
| Đối chiếu sản phẩm và ảnh | Kim Anh | Danh sách ảnh đúng với 8 sản phẩm |
| Kiểm tra bố cục và file in | Vanh | Xác nhận ảnh minh họa phù hợp quy cách |
| Kiểm tra ảnh hiển thị trên giao diện | Quyên | Gallery và ảnh đại diện hiển thị đúng |
| Kiểm tra tài nguyên dùng chung | Cường | Logo, liên hệ và ảnh quản trị đúng đường dẫn |
| Kiểm tra nguồn và quyết định kỹ thuật | Huy | Ghi nhận nguồn, quyền sử dụng và thay đổi cần thống nhất |

**Trạng thái:** Có danh mục kiểm kê 24 ảnh để đối chiếu. Chưa kết luận toàn bộ ảnh đã đạt yêu cầu về nội dung, đường dẫn và quyền sử dụng cho đến khi hoàn thành checklist trên.

## Xác nhận bàn giao

| Sản phẩm | Link/commit | Người nhận | Dùng từ ngày | Phần còn thiếu |
|---|---|---|---|---|
| Danh mục 8 sản phẩm | Chờ tạo PR/commit | Yến, Vanh, Quyên, Cường | Sau khi được duyệt | Xác nhận lần cuối quy cách và giới hạn Studio |
| Lựa chọn, giá và phụ kiện | Chờ tạo PR/commit | Quyên, Yến, Cường | Sau khi nhóm duyệt giá | Giá bán, phụ thu và mã biến thể |
| Năm thuộc tính lọc | Chờ tạo PR/commit | Quyên, Yến | Sau khi nhóm duyệt | Miền giá trị chính thức và dữ liệu giá |
| Yêu cầu trang sản phẩm | Chờ tạo PR/commit | Quyên, Yến | Sau khi thống nhất API | Đối chiếu schema và trạng thái chức năng |
| Danh sách tài nguyên và nguồn | Chờ tạo PR/commit | Quyên, Cường, Huy | Sau khi kiểm tra ảnh | Nguồn ảnh, quyền sử dụng và ảnh cần thay |
| Nội dung báo cáo Word | Cập nhật link đúng mục sau khi hoàn thiện | Nhóm | Sau khi kiểm tra | Ảnh minh chứng, nguồn và đối chiếu hiện trạng |

## Nơi lập trình sau khi bàn giao đặc tả

Đọc [bản đồ file mới](../architecture/file-map.md). Các điểm nối đã ghi vẫn giữ; xử lý đặt ở tệp con theo trách nhiệm. Người nhận đặc tả không tự đổi cấu trúc dữ liệu/API khi tách file. Hạn và mục báo cáo giữ theo phân công.
