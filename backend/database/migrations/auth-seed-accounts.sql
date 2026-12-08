-- DU LIEU THU: chi chay qua backend/scripts/seed-auth.js de bind tham so va bam mat khau.
-- Tham so @expected_database, @customer_a_hash, @customer_b_hash, @admin_hash duoc cap rieng.
-- Khong F5 truc tiep khi chua bind; khong dien mat khau/hash that vao file nay.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF @expected_database IS NULL OR DB_NAME()<>@expected_database
    THROW 51050,N'Database thực tế không khớp xác nhận seed.',1;
IF OBJECT_ID(N'dbo.users',N'U') IS NULL
    THROW 51051,N'Cần bảng users trước seed tài khoản.',1;
-- Cot email tam phai cung collation voi users.email, ke ca database local dung collation khac.
DECLARE @fixtures TABLE(email VARCHAR(254) COLLATE Latin1_General_100_BIN2,password_hash VARCHAR(255),role VARCHAR(16),display_name NVARCHAR(200));
INSERT INTO @fixtures VALUES
    ('khach.a@example.test',@customer_a_hash,'customer',N'Khách mẫu A'),
    ('khach.b@example.test',@customer_b_hash,'customer',N'Khách mẫu B'),
    ('admin.qa@example.test',@admin_hash,'admin',N'Quản trị thử nghiệm');
IF EXISTS(SELECT 1 FROM @fixtures WHERE password_hash IS NULL
          OR password_hash NOT LIKE 'scrypt$v1$131072$8$1$%' OR DATALENGTH(password_hash)<100)
    THROW 51052,N'Cần hash hợp lệ do tiện ích auth tạo từ cấu hình riêng.',1;
BEGIN TRY
    BEGIN TRANSACTION;
    IF EXISTS(SELECT 1 FROM dbo.users WITH(UPDLOCK,HOLDLOCK) WHERE email IN(SELECT email FROM @fixtures))
        THROW 51053,N'Tài khoản thử đã tồn tại; dừng đối chiếu, không ghi đè.',1;
    INSERT INTO dbo.users(email,password_hash,role,display_name,phone,status,created_at,updated_at)
    OUTPUT INSERTED.user_id,INSERTED.email,INSERTED.role
    SELECT email,password_hash,role,display_name,NULL,'active',SYSUTCDATETIME(),SYSUTCDATETIME() FROM @fixtures;
    IF @@ROWCOUNT<>3 THROW 51059,N'Chưa tạo đủ ba tài khoản thử; rollback cả lượt.',1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
-- Chay mot lan. Trung bat ky email nao thi rollback ca dot, khong doi mat khau/role tai khoan cu.
-- ID do SQL cap; khong ep ve ID minh hoa 25/26/27. Cong bo recordset tra ve sau khi thanh cong.
