# CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI

> Đây là bản lưu theo mốc soạn ban đầu. Xem [bảng phân công theo mục lục Word đã chốt](bao-cao/phan-cong-muc-luc.csv) để tra số mục và người tổng hợp. Tra [tài liệu báo cáo của nhóm](https://docs.google.com/document/d/1OA-6P-NfmzZyJkQfp0_NhvKO3G6dSDFcY-z3MUUBN4w/edit) để lấy thứ tự mục và phụ lục khi nộp. Phần COD và duyệt lại thiết kế bên dưới thuộc phạm vi trước khi điều chỉnh.

## 1.1. Lý do lựa chọn đề tài

## 1.2. Mục tiêu đề tài

## 1.3. Đối tượng nghiên cứu và đối tượng sử dụng

## 1.4. Phạm vi thực hiện

## 1.5. Phương pháp thực hiện

# CHƯƠNG 2. PHÂN TÍCH HỆ THỐNG

## 2.1. Phân tích các website tương tự

### 2.1.1. Tiêu chí lựa chọn và đánh giá website

### 2.1.2. Phân tích website Canva

### 2.1.3. Phân tích website Mixbook

### 2.1.4. Phân tích website Photocare

### 2.1.5. So sánh và xác định bài học áp dụng cho Memoria Lab

Các website được đối chiếu theo layout, navigation, sản phẩm, tìm kiếm, bộ lọc, giỏ hàng, checkout, khuyến mãi và UX; bổ sung công cụ cá nhân hóa khi có.

## 2.2. Phân tích nền tảng phát triển của dự án

### 2.2.1. Nguồn gốc mã nguồn và quá trình hình thành nền tảng ban đầu

### 2.2.2. Công nghệ, kiến trúc và cấu trúc mã nguồn của phiên bản nền tảng

### 2.2.3. Các thành phần giao diện, xử lý và dữ liệu của phiên bản nền tảng

### 2.2.4. Phạm vi nhóm tự xây dựng và tài nguyên kế thừa

Giữ nội dung phân tích baseline theo yêu cầu của thầy. Phiên bản được chọn phải có mốc xác định và được mô tả đúng khả năng thực tế. Quá trình xây dựng ban đầu của nhóm vẫn được trình bày đầy đủ trong báo cáo.

## 2.3. Phân tích mã nguồn và các luồng xử lý nền tảng

### 2.3.1. Luồng hiển thị và tra cứu sản phẩm - Product

### 2.3.2. Luồng thêm, cập nhật và lưu giỏ hàng - Cart

### 2.3.3. Luồng đặt hàng và thanh toán - Checkout

### 2.3.4. Quan hệ giữa giao diện, thành phần xử lý và dữ liệu

Luồng chưa tồn tại trong phiên bản nền tảng phải được ghi nhận rõ; phương án xây dựng được trình bày ở phần phân tích yêu cầu và phát triển.

## 2.4. Phân tích hạn chế và đề xuất giải pháp

### 2.4.1. Hạn chế về giao diện và trải nghiệm sử dụng

### 2.4.2. Hạn chế về chức năng, dữ liệu và xử lý nghiệp vụ

### 2.4.3. Hạn chế về bảo mật và triển khai

### 2.4.4. Giải pháp hoàn thiện và thứ tự ưu tiên

## 2.5. Phân tích yêu cầu và cấu trúc website

### 2.5.1. Yêu cầu chức năng theo vai trò người dùng

### 2.5.2. Yêu cầu phi chức năng

### 2.5.3. Ma trận quyền truy cập

### 2.5.4. Sơ đồ website và hệ thống điều hướng

### 2.5.5. Danh sách trang, chức năng và tiêu chí nghiệm thu

## 2.6. Phân tích nghiệp vụ quà tặng cá nhân hóa

### 2.6.1. Quy cách sản phẩm, biến thể và khả năng cá nhân hóa

### 2.6.2. Quy trình lựa chọn sản phẩm, chụp hoặc tải ảnh và thiết kế

### 2.6.3. Quy trình đặt hàng, thanh toán và duyệt thiết kế

### 2.6.4. Quy trình yêu cầu chỉnh sửa và duyệt lại thiết kế

### 2.6.5. Quy trình sản xuất, vận chuyển, hủy đơn và xử lý hoàn tiền

### 2.6.6. Quy trình tạo và chia sẻ trang kỷ niệm QR

### 2.6.7. Trạng thái và điều kiện chuyển trạng thái nghiệp vụ

Phân biệt trạng thái thiết kế, đơn hàng, thanh toán và vận chuyển; làm rõ điều kiện sản xuất đối với VNPay và COD.

## 2.7. Phân tích kiến trúc và mô hình dữ liệu

### 2.7.1. Kiến trúc frontend, backend và cơ sở dữ liệu

### 2.7.2. Phân chia trách nhiệm giữa các lớp xử lý

### 2.7.3. Các nhóm thực thể và quan hệ nghiệp vụ

### 2.7.4. Phương án lưu ảnh, cấu hình thiết kế, ảnh xem trước và file in

### 2.7.5. Căn cứ lựa chọn Node.js, Express và SQL Server

# CHƯƠNG 3. ĐIỀU CHỈNH VÀ PHÁT TRIỂN HỆ THỐNG

## 3.1. Thiết kế giao diện và nguyên mẫu tương tác bằng Figma

### 3.1.1. Xây dựng nhận diện và hệ thống thiết kế

### 3.1.2. Thiết kế thành phần giao diện dùng chung

### 3.1.3. Thiết kế các trang công khai trên desktop và mobile

### 3.1.4. Thiết kế khu vực tài khoản và mua hàng

### 3.1.5. Thiết kế Photobooth, Custom Studio và trang kỷ niệm

### 3.1.6. Thiết kế khu vực quản trị

### 3.1.7. Xây dựng prototype và các trạng thái tương tác

### 3.1.8. Đối chiếu thiết kế với giao diện đã triển khai

## 3.2. Khởi tạo ứng dụng và tổ chức mã nguồn

### 3.2.1. Thiết lập môi trường, thư viện và cấu hình dự án

### 3.2.2. Tổ chức thư mục và quy ước đặt tên file

### 3.2.3. Phân chia các thành phần frontend

#### 3.2.3.1. Các trang HTML và tài nguyên giao diện

#### 3.2.3.2. CSS dùng chung và CSS theo trang hoặc khu vực

#### 3.2.3.3. Module gọi API, quản lý trạng thái và định dạng dữ liệu

#### 3.2.3.4. Component tái sử dụng và JavaScript điều khiển từng trang

### 3.2.4. Phân chia các thành phần backend

#### 3.2.4.1. Khởi chạy máy chủ và lắp ghép ứng dụng

#### 3.2.4.2. Routes và controllers tiếp nhận, phản hồi yêu cầu

#### 3.2.4.3. Services xử lý nghiệp vụ và điều phối

#### 3.2.4.4. Models và repositories quản lý, truy cập dữ liệu

#### 3.2.4.5. Validators và middleware kiểm tra dữ liệu, xác thực và phân quyền

#### 3.2.4.6. Các module lưu tệp, thanh toán, vận chuyển và email

### 3.2.5. Tổ chức cấu hình, migration, seed và bộ kiểm thử

### 3.2.6. Xây dựng hợp đồng API và cơ chế xử lý lỗi chung

### 3.2.7. Quy định trách nhiệm file và phối hợp thay đổi thành phần dùng chung

Phần này giải thích lý do chia file, trách nhiệm, đầu vào-đầu ra và quan hệ giữa các file. Danh sách đường dẫn chi tiết được bổ sung bằng bảng hoặc phụ lục.

## 3.3. Thiết kế và xây dựng cơ sở dữ liệu SQL Server

### 3.3.1. Xây dựng sơ đồ thực thể-quan hệ

### 3.3.2. Thiết kế các nhóm bảng dữ liệu

#### 3.3.2.1. Tài khoản, phân quyền và địa chỉ

#### 3.3.2.2. Sản phẩm, danh mục, biến thể và thuộc tính lọc

#### 3.3.2.3. Template, tài nguyên, thiết kế và phiên bản thiết kế

#### 3.3.2.4. Giỏ hàng, đơn hàng và chi tiết đơn hàng

#### 3.3.2.5. Thanh toán, vận chuyển, voucher và khuyến mãi

#### 3.3.2.6. Đánh giá sản phẩm và nội dung kỷ niệm QR

### 3.3.3. Xây dựng khóa, quan hệ, ràng buộc và chỉ mục

### 3.3.4. Kết nối backend Node.js với SQL Server

### 3.3.5. Xây dựng model và lớp truy cập dữ liệu

### 3.3.6. Quản lý migration và dữ liệu khởi tạo

### 3.3.7. Xử lý giao dịch và bảo đảm tính nhất quán dữ liệu

### 3.3.8. Kiểm tra cấu trúc và dữ liệu bằng SSMS

## 3.4. Xây dựng các thành phần giao diện dùng chung

### 3.4.1. Header, menu và điều hướng trên thiết bị di động

### 3.4.2. Footer và thông tin kết nối

### 3.4.3. Thẻ sản phẩm, nhãn giá và khuyến mãi

### 3.4.4. Biểu mẫu, hộp thoại và thông báo thao tác

### 3.4.5. Các trạng thái đang tải, không có dữ liệu, lỗi và thành công

### 3.4.6. Responsive, điều hướng bàn phím và khả năng sử dụng

## 3.5. Phát triển các trang công khai và chức năng sản phẩm

### 3.5.1. Xây dựng trang chủ

#### 3.5.1.1. Banner, nội dung giới thiệu và lời kêu gọi hành động

#### 3.5.1.2. Danh mục và sản phẩm nổi bật, bán chạy

#### 3.5.1.3. Giới thiệu quy trình cá nhân hóa và điều hướng sang khu vực sáng tạo

#### 3.5.1.4. Kết nối dữ liệu sản phẩm và khuyến mãi từ backend

### 3.5.2. Xây dựng trang danh sách sản phẩm

#### 3.5.2.1. Hiển thị danh mục và dữ liệu sản phẩm

#### 3.5.2.2. Tìm kiếm và sắp xếp sản phẩm

#### 3.5.2.3. Lọc theo loại sản phẩm, kích thước, chất liệu, khoảng giá và chủ đề

#### 3.5.2.4. Kết hợp điều kiện, xóa bộ lọc và xử lý không có kết quả

### 3.5.3. Xây dựng trang chi tiết sản phẩm

#### 3.5.3.1. Thư viện ảnh, mô tả và thông số sản phẩm

#### 3.5.3.2. Lựa chọn biến thể, số lượng và xác định giá

#### 3.5.3.3. Lựa chọn cá nhân hóa và chuyển sang Custom Studio

#### 3.5.3.4. Sản phẩm liên quan và gợi ý mua kèm

#### 3.5.3.5. Hiển thị và gửi đánh giá theo điều kiện mua hàng

#### 3.5.3.6. Kiểm tra cấu hình trước khi thêm vào giỏ

### 3.5.4. Chuẩn hóa dữ liệu và quy cách tám sản phẩm

Làm rõ sản phẩm 1 không có QR; sản phẩm 7 hỗ trợ QR; scrapbook A5 một mặt kèm đế; combo gồm hai thành phần với hai thiết kế tương ứng.

### 3.5.5. Xây dựng trang giới thiệu Memoria Lab

### 3.5.6. Xây dựng trang liên hệ

### 3.5.7. Xây dựng trang hướng dẫn, FAQ và chính sách

## 3.6. Phát triển tài khoản và khu vực khách hàng

### 3.6.1. Xây dựng chức năng đăng ký tài khoản

### 3.6.2. Xây dựng đăng nhập, đăng xuất và quản lý phiên

### 3.6.3. Xây dựng đổi và khôi phục mật khẩu

### 3.6.4. Xây dựng trang hồ sơ và quản lý địa chỉ

### 3.6.5. Xây dựng trang thiết kế đã lưu

### 3.6.6. Xây dựng lịch sử sản phẩm đã xem, đã mua và đánh giá

### 3.6.7. Giữ trạng thái và tiếp tục thao tác sau khi đăng nhập

Trang danh sách, chi tiết đơn hàng và các thao tác với đơn được trình bày tập trung tại mục 3.8.

## 3.7. Phát triển chức năng sáng tạo và cá nhân hóa quà tặng

### 3.7.1. Xây dựng Web Photobooth

#### 3.7.1.1. Truy cập camera và xử lý quyền sử dụng thiết bị

#### 3.7.1.2. Lựa chọn khung, bộ lọc và đếm ngược

#### 3.7.1.3. Chụp, xem lại, chọn và chụp lại ảnh

#### 3.7.1.4. Tải ảnh có sẵn khi không sử dụng camera

#### 3.7.1.5. Chuyển ảnh và thông tin sản phẩm sang Custom Studio

### 3.7.2. Xây dựng Custom Studio

#### 3.7.2.1. Khởi tạo vùng thiết kế theo sản phẩm, kích thước và template

#### 3.7.2.2. Tải ảnh, cắt ảnh và biến đổi đối tượng

#### 3.7.2.3. Thêm, chỉnh sửa chữ, sticker, nền và thứ tự lớp

#### 3.7.2.4. Hoàn tác, làm lại và xem trước thiết kế

#### 3.7.2.5. Lưu, mở lại và quản lý phiên bản thiết kế

#### 3.7.2.6. Xuất ảnh xem trước và file PNG phục vụ in

#### 3.7.2.7. Quản lý hai thiết kế thành phần của sản phẩm combo

#### 3.7.2.8. Xử lý tài nguyên không hợp lệ và lỗi lưu, xuất thiết kế

### 3.7.3. Xây dựng trang kỷ niệm và mã QR

#### 3.7.3.1. Tạo nội dung và giao diện trang kỷ niệm

#### 3.7.3.2. Tạo mã QR và liên kết đúng nội dung kỷ niệm

#### 3.7.3.3. Quản lý quyền chia sẻ và trạng thái kích hoạt

#### 3.7.3.4. Cập nhật, vô hiệu hóa và xử lý liên kết không còn hợp lệ

### 3.7.4. Tích hợp thiết kế với sản phẩm và quy trình đặt in

#### 3.7.4.1. Liên kết thiết kế với đúng sản phẩm, biến thể và dòng giỏ hàng

#### 3.7.4.2. Kiểm tra điều kiện hoàn thiện trước khi đặt hàng

#### 3.7.4.3. Lưu bản thiết kế độc lập theo đơn hàng

#### 3.7.4.4. Bảo đảm file in tương ứng với phiên bản được duyệt

## 3.8. Phát triển giỏ hàng, checkout và đơn hàng

### 3.8.1. Xây dựng trang giỏ hàng

#### 3.8.1.1. Tạo dòng giỏ theo sản phẩm, biến thể và thiết kế

#### 3.8.1.2. Hiển thị ảnh xem trước và cấu hình sản phẩm

#### 3.8.1.3. Cập nhật số lượng, xóa sản phẩm và tính tạm tính

#### 3.8.1.4. Lưu, khôi phục và đồng bộ giỏ hàng theo quy tắc tài khoản

#### 3.8.1.5. Áp dụng voucher và hiển thị gợi ý mua kèm

### 3.8.2. Xây dựng trang checkout

#### 3.8.2.1. Nhập và kiểm tra thông tin giao hàng

#### 3.8.2.2. Kiểm tra sản phẩm, biến thể và bản thiết kế

#### 3.8.2.3. Tính lại giá, giảm giá và phí vận chuyển tại backend

#### 3.8.2.4. Lựa chọn phương thức thanh toán và xác nhận đặt hàng

#### 3.8.2.5. Tạo đơn và lưu dữ liệu bằng giao dịch cơ sở dữ liệu

#### 3.8.2.6. Xử lý yêu cầu đặt hàng lặp và lỗi phát sinh

### 3.8.3. Xây dựng trang kết quả đặt hàng và thanh toán

### 3.8.4. Xây dựng trang danh sách và chi tiết đơn hàng

### 3.8.5. Xây dựng quy trình khách hàng gửi bản sửa thiết kế

### 3.8.6. Xử lý hủy đơn và ghi nhận hoàn tiền

### 3.8.7. Đồng bộ trạng thái đơn hàng, thiết kế, thanh toán và vận chuyển

## 3.9. Tích hợp thanh toán, vận chuyển, khuyến mãi và email

### 3.9.1. Tích hợp VNPay Sandbox

#### 3.9.1.1. Cấu hình và tạo yêu cầu thanh toán

#### 3.9.1.2. Tiếp nhận kết quả trả về và thông báo giao dịch

#### 3.9.1.3. Xác thực kết quả và đối chiếu thông tin thanh toán

#### 3.9.1.4. Cập nhật trạng thái và xử lý thông báo lặp

#### 3.9.1.5. Xử lý giao dịch thất bại, hủy và trường hợp cần đối soát

### 3.9.2. Xây dựng luồng COD

### 3.9.3. Xây dựng tính phí và theo dõi vận chuyển

### 3.9.4. Xây dựng voucher và khuyến mãi

#### 3.9.4.1. Kiểm tra thời hạn và điều kiện áp dụng

#### 3.9.4.2. Tính mức giảm và giới hạn giảm giá

#### 3.9.4.3. Quản lý lượt sử dụng và xử lý khi hủy đơn

### 3.9.5. Xây dựng email xác nhận đơn và khôi phục mật khẩu

### 3.9.6. Xử lý lỗi dịch vụ và ghi nhận kết quả tích hợp

## 3.10. Phát triển khu vực quản trị

### 3.10.1. Xây dựng đăng nhập, phân quyền và giao diện quản trị dùng chung

### 3.10.2. Xây dựng trang Dashboard

#### 3.10.2.1. Xác định chỉ số, công thức và nguồn dữ liệu thống kê

#### 3.10.2.2. Hiển thị doanh thu, đơn hàng và khách hàng

#### 3.10.2.3. Hiển thị sản phẩm bán chạy và đơn chờ xử lý, chờ giao

#### 3.10.2.4. Lọc theo thời gian và trình bày biểu đồ

### 3.10.3. Xây dựng quản lý sản phẩm, danh mục, biến thể và giá

### 3.10.4. Xây dựng quản lý template và tài nguyên thiết kế

### 3.10.5. Xây dựng quản lý khách hàng và đánh giá sản phẩm

### 3.10.6. Xây dựng quản lý voucher và khuyến mãi

### 3.10.7. Xây dựng quản lý đơn hàng

#### 3.10.7.1. Tìm kiếm, lọc và xem chi tiết đơn hàng

#### 3.10.7.2. Kiểm tra điều kiện và cập nhật trạng thái xử lý

#### 3.10.7.3. Theo dõi thanh toán và vận chuyển

#### 3.10.7.4. Xử lý yêu cầu hủy và ghi nhận hoàn tiền

### 3.10.8. Xây dựng duyệt thiết kế và bàn giao file in

#### 3.10.8.1. Xem bản thiết kế và phiên bản theo đơn

#### 3.10.8.2. Duyệt hoặc yêu cầu chỉnh sửa kèm lý do

#### 3.10.8.3. Tiếp nhận và duyệt lại bản sửa

#### 3.10.8.4. Tải file in và kiểm tra điều kiện chuyển sản xuất

## 3.11. Tích hợp, quản lý phiên bản và triển khai hệ thống

### 3.11.1. Quản lý nhánh, commit, Pull Request và review

### 3.11.2. Tích hợp module và xử lý xung đột mã nguồn

### 3.11.3. Cấu hình môi trường triển khai ứng dụng và SQL Server

### 3.11.4. Triển khai frontend, backend và cấu hình HTTPS

### 3.11.5. Quản lý lưu trữ ảnh, thiết kế và file in

### 3.11.6. Xây dựng phương án sao lưu và khôi phục

### 3.11.7. Hoàn thiện hướng dẫn cài đặt, khởi tạo dữ liệu và tài khoản demo

# CHƯƠNG 4. BẢO MẬT VÀ KIỂM THỬ HỆ THỐNG

## 4.1. Phân tích rủi ro và biện pháp bảo mật

### 4.1.1. Xác thực, mật khẩu và quản lý phiên

### 4.1.2. Phân quyền và bảo vệ dữ liệu giữa các tài khoản

### 4.1.3. Kiểm tra đầu vào và phòng tránh SQL Injection, XSS, CSRF

### 4.1.4. Bảo vệ ảnh tải lên, thiết kế và file in

### 4.1.5. Kiểm soát quyền truy cập trang kỷ niệm QR

### 4.1.6. Bảo vệ giá, voucher và kết quả thanh toán

### 4.1.7. Quản lý cấu hình bí mật và thông tin trong log

### 4.1.8. Minh chứng kiểm tra các biện pháp bảo mật

## 4.2. Kế hoạch và môi trường kiểm thử

### 4.2.1. Mục tiêu, phạm vi và tiêu chí kiểm thử

### 4.2.2. Phiên bản mã nguồn và môi trường triển khai được kiểm tra

### 4.2.3. Thiết bị, trình duyệt và kích thước màn hình

### 4.2.4. Bộ dữ liệu, tài khoản và điều kiện bắt đầu kiểm thử

### 4.2.5. Thiết kế test case và cách ghi nhận minh chứng

### 4.2.6. Liên kết yêu cầu, chức năng, test case và kết quả

## 4.3. Kiểm thử các trang và chức năng

### 4.3.1. Kiểm thử trang chủ và các trang thông tin

### 4.3.2. Kiểm thử danh sách và chi tiết sản phẩm

#### 4.3.2.1. Tìm kiếm, kết hợp bộ lọc và sắp xếp

#### 4.3.2.2. Biến thể, giá, số lượng và lựa chọn cá nhân hóa

#### 4.3.2.3. Sản phẩm liên quan, mua kèm và đánh giá

### 4.3.3. Kiểm thử tài khoản và dữ liệu khách hàng

### 4.3.4. Kiểm thử Photobooth và Custom Studio

#### 4.3.4.1. Quyền camera, chụp ảnh và tải ảnh thay thế

#### 4.3.4.2. Các công cụ chỉnh sửa và trạng thái thiết kế

#### 4.3.4.3. Lưu, mở lại và quản lý phiên bản

#### 4.3.4.4. Xuất file và hai thiết kế thành phần của combo

### 4.3.5. Kiểm thử mã QR và trang kỷ niệm

### 4.3.6. Kiểm thử giỏ hàng, checkout và đơn hàng

### 4.3.7. Kiểm thử VNPay Sandbox và COD

### 4.3.8. Kiểm thử phí vận chuyển, voucher và email

### 4.3.9. Kiểm thử các chức năng quản trị

## 4.4. Kiểm thử tích hợp và luồng nghiệp vụ xuyên suốt

### 4.4.1. Luồng chọn sản phẩm, thiết kế, đặt hàng và thanh toán VNPay

### 4.4.2. Luồng đặt COD, duyệt thiết kế và chuyển sản xuất

### 4.4.3. Luồng yêu cầu sửa, gửi bản sửa và duyệt lại thiết kế

### 4.4.4. Luồng hủy đơn và xử lý trạng thái liên quan

### 4.4.5. Luồng đăng nhập giữa quá trình và tiếp tục thao tác

### 4.4.6. Tình huống yêu cầu lặp, cập nhật đồng thời và dữ liệu thay đổi

### 4.4.7. Tình huống lỗi cơ sở dữ liệu hoặc dịch vụ tích hợp

### 4.4.8. Đối chiếu dữ liệu giữa giao diện khách hàng, Admin và SQL Server

## 4.5. Kiểm thử giao diện và môi trường triển khai

### 4.5.1. Đối chiếu Figma với giao diện thực tế

### 4.5.2. Kiểm thử responsive tại các kích thước 1366, 768 và 390 px

### 4.5.3. Kiểm thử thao tác cảm ứng, bàn phím và hiển thị thông báo

### 4.5.4. Kiểm thử camera, upload và xuất ảnh trên các trình duyệt

### 4.5.5. Kiểm thử đường dẫn, ảnh, font và tài nguyên dùng chung

### 4.5.6. Kiểm thử lưu dữ liệu sau khi tải lại, khởi động lại và cập nhật ứng dụng

### 4.5.7. Kiểm thử cài đặt trên máy khác, sao lưu và khôi phục

## 4.6. Tổng hợp kết quả và xử lý lỗi

### 4.6.1. Tổng hợp mức độ đáp ứng yêu cầu

### 4.6.2. Thống kê và phân loại lỗi phát hiện

### 4.6.3. Phân tích nguyên nhân và xác định thành phần cần sửa

### 4.6.4. Ghi nhận bản sửa và kết quả kiểm thử lại

### 4.6.5. Các vấn đề còn tồn tại và phạm vi chưa được kiểm chứng

# CHƯƠNG 5. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 5.1. Kết quả đạt được

## 5.2. Hạn chế

## 5.3. Hướng phát triển
