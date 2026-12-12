# GĐ3 — Điểm đánh giá sản phẩm

- Công cụ: OpenAI Codex.
- Yêu cầu: hiển thị điểm đánh giá thật cạnh giá ở danh sách và chi tiết sản phẩm.
- AI hỗ trợ: đối chiếu điểm gắn, tạo thành phần đọc điểm và nhận xét từ API review vào vị trí trang sản phẩm, xử lý danh sách dựng lại, lỗi và kiểm thử giao diện mô phỏng.
- Kiểm chứng: `node --test --test-force-exit backend/tests/product-reviews-ui.test.js backend/tests/product-rating-ui.test.js backend/tests/reviews.test.js` đạt 12 ca dùng dữ liệu mô phỏng.
- Bổ sung popup gửi/xem sao và nhận xét chữ, route đọc đánh giá theo đơn của chính khách và kiểm thử mô phỏng quyền sở hữu.
- Bổ sung upload tối đa ba ảnh, script SQL liên kết và API kiểm tra quyền đọc ảnh công khai/chủ đánh giá; dùng upload chung của nhóm.
- Theo yêu cầu, chỉ bắt buộc chọn sao; nhận xét và ảnh có thể để trống.
- Kiểm thử bổ sung: `backend/tests/review-images.test.js` và `backend/tests/order-review-ui.test.js` gồm 6 ca đạt với dữ liệu/kho giả lập; lệnh `npm run check` đạt. Kết nối cấu hình SQL local ứng dụng thành công, chưa chạy migration.
- Giới hạn: chưa kiểm tra script với SQL Server thật, R2 hoặc trình duyệt trên môi trường triển khai; cần Huy rà/apply migration và Yến phối hợp hợp đồng upload/CORS.
