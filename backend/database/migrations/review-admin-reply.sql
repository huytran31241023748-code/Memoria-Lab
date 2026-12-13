-- Chạy sau migration tạo dbo.reviews; Huy áp dụng trên database chung.
-- Chạy lại an toàn; giữ nguyên đánh giá và phản hồi đã có.
IF OBJECT_ID(N'dbo.reviews', N'U') IS NULL
    THROW 51000, N'Cần tạo dbo.reviews trước migration này.', 1;
IF COL_LENGTH(N'dbo.reviews', N'admin_reply') IS NULL
    ALTER TABLE dbo.reviews ADD admin_reply NVARCHAR(1000) NULL;
