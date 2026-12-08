/* =====================================================================================
   001-shipping-payments-schema.sql — TẠO CẤU TRÚC (Vũ Huy: Shipping, COD, Payments, vận chuyển)
   -------------------------------------------------------------------------------------
   Loại script : Tạo cấu trúc. Không nạp dữ liệu. Không ALTER/DROP bảng của module khác.
   Số thứ tự   : TẠM. Huy thống nhất số thứ tự cuối cùng khi gộp (migrations/README.md).
   Người áp dụng: Huy (tài khoản quản trị). Tài khoản ứng dụng không có quyền chạy script này.

   Bảng tạo mới (9): shipping_zones, provinces, shipping_rates, cod_collections,
                     payment_attempts, payment_events, shipments, delivery_attempts,
                     shipment_status_history.

   PHẢI CÓ TRƯỚC (script dừng bằng THROW nếu thiếu, không tự tạo thay):
     - dbo.users(user_id INT PK) .................................. Quang
     - dbo.orders(order_id INT PK) với các cột code thanh toán đang đọc/ghi:
         order_code, user_id, order_status, payment_method, grand_total, created_at,
         payment_status, payment_due_at ............................................ Quyên
         payment_status_updated_at ......................................... Quyên + Huy
       (payment_status và payment_due_at có trong hợp đồng tạo đơn GĐ2 của Quyên,
        docs/api/README.md bước 7. payment_status_updated_at CHƯA được thể hiện trong hợp đồng
        GĐ2 nhưng code Vũ Huy đang ghi (updateOrderPaymentStatus); cần Quyên/Huy thống nhất.
        Script này KHÔNG thêm hoặc sửa cột của orders.)

   Chạy lại: AN TOÀN. Bảng/chỉ mục đã có thì bỏ qua (IF NOT EXISTS), không xóa, không ghi đè.
     Cuối script kiểm tra các cột code cần; bảng có sẵn nhưng sai cấu trúc -> THROW, rollback.
   Toàn bộ chạy trong một transaction (XACT_ABORT): lỗi giữa chừng thì không để lại bảng dở.

   Quy ước: ID nội bộ INT; mã ngoài là chuỗi; tiền VND DECIMAL(19,0); thời gian DATETIME2 UTC;
            JSON lưu NVARCHAR(MAX) có CHECK ISJSON.
   Yêu cầu SQL Server 2016+ hoặc Azure SQL (ISJSON, chỉ mục duy nhất có lọc).
   Chỉ mục có lọc cần phiên kết nối bật ANSI_NULLS và QUOTED_IDENTIFIER (mặc định của SSMS và
   driver mssql/tedious).

   Khôi phục (chỉ Huy, chỉ khi bảng CHƯA có dữ liệu thật): DROP theo thứ tự ngược
     shipment_status_history, delivery_attempts, shipments, payment_events, payment_attempts,
     cod_collections, shipping_rates, provinces, shipping_zones.
   ===================================================================================== */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET XACT_ABORT ON;
SET NOCOUNT ON;

/* ---------- 0. Kiểm tra bảng cha và cột phụ thuộc (không tạo thay) ---------- */
DECLARE @missing NVARCHAR(2000) = N'';

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
  SET @missing += N' users (Quang);';
ELSE IF COL_LENGTH(N'dbo.users', N'user_id') IS NULL
  SET @missing += N' users.user_id (Quang);';

IF OBJECT_ID(N'dbo.orders', N'U') IS NULL
  SET @missing += N' orders (Quyên);';
ELSE
BEGIN
  IF COL_LENGTH(N'dbo.orders', N'order_id') IS NULL SET @missing += N' orders.order_id;';
  IF COL_LENGTH(N'dbo.orders', N'order_code') IS NULL SET @missing += N' orders.order_code;';
  IF COL_LENGTH(N'dbo.orders', N'user_id') IS NULL SET @missing += N' orders.user_id;';
  IF COL_LENGTH(N'dbo.orders', N'order_status') IS NULL SET @missing += N' orders.order_status;';
  IF COL_LENGTH(N'dbo.orders', N'payment_method') IS NULL SET @missing += N' orders.payment_method;';
  IF COL_LENGTH(N'dbo.orders', N'grand_total') IS NULL SET @missing += N' orders.grand_total;';
  IF COL_LENGTH(N'dbo.orders', N'created_at') IS NULL SET @missing += N' orders.created_at;';
  IF COL_LENGTH(N'dbo.orders', N'payment_status') IS NULL SET @missing += N' orders.payment_status (Quyên/Huy);';
  IF COL_LENGTH(N'dbo.orders', N'payment_status_updated_at') IS NULL SET @missing += N' orders.payment_status_updated_at (Quyên/Huy);';
  IF COL_LENGTH(N'dbo.orders', N'payment_due_at') IS NULL SET @missing += N' orders.payment_due_at (Quyên/Huy);';
END;

IF @missing <> N''
BEGIN
  DECLARE @msg NVARCHAR(2048) = N'Dừng: thiếu bảng/cột phụ thuộc:' + @missing + N' Không tạo thay bảng của module khác.';
  THROW 51100, @msg, 1;
END;

/* Khóa ngoại cần users.user_id và orders.order_id là khóa chính hoặc duy nhất. */
IF NOT EXISTS (
  SELECT 1 FROM sys.index_columns ic
  JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
  JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
  WHERE ic.object_id = OBJECT_ID(N'dbo.orders') AND c.name = N'order_id' AND (i.is_primary_key = 1 OR i.is_unique = 1))
  THROW 51101, N'Dừng: orders.order_id chưa là khóa chính/duy nhất (Quyên).', 1;
IF NOT EXISTS (
  SELECT 1 FROM sys.index_columns ic
  JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
  JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
  WHERE ic.object_id = OBJECT_ID(N'dbo.users') AND c.name = N'user_id' AND (i.is_primary_key = 1 OR i.is_unique = 1))
  THROW 51102, N'Dừng: users.user_id chưa là khóa chính/duy nhất (Quang).', 1;

BEGIN TRANSACTION;

/* ---------- 1. Shipping: vùng, tỉnh/thành, biểu phí ---------- */
IF OBJECT_ID(N'dbo.shipping_zones', N'U') IS NULL
CREATE TABLE dbo.shipping_zones (
  zone_code   VARCHAR(10)   NOT NULL CONSTRAINT PK_shipping_zones PRIMARY KEY,
  zone_name   NVARCHAR(100) NOT NULL,
  description NVARCHAR(255) NULL,
  created_at  DATETIME2(3)  NOT NULL CONSTRAINT DF_shipping_zones_created_at DEFAULT SYSUTCDATETIME()
);

-- Danh mục tỉnh/thành và vùng giao hàng. Mỗi tỉnh/thành thuộc đúng một vùng.
-- Mã tỉnh lấy từ danh mục chung đã duyệt (Yến); địa chỉ của Quang dùng cùng province_code.
IF OBJECT_ID(N'dbo.provinces', N'U') IS NULL
CREATE TABLE dbo.provinces (
  province_code VARCHAR(10)   NOT NULL CONSTRAINT PK_provinces PRIMARY KEY,
  name          NVARCHAR(100) NOT NULL CONSTRAINT UQ_provinces_name UNIQUE,
  zone_code     VARCHAR(10)   NOT NULL CONSTRAINT FK_provinces_zone REFERENCES dbo.shipping_zones(zone_code)
);

-- Biểu phí theo phiên bản. Vận hành chính thức chỉ dùng bản approved (Huy phê duyệt thực tế).
IF OBJECT_ID(N'dbo.shipping_rates', N'U') IS NULL
CREATE TABLE dbo.shipping_rates (
  rate_id         INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipping_rates PRIMARY KEY,
  zone_code       VARCHAR(10)    NOT NULL CONSTRAINT FK_shipping_rates_zone REFERENCES dbo.shipping_zones(zone_code),
  rate_version    VARCHAR(20)    NOT NULL,
  fee             DECIMAL(19,0)  NOT NULL CONSTRAINT CK_shipping_rates_fee CHECK (fee >= 0),
  surcharge       DECIMAL(19,0)  NULL     CONSTRAINT CK_shipping_rates_surcharge CHECK (surcharge IS NULL OR surcharge >= 0),
  free_threshold  DECIMAL(19,0)  NULL     CONSTRAINT CK_shipping_rates_free_threshold CHECK (free_threshold IS NULL OR free_threshold >= 0),
  approval_status VARCHAR(20)    NOT NULL CONSTRAINT DF_shipping_rates_approval DEFAULT 'draft'
                                          CONSTRAINT CK_shipping_rates_approval CHECK (approval_status IN ('draft', 'approved', 'retired')),
  effective_from  DATETIME2(3)   NOT NULL,
  effective_to    DATETIME2(3)   NULL,
  approved_by     INT            NULL     CONSTRAINT FK_shipping_rates_approved_by REFERENCES dbo.users(user_id),
  approved_at     DATETIME2(3)   NULL,
  updated_by      INT            NULL     CONSTRAINT FK_shipping_rates_updated_by REFERENCES dbo.users(user_id),
  updated_at      DATETIME2(3)   NOT NULL CONSTRAINT DF_shipping_rates_updated_at DEFAULT SYSUTCDATETIME(),
  CONSTRAINT UQ_shipping_rates_zone_version UNIQUE (zone_code, rate_version),
  CONSTRAINT CK_shipping_rates_period CHECK (effective_to IS NULL OR effective_to > effective_from),
  -- approved phải có người và thời điểm phê duyệt thật; draft không được có thông tin phê duyệt.
  CONSTRAINT CK_shipping_rates_approval_evidence CHECK (
    (approval_status = 'approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
    OR (approval_status = 'draft' AND approved_by IS NULL AND approved_at IS NULL)
    OR approval_status = 'retired')
);

/* ---------- 2. COD ---------- */
-- Số tiền phải thu KHÔNG lưu ở đây: luôn đọc orders.grand_total.
IF OBJECT_ID(N'dbo.cod_collections', N'U') IS NULL
CREATE TABLE dbo.cod_collections (
  cod_id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cod_collections PRIMARY KEY,
  order_id          INT            NOT NULL CONSTRAINT FK_cod_collections_order REFERENCES dbo.orders(order_id)
                                            CONSTRAINT UQ_cod_collections_order UNIQUE,
  collection_status VARCHAR(20)    NOT NULL CONSTRAINT DF_cod_collections_status DEFAULT 'not_collected'
                                            CONSTRAINT CK_cod_collections_status CHECK (collection_status IN ('not_collected', 'collected', 'mismatch')),
  collected_amount  DECIMAL(19,0)  NULL     CONSTRAINT CK_cod_collections_amount CHECK (collected_amount IS NULL OR collected_amount >= 0),
  collected_at      DATETIME2(3)   NULL,
  confirmed_by      INT            NULL     CONSTRAINT FK_cod_collections_confirmed_by REFERENCES dbo.users(user_id),
  confirmed_at      DATETIME2(3)   NULL,
  evidence_ref      NVARCHAR(255)  NULL,
  note              NVARCHAR(500)  NULL,
  created_at        DATETIME2(3)   NOT NULL CONSTRAINT DF_cod_collections_created_at DEFAULT SYSUTCDATETIME(),
  -- Chưa thu: chưa có số thu, thời điểm, người xác nhận, căn cứ. Đã thu/lệch: đủ cả năm trường.
  CONSTRAINT CK_cod_collections_receipt CHECK (
    (collection_status = 'not_collected' AND collected_amount IS NULL AND collected_at IS NULL
      AND confirmed_by IS NULL AND confirmed_at IS NULL AND evidence_ref IS NULL)
    OR (collection_status IN ('collected', 'mismatch') AND collected_amount IS NOT NULL AND collected_at IS NOT NULL
      AND confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL AND evidence_ref IS NOT NULL)),
  CONSTRAINT CK_cod_collections_mismatch_note CHECK (collection_status <> 'mismatch' OR note IS NOT NULL)
);

/* ---------- 3. Payments (VNPay Sandbox) ---------- */
IF OBJECT_ID(N'dbo.payment_attempts', N'U') IS NULL
CREATE TABLE dbo.payment_attempts (
  attempt_id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_payment_attempts PRIMARY KEY,
  order_id              INT            NOT NULL CONSTRAINT FK_payment_attempts_order REFERENCES dbo.orders(order_id),
  attempt_no            INT            NOT NULL CONSTRAINT CK_payment_attempts_no CHECK (attempt_no >= 1),
  provider              VARCHAR(10)    NOT NULL CONSTRAINT DF_payment_attempts_provider DEFAULT 'VNPAY'
                                                CONSTRAINT CK_payment_attempts_provider CHECK (provider = 'VNPAY'),
  environment           VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_attempts_environment CHECK (environment IN ('sandbox', 'production')),
  txn_ref               VARCHAR(100)   NOT NULL CONSTRAINT UQ_payment_attempts_txn_ref UNIQUE,
  amount                DECIMAL(19,0)  NOT NULL CONSTRAINT CK_payment_attempts_amount CHECK (amount > 0),
  currency              CHAR(3)        NOT NULL CONSTRAINT DF_payment_attempts_currency DEFAULT 'VND'
                                                CONSTRAINT CK_payment_attempts_currency CHECK (currency = 'VND'),
  status                VARCHAR(20)    NOT NULL CONSTRAINT DF_payment_attempts_status DEFAULT 'pending'
                                                CONSTRAINT CK_payment_attempts_status CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled', 'expired', 'needs_review')),
  created_at            DATETIME2(3)   NOT NULL,
  expires_at            DATETIME2(3)   NOT NULL,
  responded_at          DATETIME2(3)   NULL,
  gateway_txn_no        VARCHAR(50)    NULL,
  bank_code             VARCHAR(20)    NULL,
  response_code         VARCHAR(10)    NULL,
  transaction_status    VARCHAR(10)    NULL,
  response_message      NVARCHAR(255)  NULL,
  signature_valid       BIT            NULL,
  amount_matched        BIT            NULL,
  reconciliation_status VARCHAR(20)    NOT NULL CONSTRAINT DF_payment_attempts_reconciliation DEFAULT 'not_required'
                                                CONSTRAINT CK_payment_attempts_reconciliation CHECK (reconciliation_status IN ('not_required', 'pending', 'matched', 'mismatch')),
  reconciliation_note   NVARCHAR(500)  NULL,
  reconciled_by         INT            NULL     CONSTRAINT FK_payment_attempts_reconciled_by REFERENCES dbo.users(user_id),
  reconciled_at         DATETIME2(3)   NULL,
  CONSTRAINT UQ_payment_attempts_order_no UNIQUE (order_id, attempt_no),
  CONSTRAINT CK_payment_attempts_expiry CHECK (expires_at > created_at),
  -- succeeded chỉ khi chữ ký hợp lệ và số tiền khớp.
  CONSTRAINT CK_payment_attempts_succeeded CHECK (status <> 'succeeded' OR (signature_valid = 1 AND amount_matched = 1))
);

-- Mỗi đơn tối đa một lần thanh toán thành công.
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_payment_attempts_one_success' AND object_id = OBJECT_ID(N'dbo.payment_attempts'))
  CREATE UNIQUE INDEX UX_payment_attempts_one_success ON dbo.payment_attempts(order_id) WHERE status = 'succeeded';
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_payment_attempts_order_status' AND object_id = OBJECT_ID(N'dbo.payment_attempts'))
  CREATE INDEX IX_payment_attempts_order_status ON dbo.payment_attempts(order_id, status) INCLUDE (expires_at, attempt_no);

-- Nhật ký mọi phản hồi (kể cả lặp/bị từ chối). attempt_id NULL khi không xác định được lần thử.
IF OBJECT_ID(N'dbo.payment_events', N'U') IS NULL
CREATE TABLE dbo.payment_events (
  event_id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_payment_events PRIMARY KEY,
  attempt_id        INT            NULL     CONSTRAINT FK_payment_events_attempt REFERENCES dbo.payment_attempts(attempt_id),
  source            VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_events_source CHECK (source IN ('ipn', 'return', 'manual_query')),
  received_at       DATETIME2(3)   NOT NULL CONSTRAINT DF_payment_events_received_at DEFAULT SYSUTCDATETIME(),
  raw_params        NVARCHAR(MAX)  NOT NULL CONSTRAINT CK_payment_events_raw_json CHECK (ISJSON(raw_params) = 1),
  signature_valid   BIT            NOT NULL,
  processing_result VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_events_result CHECK (processing_result IN ('applied', 'duplicate', 'rejected')),
  note              NVARCHAR(500)  NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_payment_events_attempt' AND object_id = OBJECT_ID(N'dbo.payment_events'))
  CREATE INDEX IX_payment_events_attempt ON dbo.payment_events(attempt_id, received_at);

/* ---------- 4. Vận chuyển ---------- */
-- Một đơn demo có một lô vận chuyển. Không tạo mã vận đơn giả: tracking_code để NULL đến khi có mã thật.
IF OBJECT_ID(N'dbo.shipments', N'U') IS NULL
CREATE TABLE dbo.shipments (
  shipment_id   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipments PRIMARY KEY,
  order_id      INT            NOT NULL CONSTRAINT FK_shipments_order REFERENCES dbo.orders(order_id)
                                        CONSTRAINT UQ_shipments_order UNIQUE,
  status        VARCHAR(30)    NOT NULL CONSTRAINT DF_shipments_status DEFAULT 'not_ready'
                                        CONSTRAINT CK_shipments_status CHECK (status IN ('not_ready', 'ready_to_ship', 'shipping', 'delivered', 'delivery_failed')),
  carrier       NVARCHAR(50)   NULL,
  tracking_code VARCHAR(50)    NULL,
  shipped_at    DATETIME2(3)   NULL,
  delivered_at  DATETIME2(3)   NULL,
  attempt_count INT            NOT NULL CONSTRAINT DF_shipments_attempt_count DEFAULT 0
                                        CONSTRAINT CK_shipments_attempt_count CHECK (attempt_count >= 0),
  updated_by    INT            NULL     CONSTRAINT FK_shipments_updated_by REFERENCES dbo.users(user_id),
  updated_at    DATETIME2(3)   NOT NULL CONSTRAINT DF_shipments_updated_at DEFAULT SYSUTCDATETIME(),
  CONSTRAINT CK_shipments_shipped CHECK (status IN ('not_ready', 'ready_to_ship') OR shipped_at IS NOT NULL),
  CONSTRAINT CK_shipments_delivered CHECK (status <> 'delivered' OR delivered_at IS NOT NULL),
  CONSTRAINT CK_shipments_order_of_times CHECK (delivered_at IS NULL OR shipped_at IS NULL OR delivered_at >= shipped_at)
);

IF OBJECT_ID(N'dbo.delivery_attempts', N'U') IS NULL
CREATE TABLE dbo.delivery_attempts (
  delivery_attempt_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_delivery_attempts PRIMARY KEY,
  shipment_id    INT            NOT NULL CONSTRAINT FK_delivery_attempts_shipment REFERENCES dbo.shipments(shipment_id),
  attempt_no     INT            NOT NULL CONSTRAINT CK_delivery_attempts_no CHECK (attempt_no >= 1),
  attempted_at   DATETIME2(3)   NOT NULL,
  failure_reason NVARCHAR(255)  NOT NULL,
  next_action    NVARCHAR(255)  NOT NULL,
  recorded_by    INT            NOT NULL CONSTRAINT FK_delivery_attempts_recorded_by REFERENCES dbo.users(user_id),
  created_at     DATETIME2(3)   NOT NULL CONSTRAINT DF_delivery_attempts_created_at DEFAULT SYSUTCDATETIME(),
  CONSTRAINT UQ_delivery_attempts_shipment_no UNIQUE (shipment_id, attempt_no)
);

IF OBJECT_ID(N'dbo.shipment_status_history', N'U') IS NULL
CREATE TABLE dbo.shipment_status_history (
  history_id    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipment_status_history PRIMARY KEY,
  shipment_id   INT            NOT NULL CONSTRAINT FK_shipment_history_shipment REFERENCES dbo.shipments(shipment_id),
  from_status   VARCHAR(30)    NULL     CONSTRAINT CK_shipment_history_from CHECK (from_status IS NULL OR from_status IN ('not_ready', 'ready_to_ship', 'shipping', 'delivered', 'delivery_failed')),
  to_status     VARCHAR(30)    NOT NULL CONSTRAINT CK_shipment_history_to CHECK (to_status IN ('not_ready', 'ready_to_ship', 'shipping', 'delivered', 'delivery_failed')),
  actor_user_id INT            NULL     CONSTRAINT FK_shipment_history_actor REFERENCES dbo.users(user_id),
  reason        NVARCHAR(255)  NULL,
  created_at    DATETIME2(3)   NOT NULL CONSTRAINT DF_shipment_history_created_at DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_shipment_history_shipment' AND object_id = OBJECT_ID(N'dbo.shipment_status_history'))
  CREATE INDEX IX_shipment_history_shipment ON dbo.shipment_status_history(shipment_id, created_at);

/* ---------- 5. Kiểm tra cột code cần (phát hiện bảng có sẵn nhưng khác cấu trúc) ---------- */
DECLARE @wrong NVARCHAR(2000) = N'';
DECLARE @need TABLE (tbl SYSNAME, col SYSNAME);
INSERT INTO @need (tbl, col) VALUES
  (N'shipping_zones', N'zone_code'), (N'shipping_zones', N'zone_name'),
  (N'provinces', N'province_code'), (N'provinces', N'name'), (N'provinces', N'zone_code'),
  (N'shipping_rates', N'zone_code'), (N'shipping_rates', N'rate_version'), (N'shipping_rates', N'fee'),
  (N'shipping_rates', N'free_threshold'), (N'shipping_rates', N'surcharge'), (N'shipping_rates', N'approval_status'),
  (N'shipping_rates', N'effective_from'), (N'shipping_rates', N'effective_to'),
  (N'cod_collections', N'cod_id'), (N'cod_collections', N'order_id'), (N'cod_collections', N'collection_status'),
  (N'cod_collections', N'collected_amount'), (N'cod_collections', N'collected_at'), (N'cod_collections', N'confirmed_by'),
  (N'cod_collections', N'confirmed_at'), (N'cod_collections', N'evidence_ref'), (N'cod_collections', N'note'),
  (N'payment_attempts', N'attempt_id'), (N'payment_attempts', N'order_id'), (N'payment_attempts', N'attempt_no'),
  (N'payment_attempts', N'provider'), (N'payment_attempts', N'environment'), (N'payment_attempts', N'txn_ref'),
  (N'payment_attempts', N'amount'), (N'payment_attempts', N'currency'), (N'payment_attempts', N'status'),
  (N'payment_attempts', N'created_at'), (N'payment_attempts', N'expires_at'), (N'payment_attempts', N'responded_at'),
  (N'payment_attempts', N'gateway_txn_no'), (N'payment_attempts', N'bank_code'), (N'payment_attempts', N'response_code'),
  (N'payment_attempts', N'transaction_status'), (N'payment_attempts', N'response_message'),
  (N'payment_attempts', N'signature_valid'), (N'payment_attempts', N'amount_matched'),
  (N'payment_attempts', N'reconciliation_status'), (N'payment_attempts', N'reconciliation_note'),
  (N'payment_events', N'attempt_id'), (N'payment_events', N'source'), (N'payment_events', N'received_at'),
  (N'payment_events', N'raw_params'), (N'payment_events', N'signature_valid'), (N'payment_events', N'processing_result'),
  (N'payment_events', N'note'),
  (N'shipments', N'shipment_id'), (N'shipments', N'order_id'), (N'shipments', N'status'), (N'shipments', N'carrier'),
  (N'shipments', N'tracking_code'), (N'shipments', N'shipped_at'), (N'shipments', N'delivered_at'),
  (N'shipments', N'attempt_count'), (N'shipments', N'updated_by'), (N'shipments', N'updated_at'),
  (N'delivery_attempts', N'shipment_id'), (N'delivery_attempts', N'attempt_no'), (N'delivery_attempts', N'attempted_at'),
  (N'delivery_attempts', N'failure_reason'), (N'delivery_attempts', N'next_action'), (N'delivery_attempts', N'recorded_by'),
  (N'shipment_status_history', N'history_id'), (N'shipment_status_history', N'shipment_id'),
  (N'shipment_status_history', N'from_status'), (N'shipment_status_history', N'to_status'),
  (N'shipment_status_history', N'actor_user_id'), (N'shipment_status_history', N'reason'),
  (N'shipment_status_history', N'created_at');
SELECT @wrong += N' ' + tbl + N'.' + col + N';' FROM @need WHERE COL_LENGTH(N'dbo.' + tbl, col) IS NULL;
IF @wrong <> N''
BEGIN
  DECLARE @msg2 NVARCHAR(2048) = N'Dừng: bảng đã có nhưng thiếu cột code cần:' + @wrong + N' Đối chiếu với Huy trước khi sửa.';
  THROW 51103, @msg2, 1;
END;
IF COLUMNPROPERTY(OBJECT_ID(N'dbo.payment_events'), N'attempt_id', 'AllowsNull') <> 1
  THROW 51104, N'Dừng: payment_events.attempt_id phải cho phép NULL.', 1;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.payment_attempts') AND is_unique = 1 AND has_filter = 1)
  THROW 51105, N'Dừng: thiếu chỉ mục duy nhất có lọc "mỗi đơn tối đa một lần succeeded".', 1;

COMMIT TRANSACTION;

/* ---------- 6. Xác minh sau khi chạy (chỉ đọc) ---------- */
SELECT t.name AS table_name,
       (SELECT COUNT(*) FROM sys.columns c WHERE c.object_id = t.object_id) AS column_count
FROM sys.tables t
WHERE t.name IN (N'shipping_zones', N'provinces', N'shipping_rates', N'cod_collections', N'payment_attempts',
                 N'payment_events', N'shipments', N'delivery_attempts', N'shipment_status_history')
ORDER BY t.name;   -- Mong đợi: 9 dòng.
