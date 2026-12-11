# GĐ3 — Sửa PR #45: ảnh sản phẩm và dòng giỏ

- Công cụ: Codex, theo yêu cầu của Huy.
- AI hỗ trợ: sửa kiểm tra mã dòng giỏ tại Studio và upload; cho lưu ảnh đã xác minh còn thiếu vào dòng giỏ, giữ vị trí ô trống và mở lại trong cùng phiên; cập nhật Quang tiếp nhận Review, giữ đóng góp của Kim Anh.
- Kiểm chứng: 5 ca hồi quy mới (4 ca tái hiện lỗi trước sửa); 15 ca liên quan đạt. `npm run check` và `npm run build` đạt. `npm test`: 404 ca, 399 đạt, 0 thất bại, 3 bỏ qua, 2 TODO có sẵn.
- Giới hạn: hai TODO tại studio-workflow.test.js (cart accepts Cart-ready designs; cart rejects drafts) chưa xác minh do thiếu SQL riêng. Chưa thử R2/browser thật. Dữ liệu ảnh pending vẫn chỉ liên kết trong sessionStorage; công cụ bố cục/căn cắt/xuất SP4/6/7/8 tiếp tục do Vanh bàn giao. Không chạy SQL Azure hoặc merge.
