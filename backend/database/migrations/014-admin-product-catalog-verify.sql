-- Migration hậu kiểm schema quản lý sản phẩm Admin: xác nhận cột, unique index và check constraint đã triển khai, sau đó thống kê catalog.
SET NOCOUNT ON;

-- Kiểm tra điều kiện schema/index/constraint; THROW dừng bước verify nếu cấu hình chưa đầy đủ.
IF OBJECT_ID(N'dbo.products', N'U') IS NULL
   OR COL_LENGTH(N'dbo.products', N'admin_updated_at') IS NULL
   OR COL_LENGTH(N'dbo.products', N'admin_create_request_id') IS NULL
   OR COL_LENGTH(N'dbo.products', N'admin_removed_at') IS NULL
    THROW 51421, N'Chưa áp dụng đầy đủ migration Admin Sản phẩm trên database này.', 1;

-- Kiểm tra điều kiện schema/index/constraint; THROW dừng bước verify nếu cấu hình chưa đầy đủ.
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.products') AND name = N'UX_products_admin_create_request'
      AND is_unique = 1 AND has_filter = 1 AND is_disabled = 0
)
    THROW 51422, N'Thiếu chỉ mục chống gửi trùng khi thêm sản phẩm.', 1;

-- Kiểm tra điều kiện schema/index/constraint; THROW dừng bước verify nếu cấu hình chưa đầy đủ.
IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.products') AND name = N'CK_products_admin_removed_inactive'
      AND is_disabled = 0 AND is_not_trusted = 0
)
    THROW 51423, N'Thiếu ràng buộc sản phẩm đã xóa phải ngừng bán.', 1;

EXEC(N'
    SELECT COUNT(*) AS catalog_total,
      COUNT(CASE WHEN is_active = 1 THEN 1 END) AS active,
      COUNT(CASE WHEN is_active = 0 THEN 1 END) AS hidden
    FROM dbo.products WHERE admin_removed_at IS NULL;
    SELECT COUNT(*) AS removed FROM dbo.products WHERE admin_removed_at IS NOT NULL;
');
