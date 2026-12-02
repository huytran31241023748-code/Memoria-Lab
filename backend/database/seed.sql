-- MẪU CHƯA TRIỂN KHAI. Yến nhập dữ liệu đã được chủ module rà soát.
-- Giữ mã sản phẩm 1..8; không tự đặt giá/phí/voucher hoặc tài khoản có mật khẩu chung.
-- Không dùng dữ liệu cá nhân thật. Dữ liệu thử phải được nhận diện và chạy có transaction.
THROW 51001, N'Chưa có dữ liệu thử đã kiểm tra. Hoàn thiện seed.sql sau create-tables.sql.', 1;
