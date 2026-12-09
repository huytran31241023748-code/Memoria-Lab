/* =====================================================================================
   005-cod-shipment-test-data.sql — NẠP DỮ LIỆU THỬ: COD và vận chuyển (Vũ Huy)
   -------------------------------------------------------------------------------------
   Loại script : Dữ liệu thử cho DB phát triển. KHÔNG chạy trên Production.
   Số thứ tự   : TẠM, Huy thống nhất khi gộp. Chạy SAU 001-shipping-payments-schema.sql.
   Yêu cầu     : SQL Server 2017+ hoặc Azure SQL (dùng STRING_AGG ... WITHIN GROUP).

   *** CHƯA CHẠY ĐƯỢC: CÒN CHỜ ĐẦU VÀO ***
   - Đơn thử COD (Quyên): điền các biến @order_* là order_id có thật, payment_method 'COD',
     chưa hủy, ĐƯỢC TẠO QUA GIAO DỊCH TẠO ĐƠN (docs/api/README.md, bước 10): mỗi đơn đã có
     shipment `not_ready` kèm đúng một dòng lịch sử (NULL -> not_ready) và bản ghi COD
     `not_collected`. Mỗi biến một đơn khác nhau. Script KHÔNG tạo đơn, KHÔNG tạo shipment,
     KHÔNG tạo bản ghi COD.
   - Tài khoản Admin thử (Quang): @admin_user_id là users.user_id có role 'admin'.
   Còn NULL -> script dừng bằng THROW, không ghi gì.

   Tình huống (chuyển từ shipment not_ready ban đầu theo đúng chuỗi của tracking.service.js):
     @order_cod_new   : giữ not_ready                         + COD not_collected (đơn COD mới)
     @order_ready     : not_ready -> ready_to_ship            + COD not_collected
     @order_shipping  : ... -> shipping                        + COD not_collected
     @order_delivered : ... -> shipping -> delivered           + COD not_collected (chờ Admin thu)
     @order_failed    : ... -> shipping -> delivery_failed     + COD not_collected; 1 dòng
                        delivery_attempts có lý do và hướng xử lý
     @order_cod_mismatch (TÙY CHỌN, NULL = bỏ qua): ... -> delivered, rồi COD not_collected ->
                        mismatch (căn cứ DEMO-COD-MISMATCH-01, ghi chú [Dữ liệu thử]) và
                        payment_status unpaid -> needs_review.
   Theo logic updateShipment: mỗi lần chuyển ghi một dòng shipment_status_history (người = Admin
   thử); shipped_at ghi khi sang shipping; delivered_at ghi khi delivered; attempt_count +1 khi
   delivered/delivery_failed; updated_by/updated_at ghi ở lần chuyển cuối. Các lần chuyển dùng
   cùng thời điểm chạy script; thứ tự lịch sử giữ bằng history_id.
   KHÔNG tạo: COD đã thu (sẽ ghi đơn paid chỉ bằng seed), payment_attempts/payment_events,
   mã vận đơn (tracking_code không đổi), đơn vị vận chuyển (carrier không đổi).
   Không đổi order_status, không đổi grand_total.

   Chạy lại    : AN TOÀN. Từng đơn được phân loại trước khi ghi:
                   - ĐÃ XONG: shipment ở trạng thái mục tiêu và lịch sử đúng chuỗi demo
                     (+ delivery_attempts đúng) -> bỏ qua, không ghi thêm.
                   - BAN ĐẦU: shipment not_ready, đúng một dòng lịch sử NULL -> not_ready,
                     attempt_count = 0, chưa có shipped_at/delivered_at/delivery_attempts,
                     COD not_collected, payment_status unpaid -> chuyển trạng thái.
                   - Khác hai trường hợp trên -> THROW, rollback toàn bộ, không ghi đè.
                 COD mismatch: đã đúng trạng thái demo -> bỏ qua; not_collected + unpaid +
                 shipment delivered -> cập nhật; khác -> THROW.
   An toàn DB  : chỉ chạy khi DB_NAME() = @expected_db (mặc định MemoriaLab_Dev; đổi khi chạy trên
                 DB phát triển riêng).
   ===================================================================================== */
SET XACT_ABORT ON;
SET NOCOUNT ON;

DECLARE @expected_db        SYSNAME = N'MemoriaLab_Dev';
DECLARE @admin_user_id      INT = NULL;   -- QUANG cung cấp
DECLARE @order_cod_new      INT = NULL;   -- QUYÊN cung cấp
DECLARE @order_ready        INT = NULL;   -- QUYÊN cung cấp
DECLARE @order_shipping     INT = NULL;   -- QUYÊN cung cấp
DECLARE @order_delivered    INT = NULL;   -- QUYÊN cung cấp
DECLARE @order_failed       INT = NULL;   -- QUYÊN cung cấp
DECLARE @order_cod_mismatch INT = NULL;   -- TÙY CHỌN, QUYÊN cung cấp

DECLARE @demo_evidence NVARCHAR(255) = N'DEMO-COD-MISMATCH-01';
DECLARE @demo_note     NVARCHAR(500) = N'[Dữ liệu thử] Khách trả thiếu 10.000đ so với số phải thu';
DECLARE @failure_reason NVARCHAR(255) = N'[Dữ liệu thử] Không liên lạc được người nhận';
DECLARE @next_action    NVARCHAR(255) = N'[Dữ liệu thử] Gọi lại khách hẹn giờ và giao lại';

/* ---------- 0. Điều kiện chạy ---------- */
IF DB_NAME() <> @expected_db
  THROW 51500, N'Dừng: DB hiện tại khác @expected_db. Dữ liệu thử chỉ chạy trên DB phát triển đã chỉ định.', 1;
IF OBJECT_ID(N'dbo.shipments', N'U') IS NULL OR OBJECT_ID(N'dbo.cod_collections', N'U') IS NULL
   OR OBJECT_ID(N'dbo.shipment_status_history', N'U') IS NULL OR OBJECT_ID(N'dbo.delivery_attempts', N'U') IS NULL
  THROW 51501, N'Dừng: chưa có bảng vận chuyển/COD. Chạy 001-shipping-payments-schema.sql trước.', 1;
IF @admin_user_id IS NULL OR @order_cod_new IS NULL OR @order_ready IS NULL OR @order_shipping IS NULL
   OR @order_delivered IS NULL OR @order_failed IS NULL
  THROW 51502, N'Dừng: chưa có đơn thử COD (Quyên) hoặc tài khoản Admin thử (Quang). Điền các biến @order_* và @admin_user_id.', 1;

DECLARE @is_admin BIT = 0;
IF COL_LENGTH(N'dbo.users', N'role') IS NULL
  THROW 51503, N'Dừng: users chưa có cột role để xác nhận tài khoản Admin (Quang).', 1;
EXEC sp_executesql N'SELECT @r = CASE WHEN EXISTS (SELECT 1 FROM dbo.users WHERE user_id = @id AND role = ''admin'') THEN 1 ELSE 0 END',
  N'@id INT, @r BIT OUTPUT', @id = @admin_user_id, @r = @is_admin OUTPUT;
IF @is_admin = 0
  THROW 51504, N'Dừng: @admin_user_id không phải tài khoản role admin.', 1;

DECLARE @cases TABLE (order_id INT PRIMARY KEY, target_status VARCHAR(30) NOT NULL, cod_target VARCHAR(20) NOT NULL);
INSERT INTO @cases VALUES
  (@order_cod_new, 'not_ready', 'not_collected'),
  (@order_ready, 'ready_to_ship', 'not_collected'),
  (@order_shipping, 'shipping', 'not_collected'),
  (@order_delivered, 'delivered', 'not_collected'),
  (@order_failed, 'delivery_failed', 'not_collected');   -- trùng order_id -> lỗi khóa chính, dừng
IF @order_cod_mismatch IS NOT NULL
  INSERT INTO @cases VALUES (@order_cod_mismatch, 'delivered', 'mismatch');

/* Chuỗi chuyển trạng thái hợp lệ (TRANSITIONS trong tracking.service.js). seq 1 do createShipment ghi. */
DECLARE @path TABLE (target_status VARCHAR(30), seq INT, from_status VARCHAR(30) NULL, to_status VARCHAR(30), reason NVARCHAR(255) NULL);
INSERT INTO @path VALUES
  ('not_ready', 1, NULL, 'not_ready', NULL),
  ('ready_to_ship', 1, NULL, 'not_ready', NULL),
  ('ready_to_ship', 2, 'not_ready', 'ready_to_ship', N'[Dữ liệu thử] Đã đóng gói, chờ bàn giao'),
  ('shipping', 1, NULL, 'not_ready', NULL),
  ('shipping', 2, 'not_ready', 'ready_to_ship', N'[Dữ liệu thử] Đã đóng gói, chờ bàn giao'),
  ('shipping', 3, 'ready_to_ship', 'shipping', N'[Dữ liệu thử] Đã bàn giao đơn vị giao'),
  ('delivered', 1, NULL, 'not_ready', NULL),
  ('delivered', 2, 'not_ready', 'ready_to_ship', N'[Dữ liệu thử] Đã đóng gói, chờ bàn giao'),
  ('delivered', 3, 'ready_to_ship', 'shipping', N'[Dữ liệu thử] Đã bàn giao đơn vị giao'),
  ('delivered', 4, 'shipping', 'delivered', N'[Dữ liệu thử] Giao thành công'),
  ('delivery_failed', 1, NULL, 'not_ready', NULL),
  ('delivery_failed', 2, 'not_ready', 'ready_to_ship', N'[Dữ liệu thử] Đã đóng gói, chờ bàn giao'),
  ('delivery_failed', 3, 'ready_to_ship', 'shipping', N'[Dữ liệu thử] Đã bàn giao đơn vị giao'),
  ('delivery_failed', 4, 'shipping', 'delivery_failed', @failure_reason);  -- như updateShipment: reason = failure_reason

DECLARE @now DATETIME2(3) = SYSUTCDATETIME();
DECLARE @state TABLE (
  order_id INT PRIMARY KEY, target_status VARCHAR(30), cod_target VARCHAR(20),
  order_exists BIT, payment_method VARCHAR(10), order_status VARCHAR(30), payment_status VARCHAR(30), grand_total DECIMAL(19,0),
  shipment_id INT, sh_status VARCHAR(30), attempt_count INT, shipped_at DATETIME2(3), delivered_at DATETIME2(3),
  hist_seq NVARCHAR(MAX), first_hist_at DATETIME2(3), da_count INT, da_first_ok BIT, expected_seq NVARCHAR(MAX),
  cod_status VARCHAR(20), evidence_ref NVARCHAR(255), cod_note NVARCHAR(500),
  sh_class VARCHAR(10), cod_class VARCHAR(10));
DECLARE @bad NVARCHAR(MAX) = N'';
DECLARE @msg NVARCHAR(2048);
DECLARE @expected_rows INT;

BEGIN TRANSACTION;

/* ---------- 1. Đọc và khóa trạng thái hiện tại của từng đơn thử ---------- */
INSERT INTO @state (order_id, target_status, cod_target, order_exists, payment_method, order_status, payment_status, grand_total,
                    shipment_id, sh_status, attempt_count, shipped_at, delivered_at, cod_status, evidence_ref, cod_note)
SELECT c.order_id, c.target_status, c.cod_target,
       CASE WHEN o.order_id IS NULL THEN 0 ELSE 1 END, o.payment_method, o.order_status, o.payment_status, o.grand_total,
       s.shipment_id, s.status, s.attempt_count, s.shipped_at, s.delivered_at,
       k.collection_status, k.evidence_ref, k.note
FROM @cases c
LEFT JOIN dbo.orders o WITH (UPDLOCK, HOLDLOCK) ON o.order_id = c.order_id
LEFT JOIN dbo.shipments s WITH (UPDLOCK, HOLDLOCK) ON s.order_id = c.order_id
LEFT JOIN dbo.cod_collections k WITH (UPDLOCK, HOLDLOCK) ON k.order_id = c.order_id;

UPDATE st SET
  hist_seq = (SELECT STRING_AGG(CAST(ISNULL(h.from_status, '') + '>' + h.to_status AS NVARCHAR(MAX)), '|')
                     WITHIN GROUP (ORDER BY h.created_at, h.history_id)
              FROM dbo.shipment_status_history h WITH (UPDLOCK, HOLDLOCK) WHERE h.shipment_id = st.shipment_id),
  first_hist_at = (SELECT MIN(h.created_at) FROM dbo.shipment_status_history h WHERE h.shipment_id = st.shipment_id),
  da_count = (SELECT COUNT(*) FROM dbo.delivery_attempts d WITH (UPDLOCK, HOLDLOCK) WHERE d.shipment_id = st.shipment_id),
  da_first_ok = CASE WHEN EXISTS (SELECT 1 FROM dbo.delivery_attempts d WHERE d.shipment_id = st.shipment_id AND d.attempt_no = 1)
                     THEN 1 ELSE 0 END,
  expected_seq = (SELECT STRING_AGG(CAST(ISNULL(p.from_status, '') + '>' + p.to_status AS NVARCHAR(MAX)), '|')
                         WITHIN GROUP (ORDER BY p.seq)
                  FROM @path p WHERE p.target_status = st.target_status)
FROM @state st;

/* ---------- 2. Kiểm tra đơn ---------- */
SELECT @bad += N' ' + CAST(order_id AS NVARCHAR(20)) +
  CASE WHEN order_exists = 0 THEN N'(không tồn tại)'
       WHEN payment_method <> 'COD' THEN N'(không phải COD)'
       WHEN order_status = 'cancelled' THEN N'(đã hủy)'
       WHEN shipment_id IS NULL THEN N'(chưa có shipment từ giao dịch tạo đơn)'
       ELSE N'(chưa có bản ghi COD từ giao dịch tạo đơn)' END + N';'
FROM @state
WHERE order_exists = 0 OR payment_method <> 'COD' OR order_status = 'cancelled' OR shipment_id IS NULL OR cod_status IS NULL;
IF @bad <> N''
BEGIN
  SET @msg = N'Dừng: đơn thử không hợp lệ:' + @bad;
  THROW 51505, @msg, 1;
END;

/* ---------- 3. Phân loại shipment: done (đã xong) / initial (ban đầu) / bad ---------- */
UPDATE @state SET sh_class =
  CASE
    WHEN sh_status = target_status AND hist_seq = expected_seq
         AND attempt_count = CASE WHEN target_status IN ('delivered', 'delivery_failed') THEN 1 ELSE 0 END
         AND (target_status IN ('not_ready', 'ready_to_ship') OR shipped_at IS NOT NULL)
         AND (target_status <> 'delivered' OR delivered_at IS NOT NULL)
         AND ((target_status = 'delivery_failed' AND da_count = 1 AND da_first_ok = 1)
              OR (target_status <> 'delivery_failed' AND da_count = 0))
      THEN 'done'
    WHEN sh_status = 'not_ready' AND hist_seq = '>not_ready' AND attempt_count = 0
         AND shipped_at IS NULL AND delivered_at IS NULL AND da_count = 0 AND first_hist_at <= @now
         AND cod_status = 'not_collected' AND payment_status = 'unpaid'
      THEN 'initial'
    ELSE 'bad'
  END;

SET @bad = N'';
SELECT @bad += N' ' + CAST(order_id AS NVARCHAR(20)) + N'(shipment ' + ISNULL(sh_status, N'?') + N', lịch sử ' +
               ISNULL(hist_seq, N'trống') + N', COD ' + ISNULL(cod_status, N'?') + N', thanh toán ' + ISNULL(payment_status, N'?') + N');'
FROM @state WHERE sh_class = 'bad';
IF @bad <> N''
BEGIN
  SET @msg = N'Dừng: shipment/lịch sử/COD không ở trạng thái ban đầu hoặc trạng thái demo đã hoàn tất, không ghi đè:' + @bad;
  THROW 51506, @msg, 1;
END;

/* ---------- 4. Phân loại COD mismatch: done / initial / bad ---------- */
UPDATE @state SET cod_class =
  CASE
    WHEN cod_status = 'mismatch' AND evidence_ref = @demo_evidence AND cod_note = @demo_note AND payment_status = 'needs_review'
      THEN 'done'
    WHEN cod_status = 'not_collected' AND payment_status = 'unpaid' AND grand_total > 10000
      THEN 'initial'
    ELSE 'bad'
  END
WHERE cod_target = 'mismatch';
IF EXISTS (SELECT 1 FROM @state WHERE cod_target = 'mismatch' AND cod_class = 'bad')
  THROW 51507, N'Dừng: COD của đơn mismatch không ở not_collected/unpaid (grand_total > 10.000) hoặc trạng thái demo đã hoàn tất.', 1;
IF EXISTS (SELECT 1 FROM @state WHERE cod_target = 'mismatch' AND cod_class = 'done' AND sh_class <> 'done')
  THROW 51508, N'Dừng: COD mismatch đã ghi nhưng shipment chưa ở trạng thái delivered demo.', 1;

/* ---------- 5. Chuyển trạng thái shipment (chỉ đơn 'initial', mục tiêu khác not_ready) ---------- */
INSERT INTO dbo.shipment_status_history (shipment_id, from_status, to_status, actor_user_id, reason, created_at)
SELECT st.shipment_id, p.from_status, p.to_status, @admin_user_id, p.reason, @now
FROM @state st
JOIN @path p ON p.target_status = st.target_status AND p.seq >= 2
WHERE st.sh_class = 'initial'
ORDER BY st.shipment_id, p.seq;

SELECT @expected_rows = COUNT(*) FROM @state WHERE sh_class = 'initial' AND target_status <> 'not_ready';
UPDATE sh SET
  status = st.target_status,
  shipped_at = CASE WHEN st.target_status IN ('shipping', 'delivered', 'delivery_failed') THEN @now END,
  delivered_at = CASE WHEN st.target_status = 'delivered' THEN @now END,
  attempt_count = CASE WHEN st.target_status IN ('delivered', 'delivery_failed') THEN 1 ELSE 0 END,
  updated_by = @admin_user_id,
  updated_at = @now
FROM dbo.shipments sh
JOIN @state st ON st.shipment_id = sh.shipment_id
WHERE st.sh_class = 'initial' AND st.target_status <> 'not_ready' AND sh.status = 'not_ready' AND sh.attempt_count = 0;
IF @@ROWCOUNT <> @expected_rows
  THROW 51509, N'Dừng: shipment vừa thay đổi trong lúc chạy; rollback toàn bộ.', 1;

-- delivery_failed: attempt_no = attempt_count mới (1), như updateShipment.
INSERT INTO dbo.delivery_attempts (shipment_id, attempt_no, attempted_at, failure_reason, next_action, recorded_by)
SELECT st.shipment_id, 1, @now, @failure_reason, @next_action, @admin_user_id
FROM @state st
WHERE st.sh_class = 'initial' AND st.target_status = 'delivery_failed';

/* ---------- 6. COD mismatch (chỉ khi shipment đã delivered) ---------- */
IF EXISTS (SELECT 1 FROM @state WHERE cod_target = 'mismatch' AND cod_class = 'initial')
BEGIN
  IF NOT EXISTS (SELECT 1 FROM dbo.shipments WHERE order_id = @order_cod_mismatch AND status = 'delivered')
    THROW 51510, N'Dừng: shipment của đơn mismatch chưa delivered; không ghi COD mismatch.', 1;

  UPDATE k SET
    collection_status = 'mismatch',
    collected_amount = o.grand_total - 10000,
    collected_at = @now,
    confirmed_by = @admin_user_id,
    confirmed_at = @now,
    evidence_ref = @demo_evidence,
    note = @demo_note
  FROM dbo.cod_collections k
  JOIN dbo.orders o ON o.order_id = k.order_id
  WHERE k.order_id = @order_cod_mismatch AND k.collection_status = 'not_collected';
  IF @@ROWCOUNT <> 1
    THROW 51511, N'Dừng: không chuyển được COD của đơn mismatch từ not_collected sang mismatch.', 1;

  -- Chỉ đổi nhóm trường thanh toán, có điều kiện unpaid. Không đổi order_status, grand_total.
  UPDATE dbo.orders SET payment_status = 'needs_review', payment_status_updated_at = @now
  WHERE order_id = @order_cod_mismatch AND payment_status = 'unpaid';
  IF @@ROWCOUNT <> 1
    THROW 51512, N'Dừng: không chuyển được payment_status của đơn mismatch từ unpaid sang needs_review.', 1;
END;

COMMIT TRANSACTION;

/* ---------- 7. Xác minh (chỉ đọc) ---------- */
SELECT st.order_id, st.sh_class AS shipment_before_run, st.cod_class AS cod_mismatch_before_run,
       st.target_status AS expected_shipment, s.status AS actual_shipment, s.tracking_code, s.carrier,
       s.shipped_at, s.delivered_at, s.attempt_count, st.cod_target AS expected_cod, k.collection_status AS actual_cod,
       o.payment_status, o.order_status, o.grand_total AS amount_due, k.collected_amount, k.confirmed_by, k.evidence_ref, k.note
FROM @state st
JOIN dbo.orders o ON o.order_id = st.order_id
JOIN dbo.shipments s ON s.order_id = st.order_id
JOIN dbo.cod_collections k ON k.order_id = st.order_id
ORDER BY st.order_id;
SELECT s.order_id, h.from_status, h.to_status, h.actor_user_id, h.reason, h.created_at
FROM dbo.shipment_status_history h JOIN dbo.shipments s ON s.shipment_id = h.shipment_id
WHERE s.order_id IN (SELECT order_id FROM @cases)
ORDER BY s.order_id, h.created_at, h.history_id;
SELECT s.order_id, d.attempt_no, d.attempted_at, d.failure_reason, d.next_action
FROM dbo.delivery_attempts d JOIN dbo.shipments s ON s.shipment_id = d.shipment_id
WHERE s.order_id IN (SELECT order_id FROM @cases);
