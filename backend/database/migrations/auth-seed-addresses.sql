-- DU LIEU GIA: chi chay qua backend/scripts/seed-auth-addresses.js, sau seed tai khoan.
-- @expected_database va @province_code duoc bind; ma tinh phai do nhom cung cap va da co trong provinces.
-- Khong tao tinh/vung giao/phi van chuyen. Dia chi nay khong dung gui hang that.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF @expected_database IS NULL OR DB_NAME()<>@expected_database
    THROW 51054,N'Database thực tế không khớp xác nhận seed địa chỉ.',1;
IF OBJECT_ID(N'dbo.users',N'U') IS NULL OR OBJECT_ID(N'dbo.addresses',N'U') IS NULL OR OBJECT_ID(N'dbo.provinces',N'U') IS NULL
    THROW 51055,N'Cần users, addresses và provinces trước dữ liệu địa chỉ.',1;
IF NOT EXISTS(SELECT 1 FROM dbo.provinces WHERE province_code=@province_code)
    THROW 51056,N'Mã tỉnh thử chưa có trong danh mục nhóm.',1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @a INT,@b INT;
    SELECT @a=user_id FROM dbo.users WITH(UPDLOCK,HOLDLOCK) WHERE email='khach.a@example.test' AND role='customer' AND status='active';
    SELECT @b=user_id FROM dbo.users WITH(UPDLOCK,HOLDLOCK) WHERE email='khach.b@example.test' AND role='customer' AND status='active';
    IF @a IS NULL OR @b IS NULL OR @a=@b
        THROW 51057,N'Cần hai Customer A/B từ bộ seed auth đã được xác nhận.',1;
    IF EXISTS(SELECT 1 FROM dbo.addresses WITH(UPDLOCK,HOLDLOCK) WHERE user_id IN(@a,@b))
        THROW 51058,N'Customer thử đã có địa chỉ; dừng đối chiếu, không ghi đè địa chỉ mặc định.',1;
    INSERT INTO dbo.addresses(user_id,recipient_name,phone,province_code,district,ward,detail,is_default)
    OUTPUT INSERTED.address_id,INSERTED.user_id,INSERTED.province_code,INSERTED.is_default
    SELECT v.user_id,v.recipient_name,'0900000000',p.province_code,NULL,N'Phường kiểm thử',v.detail,1
    FROM (VALUES(@a,N'Người nhận mẫu A',N'Địa chỉ kiểm thử A — không giao hàng'),
                (@b,N'Người nhận mẫu B',N'Địa chỉ kiểm thử B — không giao hàng')) AS v(user_id,recipient_name,detail)
    CROSS JOIN dbo.provinces AS p WHERE p.province_code=@province_code;
    IF @@ROWCOUNT<>2 THROW 51060,N'Chưa tạo đủ hai địa chỉ; kiểm tra danh mục tỉnh và rollback.',1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
-- Chay mot lan; seed tai khoan va dia chi tach dot de khong chan moc xac thuc 18:00.
