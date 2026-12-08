-- MẪU BÀN GIAO GĐ1, Yến quản lý. CHƯA CÓ SCHEMA NGHIỆP VỤ.
-- Điền sau khi nhận đặc tả ngày 02/12; bàn giao chương trình chạy được ngày 03/12.
-- Thứ tự: tài khoản/địa chỉ; sản phẩm/lựa chọn; file/tài nguyên;
-- thiết kế/phiên bản; giỏ; đơn/bản lưu dòng đơn; voucher;
-- lần thanh toán; giao hàng; nội dung QR; đánh giá/nhật ký cần thiết.
-- Phải có PK/FK, UNIQUE/CHECK phù hợp, Unicode và kiểu tiền chính xác.
-- Không DROP DATABASE hoặc xóa dữ liệu đang dùng để cập nhật schema.
THROW 51000, N'Chưa có schema được bàn giao. Hoàn thiện đặc tả và create-tables.sql trước khi chạy.', 1;
