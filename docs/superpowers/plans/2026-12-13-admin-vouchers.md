# GĐ3 — Giao diện Voucher

Phạm vi người dùng giao ngày 13/12/2026: làm trực tiếp theo bốn ảnh mẫu, chỉ panel/module/CSS Voucher; giữ shell, nghiệp vụ và API hiện có. Base b6bc440 sau Tài nguyên 4c3f9c9. Thực hiện trong phiên hiện tại; không nhiều agent, không stage/commit/push/PR.

## Thiết kế và hợp đồng

HTML/CSS/JavaScript hiện có, không dependency mới. Thẻ 3 cột desktop, 2 cột ở 768–1100px, 1 cột dưới768px; bộ lọc phía trên. Chi tiết, form và xác nhận dùng native dialog. CSS tách admin-vouchers.css, chỉ tác động panel Voucher. Giữ đầy đủ trần giảm, phạm vi/ID sản phẩm, giới hạn mỗi tài khoản, thời gian theo giờ Việt Nam.

GET admin/vouchers trả danh sách; POST tạo; PUT /:id sửa/kích hoạt lại với đủ trường; PATCH /:id/pause tạm ngừng; DELETE /:id xóa. Không có route chi tiết nên đọc bản trong danh sách, tải lại khi vào panel. Chưa có tên chương trình/người tạo/cập nhật cuối/giảm phí vận chuyển trong API: không thêm trường giả từ ảnh. Trạng thái hiển thị/lọc suy ra từ status, thời gian và tổng lượt; không thay backend eligibility. Lượt sử dụng API gồm reserved và consumed; ghi rõ trong chi tiết. Không lặp lại mutation thành công nếu lần đọc lại thất bại.

## Thực hiện

- [x] Đọc module, shell, backend service/routes, CSS cũ; kiểm tra HEAD/status và file local.
- [x] Viết ca UI cho thẻ/lọc/chi tiết, xác nhận/lỗi/không gửi lặp, API body và giờ UTC; thấy ca mới thất bại trên UI cũ.
- [x] Thay module và panel Voucher, thêm CSS scope riêng; giữ API và hai commit trước.
- [x] Kiểm tra Node/jsdom, headless Edge với dữ liệu mô phỏng riêng; rà ảnh desktop/form điện thoại.
- [x] Ghi bàn giao và khai báo AI; kiểm tra diff trước trả người dùng tự thử.
- [ ] Người dùng nghiệm thu local; sau duyệt mới giao commit Voucher riêng.

Ledger: lần browser chạy trong sandbox timeout Page.enable; cùng script chạy với quyền thực thi đã cấp đạt. jsdom không có native showModal/close nên test chỉ mô phỏng trạng thái open/close; xác nhận modality thật bằng Edge. Không kết nối SQL/R2 hoặc gửi mutation trên server thật để chạy các phép thử tự động này.

## Rà/commit và tích hợp theo yêu cầu tiếp nối

Người dùng giao commit riêng Voucher/điều hướng rồi fetch và đồng bộ origin/main, không push/PR. Giữ hai commit Tài nguyên4c3f9c9 và printb6bc440, dữ liệu/file local. Nhãn sidebar #vouchers hiện là Khuyến mãi; #promotions riêng là Sản phẩm khuyến mãi. Giữ breadcrumb và màu tiêu đề đã giao.

- [x] Xác nhận nhánh và hai commit tổ tiên; đối chiếu11đường dẫn trong bàn giao.
- [x] Test59ca và build357file đạt trước commit.
- [x] Check564JS/1048links, rà secret/phạm vi11đường dẫn, cached check đạt; commit6edc14d đúng tên được giao.
- [x] Fetch mainccaac2c; merge tự hợp nhất, không xung đột; rà design.model.js và js/studio/page.js giữ Tài nguyên và Studio main.
- [x] Chạy lại230ca:228đạt/0lỗi/2TODO giỏ hàng thiếu môi trường SQL; build367file. Lỗi import admin index đã sửa re-export sang mountAdminPrint;14file local/cấu hình không đổi hash. PR49 vẫn open/chưa merged.
- [x] Check cuối568JS/1048links đạt; bước cuối tạo merge commit sau cached check, báo trạng thái và dừng trước push/PR.
