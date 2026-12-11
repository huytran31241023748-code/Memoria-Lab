-- Memoria Lab: chốt số ảnh upload theo bảng quy cách mới của leader.
-- SP4: đúng 1 ảnh; SP6: đúng 3 ảnh. Giữ nguyên layout hiện có (single/grid-2).
-- Chạy sau baseline create-tables.sql + seed.sql; không chạy lại seed trên DB đã có dữ liệu.
-- Huy xác nhận số migration và database đích trước khi áp dụng. Không chạy trực tiếp trên Production.
SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRY
  BEGIN TRANSACTION;

  IF NOT EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 4 AND component_no = 1
  ) OR NOT EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 6 AND component_no = 1
  )
    THROW 51720, N'Thiếu component SP4 hoặc SP6; dừng để đối chiếu dữ liệu sản phẩm.', 1;

  IF EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 4 AND component_no = 1 AND layout <> 'single'
  ) OR EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 6 AND component_no = 1 AND layout <> 'grid-2'
  )
    THROW 51721, N'Layout SP4/SP6 khác cấu hình đã đối chiếu; không tự ý ghi đè.', 1;

  IF EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 4 AND component_no = 1
      AND NOT ((min_photos = 1 AND max_photos = 4) OR (min_photos = 1 AND max_photos = 1))
  ) OR EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE product_id = 6 AND component_no = 1
      AND NOT ((min_photos = 4 AND max_photos = 8) OR (min_photos = 3 AND max_photos = 3))
  )
    THROW 51722, N'Số ảnh SP4/SP6 đang ở trạng thái ngoài dự kiến; không tự ý ghi đè.', 1;

  UPDATE dbo.product_components
  SET min_photos = 1, max_photos = 1
  WHERE product_id = 4 AND component_no = 1;

  UPDATE dbo.product_components
  SET min_photos = 3, max_photos = 3
  WHERE product_id = 6 AND component_no = 1;

  IF EXISTS (
    SELECT 1 FROM dbo.product_components
    WHERE (product_id = 4 AND component_no = 1 AND (min_photos <> 1 OR max_photos <> 1))
       OR (product_id = 6 AND component_no = 1 AND (min_photos <> 3 OR max_photos <> 3))
  )
    THROW 51723, N'Không xác minh được số ảnh sau cập nhật.', 1;

  COMMIT TRANSACTION;

  SELECT product_id, component_no, name, layout, min_photos, max_photos
  FROM dbo.product_components
  WHERE (product_id = 4 AND component_no = 1)
     OR (product_id = 6 AND component_no = 1)
  ORDER BY product_id, component_no;
END TRY
BEGIN CATCH
  IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;
