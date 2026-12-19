-- 031 · Dữ liệu thử đề xuất sản phẩm — CHỈ database local MemoriaLab_Reco_Local (SQL Server Express của Vũ Huy).
-- KHÔNG chạy trên Azure/MemoriaLab_Dev. Chạy sau baseline, seed, các migration nhóm 1–5 và 031, sau seed-auth.js.
-- Mã nhận diện dữ liệu thử: đơn RECO-LOCAL-*, email reco.*@example.test (không đăng nhập được: password_hash không hợp lệ).
-- Chạy lại được: xóa dữ liệu RECO-LOCAL cũ rồi nạp lại trong một transaction.
-- Kịch bản:
--   khach.a@example.test  đã thanh toán Photostrip 1×3 (SP1); tìm "khung ảnh gỗ", xem Scrapbook (SP6) 2 lần,
--                         yêu thích Postcard Y2K (SP3).
--   khach.b@example.test  chỉ có đơn CHƯA thanh toán (SP5), đơn đã thanh toán nhưng ĐÃ HỦY (SP3)
--                         và đơn ĐÃ HOÀN TIỀN (SP2) -> không được tính là lịch sử mua.
--   reco.mua1..5          đơn đã thanh toán tạo dữ liệu "khách mua A cũng mua B" và độ phổ biến;
--                         cặp SP1 + SP4 có đúng 3 khách độc lập (mua1, mua2, mua5) = ngưỡng tối thiểu.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'MemoriaLab_Reco_Local' OR CAST(SERVERPROPERTY('EngineEdition') AS INT) = 5
    THROW 53190, N'Fixture 031 chỉ chạy trên MemoriaLab_Reco_Local của SQL Server local.', 1;
IF OBJECT_ID(N'dbo.recommendation_events', N'U') IS NULL
    THROW 53191, N'Chạy 031-recommendation-events.sql trước.', 1;
IF NOT EXISTS (SELECT 1 FROM dbo.users WHERE email = 'khach.a@example.test')
   OR NOT EXISTS (SELECT 1 FROM dbo.users WHERE email = 'khach.b@example.test')
    THROW 53192, N'Chạy backend/scripts/seed-auth.js trên DB local trước.', 1;

BEGIN TRY
BEGIN TRANSACTION;

-- Dọn dữ liệu thử cũ.
DECLARE @old_orders TABLE (order_id INT);
INSERT INTO @old_orders SELECT order_id FROM dbo.orders WHERE order_code LIKE 'RECO-LOCAL-%';
DECLARE @old_designs TABLE (design_id INT);
INSERT INTO @old_designs SELECT DISTINCT design_id FROM dbo.order_items WHERE order_id IN (SELECT order_id FROM @old_orders) AND design_id IS NOT NULL;
DELETE FROM dbo.order_items WHERE order_id IN (SELECT order_id FROM @old_orders);
DELETE FROM dbo.orders WHERE order_id IN (SELECT order_id FROM @old_orders);
DELETE FROM dbo.design_versions WHERE design_id IN (SELECT design_id FROM @old_designs);
DELETE FROM dbo.designs WHERE design_id IN (SELECT design_id FROM @old_designs);
DELETE e FROM dbo.recommendation_events e
  JOIN dbo.users u ON u.user_id = e.user_id
  WHERE u.email IN ('khach.a@example.test', 'khach.b@example.test') OR u.email LIKE 'reco.%@example.test';

-- Khách mua thử (không đăng nhập được).
INSERT INTO dbo.users (email, password_hash, role, display_name)
SELECT seed.email, 'LOCAL-FIXTURE-NO-LOGIN', 'customer', seed.display_name
FROM (VALUES ('reco.mua1@example.test', N'Khách thử mua 1'), ('reco.mua2@example.test', N'Khách thử mua 2'),
             ('reco.mua3@example.test', N'Khách thử mua 3'), ('reco.mua4@example.test', N'Khách thử mua 4'),
             ('reco.mua5@example.test', N'Khách thử mua 5')) seed(email, display_name)
WHERE NOT EXISTS (SELECT 1 FROM dbo.users u WHERE u.email = seed.email);

-- Kịch bản đơn: mã đơn, email, sản phẩm, trạng thái đơn, trạng thái thanh toán, số ngày trước.
DECLARE @plan TABLE (order_code VARCHAR(64), email VARCHAR(254), product_id INT, order_status VARCHAR(32), payment_status VARCHAR(24), days_ago INT);
INSERT INTO @plan VALUES
  ('RECO-LOCAL-A1', 'khach.a@example.test', 1, 'completed', 'paid', 20),
  ('RECO-LOCAL-B1', 'khach.b@example.test', 5, 'awaiting_payment', 'unpaid', 2),
  ('RECO-LOCAL-B2', 'khach.b@example.test', 3, 'cancelled', 'paid', 5),
  ('RECO-LOCAL-B3', 'khach.b@example.test', 2, 'completed', 'refunded', 9),
  ('RECO-LOCAL-M1', 'reco.mua1@example.test', 1, 'completed', 'paid', 30),
  ('RECO-LOCAL-M1', 'reco.mua1@example.test', 4, 'completed', 'paid', 30),
  ('RECO-LOCAL-M2', 'reco.mua2@example.test', 1, 'completed', 'paid', 12),
  ('RECO-LOCAL-M2B', 'reco.mua2@example.test', 4, 'in_production', 'paid', 6),
  ('RECO-LOCAL-M3', 'reco.mua3@example.test', 2, 'completed', 'paid', 40),
  ('RECO-LOCAL-M3', 'reco.mua3@example.test', 6, 'completed', 'paid', 40),
  ('RECO-LOCAL-M4', 'reco.mua4@example.test', 3, 'approved', 'paid', 8),
  ('RECO-LOCAL-M4', 'reco.mua4@example.test', 5, 'approved', 'paid', 8),
  ('RECO-LOCAL-M4B', 'reco.mua4@example.test', 4, 'completed', 'paid', 3),
  ('RECO-LOCAL-M5', 'reco.mua5@example.test', 1, 'completed', 'paid', 15),
  ('RECO-LOCAL-M5', 'reco.mua5@example.test', 4, 'completed', 'paid', 15);

DECLARE @code VARCHAR(64), @email VARCHAR(254), @order_status VARCHAR(32), @payment_status VARCHAR(24), @days INT;
DECLARE @user_id INT, @order_id INT, @subtotal DECIMAL(19,0);
DECLARE order_cursor CURSOR LOCAL FAST_FORWARD FOR
  SELECT order_code, MIN(email), MIN(order_status), MIN(payment_status), MIN(days_ago) FROM @plan GROUP BY order_code;
OPEN order_cursor;
FETCH NEXT FROM order_cursor INTO @code, @email, @order_status, @payment_status, @days;
WHILE @@FETCH_STATUS = 0
BEGIN
  SELECT @user_id = user_id FROM dbo.users WHERE email = @email;
  SELECT @subtotal = SUM(p.base_price) FROM @plan pl JOIN dbo.products p ON p.product_id = pl.product_id WHERE pl.order_code = @code;
  INSERT INTO dbo.orders (order_code, user_id, order_status, payment_method, payment_status, payment_status_updated_at,
    recipient_name, recipient_phone, province_code, province, ward, address_detail, subtotal, discount_total,
    shipping_zone, rate_version, shipping_fee, grand_total, created_at, updated_at, cancel_reason)
  VALUES (@code, @user_id, @order_status, 'VNPAY', @payment_status,
    CASE WHEN @payment_status = 'paid' THEN DATEADD(DAY, -@days, SYSUTCDATETIME()) END,
    N'Khách thử đề xuất', '0900000000', '79', N'TP. Hồ Chí Minh', N'Phường thử', N'1 Đường thử', @subtotal, 0,
    'Z1', 'RECO-LOCAL', 0, @subtotal, DATEADD(DAY, -@days, SYSUTCDATETIME()), DATEADD(DAY, -@days, SYSUTCDATETIME()),
    CASE WHEN @order_status = 'cancelled' THEN N'Dữ liệu thử: đơn đã hủy không được tính.' END);
  SET @order_id = SCOPE_IDENTITY();

  DECLARE @product_id INT, @design_id INT, @version_id INT;
  DECLARE item_cursor CURSOR LOCAL FAST_FORWARD FOR SELECT product_id FROM @plan WHERE order_code = @code;
  OPEN item_cursor;
  FETCH NEXT FROM item_cursor INTO @product_id;
  WHILE @@FETCH_STATUS = 0
  BEGIN
    INSERT INTO dbo.designs (user_id, product_id) VALUES (@user_id, @product_id);
    SET @design_id = SCOPE_IDENTITY();
    INSERT INTO dbo.design_versions (design_id, user_id, version_no, template_id, physical_size, canvas_config_json)
    SELECT TOP 1 @design_id, @user_id, 1, t.template_id, t.physical_size, N'{}'
    FROM dbo.template_products tp JOIN dbo.templates t ON t.template_id = tp.template_id
    WHERE tp.product_id = @product_id ORDER BY tp.component_no, t.template_id;
    SET @version_id = SCOPE_IDENTITY();
    INSERT INTO dbo.order_items (order_id, product_id, product_name_snapshot, spec_snapshot, options_snapshot,
      unit_price, surcharge_per_unit, quantity, line_total, design_id, version_id)
    SELECT @order_id, p.product_id, p.name, N'{}', N'{}', p.base_price, 0, 1, p.base_price, @design_id, @version_id
    FROM dbo.products p WHERE p.product_id = @product_id;
    FETCH NEXT FROM item_cursor INTO @product_id;
  END;
  CLOSE item_cursor; DEALLOCATE item_cursor;
  FETCH NEXT FROM order_cursor INTO @code, @email, @order_status, @payment_status, @days;
END;
CLOSE order_cursor; DEALLOCATE order_cursor;

-- Lịch sử tìm kiếm và xem của khách A (gắn theo tài khoản).
DECLARE @a INT = (SELECT user_id FROM dbo.users WHERE email = 'khach.a@example.test');
INSERT INTO dbo.recommendation_events (user_id, event_type, product_id, search_term, created_at) VALUES
  (@a, 'search', NULL, N'khung ảnh gỗ', DATEADD(DAY, -2, SYSUTCDATETIME())),
  (@a, 'view', 6, NULL, DATEADD(DAY, -2, SYSUTCDATETIME())),
  (@a, 'view', 6, NULL, DATEADD(DAY, -1, SYSUTCDATETIME())),
  (@a, 'wishlist_add', 3, NULL, DATEADD(DAY, -3, SYSUTCDATETIME()));

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;

SELECT o.order_code, u.email, o.order_status, o.payment_status, STRING_AGG(CAST(oi.product_id AS VARCHAR(10)), ',') AS products
FROM dbo.orders o JOIN dbo.users u ON u.user_id = o.user_id JOIN dbo.order_items oi ON oi.order_id = o.order_id
WHERE o.order_code LIKE 'RECO-LOCAL-%' GROUP BY o.order_code, u.email, o.order_status, o.payment_status ORDER BY o.order_code;
