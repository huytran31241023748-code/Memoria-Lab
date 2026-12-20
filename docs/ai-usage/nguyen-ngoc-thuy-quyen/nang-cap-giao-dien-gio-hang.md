# Khai báo sử dụng AI – Nâng cấp giao diện và trải nghiệm giỏ hàng

- Người thực hiện: Nguyễn Ngọc Thuý Quyên
- Công cụ hỗ trợ: ChatGPT, Codex.
- Thời gian sử dụng: 18/12/2026 – 19/12/2026.
- Dự án: Memoria Lab.
- Phạm vi: Hoàn thiện giao diện giỏ hàng, ví mã giảm giá, sản phẩm gợi ý, giao diện Giáng Sinh và thanh tiến trình mua hàng.

## 1. Mục đích sử dụng AI

Sử dụng AI để hỗ trợ phân tích mã nguồn hiện có, đề xuất phương án cải thiện giao diện, viết và chỉnh sửa HTML, CSS, JavaScript, bổ sung API đọc danh sách mã giảm giá và hỗ trợ kiểm thử các chức năng liên quan.

Các yêu cầu về bố cục, màu sắc, nội dung hiển thị, hiệu ứng, hành vi tương tác và trải nghiệm người dùng được Quyên đưa ra, đối chiếu với giao diện thực tế và điều chỉnh qua nhiều lần thử.

## 2. Nội dung có AI hỗ trợ

### 2.1. Nâng cấp giao diện giỏ hàng

- Điều chỉnh bố cục danh sách sản phẩm và khung Tổng kết đơn hàng theo từng kích thước màn hình.
- Tối ưu giao diện responsive trên máy tính, máy tính bảng và điện thoại.
- Điều chỉnh kích thước ảnh sản phẩm, bổ sung viền trắng và bóng đổ.
- Căn chỉnh checkbox theo tâm ảnh sản phẩm.
- Sắp xếp các nút Chỉnh sửa và Sửa tùy chọn, điều chỉnh khoảng cách và kích thước.
- Cải thiện cách hiển thị đơn giá, số lượng, thành tiền và trạng thái hoàn thiện sản phẩm.
- Bổ sung giao diện chờ tải dữ liệu (skeleton loading).
- Cải thiện hiệu ứng khi rê chuột, nhấn nút và thao tác bằng bàn phím.

### 2.2. Cải thiện thao tác sản phẩm trong giỏ

- Thiết kế lại hộp thoại xác nhận xóa sản phẩm, bổ sung ảnh, tên sản phẩm và nút đóng.
- Cho phép đóng hộp thoại khi nhấn ra ngoài và giữ nguyên sản phẩm.
- Bổ sung xác nhận xóa khi nhấn nút giảm tại số lượng 1.
- Cải thiện thông báo sau khi xóa sản phẩm và điều chỉnh thời gian hiển thị.
- Hỗ trợ giới hạn nhập số nguyên dương từ 1 đến 99.
- Hiển thị bàn phím số trên điện thoại và thông báo lỗi ngay dưới ô số lượng.
- Điều chỉnh thông báo khi khách hàng chưa hoàn thiện sản phẩm hoặc chưa chọn được sản phẩm để mua hàng.
- Khắc phục hiện tượng thông báo thêm sản phẩm hiển thị sai vị trí ở chân trang.

### 2.3. Tổng kết đơn hàng và phí vận chuyển

- Điều chỉnh giao diện Tổng kết đơn hàng và cách trình bày các khoản tiền.
- Hiển thị phí vận chuyển tạm tính 30.000 đồng và giải thích mức phí thực tế theo khu vực.
- Cải thiện thanh tiến trình miễn phí vận chuyển.
- Đổi tên nút Thanh toán trong khung tổng kết thành Mua hàng.
- Bổ sung khung tổng kết cố định khi cuộn trên máy tính và thanh thao tác cố định ở cuối màn hình điện thoại.
- Điều chỉnh nội dung hướng dẫn đăng nhập, lựa chọn sản phẩm và áp dụng mã giảm giá.

### 2.4. Bổ sung ví mã giảm giá

- Hỗ trợ xây dựng API GET /api/vouchers/available để đọc danh sách mã giảm giá theo tài khoản khách hàng.
- Hỗ trợ viết model, service, controller, route và cập nhật module manifest.
- Xây dựng truy vấn SQL chỉ đọc, tham số hóa mã người dùng và thống kê lượt sử dụng voucher.
- Phân loại mã còn khả dụng, mã hết hạn, mã hết lượt và mã khách hàng đã sử dụng hết lượt.
- Hiển thị điều kiện áp dụng, hạn sử dụng, số tiền tiết kiệm và tỷ lệ sử dụng.
- Bổ sung nhãn Tốt nhất cho mã có mức ưu đãi phù hợp.
- Thiết kế danh sách voucher dạng thu gọn và popup phóng to.
- Cho phép chọn và bỏ chọn voucher bằng cách nhấn lại.
- Cải thiện nội dung thông báo lỗi khi nhập mã giảm giá.
- Hỗ trợ viết kiểm thử cho API danh sách voucher.

Việc xác định tính hợp lệ và số tiền giảm của voucher tiếp tục sử dụng cơ chế kiểm tra hiện có của backend.

### 2.5. Sản phẩm gợi ý và popup xem nhanh

- Nâng cấp giao diện mục Có thể bạn cũng thích.
- Bổ sung hiệu ứng nổi khi rê chuột qua thẻ sản phẩm.
- Hỗ trợ vuốt ngang danh sách sản phẩm trên điện thoại.
- Bổ sung nút phóng to và popup xem nhanh sản phẩm.
- Hỗ trợ chuyển ảnh khi rê chuột qua ảnh thu nhỏ.
- Hỗ trợ lựa chọn thuộc tính, số lượng, thêm vào giỏ và chuyển sang giao diện thiết kế sản phẩm.

### 2.6. Giao diện giỏ hàng trống

- Thiết kế lại giao diện giỏ hàng trống với hình minh họa hộp quà.
- Điều chỉnh hiệu ứng đóng, mở hộp quà để phù hợp với trạng thái giỏ hàng trống.
- Tối ưu kích thước hình minh họa và khoảng cách giữa các thành phần.
- Bổ sung hướng dẫn và hai nút điều hướng Xem sản phẩm, Chụp ảnh sáng tạo.

### 2.7. Trang trí giao diện Giáng Sinh

- Bổ sung hiệu ứng tuyết rơi cho giỏ hàng và giỏ hàng trống, đồng bộ với trang chủ.
- Thêm nhành lá Giáng Sinh cạnh tiêu đề Giỏ hàng.
- Trang trí lớp tuyết trên nút Mua hàng.
- Trang trí các thẻ sản phẩm gợi ý theo từng mã sản phẩm.
- Tái sử dụng tài nguyên hình ảnh và hiệu ứng hiện có của dự án.
- Hỗ trợ tùy chọn giảm chuyển động trên thiết bị của người dùng.

### 2.8. Thanh tiến trình mua hàng

- Thiết kế thanh tiến trình gồm ba bước Giỏ hàng – Thanh toán – Hoàn tất.
- Hiển thị dấu tích trắng trên nền hồng cho các bước đã đạt.
- Hiển thị số bước trên nền trắng, viền hồng cho các bước chưa đạt.
- Điều chỉnh đường nối, khoảng cách, kích thước và tỷ lệ theo màn hình.
- Đồng bộ trạng thái tiến trình giữa trang giỏ hàng, thanh toán và kết quả đơn hàng.
- Gắn trạng thái Hoàn tất với kết quả thanh toán thành công.

## 3. Các tệp và module có AI hỗ trợ

### Frontend

- `cart.html`
- `checkout.html`
- `order-result.html`
- `css/cart.css`
- `js/cart/server-cart.js`
- `js/cart/voucher-wallet.js`
- `js/cart/quick-view.js`
- `js/cart/snowfall.js`
- `js/shared/voucher-view.js`
- `js/shared/order-steps.js`
- `js/checkout/result.js`

### Backend

- `backend/src/models/vouchers/available.model.js`
- `backend/src/services/vouchers/available.service.js`
- `backend/src/controllers/vouchers/available.controller.js`
- `backend/src/controllers/vouchers.controller.js`
- `backend/src/routes/vouchers.routes.js`
- `backend/src/module-manifest.json`

### Kiểm thử

- `backend/tests/vouchers-available.test.js`
- Hỗ trợ chạy và phân tích kết quả các bộ kiểm thử giỏ hàng, checkout, frontend và hợp đồng route hiện có.

## 4. Một số prompt tiêu biểu

Các prompt dưới đây được tổng hợp và biên soạn từ quá trình trao đổi thực tế với AI.

### Prompt 1 – Tối ưu giao diện responsive

> Điều chỉnh giao diện giỏ hàng để giữ bố cục ổn định khi thay đổi kích thước màn hình. Thu nhỏ các thành phần theo tỷ lệ phù hợp, hạn chế tên sản phẩm và các nút thao tác bị xuống dòng. Không thay đổi logic giỏ hàng.

### Prompt 2 – Cải thiện thao tác xóa sản phẩm

> Nâng cấp hộp thoại xác nhận xóa sản phẩm, hiển thị ảnh và tên sản phẩm, bổ sung nút đóng và cho phép nhấn ra ngoài để hủy. Khi số lượng còn một, nhấn nút giảm cũng hiển thị hộp thoại xác nhận xóa.

### Prompt 3 – Kiểm soát số lượng

> Chỉ cho phép nhập số nguyên dương trong ô số lượng, chặn các ký hiệu không hợp lệ, hiển thị bàn phím số trên điện thoại và báo lỗi khi nhập quá 99. Giữ nguyên cách gửi số lượng lên server.

### Prompt 4 – Xây dựng ví mã giảm giá

> Bổ sung danh sách mã giảm giá cho giỏ hàng, hiển thị hạn sử dụng, điều kiện áp dụng, lượt sử dụng và mức tiết kiệm. Cho phép khách chọn hoặc bỏ chọn voucher, mở popup xem chi tiết và đánh dấu mã tốt nhất. Sử dụng API hiện có để xác định số tiền giảm.

### Prompt 5 – Nâng cấp sản phẩm gợi ý

> Bổ sung hiệu ứng khi rê chuột qua thẻ sản phẩm, hỗ trợ vuốt ngang trên điện thoại và popup xem nhanh sản phẩm. Khi rê chuột qua từng ảnh thu nhỏ thì tự động thay đổi ảnh chính.

### Prompt 6 – Trang trí Giáng Sinh

> Thêm hiệu ứng tuyết rơi giống trang chủ trên trang giỏ hàng và giỏ trống. Trang trí lớp tuyết trên nút Mua hàng và các chi tiết Giáng Sinh tương ứng với từng sản phẩm trong mục Có thể bạn cũng thích.

### Prompt 7 – Thanh tiến trình mua hàng

> Thiết kế thanh tiến trình gồm ba bước Giỏ hàng, Thanh toán và Hoàn tất. Bước đã đạt chuyển thành dấu tích trên nền hồng, bước chưa đạt có nền trắng viền hồng. Bố trí số và chữ cùng hàng ngang, căn giữa và giữ tỷ lệ phù hợp trên các màn hình.

## 5. Phần do người thực hiện quyết định và điều chỉnh

Quyên trực tiếp đưa ra yêu cầu, cung cấp hình ảnh tham khảo, kiểm tra giao diện và quyết định các nội dung sau:

- Bố cục, màu sắc, khoảng cách, kích thước và tỷ lệ hiển thị của từng thành phần.
- Cách bố trí ảnh, giá tiền, số lượng và nút thao tác trên điện thoại.
- Nội dung các thông báo, hướng dẫn và tên nút chức năng.
- Cách tương tác khi xóa sản phẩm, chọn sản phẩm và thay đổi số lượng.
- Cách hiển thị, lựa chọn và bỏ chọn voucher.
- Mức phí vận chuyển tạm tính hiển thị cho khách hàng.
- Hình thức trang trí Giáng Sinh và hiệu ứng hộp quà trong giỏ trống.
- Bố cục và trạng thái hiển thị của thanh tiến trình mua hàng.
- Yêu cầu giữ nguyên các quy tắc nghiệp vụ, giới hạn số lượng, cách tính tiền và cơ chế kiểm tra thanh toán hiện có.
- Yêu cầu hoàn tác hoặc điều chỉnh lại những phương án giao diện chưa phù hợp sau khi xem kết quả.

AI hỗ trợ triển khai mã nguồn theo yêu cầu và phân tích phương án xử lý. Người thực hiện chịu trách nhiệm lựa chọn, rà soát và quyết định nội dung đưa vào mã nguồn bàn giao.

## 6. Cách kiểm tra và kết quả

### 6.1. Kiểm tra giao diện

- Đối chiếu giao diện thực tế với hình ảnh tham khảo trong quá trình chỉnh sửa.
- Kiểm tra cách hiển thị giỏ hàng trống và giỏ hàng có sản phẩm.
- Kiểm tra bố cục khi thay đổi chiều rộng màn hình.
- Kiểm tra sản phẩm đã hoàn thiện và chưa hoàn thiện.
- Rà soát các thao tác chọn sản phẩm, tăng giảm số lượng, xóa sản phẩm và hiển thị voucher.
- Điều chỉnh lại những thành phần bị xuống dòng, lệch vị trí hoặc chưa phù hợp với kích thước màn hình.

### 6.2. Kiểm thử tự động

Công cụ AI hỗ trợ chạy lệnh kiểm thử trên môi trường local ngày 19/12/2026.

    node --test backend/tests/cart-ui.test.js backend/tests/checkout.test.js backend/tests/frontend.test.js backend/tests/vouchers-available.test.js backend/tests/route-contracts.test.js

Kết quả ghi nhận:

| Nội dung | Số lượng |
|---|---:|
| Tổng số ca kiểm thử | 73 |
| Đạt | 70 |
| Không đạt | 3 |
| Bỏ qua | 0 |

Ba ca kiểm thử chưa đạt gồm:

- Nội dung hướng dẫn đăng nhập khác với nội dung được lưu trong bộ kiểm thử.
- Nội dung hướng dẫn lựa chọn sản phẩm đã hoàn thiện khác với nội dung được lưu trong bộ kiểm thử.
- Giá trị kiểm tra bản chuẩn HTML của trang giỏ hàng chưa khớp với giao diện sau chỉnh sửa.

Các ca trên cần được rà soát và cập nhật sau khi nhóm xác nhận nội dung giao diện mới.

### 6.3. Kiểm tra mô phỏng bổ sung

- Kiểm tra hiệu ứng tuyết rơi với 45 bông tuyết trên màn hình lớn.
- Kiểm tra hiệu ứng tuyết rơi với 28 bông tuyết trên màn hình nhỏ.
- Kiểm tra ngừng tạo tuyết khi thiết bị bật chế độ giảm chuyển động.
- Kiểm tra trạng thái thanh tiến trình tại giỏ hàng, thanh toán và kết quả đơn hàng.

Các kiểm tra trên sử dụng môi trường DOM mô phỏng.

## 7. Giới hạn và nội dung cần kiểm tra thêm

- Chưa xử lý dứt điểm ba ca kiểm thử chưa đạt.
- Chưa kiểm thử hồi quy toàn bộ giao diện trên các thiết bị di động thực tế và nhiều trình duyệt.
- Chưa xác minh đầy đủ API danh sách voucher với cơ sở dữ liệu SQL Server thật trong lần kiểm thử này.
- Chưa kiểm thử toàn bộ luồng giao dịch VNPay Sandbox sau khi bổ sung thanh tiến trình mua hàng.
- Chưa xác nhận kết quả triển khai trên môi trường production.
- Cần đối chiếu các tệp thực tế trong pull request với phạm vi thay đổi trước khi hợp nhất vào nhánh chính.

## 8. Bảo mật và trách nhiệm sử dụng AI

- Không đưa mật khẩu, API key, chuỗi kết nối cơ sở dữ liệu, nội dung file `.env` hoặc dữ liệu cá nhân của khách hàng vào tài liệu bàn giao.
- Giữ nguyên cơ chế xác thực, phân quyền và kiểm tra dữ liệu phía backend.
- Các chức năng liên quan đến voucher, giá tiền và thanh toán tiếp tục sử dụng kết quả xác nhận từ hệ thống backend.
- Nội dung do AI hỗ trợ được người thực hiện rà soát, điều chỉnh và kiểm chứng trong phạm vi đã khai báo.
- Người thực hiện chịu trách nhiệm đối với phần mã nguồn và nội dung bàn giao của mình.
