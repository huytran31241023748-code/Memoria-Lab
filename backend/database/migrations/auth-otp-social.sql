-- Chạy sau khi đã có dbo.users. Chạy lại vẫn giữ các mã và liên kết hiện có.
-- Hoàn tác giao dịch nếu có lỗi thực thi khi tạo bảng.
SET XACT_ABORT ON;
BEGIN TRANSACTION;
-- Mỗi email giữ một mã dưới dạng giá trị băm, kèm thời điểm gửi, số lần thử và trạng thái đã dùng.
IF OBJECT_ID('dbo.registration_codes','U') IS NULL
CREATE TABLE dbo.registration_codes (
  email VARCHAR(254) COLLATE Latin1_General_100_BIN2 PRIMARY KEY,
  digest BINARY(32) NOT NULL,
  sent_at DATETIME2 NOT NULL,
  attempts TINYINT NOT NULL DEFAULT 0,
  consumed BIT NOT NULL DEFAULT 0
);
-- Ghép mã định danh của từng nhà cung cấp với tài khoản nội bộ.
IF OBJECT_ID('dbo.social_identities','U') IS NULL
CREATE TABLE dbo.social_identities (
  provider VARCHAR(10) NOT NULL CHECK(provider IN ('google','facebook')),
  subject VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL,
  user_id INT NOT NULL REFERENCES dbo.users(user_id),
  linked_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  -- Mỗi danh tính chỉ có một chủ và mỗi chủ chỉ liên kết một tài khoản của từng nhà cung cấp.
  PRIMARY KEY(provider, subject),
  UNIQUE(user_id, provider)
);
COMMIT;
