/* =====================================================================================
   009-cart-lines-without-design.sql — Giỏ nhận dòng chưa có ảnh, SP7 chưa cần trang kỷ niệm (Quyên)
   -------------------------------------------------------------------------------------
   Lý do       : QUY TẮC THIẾT KẾ 10/12 (mục 1, 5.2, 8.2, 13.1):
                 - Thêm giỏ khi chưa có ảnh được phép, dòng giỏ ghi "cần bổ sung ảnh".
                 - QR SP7 cấp khi tạo đơn thành công, không bắt có memory_id lúc ở giỏ.
                 Ràng buộc cũ CK_cart_items_3 / CK_cart_items_4 của create-tables.sql chặn hai việc này.
   Số thứ tự   : 009 là đề xuất. Huy đối chiếu danh mục migration và chốt số trước khi áp dụng.
   Loại script : Chỉ đổi cấu trúc (thay 2 CHECK của dbo.cart_items). Không nạp dữ liệu, không xóa dữ liệu.
   Thứ tự      : Sau create-tables.sql, verify-schema.sql, seed.sql (và 006–008 nếu đã chạy).
   Phụ thuộc   : dbo.cart_items theo baseline 2026-12-09-v1.
   Chạy lại    : An toàn. Chạy lần hai chỉ thay lại đúng 2 CHECK bằng cùng nội dung.
   Dữ liệu cũ  : Mọi dòng hợp lệ với CHECK cũ đều hợp lệ với CHECK mới (CHECK mới chỉ nới điều kiện).
                 CHECK mới tạo WITH CHECK nên vẫn "trusted", verify-schema.sql vẫn đạt.
   Đơn hàng    : Không đổi. Backend vẫn bắt dòng đặt hàng phải đủ thiết kế và file hợp lệ
                 (pricing.service.js kiểm tra lại lúc tạo đơn).
   Khôi phục   : Chỉ khi không còn dòng giỏ thiếu thiết kế/thiếu memory SP7: xóa 2 CHECK mới rồi tạo lại
                 đúng 2 CHECK cũ trong create-tables.sql. Không xóa dòng giỏ của khách để khôi phục.
   ===================================================================================== */
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() IN (N'master', N'model', N'msdb', N'tempdb')
  THROW 50901, N'Dừng: chọn database ứng dụng/thử nghiệm, không chạy trên database hệ thống.', 1;
IF @@TRANCOUNT <> 0
  THROW 50902, N'Dừng: hoàn tất transaction hiện tại trước khi chạy migration 009.', 1;
IF OBJECT_ID(N'dbo.cart_items', N'U') IS NULL
  THROW 50903, N'Dừng: chưa có bảng dbo.cart_items. Chạy create-tables.sql trước.', 1;
IF COL_LENGTH(N'dbo.cart_items', N'design_id') IS NULL
   OR COL_LENGTH(N'dbo.cart_items', N'version_id') IS NULL
   OR COL_LENGTH(N'dbo.cart_items', N'combo_group_id') IS NULL
   OR COL_LENGTH(N'dbo.cart_items', N'memory_id') IS NULL
  THROW 50904, N'Dừng: dbo.cart_items thiếu cột design_id/version_id/combo_group_id/memory_id của baseline.', 1;

BEGIN TRANSACTION;

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_cart_items_3' AND parent_object_id = OBJECT_ID(N'dbo.cart_items'))
  ALTER TABLE dbo.cart_items DROP CONSTRAINT CK_cart_items_3;
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_cart_items_4' AND parent_object_id = OBJECT_ID(N'dbo.cart_items'))
  ALTER TABLE dbo.cart_items DROP CONSTRAINT CK_cart_items_4;

-- SP8 (combo): không có design_id/version_id chung; combo_group_id có thể NULL khi chưa có ảnh.
-- SP1–SP7: không có combo_group_id; design_id và version_id cùng có hoặc cùng NULL (NULL = chưa có ảnh).
ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT CK_cart_items_3 CHECK (
  (product_id = 8 AND design_id IS NULL AND version_id IS NULL)
  OR (product_id <> 8 AND combo_group_id IS NULL
      AND ((design_id IS NULL AND version_id IS NULL) OR (design_id IS NOT NULL AND version_id IS NOT NULL)))
);

-- Chỉ SP7 được gắn trang kỷ niệm; SP7 ở giỏ không bắt buộc có memory_id (QR cấp khi tạo đơn).
ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT CK_cart_items_4 CHECK (
  product_id = 7 OR memory_id IS NULL
);

COMMIT TRANSACTION;

SELECT name, is_disabled, is_not_trusted, definition
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID(N'dbo.cart_items') AND name IN (N'CK_cart_items_3', N'CK_cart_items_4')
ORDER BY name;
