/* =====================================================================================
   009-cart-lines-without-design-verify.sql — Kiểm tra sau khi chạy 009 (Quyên)
   -------------------------------------------------------------------------------------
   Chỉ đọc + chèn thử trong transaction rồi ROLLBACK. Không để lại dữ liệu.
   Cần ít nhất 1 tài khoản trong dbo.users và sản phẩm 1, 7, 8 trong dbo.products (seed.sql).
   Kết quả mong đợi: mọi dòng ở cột ket_qua là DAT.
   ===================================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT OFF;

DECLARE @ket_qua TABLE (ca NVARCHAR(200), ket_qua NVARCHAR(20));

-- 1. Hai CHECK tồn tại, đang bật và trusted.
INSERT INTO @ket_qua
SELECT N'CHECK ' + n.name + N' tồn tại, bật, trusted',
       CASE WHEN c.name IS NOT NULL AND c.is_disabled = 0 AND c.is_not_trusted = 0 THEN N'DAT' ELSE N'KHONG DAT' END
FROM (VALUES (N'CK_cart_items_3'), (N'CK_cart_items_4')) n(name)
LEFT JOIN sys.check_constraints c ON c.name = n.name AND c.parent_object_id = OBJECT_ID(N'dbo.cart_items');

DECLARE @user_id INT = (SELECT TOP (1) user_id FROM dbo.users ORDER BY user_id);
IF @user_id IS NULL OR NOT EXISTS (SELECT 1 FROM dbo.products WHERE product_id IN (1, 7, 8) HAVING COUNT(*) = 3)
BEGIN
  INSERT INTO @ket_qua VALUES (N'Chèn thử: bỏ qua vì chưa có tài khoản hoặc sản phẩm 1/7/8', N'CHUA THU');
END
ELSE
BEGIN
  DECLARE @hash BINARY(32) = HASHBYTES('SHA2_256', N'verify-009');

  -- 2. Các ca phải ĐƯỢC chèn.
  BEGIN TRANSACTION;
  BEGIN TRY
    INSERT INTO dbo.cart_items (user_id, product_id, options_json, customization_hash, quantity)
    VALUES (@user_id, 1, N'{}', @hash, 1);
    INSERT INTO @ket_qua VALUES (N'SP1 chưa có ảnh (không design) được lưu', N'DAT');
  END TRY
  BEGIN CATCH
    INSERT INTO @ket_qua VALUES (N'SP1 chưa có ảnh (không design) được lưu: ' + LEFT(ERROR_MESSAGE(), 120), N'KHONG DAT');
  END CATCH;
  BEGIN TRY
    INSERT INTO dbo.cart_items (user_id, product_id, options_json, customization_hash, quantity)
    VALUES (@user_id, 7, N'{}', @hash, 1);
    INSERT INTO @ket_qua VALUES (N'SP7 chưa có trang kỷ niệm được lưu', N'DAT');
  END TRY
  BEGIN CATCH
    INSERT INTO @ket_qua VALUES (N'SP7 chưa có trang kỷ niệm được lưu: ' + LEFT(ERROR_MESSAGE(), 120), N'KHONG DAT');
  END CATCH;
  BEGIN TRY
    INSERT INTO dbo.cart_items (user_id, product_id, options_json, customization_hash, quantity)
    VALUES (@user_id, 8, N'{}', @hash, 1);
    INSERT INTO @ket_qua VALUES (N'SP8 chưa có nhóm combo được lưu', N'DAT');
  END TRY
  BEGIN CATCH
    INSERT INTO @ket_qua VALUES (N'SP8 chưa có nhóm combo được lưu: ' + LEFT(ERROR_MESSAGE(), 120), N'KHONG DAT');
  END CATCH;
  ROLLBACK TRANSACTION;

  -- 3. Các ca phải BỊ CHẶN.
  BEGIN TRANSACTION;
  BEGIN TRY
    INSERT INTO dbo.cart_items (user_id, product_id, options_json, customization_hash, quantity, memory_id)
    VALUES (@user_id, 1, N'{}', @hash, 1, 2147483647);
    INSERT INTO @ket_qua VALUES (N'SP1 gắn memory_id bị chặn', N'KHONG DAT');
  END TRY
  BEGIN CATCH
    INSERT INTO @ket_qua VALUES (N'SP1 gắn memory_id bị chặn', CASE WHEN ERROR_MESSAGE() LIKE N'%CK_cart_items_4%' THEN N'DAT' ELSE N'KHONG DAT' END);
  END CATCH;
  IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;

  BEGIN TRANSACTION;
  BEGIN TRY
    INSERT INTO dbo.cart_items (user_id, product_id, options_json, customization_hash, quantity, design_id)
    VALUES (@user_id, 1, N'{}', @hash, 1, 2147483647);
    INSERT INTO @ket_qua VALUES (N'SP1 có design_id nhưng thiếu version_id bị chặn', N'KHONG DAT');
  END TRY
  BEGIN CATCH
    INSERT INTO @ket_qua VALUES (N'SP1 có design_id nhưng thiếu version_id bị chặn', CASE WHEN ERROR_MESSAGE() LIKE N'%CK_cart_items_3%' THEN N'DAT' ELSE N'KHONG DAT' END);
  END CATCH;
  IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
END;

SELECT ca, ket_qua FROM @ket_qua;
