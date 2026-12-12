# AI Usage Declaration – Giai đoạn 3

**Họ và tên:** Nguyễn Hoàng Kim Anh  
**Nhánh Git:** `feature/kim-anh-gd3`  
**Dự án:** Memoria Lab

## 1. Mục đích sử dụng AI

AI được sử dụng như công cụ hỗ trợ trong quá trình phân tích yêu cầu, triển khai giao diện, xử lý luồng tùy chỉnh sản phẩm, rà soát mã nguồn và xây dựng kiểm thử. Các đề xuất từ AI được xem xét, điều chỉnh và kiểm tra trước khi đưa vào nhánh làm việc.

## 2. Các công việc có sử dụng AI

- Hỗ trợ phân tích yêu cầu giao diện trang danh sách sản phẩm và trang chi tiết sản phẩm.
- Đề xuất cải tiến bộ lọc sản phẩm theo hướng thu gọn, sử dụng bảng bộ lọc mở rộng, hiển thị các bộ lọc đang áp dụng và hỗ trợ xóa từng bộ lọc hoặc xóa tất cả.
- Hỗ trợ rà soát logic điều hướng luồng tùy chỉnh: SP1, SP2, SP3, SP5 chuyển sang Studio; SP4, SP6, SP7, SP8 sử dụng luồng tải ảnh riêng.
- Hỗ trợ điều chỉnh quy tắc số lượng ảnh của SP4 và SP6 theo yêu cầu: SP4 sử dụng đúng 1 ảnh, SP6 sử dụng đúng 3 ảnh.
- Hỗ trợ rà soát cách lưu và khôi phục thông tin sản phẩm, lựa chọn, số lượng và dữ liệu ảnh khi chuyển sang luồng tùy chỉnh.
- Hỗ trợ xây dựng và điều chỉnh các trường hợp kiểm thử cho chức năng điều hướng, số lượng ảnh và tích hợp.
- Hỗ trợ phân tích kết quả kiểm thử, xác định các lỗi và giới hạn môi trường cần xử lý thêm.

## 3. Công cụ AI và cách sử dụng

AI được sử dụng để:
- Phân tích yêu cầu và giải thích cấu trúc mã nguồn.
- Đề xuất đoạn mã JavaScript, HTML và CSS phù hợp với cấu trúc dự án.
- Hỗ trợ rà soát logic và phát hiện các trường hợp thiếu kiểm tra.
- Gợi ý nội dung kiểm thử và hỗ trợ đọc kết quả chạy test.
- Hỗ trợ soạn thảo tài liệu kỹ thuật và nội dung bàn giao.

## 4. Kiểm tra và xác nhận kết quả

Người thực hiện trực tiếp xem xét mã nguồn, đồng bộ nhánh Git, chạy kiểm thử và kiểm tra kết quả trước khi commit, push lên GitHub.

Kết quả kiểm thử được ghi nhận tại thời điểm thực hiện:
- Kiểm thử riêng luồng handoff: 10/10 trường hợp đạt.
- Toàn bộ bộ kiểm thử: 460 passed, 0 failed, 3 skipped, 2 todo.

Một số kiểm thử tích hợp Cart chưa thể xác minh do dịch vụ Cart chưa hoàn thiện và môi trường chưa cấu hình SQL Server. Các kiểm thử SQL cần môi trường chuyên dụng cũng chưa được thực hiện.

## 5. Cam kết

AI chỉ đóng vai trò hỗ trợ. Người thực hiện chịu trách nhiệm xem xét, chỉnh sửa, kiểm tra và xác nhận các nội dung được sử dụng trong dự án. Không sử dụng kết quả AI chưa được kiểm chứng như kết quả triển khai hoặc kiểm thử thực tế.
