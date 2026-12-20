-- Chạy sau cấu trúc hồ sơ, Wishlist và auth-otp-social.sql.
SET XACT_ABORT ON;
-- Dừng trước khi thay đổi lược đồ nếu chọn nhầm cơ sở dữ liệu hệ thống hoặc thiếu bảng phụ thuộc.
IF DB_NAME() IN ('master','tempdb','model','msdb') THROW 51930, N'Cần chọn cơ sở dữ liệu ứng dụng.', 1;
IF OBJECT_ID('dbo.social_identities','U') IS NULL OR OBJECT_ID('dbo.wishlist_items','U') IS NULL
  THROW 51931, N'Cần bảng liên kết và danh sách yêu thích.', 1;
BEGIN TRANSACTION;
-- Giữ khóa ngoại cho đơn hàng nhưng không cho mở khóa hồ sơ đã xóa.
IF COL_LENGTH('dbo.users','deleted_at') IS NULL
  ALTER TABLE dbo.users ADD deleted_at DATETIME2 NULL;
IF OBJECT_ID('dbo.CK_users_deleted_locked','C') IS NULL
  EXEC(N'ALTER TABLE dbo.users ADD CONSTRAINT CK_users_deleted_locked CHECK (deleted_at IS NULL OR status=''locked'')');
-- Mã xóa tách biệt với mã đăng ký và liên kết khôi phục mật khẩu.
IF OBJECT_ID('dbo.account_deletion_codes','U') IS NULL
  CREATE TABLE dbo.account_deletion_codes (
    user_id INT PRIMARY KEY REFERENCES dbo.users(user_id),
    -- Chỉ lưu mã đã băm. Thời điểm gửi và số lần thử giới hạn việc xác nhận.
    digest BINARY(32) NOT NULL,
    sent_at DATETIME2 NOT NULL,
    attempts TINYINT NOT NULL DEFAULT 0 CHECK (attempts <= 5)
  );
COMMIT;
