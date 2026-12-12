/* Script bàn giao Wishlist; chạy sau create-tables.sql có users và products.
   Không tự chạy trên Azure; Huy rà thứ tự và áp dụng theo quy trình nhóm. */
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb') THROW 51900, N'Chọn database ứng dụng.', 1;
IF OBJECT_ID(N'dbo.users', N'U') IS NULL OR OBJECT_ID(N'dbo.products', N'U') IS NULL THROW 51901, N'Cần bảng users và products trước.', 1;
IF OBJECT_ID(N'dbo.wishlist_items', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.wishlist_items (
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_wishlist_items_created DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_wishlist_items PRIMARY KEY (user_id, product_id),
    CONSTRAINT FK_wishlist_items_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
    CONSTRAINT FK_wishlist_items_product FOREIGN KEY (product_id) REFERENCES dbo.products(product_id)
  );
END
ELSE
BEGIN
  IF COL_LENGTH(N'dbo.wishlist_items',N'user_id') IS NULL OR COL_LENGTH(N'dbo.wishlist_items',N'product_id') IS NULL OR COL_LENGTH(N'dbo.wishlist_items',N'created_at') IS NULL
    THROW 51902, N'Bảng wishlist_items không tương thích; dừng để rà.', 1;
  IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE parent_object_id=OBJECT_ID(N'dbo.wishlist_items') AND name=N'PK_wishlist_items')
    OR (SELECT COUNT(*) FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.wishlist_items') AND name IN (N'FK_wishlist_items_user',N'FK_wishlist_items_product') AND is_disabled=0 AND is_not_trusted=0) <> 2
    THROW 51903, N'Bảng wishlist_items thiếu ràng buộc yêu cầu; dừng để rà.', 1;
END;
