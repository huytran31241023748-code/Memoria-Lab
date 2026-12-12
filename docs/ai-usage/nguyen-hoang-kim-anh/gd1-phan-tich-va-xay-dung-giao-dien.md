# AI Usage Declaration – Giai đoạn 1
**Họ và tên:** Nguyễn Hoàng Kim Anh  
**Giai đoạn:** 1  
**Phạm vi công việc:** Dữ liệu sản phẩm, tài nguyên và khảo sát website

## 1. Công việc có sử dụng AI hỗ trợ

Trong giai đoạn 1, tôi sử dụng công cụ AI như một công cụ hỗ trợ phân tích yêu cầu, hệ thống hóa thông tin, biên tập nội dung và rà soát tính nhất quán trong các phần việc được phân công.

### 1.1. Xây dựng và rà soát dữ liệu tám sản phẩm

AI được sử dụng để hỗ trợ:
- Phân tích cấu trúc bảng dữ liệu sản phẩm và đề xuất cách trình bày các trường thông tin như mã sản phẩm, tên, loại, kích thước, chất liệu, số lượng ảnh, lựa chọn, giá và phụ kiện.
- Rà soát mối quan hệ giữa các lựa chọn sản phẩm và mức giá tương ứng.
- Làm rõ cách phân loại phụ kiện: đi kèm hay mua thêm, tính theo sản phẩm hay theo đơn hàng.
- Kiểm tra tính thống nhất của các thông tin đặc thù như QR, đế đi kèm Scrapbook và hai thành phần trong sản phẩm combo.

Tôi đối chiếu các nội dung được đề xuất với bảng dữ liệu và thông tin nhóm đã thống nhất trước khi sử dụng làm tài liệu bàn giao cho Yến, Quyên, Vanh và Cường.

### 1.2. Chuẩn bị thuộc tính lọc và yêu cầu màn hình

AI hỗ trợ phân loại thông tin sản phẩm thành các nhóm thuộc tính riêng, gồm loại sản phẩm, kích thước, chất liệu, giá và chủ đề.

AI cũng hỗ trợ hệ thống hóa yêu cầu màn hình theo các nhóm:
- Thông tin cố định của sản phẩm.
- Các lựa chọn khách hàng có thể thay đổi.
- Những lựa chọn làm thay đổi giá.
- Dữ liệu cần chuyển tiếp sang Studio hoặc giỏ hàng.

Tôi rà soát và điều chỉnh nội dung theo yêu cầu của nhóm trước khi chuyển làm đầu vào cho thiết kế và xây dựng giao diện.

### 1.3. Rà soát tài nguyên hình ảnh và dữ liệu sản phẩm

AI được sử dụng để hỗ trợ lập cấu trúc bảng quản lý tài nguyên hình ảnh, gồm đường dẫn, sản phẩm liên quan, vai trò ảnh, nguồn ảnh và nội dung cần bổ sung.

AI cũng hỗ trợ rà soát tính nhất quán giữa thông tin sản phẩm và dữ liệu giao diện trong `js/products.js`, đặc biệt đối với các thông tin:
- Sản phẩm 1 không sử dụng QR.
- Sản phẩm 7 có QR.
- Scrapbook đi kèm đế.
- Combo gồm hai thành phần.

Tôi chịu trách nhiệm đối chiếu với thông tin đã được nhóm thống nhất và kiểm tra các đường dẫn liên quan khi có thay đổi hình ảnh. Việc rà soát dữ liệu giao diện không được xem là xác nhận dữ liệu đã được lưu vào cơ sở dữ liệu SQL.

### 1.4. Biên tập nội dung báo cáo Word

AI hỗ trợ rà soát bố cục, sắp xếp nội dung theo outline và biên tập các đoạn văn thuộc phạm vi được phân công, bao gồm:

- **1.1. Lý do lựa chọn đề tài:** Rà soát lập luận về nhu cầu khách hàng, cá nhân hóa và quy trình quản lý thiết kế, đơn hàng.
- **2.1.1. Tiêu chí lựa chọn và đánh giá website:** Sắp xếp tiêu chí khảo sát, làm rõ giới hạn và phạm vi bằng chứng.
- **2.1.2. Phân tích website Canva:** Tách và biên tập nhận xét, hình ảnh và nguồn liên quan.
- **2.1.3. Phân tích website Mixbook:** Sắp xếp nội dung về thiết kế, lựa chọn sản phẩm, giỏ hàng và các khoản tiền được khảo sát.
- **2.1.4. Phân tích website Photocare:** Sắp xếp nội dung về cách bán hàng, tiếp nhận yêu cầu cá nhân hóa và trải nghiệm khách hàng Việt Nam.
- **2.1.5. So sánh và xác định bài học áp dụng cho Memoria Lab:** Hỗ trợ liên kết các nhận xét khảo sát với chức năng cụ thể của hệ thống.
- **2.6.1. Quy cách sản phẩm, biến thể và khả năng cá nhân hóa:** Hỗ trợ trình bày bảng tám sản phẩm, các lựa chọn, giá, phụ kiện, số ảnh, QR và cấu trúc combo.

AI hỗ trợ phát hiện nội dung trùng lặp, đề xuất cách chuyển nội dung về đúng mục và nhắc kiểm tra lại số thứ tự hình, bảng, chú thích và nguồn sau khi sắp xếp.

## 2. Mục đích sử dụng AI

AI được sử dụng nhằm:
- Tiết kiệm thời gian hệ thống hóa dữ liệu sản phẩm và tài nguyên.
- Hỗ trợ phát hiện thông tin chưa thống nhất giữa các tài liệu.
- Đề xuất cách trình bày bảng dữ liệu và yêu cầu chức năng rõ ràng hơn.
- Hỗ trợ biên tập báo cáo theo đúng cấu trúc đề cương.
- Hỗ trợ rà soát tính logic giữa kết quả khảo sát và các chức năng dự kiến của Memoria Lab.

## 3. Phần việc do cá nhân thực hiện và kiểm tra

Tôi trực tiếp phụ trách việc tổng hợp thông tin sản phẩm, phối hợp với các thành viên để xác nhận dữ liệu, rà soát tài nguyên hình ảnh, chỉnh sửa nội dung được phân công và hoàn thiện tài liệu bàn giao.

Các đề xuất từ AI chỉ được sử dụng sau khi tôi xem xét và đối chiếu với tài liệu nhóm, dữ liệu hiện có, nội dung đã thống nhất và bằng chứng khảo sát. Đối với nhận xét về Canva, Mixbook và Photocare, tôi chịu trách nhiệm kiểm tra hình ảnh, nguồn và phạm vi thông tin trước khi đưa vào báo cáo.

AI không thay thế việc khảo sát thực tế, xác minh nguồn, thống nhất dữ liệu với các thành viên hoặc quyết định nội dung cuối cùng của báo cáo.

## 4. Cam kết

Tôi sử dụng AI với vai trò công cụ hỗ trợ trong quá trình thực hiện nhiệm vụ. Tôi chịu trách nhiệm kiểm tra, chỉnh sửa và xác nhận nội dung cuối cùng trước khi bàn giao hoặc đưa vào báo cáo nhóm. Tôi không xem nội dung do AI đề xuất là bằng chứng khảo sát hoặc dữ liệu đã được xác minh nếu chưa có đối chiếu phù hợp.
