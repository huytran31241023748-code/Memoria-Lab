# AI Usage Declaration – Giai đoạn 2

**Họ và tên:** Nguyễn Hoàng Kim Anh  
**Giai đoạn:** 2  
**Phạm vi công việc:** API sản phẩm, giao diện sản phẩm và thành phần chung

## 1. Công việc có sử dụng AI hỗ trợ

Trong giai đoạn 2, tôi sử dụng công cụ AI để hỗ trợ phân tích yêu cầu kỹ thuật, xây dựng và rà soát API sản phẩm, kết nối dữ liệu backend với giao diện, xử lý các thành phần giao diện dùng chung và biên tập nội dung báo cáo kỹ thuật.

### 1.1. Xây dựng và rà soát API sản phẩm

AI được sử dụng để hỗ trợ:
- Phân tích cấu trúc dữ liệu của tám sản phẩm và các lựa chọn đã thống nhất từ giai đoạn 1.
- Đề xuất cách tổ chức API lấy danh sách sản phẩm và thông tin chi tiết sản phẩm.
- Hỗ trợ xây dựng hoặc rà soát hàm tra cứu giá hợp lệ theo sản phẩm và lựa chọn.
- Kiểm tra các trường hợp mã sản phẩm hoặc lựa chọn không tồn tại.
- Rà soát cách tổ chức dữ liệu trả về để các thành viên khác có thể sử dụng khi tích hợp checkout và các chức năng liên quan.
- Hỗ trợ trình bày ví dụ sử dụng API trong tài liệu `docs/api/README.md`.

Tôi trực tiếp xem xét cấu trúc dữ liệu, đối chiếu với yêu cầu dự án và kiểm tra tính phù hợp của API trước khi bàn giao cho các thành viên sử dụng.

### 1.2. Xây dựng và kết nối giao diện sản phẩm

AI hỗ trợ phân tích và rà soát các phần giao diện thuộc phạm vi:
- `products.html`: trang danh sách sản phẩm.
- Tám trang `product-detail*.html`: các trang chi tiết sản phẩm.
- `css/products.css`: định dạng giao diện danh sách sản phẩm.
- `css/product-detail.css`: định dạng giao diện chi tiết sản phẩm.
- Các tệp JavaScript liên quan đến hiển thị, lấy dữ liệu và xử lý lựa chọn sản phẩm.

AI hỗ trợ:
- Phân tích luồng lấy dữ liệu từ API và hiển thị lên giao diện.
- Đề xuất cách xử lý trạng thái tải dữ liệu, danh sách rỗng và lỗi khi truy vấn.
- Rà soát cách hiển thị hình ảnh, mô tả, thông số, giá và lựa chọn sản phẩm.
- Kiểm tra sự thống nhất giữa dữ liệu sản phẩm và nội dung được hiển thị.
- Hỗ trợ rà soát các tương tác cơ bản như hover và trạng thái nút.

Tôi trực tiếp kiểm tra và điều chỉnh kết quả theo cấu trúc dự án, dữ liệu sản phẩm và yêu cầu giao diện đã thống nhất.

### 1.3. Xây dựng các thành phần giao diện dùng chung

AI được sử dụng để hỗ trợ đề xuất, rà soát và chuẩn hóa các thành phần dùng chung, tập trung vào:
- Trạng thái hover và focus.
- Trạng thái nút bị vô hiệu hóa (disabled).
- Trạng thái nút đang gửi hoặc đang xử lý.
- Menu và thông báo cơ bản.
- Các tiện ích JavaScript có thể tái sử dụng trong `js/components/`.

Đối với các phần thuộc phạm vi phụ trách, tôi rà soát CSS chính trong `css/style.css` và cân nhắc tách các xử lý tương tác tái sử dụng vào `js/components/interactions.js`.

AI hỗ trợ giải thích cách sử dụng class, cách gọi tiện ích và cách áp dụng vào từng trang. Tôi chịu trách nhiệm kiểm tra tính phù hợp trước khi công bố hướng dẫn để các thành viên khác sử dụng.

### 1.4. Đối chiếu giao diện với thiết kế Figma

AI hỗ trợ lập danh sách các nội dung cần rà soát khi so sánh giao diện với thiết kế, bao gồm:
- Bố cục và thành phần trên từng trang sản phẩm.
- Hình ảnh và đường dẫn liên kết.
- Thông tin mô tả, giá và lựa chọn sản phẩm.
- Các tương tác cơ bản và trạng thái hiển thị.

Tôi trực tiếp đối chiếu giao diện với frame Figma tương ứng, ghi nhận các điểm chưa khớp và chuyển nhận xét cho thành viên phụ trách thiết kế hoặc tích hợp.

Các yêu cầu về lọc đầy đủ, review, trang chủ và tinh chỉnh hiệu ứng toàn bộ giao diện được tiếp tục xử lý ở giai đoạn 3, không gộp vào phạm vi hoàn thành của giai đoạn 2.

## 2. Hỗ trợ biên tập nội dung báo cáo Word

AI được sử dụng để hỗ trợ sắp xếp nội dung theo đề cương, giải thích luồng xử lý kỹ thuật và biên tập các mục báo cáo được phân công.

### 2.1. Mục 2.3.1. Luồng hiển thị và tra cứu sản phẩm – Product

AI hỗ trợ hệ thống hóa nội dung về luồng hiển thị sản phẩm ở phiên bản nền, bao gồm:
- Vai trò của `products.js`.
- Cách render danh sách sản phẩm.
- Cách lọc và tra cứu thông tin sản phẩm.
- Luồng mở và hiển thị trang chi tiết.
- Kết quả hiển thị trên giao diện.

Tôi phân biệt rõ chức năng của phiên bản nền với API SQL mới được xây dựng ở giai đoạn 2, tránh mô tả nhầm chức năng mới thành chức năng đã có từ đầu. Nội dung được chuẩn bị để Yến tổng hợp phần 2.3.4 trong giai đoạn 3.

### 2.2. Mục 3.5.1.4. Kết nối dữ liệu sản phẩm và khuyến mãi từ backend

AI hỗ trợ biên tập nội dung về quá trình kết nối dữ liệu sản phẩm từ backend đến giao diện, làm rõ vai trò của API và dữ liệu trả về.

Phần khuyến mãi được xác định là nội dung bổ sung khi chức năng tương ứng hoàn thiện, không tự khẳng định đã triển khai nếu chưa có căn cứ.

### 2.3. Mục 3.5.2.1. Hiển thị danh mục và dữ liệu sản phẩm

AI hỗ trợ trình bày luồng lấy dữ liệu từ API, hiển thị danh sách sản phẩm và các trạng thái giao diện:
- Đang tải dữ liệu.
- Không có dữ liệu.
- Xảy ra lỗi khi lấy dữ liệu.

Tôi kiểm tra nội dung mô tả theo cách triển khai thực tế của giao diện và API.

### 2.4. Mục 3.5.3.1. Thư viện ảnh, mô tả và thông số sản phẩm

AI hỗ trợ sắp xếp nội dung về dữ liệu hình ảnh, mô tả, thông số sản phẩm và trách nhiệm của các tệp giao diện liên quan.

Tôi đối chiếu với cấu trúc sản phẩm và tài nguyên thực tế để tránh đưa vào báo cáo những thông tin chưa được triển khai hoặc chưa được xác minh.

### 2.5. Mục 3.5.3.2. Lựa chọn biến thể, số lượng và xác định giá

AI hỗ trợ phân tích mối quan hệ giữa lựa chọn sản phẩm, số lượng và giá bán, đồng thời làm rõ sự khác nhau giữa:
- Giá được hiển thị trên giao diện.
- Giá được backend kiểm tra và xác nhận theo lựa chọn hợp lệ.

Tôi rà soát cách diễn giải để báo cáo phản ánh đúng vai trò của giao diện và backend, không đồng nhất giá hiển thị với kết quả xác nhận giá từ hệ thống.

### 2.6. Mục 3.5.4. Chuẩn hóa dữ liệu và quy cách tám sản phẩm

AI hỗ trợ hệ thống hóa các quy tắc dữ liệu của tám sản phẩm và cách trình bày trong báo cáo, tập trung vào:
- Thông tin QR của sản phẩm 7.
- Phụ kiện đế đi kèm Scrapbook.
- Hai thiết kế trong sản phẩm combo.
- Sự thống nhất giữa dữ liệu sản phẩm và thông tin hiển thị.

Tôi chịu trách nhiệm đối chiếu với dữ liệu và kết quả kiểm tra thực tế. Nội dung về dữ liệu đã đưa vào hệ thống chỉ được xác nhận trong phạm vi có bằng chứng tương ứng.

### 2.7. Các mục 3.4.1–3.4.3. Thành phần giao diện dùng chung

AI hỗ trợ biên tập nội dung về các thành phần thực sự đã sửa hoặc xây dựng, bao gồm:
- Header, menu và điều hướng.
- Footer và thông tin kết nối.
- Thẻ sản phẩm.

Tôi kiểm tra phạm vi triển khai thực tế trước khi đưa nội dung vào báo cáo, không mô tả các thành phần chưa hoàn thành như kết quả đã có.

## 3. Mục đích sử dụng AI

AI được sử dụng nhằm:
- Hỗ trợ phân tích yêu cầu và thiết kế luồng API sản phẩm.
- Hỗ trợ rà soát logic tra cứu sản phẩm, lựa chọn và xác định giá.
- Hỗ trợ kết nối dữ liệu backend với giao diện sản phẩm.
- Đề xuất cách xử lý các trạng thái tải, rỗng và lỗi.
- Chuẩn hóa các thành phần giao diện có khả năng tái sử dụng.
- Hỗ trợ đối chiếu giao diện với thiết kế Figma.
- Hỗ trợ biên tập báo cáo kỹ thuật theo đúng phạm vi công việc.

## 4. Phần việc do cá nhân thực hiện và kiểm tra

Tôi trực tiếp phụ trách các phần việc thuộc API sản phẩm, giao diện danh sách và chi tiết sản phẩm, CSS và tiện ích dùng chung theo phạm vi được phân công.

Tôi xem xét các đề xuất từ AI, chỉnh sửa mã nguồn cho phù hợp với cấu trúc dự án, phối hợp với các thành viên khi bàn giao API và giao diện, đồng thời kiểm tra kết quả trước khi đưa vào nhánh làm việc chung.

Đối với báo cáo Word, tôi chịu trách nhiệm đối chiếu nội dung với mã nguồn, dữ liệu và trạng thái triển khai thực tế. AI không thay thế việc kiểm tra mã nguồn, chạy thử chức năng, đối chiếu Figma hoặc xác nhận kết quả tích hợp.

## 5. Cam kết

Tôi sử dụng AI như công cụ hỗ trợ trong quá trình phân tích, lập trình, rà soát và biên tập tài liệu. Tôi chịu trách nhiệm kiểm tra, chỉnh sửa và xác nhận các nội dung cuối cùng trước khi bàn giao cho nhóm.

Tôi không xem mã nguồn, kết quả kiểm thử hoặc nội dung do AI đề xuất là kết quả đã được xác minh nếu chưa trực tiếp đối chiếu với dự án và bằng chứng triển khai phù hợp.
