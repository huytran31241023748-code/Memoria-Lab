# GĐ3 — Sửa PR #45: ảnh sản phẩm và dòng giỏ

- Công cụ: Codex, theo yêu cầu của Huy.
- AI hỗ trợ: sửa kiểm tra mã dòng giỏ tại Studio và upload; cho lưu ảnh đã xác minh còn thiếu vào dòng giỏ, giữ vị trí ô trống và mở lại trong cùng phiên; cập nhật Quang tiếp nhận Review, giữ đóng góp của Kim Anh.
- Kiểm chứng: 5 ca hồi quy mới (4 ca tái hiện lỗi trước sửa); 15 ca liên quan đạt. `npm run check` và `npm run build` đạt. `npm test`: 404 ca, 399 đạt, 0 thất bại, 3 bỏ qua, 2 TODO có sẵn.
- Giới hạn: hai TODO tại studio-workflow.test.js (cart accepts Cart-ready designs; cart rejects drafts) chưa xác minh do thiếu SQL riêng. Chưa thử R2/browser thật. Dữ liệu ảnh pending vẫn chỉ liên kết trong sessionStorage; công cụ bố cục/căn cắt/xuất SP4/6/7/8 tiếp tục do Vanh bàn giao. Không chạy SQL Azure hoặc merge.


## 14/12/2026 · Nối giỏ vào màn upload cố định SP4/6/7/8

- Theo yêu cầu Huy, ChatGPT sửa nút Thêm/Bổ sung ảnh từ giỏ để mở trực tiếp `studio.html?product_id=...&source=upload&layout=fixed`, dùng cùng màn upload với nút Tùy chỉnh thiết kế. Giữ cart_item_id hoặc guest_cart_item_id.
- Bàn giao số lượng, tùy chọn và ghi chú trước điều hướng để bản xem trước cập nhật đúng dòng, không dùng dữ liệu của lượt tùy chỉnh khác. Dòng thiếu lựa chọn vẫn về trang sản phẩm để sửa lựa chọn.
- Khôi phục ảnh đã xác minh còn lưu trong phiên cho SP4/6/7/8 chưa gắn thiết kế; SP8 giữ đúng ba ô strip và một ô frame. Không ghi đè thiết kế/phiên bản đã tồn tại.
- Tái hiện lỗi đường dẫn trước sửa. Sau sửa: 163/163 kiểm thử giỏ, upload, Studio, checkout và frontend đạt; check/build/diff-check đạt. Đây là kiểm thử tự động với dữ liệu giả lập; chưa kiểm thử Azure/R2/VNPay thật hoặc trình duyệt responsive trong lượt này.
- Không có migration hoặc biến môi trường mới. Mã được bàn giao bằng nhánh/PR riêng, chưa merge/deploy.
