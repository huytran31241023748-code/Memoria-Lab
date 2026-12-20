# Kế hoạch cải tiến Yêu cầu liên hệ Admin

Phạm vi: `feature/admin-improvements`; chỉ trang Liên hệ Admin, kiểm thử và hồ sơ liên quan. Không đổi API, SQL, phân quyền, thêm email hay phản hồi trực tiếp. Không đưa thay đổi local khác vào commit.

Thiết kế theo yêu cầu: ba thẻ thống kê; bộ lọc trạng thái/chủ đề và làm mới; desktop hai cột 45:55 thẳng mép; danh sách chọn thẻ thay cho details/summary; chi tiết riêng có thông tin đầy đủ và thao tác xử lý/mở lại hiện có. Mobile có nút quay lại danh sách. Màu Velvet Bloom, avatar chữ từ tên thật, badge hồng/xanh, hover và fade 180ms, reduced motion và toast sau API thành công.

Căn cứ API: `GET /api/admin/contacts` chỉ hỗ trợ `status`, `before`; mỗi trang tối đa 25 dòng, không có tổng hoặc bộ lọc chủ đề. Giữ nguyên hợp đồng bằng cách đọc toàn bộ cursor không lọc tới `next_before=null`, kiểm tra cursor/ID/trạng thái hợp lệ rồi công bố snapshot. Thống kê toàn bộ snapshot, bộ lọc và phân trang giao diện 6 dòng chạy trên dữ liệu đã đọc đủ. Khi lỗi/thiếu dữ liệu không hiển thị số ước lượng. PATCH giữ `/api/admin/contacts/:contactId/status` và body `{status}`.

- [x] Viết kiểm thử nhiều trang, lọc/phân trang thực, chọn chi tiết, Loading/Empty/Error/quyền, PATCH thành công/lỗi/mở lại, toast và phản hồi cũ.
- [x] Dựng lại `js/admin/contacts.js`, giữ cách mở panel và bảo vệ nội dung riêng tư khi rời trang/lỗi quyền.
- [x] Sửa riêng phần contacts trong `admin.html`; thêm `css/admin-contacts.css` có scope riêng để không ảnh hưởng trang khác.
- [x] Kiểm tra Edge thật với API mock riêng ở desktop/tablet/mobile; không dùng Azure/session thật.
- [x] Chạy test/check/build; rà status/diff/diff-check và ghi rõ lỗi ngoài phạm vi, khai báo AI trong hồ sơ riêng của trang.

Kết quả và giới hạn: [hồ sơ kiểm thử](admin-contacts-redesign.md).
