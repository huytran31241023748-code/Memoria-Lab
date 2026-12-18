-- Migration: Bổ sung thời điểm thử gửi email gần nhất cho email_outbox.
-- Mục đích: Hỗ trợ cơ chế retry và lease, giúp hệ thống theo dõi
-- thời điểm xử lý email, hạn chế gửi lặp và quản lý các lần thử gửi lại.

-- Bật chế độ tự động rollback toàn bộ transaction nếu xảy ra lỗi
-- trong quá trình thực thi các câu lệnh SQL.
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF OBJECT_ID(N'dbo.email_outbox', N'U') IS NULL
  THROW 52401, N'Run the approved email_outbox schema first.', 1;
IF COL_LENGTH(N'dbo.email_outbox', N'last_attempt_at') IS NULL
  ALTER TABLE dbo.email_outbox ADD last_attempt_at DATETIME2 NULL;
-- Phạm vi tác động: Chỉ thay đổi cấu trúc bảng dbo.email_outbox,
-- không xóa hoặc cập nhật dữ liệu email hiện có.
-- Kiểm tra sau migration: Xác nhận cột last_attempt_at tồn tại
-- và có kiểu dữ liệu DATETIME2, cho phép giá trị NULL.
-- Rollback: Nếu cần hoàn nguyên, có thể xóa cột last_attempt_at
-- sau khi xác nhận không còn thành phần nào phụ thuộc vào cột này.
