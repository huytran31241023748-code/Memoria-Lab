-- Memoria Lab: baseline SQL Server/Azure SQL, Huy quản lý cấu trúc chung, 09/12/2026.
-- Nguồn: QUY ƯỚC CHUNG; auth PR23 b32b08e; migration 001 của Vũ Huy giữ nguyên.
-- Chạy thủ công bằng tài khoản có quyền DDL trên database phát triển ĐÃ CHỌN.
-- Không CREATE/DROP DATABASE, không nạp tài khoản/mật khẩu, không tự chạy từ build/start.
-- Tạo bảng thiếu; bảng đã có phải qua verify-schema.sql, không tự sửa kiểu hoặc xóa dữ liệu.
-- Chưa phải bằng chứng đã áp dụng Azure. Đọc migrations/README.md trước khi chạy.
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() IN (N'master',N'model',N'msdb',N'tempdb')
    THROW 51500, N'Chọn database phát triển của Memoria Lab trước khi chạy.', 1;

-- Baseline chỉ dành DB mới, hoặc chạy lại đúng baseline này. Không nhận nhầm DB có schema riêng.
IF EXISTS (SELECT 1 FROM sys.tables WHERE schema_id=SCHEMA_ID(N'dbo') AND name IN (N'users',N'login_attempts',N'auth_sessions',N'password_reset_requests',N'products',N'product_components',N'product_images',N'product_options',N'product_option_values',N'files',N'templates',N'template_products',N'assets',N'combo_groups',N'designs',N'design_versions',N'design_version_assets',N'memories',N'memory_photos',N'cart_items',N'cart_item_components',N'vouchers',N'voucher_products',N'orders',N'order_items',N'order_item_components',N'voucher_redemptions',N'order_status_history',N'order_item_version_history',N'refunds',N'reviews',N'email_outbox',N'product_views',N'product_relations',N'product_promotions',N'banners',N'addresses',N'shipping_zones',N'provinces',N'shipping_rates',N'cod_collections',N'payment_attempts',N'payment_events',N'shipments',N'delivery_attempts',N'shipment_status_history'))
 AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'MemoriaLabBaseline' AND CONVERT(NVARCHAR(100),value)=N'2026-12-09-v1')
 THROW 51505,N'Database đã có bảng nghiệp vụ ngoài baseline này. Dùng DB thử mới hoặc migration đối chiếu; không ghi đè.',1;
BEGIN TRY
BEGIN TRANSACTION;

-- Nhóm địa bàn giao hàng đặt trước tài khoản để các bảng nghiệp vụ có thể tham chiếu tỉnh và vùng.
IF OBJECT_ID(N'dbo.shipping_zones',N'U') IS NULL
BEGIN
CREATE TABLE dbo.shipping_zones (
    zone_code   VARCHAR(10)   NOT NULL CONSTRAINT PK_shipping_zones PRIMARY KEY,
  zone_name   NVARCHAR(100) NOT NULL,
  description NVARCHAR(255) NULL,
  created_at  DATETIME2(3)  NOT NULL CONSTRAINT DF_shipping_zones_created_at DEFAULT SYSUTCDATETIME()
);
END;

IF OBJECT_ID(N'dbo.provinces',N'U') IS NULL
BEGIN
CREATE TABLE dbo.provinces (
    province_code VARCHAR(10)   NOT NULL CONSTRAINT PK_provinces PRIMARY KEY,
  name          NVARCHAR(100) NOT NULL CONSTRAINT UQ_provinces_name UNIQUE,
  zone_code     VARCHAR(10)   NOT NULL CONSTRAINT FK_provinces_zone REFERENCES dbo.shipping_zones(zone_code)
);
END;

IF OBJECT_ID(N'dbo.users',N'U') IS NULL
BEGIN
CREATE TABLE dbo.users (
    user_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    email VARCHAR(254) COLLATE Latin1_General_100_BIN2 NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT 'customer',
    display_name NVARCHAR(200) NOT NULL,
    phone VARCHAR(10) NULL,
    status VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT 'active',
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_users_1 CHECK (role IN ('customer','admin')),
    CONSTRAINT CK_users_2 CHECK (status IN ('active','locked')),
    CONSTRAINT CK_users_3 CHECK (DATALENGTH(email)=DATALENGTH(LTRIM(RTRIM(email))) AND email=LOWER(email) COLLATE Latin1_General_100_BIN2 AND email NOT LIKE '% %'),
    CONSTRAINT CK_users_4 CHECK (phone IS NULL OR (DATALENGTH(phone)=10 AND phone LIKE '0%' AND phone NOT LIKE '%[^0-9]%')),
    CONSTRAINT UQ_users_1 UNIQUE (email)
);
END;

IF OBJECT_ID(N'dbo.login_attempts',N'U') IS NULL
BEGIN
CREATE TABLE dbo.login_attempts (
    attempt_key CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL PRIMARY KEY,
    failure_count INT NOT NULL,
    window_started_at DATETIME2 NOT NULL,
    blocked_until DATETIME2 NULL,
    CONSTRAINT CK_login_attempts_1 CHECK (failure_count BETWEEN 0 AND 5),
    CONSTRAINT CK_login_attempts_2 CHECK (blocked_until IS NULL OR blocked_until>=window_started_at)
);
END;

IF OBJECT_ID(N'dbo.auth_sessions',N'U') IS NULL
BEGIN
CREATE TABLE dbo.auth_sessions (
    session_token_hash BINARY(32) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    created_at DATETIME2 NOT NULL,
    expires_at DATETIME2 NOT NULL,
    absolute_expires_at DATETIME2 NOT NULL,
    revoked_at DATETIME2 NULL,
    CONSTRAINT CK_auth_sessions_1 CHECK (created_at<=expires_at AND expires_at<=absolute_expires_at AND absolute_expires_at<=DATEADD(HOUR,24,created_at) AND (revoked_at IS NULL OR revoked_at>=created_at))
);
END;

IF OBJECT_ID(N'dbo.password_reset_requests',N'U') IS NULL
BEGIN
CREATE TABLE dbo.password_reset_requests (
    token_hash BINARY(32) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    created_at DATETIME2 NOT NULL,
    expires_at DATETIME2 NOT NULL,
    used_at DATETIME2 NULL,
    CONSTRAINT CK_password_reset_requests_1 CHECK (expires_at>created_at AND expires_at<=DATEADD(MINUTE,30,created_at) AND (used_at IS NULL OR used_at>=created_at))
);
END;

IF OBJECT_ID(N'dbo.products',N'U') IS NULL
BEGIN
CREATE TABLE dbo.products (
    product_id INT NOT NULL PRIMARY KEY,
    category_code VARCHAR(32) NOT NULL,
    name NVARCHAR(200) NOT NULL,
    base_price DECIMAL(19,0) NOT NULL,
    description NVARCHAR(MAX) NOT NULL,
    specs_json NVARCHAR(MAX) NOT NULL,
    detail_description_json NVARCHAR(MAX) NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    CONSTRAINT CK_products_1 CHECK (base_price>=0),
    CONSTRAINT CK_products_2 CHECK (ISJSON(specs_json)=1),
    CONSTRAINT CK_products_3 CHECK (ISJSON(detail_description_json)=1)
);
END;

IF OBJECT_ID(N'dbo.product_components',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_components (
    product_id INT NOT NULL,
    component_no TINYINT NOT NULL,
    name NVARCHAR(200) NOT NULL,
    physical_size VARCHAR(20) NOT NULL,
    layout VARCHAR(32) NOT NULL,
    min_photos INT NOT NULL,
    max_photos INT NOT NULL,
    has_qr BIT NOT NULL DEFAULT 0,
    PRIMARY KEY(product_id,component_no),
    CONSTRAINT CK_product_components_1 CHECK (component_no IN (1,2)),
    CONSTRAINT CK_product_components_2 CHECK (min_photos>0 AND max_photos>=min_photos),
    CONSTRAINT CK_product_components_3 CHECK (has_qr=0 OR product_id=7)
);
END;

IF OBJECT_ID(N'dbo.product_images',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_images (
    image_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    product_id INT NOT NULL,
    image_path NVARCHAR(512) NOT NULL,
    role VARCHAR(16) NOT NULL,
    sort_no INT NOT NULL,
    CONSTRAINT CK_product_images_1 CHECK (role IN ('main','gallery')),
    CONSTRAINT CK_product_images_2 CHECK (sort_no>=0),
    CONSTRAINT UQ_product_images_1 UNIQUE (product_id,role,sort_no)
);
END;

IF OBJECT_ID(N'dbo.product_options',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_options (
    product_id INT NOT NULL,
    option_code VARCHAR(64) NOT NULL,
    label NVARCHAR(200) NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    PRIMARY KEY(product_id,option_code)
);
END;

IF OBJECT_ID(N'dbo.product_option_values',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_option_values (
    product_id INT NOT NULL,
    option_code VARCHAR(64) NOT NULL,
    value_code VARCHAR(64) NOT NULL,
    label NVARCHAR(200) NOT NULL,
    surcharge DECIMAL(19,0) NOT NULL DEFAULT 0,
    is_active BIT NOT NULL DEFAULT 1,
    PRIMARY KEY(product_id,option_code,value_code),
    CONSTRAINT CK_product_option_values_1 CHECK (surcharge>=0)
);
END;

-- Nhóm tài nguyên và phiên bản thiết kế: lưu tệp và mẫu trước khi tạo các bảng tham chiếu cấu hình của người dùng.
IF OBJECT_ID(N'dbo.files',N'U') IS NULL
BEGIN
CREATE TABLE dbo.files (
    file_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    purpose VARCHAR(16) NOT NULL,
    storage_key NVARCHAR(512) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    width INT NULL,
    height INT NULL,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    deleted_at DATETIME2 NULL,
    CONSTRAINT CK_files_1 CHECK (purpose IN ('source','preview','print','share_copy','music')),
    CONSTRAINT CK_files_2 CHECK (size_bytes>0),
    CONSTRAINT CK_files_3 CHECK (width IS NULL OR width>0),
    CONSTRAINT CK_files_4 CHECK (height IS NULL OR height>0),
    CONSTRAINT CK_files_5 CHECK (purpose<>'source' OR size_bytes<=10000000),
    CONSTRAINT CK_files_6 CHECK (purpose<>'print' OR size_bytes<=20971520),
    CONSTRAINT CK_files_7 CHECK (deleted_at IS NULL OR deleted_at>=created_at)
);
END;

IF OBJECT_ID(N'dbo.templates',N'U') IS NULL
BEGIN
CREATE TABLE dbo.templates (
    template_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    template_code VARCHAR(64) NOT NULL,
    template_version INT NOT NULL,
    name NVARCHAR(200) NOT NULL,
    physical_size VARCHAR(20) NOT NULL,
    config_json NVARCHAR(MAX) NOT NULL,
    preview_file_id INT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    CONSTRAINT CK_templates_1 CHECK (template_version>0),
    CONSTRAINT CK_templates_2 CHECK (ISJSON(config_json)=1),
    CONSTRAINT UQ_templates_1 UNIQUE (template_code,template_version)
);
END;

IF OBJECT_ID(N'dbo.template_products',N'U') IS NULL
BEGIN
CREATE TABLE dbo.template_products (
    template_id INT NOT NULL,
    product_id INT NOT NULL,
    component_no TINYINT NOT NULL,
    PRIMARY KEY(template_id,product_id,component_no)
);
END;

IF OBJECT_ID(N'dbo.assets',N'U') IS NULL
BEGIN
CREATE TABLE dbo.assets (
    asset_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    code VARCHAR(64) NOT NULL,
    type VARCHAR(20) NOT NULL,
    name NVARCHAR(200) NOT NULL,
    file_id INT NOT NULL,
    license_source NVARCHAR(1000) NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    CONSTRAINT UQ_assets_1 UNIQUE (code)
);
END;

IF OBJECT_ID(N'dbo.combo_groups',N'U') IS NULL
BEGIN
CREATE TABLE dbo.combo_groups (
    combo_group_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
END;

IF OBJECT_ID(N'dbo.designs',N'U') IS NULL
BEGIN
CREATE TABLE dbo.designs (
    design_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    combo_group_id INT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_designs_1 CHECK ((product_id=8 AND combo_group_id IS NOT NULL) OR (product_id<>8 AND combo_group_id IS NULL)),
    CONSTRAINT UQ_designs_1 UNIQUE (design_id,user_id,product_id)
);
END;

IF OBJECT_ID(N'dbo.design_versions',N'U') IS NULL
BEGIN
CREATE TABLE dbo.design_versions (
    version_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    design_id INT NOT NULL,
    version_no INT NOT NULL,
    template_id INT NOT NULL,
    physical_size VARCHAR(20) NOT NULL,
    canvas_config_json NVARCHAR(MAX) NOT NULL,
    preview_file_id INT NULL,
    print_file_id INT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_design_versions_1 CHECK (version_no>0),
    CONSTRAINT CK_design_versions_2 CHECK (ISJSON(canvas_config_json)=1),
    CONSTRAINT UQ_design_versions_1 UNIQUE (design_id,version_id),
    CONSTRAINT UQ_design_versions_2 UNIQUE (design_id,version_no)
);
END;

IF OBJECT_ID(N'dbo.design_version_assets',N'U') IS NULL
BEGIN
CREATE TABLE dbo.design_version_assets (
    version_id INT NOT NULL,
    asset_id INT NOT NULL,
    PRIMARY KEY(version_id,asset_id)
);
END;

IF OBJECT_ID(N'dbo.memories',N'U') IS NULL
BEGIN
CREATE TABLE dbo.memories (
    memory_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    owner_user_id INT NOT NULL,
    design_id INT NOT NULL,
    public_code VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL,
    message NVARCHAR(500) NOT NULL DEFAULT N'',
    share_status VARCHAR(16) NOT NULL DEFAULT 'draft',
    locked_reason VARCHAR(32) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    first_activated_at DATETIME2 NULL,
    expires_at DATETIME2 NULL,
    CONSTRAINT CK_memories_1 CHECK (share_status IN ('draft','active','disabled')),
    CONSTRAINT CK_memories_2 CHECK (DATALENGTH(public_code)>=22),
    CONSTRAINT CK_memories_3 CHECK (locked_reason IS NULL OR locked_reason IN ('owner','order_cancelled','expired')),
    CONSTRAINT CK_memories_4 CHECK (share_status<>'active' OR (first_activated_at IS NOT NULL AND expires_at IS NOT NULL AND locked_reason IS NULL)),
    CONSTRAINT CK_memories_5 CHECK (expires_at IS NULL OR expires_at>=created_at),
    CONSTRAINT UQ_memories_1 UNIQUE (public_code)
);
END;

IF OBJECT_ID(N'dbo.memory_photos',N'U') IS NULL
BEGIN
CREATE TABLE dbo.memory_photos (
    memory_id INT NOT NULL,
    file_id INT NOT NULL,
    sort_no TINYINT NOT NULL,
    PRIMARY KEY(memory_id,sort_no),
    CONSTRAINT CK_memory_photos_1 CHECK (sort_no BETWEEN 1 AND 10),
    CONSTRAINT UQ_memory_photos_1 UNIQUE (memory_id,file_id)
);
END;

-- Nhóm giỏ, voucher và đơn: các bảng chi tiết giữ đúng cấu hình, phiên bản và giá tại bước liên quan.
IF OBJECT_ID(N'dbo.cart_items',N'U') IS NULL
BEGIN
CREATE TABLE dbo.cart_items (
    cart_item_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    options_json NVARCHAR(MAX) NOT NULL,
    customization_hash BINARY(32) NOT NULL,
    quantity INT NOT NULL,
    design_id INT NULL,
    version_id INT NULL,
    combo_group_id INT NULL,
    preview_file_id INT NULL,
    memory_id INT NULL,
    personal_note NVARCHAR(1000) NOT NULL DEFAULT N'',
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_cart_items_1 CHECK (quantity>0),
    CONSTRAINT CK_cart_items_2 CHECK (ISJSON(options_json)=1),
    CONSTRAINT CK_cart_items_3 CHECK ((product_id=8 AND combo_group_id IS NOT NULL AND design_id IS NULL AND version_id IS NULL) OR (product_id<>8 AND combo_group_id IS NULL AND design_id IS NOT NULL AND version_id IS NOT NULL)),
    CONSTRAINT CK_cart_items_4 CHECK ((product_id=7 AND memory_id IS NOT NULL) OR (product_id<>7 AND memory_id IS NULL))
);
END;

IF OBJECT_ID(N'dbo.cart_item_components',N'U') IS NULL
BEGIN
CREATE TABLE dbo.cart_item_components (
    cart_item_id INT NOT NULL,
    component_no TINYINT NOT NULL,
    design_id INT NOT NULL,
    version_id INT NOT NULL,
    PRIMARY KEY(cart_item_id,component_no),
    CONSTRAINT CK_cart_item_components_1 CHECK (component_no IN (1,2))
);
END;

IF OBJECT_ID(N'dbo.vouchers',N'U') IS NULL
BEGIN
CREATE TABLE dbo.vouchers (
    voucher_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    code VARCHAR(64) NOT NULL,
    type VARCHAR(16) NOT NULL,
    value DECIMAL(19,2) NOT NULL,
    min_order DECIMAL(19,0) NOT NULL DEFAULT 0,
    max_discount DECIMAL(19,0) NULL,
    start_at DATETIME2 NOT NULL,
    end_at DATETIME2 NOT NULL,
    scope VARCHAR(16) NOT NULL,
    usage_limit INT NULL,
    per_user_limit INT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'active',
    CONSTRAINT CK_vouchers_1 CHECK (type IN ('percent','fixed')),
    CONSTRAINT CK_vouchers_2 CHECK (value>0 AND ((type='percent' AND value<=100) OR (type='fixed' AND value=FLOOR(value)))),
    CONSTRAINT CK_vouchers_3 CHECK (min_order>=0),
    CONSTRAINT CK_vouchers_4 CHECK (max_discount IS NULL OR max_discount>0),
    CONSTRAINT CK_vouchers_5 CHECK (end_at>start_at),
    CONSTRAINT CK_vouchers_6 CHECK (scope IN ('all','product')),
    CONSTRAINT CK_vouchers_7 CHECK (usage_limit IS NULL OR usage_limit>0),
    CONSTRAINT CK_vouchers_8 CHECK (per_user_limit IS NULL OR per_user_limit>0),
    CONSTRAINT CK_vouchers_9 CHECK (status IN ('active','paused')),
    CONSTRAINT UQ_vouchers_1 UNIQUE (code)
);
END;

IF OBJECT_ID(N'dbo.voucher_products',N'U') IS NULL
BEGIN
CREATE TABLE dbo.voucher_products (
    voucher_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY(voucher_id,product_id)
);
END;

IF OBJECT_ID(N'dbo.orders',N'U') IS NULL
BEGIN
CREATE TABLE dbo.orders (
    order_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    order_code VARCHAR(64) NOT NULL,
    user_id INT NOT NULL,
    order_status VARCHAR(32) NOT NULL,
    payment_method VARCHAR(10) NOT NULL,
    payment_status VARCHAR(24) NOT NULL DEFAULT 'unpaid',
    payment_status_updated_at DATETIME2 NULL,
    payment_due_at DATETIME2 NULL,
    recipient_name NVARCHAR(200) NOT NULL,
    recipient_phone VARCHAR(10) NOT NULL,
    province_code VARCHAR(10) NOT NULL,
    province NVARCHAR(200) NOT NULL,
    district NVARCHAR(200) NULL,
    ward NVARCHAR(200) NOT NULL,
    address_detail NVARCHAR(510) NOT NULL,
    delivery_note NVARCHAR(255) NULL,
    customer_note NVARCHAR(500) NULL,
    subtotal DECIMAL(19,0) NOT NULL,
    voucher_id INT NULL,
    voucher_code VARCHAR(64) NULL,
    voucher_type_snapshot VARCHAR(16) NULL,
    voucher_value_snapshot DECIMAL(19,2) NULL,
    discount_total DECIMAL(19,0) NOT NULL DEFAULT 0,
    shipping_zone VARCHAR(10) NOT NULL,
    rate_version VARCHAR(20) NOT NULL,
    shipping_fee DECIMAL(19,0) NOT NULL,
    grand_total DECIMAL(19,0) NOT NULL,
    cancel_reason NVARCHAR(1000) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_orders_1 CHECK (order_status IN ('awaiting_payment','pending_review','needs_revision','approved','in_production','handed_over','completed','cancelled')),
    CONSTRAINT CK_orders_2 CHECK (payment_method IN ('COD','VNPAY')),
    CONSTRAINT CK_orders_3 CHECK (payment_status IN ('unpaid','paid','needs_review','refund_requested','refunded')),
    CONSTRAINT CK_orders_4 CHECK (subtotal>=0 AND discount_total>=0 AND discount_total<=subtotal AND shipping_fee>=0 AND grand_total=subtotal-discount_total+shipping_fee),
    CONSTRAINT CK_orders_5 CHECK (DATALENGTH(recipient_phone)=10 AND recipient_phone LIKE '0%' AND recipient_phone NOT LIKE '%[^0-9]%'),
    CONSTRAINT UQ_orders_1 UNIQUE (order_code)
);
END;

IF OBJECT_ID(N'dbo.order_items',N'U') IS NULL
BEGIN
CREATE TABLE dbo.order_items (
    order_item_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name_snapshot NVARCHAR(200) NOT NULL,
    spec_snapshot NVARCHAR(MAX) NOT NULL,
    options_snapshot NVARCHAR(MAX) NOT NULL,
    unit_price DECIMAL(19,0) NOT NULL,
    surcharge_per_unit DECIMAL(19,0) NOT NULL DEFAULT 0,
    quantity INT NOT NULL,
    line_total DECIMAL(19,0) NOT NULL,
    design_id INT NULL,
    version_id INT NULL,
    combo_group_id INT NULL,
    memory_id INT NULL,
    personal_note NVARCHAR(1000) NOT NULL DEFAULT N'',
    design_status VARCHAR(24) NULL,
    admin_feedback NVARCHAR(1000) NULL,
    reviewed_by INT NULL,
    reviewed_at DATETIME2 NULL,
    CONSTRAINT CK_order_items_1 CHECK (ISJSON(spec_snapshot)=1),
    CONSTRAINT CK_order_items_2 CHECK (ISJSON(options_snapshot)=1),
    CONSTRAINT CK_order_items_3 CHECK (unit_price>=0 AND surcharge_per_unit>=0 AND quantity>0 AND line_total=(unit_price+surcharge_per_unit)*quantity),
    CONSTRAINT CK_order_items_4 CHECK (design_status IS NULL OR design_status IN ('pending_review','needs_revision','approved')),
    CONSTRAINT CK_order_items_5 CHECK (design_status IS NULL OR design_status<>'needs_revision' OR (admin_feedback IS NOT NULL AND LEN(LTRIM(RTRIM(admin_feedback)))>0)),
    CONSTRAINT CK_order_items_6 CHECK ((product_id=8 AND combo_group_id IS NOT NULL AND design_id IS NULL AND version_id IS NULL) OR (product_id<>8 AND combo_group_id IS NULL AND design_id IS NOT NULL AND version_id IS NOT NULL)),
    CONSTRAINT CK_order_items_7 CHECK ((product_id=7 AND memory_id IS NOT NULL) OR (product_id<>7 AND memory_id IS NULL))
);
END;

IF OBJECT_ID(N'dbo.order_item_components',N'U') IS NULL
BEGIN
CREATE TABLE dbo.order_item_components (
    order_item_id INT NOT NULL,
    component_no TINYINT NOT NULL,
    design_id INT NOT NULL,
    version_id INT NOT NULL,
    design_status VARCHAR(24) NULL,
    admin_feedback NVARCHAR(1000) NULL,
    reviewed_by INT NULL,
    reviewed_at DATETIME2 NULL,
    PRIMARY KEY(order_item_id,component_no),
    CONSTRAINT CK_order_item_components_1 CHECK (component_no IN (1,2)),
    CONSTRAINT CK_order_item_components_2 CHECK (design_status IS NULL OR design_status IN ('pending_review','needs_revision','approved')),
    CONSTRAINT CK_order_item_components_3 CHECK (design_status IS NULL OR design_status<>'needs_revision' OR (admin_feedback IS NOT NULL AND LEN(LTRIM(RTRIM(admin_feedback)))>0))
);
END;

-- Lượt sử dụng voucher gắn với đơn để phân biệt lượt giữ chỗ, lượt đã dùng và lượt được giải phóng.
IF OBJECT_ID(N'dbo.voucher_redemptions',N'U') IS NULL
BEGIN
CREATE TABLE dbo.voucher_redemptions (
    voucher_id INT NOT NULL,
    order_id INT NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    state VARCHAR(16) NOT NULL,
    reserved_at DATETIME2 NOT NULL,
    consumed_at DATETIME2 NULL,
    released_at DATETIME2 NULL,
    CONSTRAINT CK_voucher_redemptions_1 CHECK (state IN ('reserved','consumed','released')),
    CONSTRAINT CK_voucher_redemptions_2 CHECK ((state='reserved' AND consumed_at IS NULL AND released_at IS NULL) OR (state='consumed' AND consumed_at IS NOT NULL AND released_at IS NULL) OR (state='released' AND released_at IS NOT NULL))
);
END;

IF OBJECT_ID(N'dbo.order_status_history',N'U') IS NULL
BEGIN
CREATE TABLE dbo.order_status_history (
    history_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    order_id INT NOT NULL,
    order_item_id INT NULL,
    from_status VARCHAR(32) NULL,
    to_status VARCHAR(32) NOT NULL,
    actor_type VARCHAR(16) NOT NULL,
    actor_user_id INT NULL,
    reason NVARCHAR(1000) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
END;

IF OBJECT_ID(N'dbo.order_item_version_history',N'U') IS NULL
BEGIN
CREATE TABLE dbo.order_item_version_history (
    history_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    order_item_id INT NOT NULL,
    component_no TINYINT NULL,
    old_version_id INT NOT NULL,
    new_version_id INT NOT NULL,
    actor_user_id INT NOT NULL,
    reason NVARCHAR(1000) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_order_item_version_history_1 CHECK (component_no IS NULL OR component_no IN (1,2)),
    CONSTRAINT CK_order_item_version_history_2 CHECK (old_version_id<>new_version_id)
);
END;

IF OBJECT_ID(N'dbo.refunds',N'U') IS NULL
BEGIN
CREATE TABLE dbo.refunds (
    refund_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    order_id INT NOT NULL,
    attempt_id INT NULL,
    amount DECIMAL(19,0) NOT NULL,
    status VARCHAR(24) NOT NULL,
    reason NVARCHAR(1000) NOT NULL,
    requested_by INT NOT NULL,
    requested_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    confirmed_by INT NULL,
    confirmed_at DATETIME2 NULL,
    evidence_ref NVARCHAR(512) NULL,
    CONSTRAINT CK_refunds_1 CHECK (amount>0)
);
END;

IF OBJECT_ID(N'dbo.reviews',N'U') IS NULL
BEGIN
CREATE TABLE dbo.reviews (
    review_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    order_item_id INT NOT NULL,
    rating TINYINT NOT NULL,
    comment NVARCHAR(MAX) NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_reviews_1 CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT UQ_reviews_1 UNIQUE (user_id,order_item_id)
);
END;

IF OBJECT_ID(N'dbo.email_outbox',N'U') IS NULL
BEGIN
CREATE TABLE dbo.email_outbox (
    email_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    order_id INT NULL,
    event_key VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL,
    kind VARCHAR(32) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    attempts INT NOT NULL DEFAULT 0,
    last_error NVARCHAR(512) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    sent_at DATETIME2 NULL,
    CONSTRAINT CK_email_outbox_1 CHECK (attempts>=0),
    CONSTRAINT CK_email_outbox_2 CHECK (sent_at IS NULL OR sent_at>=created_at),
    CONSTRAINT UQ_email_outbox_1 UNIQUE (event_key)
);
END;

IF OBJECT_ID(N'dbo.product_views',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_views (
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    last_viewed_at DATETIME2 NOT NULL,
    view_count INT NOT NULL,
    PRIMARY KEY(user_id,product_id),
    CONSTRAINT CK_product_views_1 CHECK (view_count>0)
);
END;

IF OBJECT_ID(N'dbo.product_relations',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_relations (
    product_id INT NOT NULL,
    related_product_id INT NOT NULL,
    relation_type VARCHAR(32) NOT NULL,
    sort_no INT NOT NULL,
    PRIMARY KEY(product_id,related_product_id,relation_type),
    CONSTRAINT CK_product_relations_1 CHECK (product_id<>related_product_id),
    CONSTRAINT CK_product_relations_2 CHECK (sort_no>=0)
);
END;

IF OBJECT_ID(N'dbo.product_promotions',N'U') IS NULL
BEGIN
CREATE TABLE dbo.product_promotions (
    promotion_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    product_id INT NOT NULL,
    sale_price DECIMAL(19,0) NOT NULL,
    start_at DATETIME2 NOT NULL,
    end_at DATETIME2 NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    CONSTRAINT CK_product_promotions_1 CHECK (sale_price>=0),
    CONSTRAINT CK_product_promotions_2 CHECK (end_at>start_at)
);
END;

IF OBJECT_ID(N'dbo.banners',N'U') IS NULL
BEGIN
CREATE TABLE dbo.banners (
    banner_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    title NVARCHAR(200) NOT NULL,
    image_path NVARCHAR(512) NOT NULL,
    target_url NVARCHAR(1000) NULL,
    sort_no INT NOT NULL,
    start_at DATETIME2 NULL,
    end_at DATETIME2 NULL,
    is_active BIT NOT NULL DEFAULT 1,
    CONSTRAINT CK_banners_1 CHECK (sort_no>=0),
    CONSTRAINT CK_banners_2 CHECK (end_at IS NULL OR start_at IS NULL OR end_at>start_at)
);
END;

IF OBJECT_ID(N'dbo.addresses',N'U') IS NULL
BEGIN
CREATE TABLE dbo.addresses (
    address_id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    recipient_name NVARCHAR(200) NOT NULL,
    phone VARCHAR(10) NOT NULL,
    province_code VARCHAR(10) NOT NULL,
    district NVARCHAR(200) NULL,
    ward NVARCHAR(200) NOT NULL,
    detail NVARCHAR(510) NOT NULL,
    is_default BIT NOT NULL DEFAULT 0,
    CONSTRAINT CK_addresses_1 CHECK (DATALENGTH(phone)=10 AND phone LIKE '0%' AND phone NOT LIKE '%[^0-9]%'),
    CONSTRAINT CK_addresses_2 CHECK (LEN(LTRIM(RTRIM(recipient_name)))>0 AND LEN(LTRIM(RTRIM(ward)))>0 AND LEN(LTRIM(RTRIM(detail)))>0)
);
END;

-- Kế thừa nguyên văn migration 001 (không sửa file gốc).
EXEC sys.sp_executesql N'/* =====================================================================================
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
DECLARE @missing NVARCHAR(2000) = N'''';

IF OBJECT_ID(N''dbo.users'', N''U'') IS NULL
  SET @missing += N'' users (Quang);'';
ELSE IF COL_LENGTH(N''dbo.users'', N''user_id'') IS NULL
  SET @missing += N'' users.user_id (Quang);'';

IF OBJECT_ID(N''dbo.orders'', N''U'') IS NULL
  SET @missing += N'' orders (Quyên);'';
ELSE
BEGIN
  IF COL_LENGTH(N''dbo.orders'', N''order_id'') IS NULL SET @missing += N'' orders.order_id;'';
  IF COL_LENGTH(N''dbo.orders'', N''order_code'') IS NULL SET @missing += N'' orders.order_code;'';
  IF COL_LENGTH(N''dbo.orders'', N''user_id'') IS NULL SET @missing += N'' orders.user_id;'';
  IF COL_LENGTH(N''dbo.orders'', N''order_status'') IS NULL SET @missing += N'' orders.order_status;'';
  IF COL_LENGTH(N''dbo.orders'', N''payment_method'') IS NULL SET @missing += N'' orders.payment_method;'';
  IF COL_LENGTH(N''dbo.orders'', N''grand_total'') IS NULL SET @missing += N'' orders.grand_total;'';
  IF COL_LENGTH(N''dbo.orders'', N''created_at'') IS NULL SET @missing += N'' orders.created_at;'';
  IF COL_LENGTH(N''dbo.orders'', N''payment_status'') IS NULL SET @missing += N'' orders.payment_status (Quyên/Huy);'';
  IF COL_LENGTH(N''dbo.orders'', N''payment_status_updated_at'') IS NULL SET @missing += N'' orders.payment_status_updated_at (Quyên/Huy);'';
  IF COL_LENGTH(N''dbo.orders'', N''payment_due_at'') IS NULL SET @missing += N'' orders.payment_due_at (Quyên/Huy);'';
END;

IF @missing <> N''''
BEGIN
  DECLARE @msg NVARCHAR(2048) = N''Dừng: thiếu bảng/cột phụ thuộc:'' + @missing + N'' Không tạo thay bảng của module khác.'';
  THROW 51100, @msg, 1;
END;

/* Khóa ngoại cần users.user_id và orders.order_id là khóa chính hoặc duy nhất. */
IF NOT EXISTS (
  SELECT 1 FROM sys.index_columns ic
  JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
  JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
  WHERE ic.object_id = OBJECT_ID(N''dbo.orders'') AND c.name = N''order_id'' AND (i.is_primary_key = 1 OR i.is_unique = 1))
  THROW 51101, N''Dừng: orders.order_id chưa là khóa chính/duy nhất (Quyên).'', 1;
IF NOT EXISTS (
  SELECT 1 FROM sys.index_columns ic
  JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
  JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
  WHERE ic.object_id = OBJECT_ID(N''dbo.users'') AND c.name = N''user_id'' AND (i.is_primary_key = 1 OR i.is_unique = 1))
  THROW 51102, N''Dừng: users.user_id chưa là khóa chính/duy nhất (Quang).'', 1;

BEGIN TRANSACTION;

/* ---------- 1. Shipping: vùng, tỉnh/thành, biểu phí ---------- */
IF OBJECT_ID(N''dbo.shipping_zones'', N''U'') IS NULL
CREATE TABLE dbo.shipping_zones (
  zone_code   VARCHAR(10)   NOT NULL CONSTRAINT PK_shipping_zones PRIMARY KEY,
  zone_name   NVARCHAR(100) NOT NULL,
  description NVARCHAR(255) NULL,
  created_at  DATETIME2(3)  NOT NULL CONSTRAINT DF_shipping_zones_created_at DEFAULT SYSUTCDATETIME()
);

-- Danh mục tỉnh/thành và vùng giao hàng. Mỗi tỉnh/thành thuộc đúng một vùng.
-- Mã tỉnh lấy từ danh mục chung đã duyệt (Yến); địa chỉ của Quang dùng cùng province_code.
IF OBJECT_ID(N''dbo.provinces'', N''U'') IS NULL
CREATE TABLE dbo.provinces (
  province_code VARCHAR(10)   NOT NULL CONSTRAINT PK_provinces PRIMARY KEY,
  name          NVARCHAR(100) NOT NULL CONSTRAINT UQ_provinces_name UNIQUE,
  zone_code     VARCHAR(10)   NOT NULL CONSTRAINT FK_provinces_zone REFERENCES dbo.shipping_zones(zone_code)
);

-- Biểu phí theo phiên bản. Vận hành chính thức chỉ dùng bản approved (Huy phê duyệt thực tế).
IF OBJECT_ID(N''dbo.shipping_rates'', N''U'') IS NULL
CREATE TABLE dbo.shipping_rates (
  rate_id         INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipping_rates PRIMARY KEY,
  zone_code       VARCHAR(10)    NOT NULL CONSTRAINT FK_shipping_rates_zone REFERENCES dbo.shipping_zones(zone_code),
  rate_version    VARCHAR(20)    NOT NULL,
  fee             DECIMAL(19,0)  NOT NULL CONSTRAINT CK_shipping_rates_fee CHECK (fee >= 0),
  surcharge       DECIMAL(19,0)  NULL     CONSTRAINT CK_shipping_rates_surcharge CHECK (surcharge IS NULL OR surcharge >= 0),
  free_threshold  DECIMAL(19,0)  NULL     CONSTRAINT CK_shipping_rates_free_threshold CHECK (free_threshold IS NULL OR free_threshold >= 0),
  approval_status VARCHAR(20)    NOT NULL CONSTRAINT DF_shipping_rates_approval DEFAULT ''draft''
                                          CONSTRAINT CK_shipping_rates_approval CHECK (approval_status IN (''draft'', ''approved'', ''retired'')),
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
    (approval_status = ''approved'' AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
    OR (approval_status = ''draft'' AND approved_by IS NULL AND approved_at IS NULL)
    OR approval_status = ''retired'')
);

/* ---------- 2. COD ---------- */
-- Số tiền phải thu KHÔNG lưu ở đây: luôn đọc orders.grand_total.
IF OBJECT_ID(N''dbo.cod_collections'', N''U'') IS NULL
CREATE TABLE dbo.cod_collections (
  cod_id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cod_collections PRIMARY KEY,
  order_id          INT            NOT NULL CONSTRAINT FK_cod_collections_order REFERENCES dbo.orders(order_id)
                                            CONSTRAINT UQ_cod_collections_order UNIQUE,
  collection_status VARCHAR(20)    NOT NULL CONSTRAINT DF_cod_collections_status DEFAULT ''not_collected''
                                            CONSTRAINT CK_cod_collections_status CHECK (collection_status IN (''not_collected'', ''collected'', ''mismatch'')),
  collected_amount  DECIMAL(19,0)  NULL     CONSTRAINT CK_cod_collections_amount CHECK (collected_amount IS NULL OR collected_amount >= 0),
  collected_at      DATETIME2(3)   NULL,
  confirmed_by      INT            NULL     CONSTRAINT FK_cod_collections_confirmed_by REFERENCES dbo.users(user_id),
  confirmed_at      DATETIME2(3)   NULL,
  evidence_ref      NVARCHAR(255)  NULL,
  note              NVARCHAR(500)  NULL,
  created_at        DATETIME2(3)   NOT NULL CONSTRAINT DF_cod_collections_created_at DEFAULT SYSUTCDATETIME(),
  -- Chưa thu: chưa có số thu, thời điểm, người xác nhận, căn cứ. Đã thu/lệch: đủ cả năm trường.
  CONSTRAINT CK_cod_collections_receipt CHECK (
    (collection_status = ''not_collected'' AND collected_amount IS NULL AND collected_at IS NULL
      AND confirmed_by IS NULL AND confirmed_at IS NULL AND evidence_ref IS NULL)
    OR (collection_status IN (''collected'', ''mismatch'') AND collected_amount IS NOT NULL AND collected_at IS NOT NULL
      AND confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL AND evidence_ref IS NOT NULL)),
  CONSTRAINT CK_cod_collections_mismatch_note CHECK (collection_status <> ''mismatch'' OR note IS NOT NULL)
);

/* ---------- 3. Payments (VNPay Sandbox) ---------- */
IF OBJECT_ID(N''dbo.payment_attempts'', N''U'') IS NULL
CREATE TABLE dbo.payment_attempts (
  attempt_id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_payment_attempts PRIMARY KEY,
  order_id              INT            NOT NULL CONSTRAINT FK_payment_attempts_order REFERENCES dbo.orders(order_id),
  attempt_no            INT            NOT NULL CONSTRAINT CK_payment_attempts_no CHECK (attempt_no >= 1),
  provider              VARCHAR(10)    NOT NULL CONSTRAINT DF_payment_attempts_provider DEFAULT ''VNPAY''
                                                CONSTRAINT CK_payment_attempts_provider CHECK (provider = ''VNPAY''),
  environment           VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_attempts_environment CHECK (environment IN (''sandbox'', ''production'')),
  txn_ref               VARCHAR(100)   NOT NULL CONSTRAINT UQ_payment_attempts_txn_ref UNIQUE,
  amount                DECIMAL(19,0)  NOT NULL CONSTRAINT CK_payment_attempts_amount CHECK (amount > 0),
  currency              CHAR(3)        NOT NULL CONSTRAINT DF_payment_attempts_currency DEFAULT ''VND''
                                                CONSTRAINT CK_payment_attempts_currency CHECK (currency = ''VND''),
  status                VARCHAR(20)    NOT NULL CONSTRAINT DF_payment_attempts_status DEFAULT ''pending''
                                                CONSTRAINT CK_payment_attempts_status CHECK (status IN (''pending'', ''succeeded'', ''failed'', ''cancelled'', ''expired'', ''needs_review'')),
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
  reconciliation_status VARCHAR(20)    NOT NULL CONSTRAINT DF_payment_attempts_reconciliation DEFAULT ''not_required''
                                                CONSTRAINT CK_payment_attempts_reconciliation CHECK (reconciliation_status IN (''not_required'', ''pending'', ''matched'', ''mismatch'')),
  reconciliation_note   NVARCHAR(500)  NULL,
  reconciled_by         INT            NULL     CONSTRAINT FK_payment_attempts_reconciled_by REFERENCES dbo.users(user_id),
  reconciled_at         DATETIME2(3)   NULL,
  CONSTRAINT UQ_payment_attempts_order_no UNIQUE (order_id, attempt_no),
  CONSTRAINT CK_payment_attempts_expiry CHECK (expires_at > created_at),
  -- succeeded chỉ khi chữ ký hợp lệ và số tiền khớp.
  CONSTRAINT CK_payment_attempts_succeeded CHECK (status <> ''succeeded'' OR (signature_valid = 1 AND amount_matched = 1))
);

-- Mỗi đơn tối đa một lần thanh toán thành công.
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N''UX_payment_attempts_one_success'' AND object_id = OBJECT_ID(N''dbo.payment_attempts''))
  CREATE UNIQUE INDEX UX_payment_attempts_one_success ON dbo.payment_attempts(order_id) WHERE status = ''succeeded'';
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N''IX_payment_attempts_order_status'' AND object_id = OBJECT_ID(N''dbo.payment_attempts''))
  CREATE INDEX IX_payment_attempts_order_status ON dbo.payment_attempts(order_id, status) INCLUDE (expires_at, attempt_no);

-- Nhật ký mọi phản hồi (kể cả lặp/bị từ chối). attempt_id NULL khi không xác định được lần thử.
IF OBJECT_ID(N''dbo.payment_events'', N''U'') IS NULL
CREATE TABLE dbo.payment_events (
  event_id          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_payment_events PRIMARY KEY,
  attempt_id        INT            NULL     CONSTRAINT FK_payment_events_attempt REFERENCES dbo.payment_attempts(attempt_id),
  source            VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_events_source CHECK (source IN (''ipn'', ''return'', ''manual_query'')),
  received_at       DATETIME2(3)   NOT NULL CONSTRAINT DF_payment_events_received_at DEFAULT SYSUTCDATETIME(),
  raw_params        NVARCHAR(MAX)  NOT NULL CONSTRAINT CK_payment_events_raw_json CHECK (ISJSON(raw_params) = 1),
  signature_valid   BIT            NOT NULL,
  processing_result VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_events_result CHECK (processing_result IN (''applied'', ''duplicate'', ''rejected'')),
  note              NVARCHAR(500)  NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N''IX_payment_events_attempt'' AND object_id = OBJECT_ID(N''dbo.payment_events''))
  CREATE INDEX IX_payment_events_attempt ON dbo.payment_events(attempt_id, received_at);

/* ---------- 4. Vận chuyển ---------- */
-- Một đơn demo có một lô vận chuyển. Không tạo mã vận đơn giả: tracking_code để NULL đến khi có mã thật.
IF OBJECT_ID(N''dbo.shipments'', N''U'') IS NULL
CREATE TABLE dbo.shipments (
  shipment_id   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipments PRIMARY KEY,
  order_id      INT            NOT NULL CONSTRAINT FK_shipments_order REFERENCES dbo.orders(order_id)
                                        CONSTRAINT UQ_shipments_order UNIQUE,
  status        VARCHAR(30)    NOT NULL CONSTRAINT DF_shipments_status DEFAULT ''not_ready''
                                        CONSTRAINT CK_shipments_status CHECK (status IN (''not_ready'', ''ready_to_ship'', ''shipping'', ''delivered'', ''delivery_failed'')),
  carrier       NVARCHAR(50)   NULL,
  tracking_code VARCHAR(50)    NULL,
  shipped_at    DATETIME2(3)   NULL,
  delivered_at  DATETIME2(3)   NULL,
  attempt_count INT            NOT NULL CONSTRAINT DF_shipments_attempt_count DEFAULT 0
                                        CONSTRAINT CK_shipments_attempt_count CHECK (attempt_count >= 0),
  updated_by    INT            NULL     CONSTRAINT FK_shipments_updated_by REFERENCES dbo.users(user_id),
  updated_at    DATETIME2(3)   NOT NULL CONSTRAINT DF_shipments_updated_at DEFAULT SYSUTCDATETIME(),
  CONSTRAINT CK_shipments_shipped CHECK (status IN (''not_ready'', ''ready_to_ship'') OR shipped_at IS NOT NULL),
  CONSTRAINT CK_shipments_delivered CHECK (status <> ''delivered'' OR delivered_at IS NOT NULL),
  CONSTRAINT CK_shipments_order_of_times CHECK (delivered_at IS NULL OR shipped_at IS NULL OR delivered_at >= shipped_at)
);

IF OBJECT_ID(N''dbo.delivery_attempts'', N''U'') IS NULL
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

IF OBJECT_ID(N''dbo.shipment_status_history'', N''U'') IS NULL
CREATE TABLE dbo.shipment_status_history (
  history_id    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipment_status_history PRIMARY KEY,
  shipment_id   INT            NOT NULL CONSTRAINT FK_shipment_history_shipment REFERENCES dbo.shipments(shipment_id),
  from_status   VARCHAR(30)    NULL     CONSTRAINT CK_shipment_history_from CHECK (from_status IS NULL OR from_status IN (''not_ready'', ''ready_to_ship'', ''shipping'', ''delivered'', ''delivery_failed'')),
  to_status     VARCHAR(30)    NOT NULL CONSTRAINT CK_shipment_history_to CHECK (to_status IN (''not_ready'', ''ready_to_ship'', ''shipping'', ''delivered'', ''delivery_failed'')),
  actor_user_id INT            NULL     CONSTRAINT FK_shipment_history_actor REFERENCES dbo.users(user_id),
  reason        NVARCHAR(255)  NULL,
  created_at    DATETIME2(3)   NOT NULL CONSTRAINT DF_shipment_history_created_at DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N''IX_shipment_history_shipment'' AND object_id = OBJECT_ID(N''dbo.shipment_status_history''))
  CREATE INDEX IX_shipment_history_shipment ON dbo.shipment_status_history(shipment_id, created_at);

/* ---------- 5. Kiểm tra cột code cần (phát hiện bảng có sẵn nhưng khác cấu trúc) ---------- */
DECLARE @wrong NVARCHAR(2000) = N'''';
DECLARE @need TABLE (tbl SYSNAME, col SYSNAME);
INSERT INTO @need (tbl, col) VALUES
  (N''shipping_zones'', N''zone_code''), (N''shipping_zones'', N''zone_name''),
  (N''provinces'', N''province_code''), (N''provinces'', N''name''), (N''provinces'', N''zone_code''),
  (N''shipping_rates'', N''zone_code''), (N''shipping_rates'', N''rate_version''), (N''shipping_rates'', N''fee''),
  (N''shipping_rates'', N''free_threshold''), (N''shipping_rates'', N''surcharge''), (N''shipping_rates'', N''approval_status''),
  (N''shipping_rates'', N''effective_from''), (N''shipping_rates'', N''effective_to''),
  (N''cod_collections'', N''cod_id''), (N''cod_collections'', N''order_id''), (N''cod_collections'', N''collection_status''),
  (N''cod_collections'', N''collected_amount''), (N''cod_collections'', N''collected_at''), (N''cod_collections'', N''confirmed_by''),
  (N''cod_collections'', N''confirmed_at''), (N''cod_collections'', N''evidence_ref''), (N''cod_collections'', N''note''),
  (N''payment_attempts'', N''attempt_id''), (N''payment_attempts'', N''order_id''), (N''payment_attempts'', N''attempt_no''),
  (N''payment_attempts'', N''provider''), (N''payment_attempts'', N''environment''), (N''payment_attempts'', N''txn_ref''),
  (N''payment_attempts'', N''amount''), (N''payment_attempts'', N''currency''), (N''payment_attempts'', N''status''),
  (N''payment_attempts'', N''created_at''), (N''payment_attempts'', N''expires_at''), (N''payment_attempts'', N''responded_at''),
  (N''payment_attempts'', N''gateway_txn_no''), (N''payment_attempts'', N''bank_code''), (N''payment_attempts'', N''response_code''),
  (N''payment_attempts'', N''transaction_status''), (N''payment_attempts'', N''response_message''),
  (N''payment_attempts'', N''signature_valid''), (N''payment_attempts'', N''amount_matched''),
  (N''payment_attempts'', N''reconciliation_status''), (N''payment_attempts'', N''reconciliation_note''),
  (N''payment_events'', N''attempt_id''), (N''payment_events'', N''source''), (N''payment_events'', N''received_at''),
  (N''payment_events'', N''raw_params''), (N''payment_events'', N''signature_valid''), (N''payment_events'', N''processing_result''),
  (N''payment_events'', N''note''),
  (N''shipments'', N''shipment_id''), (N''shipments'', N''order_id''), (N''shipments'', N''status''), (N''shipments'', N''carrier''),
  (N''shipments'', N''tracking_code''), (N''shipments'', N''shipped_at''), (N''shipments'', N''delivered_at''),
  (N''shipments'', N''attempt_count''), (N''shipments'', N''updated_by''), (N''shipments'', N''updated_at''),
  (N''delivery_attempts'', N''shipment_id''), (N''delivery_attempts'', N''attempt_no''), (N''delivery_attempts'', N''attempted_at''),
  (N''delivery_attempts'', N''failure_reason''), (N''delivery_attempts'', N''next_action''), (N''delivery_attempts'', N''recorded_by''),
  (N''shipment_status_history'', N''history_id''), (N''shipment_status_history'', N''shipment_id''),
  (N''shipment_status_history'', N''from_status''), (N''shipment_status_history'', N''to_status''),
  (N''shipment_status_history'', N''actor_user_id''), (N''shipment_status_history'', N''reason''),
  (N''shipment_status_history'', N''created_at'');
SELECT @wrong += N'' '' + tbl + N''.'' + col + N'';'' FROM @need WHERE COL_LENGTH(N''dbo.'' + tbl, col) IS NULL;
IF @wrong <> N''''
BEGIN
  DECLARE @msg2 NVARCHAR(2048) = N''Dừng: bảng đã có nhưng thiếu cột code cần:'' + @wrong + N'' Đối chiếu với Huy trước khi sửa.'';
  THROW 51103, @msg2, 1;
END;
IF COLUMNPROPERTY(OBJECT_ID(N''dbo.payment_events''), N''attempt_id'', ''AllowsNull'') <> 1
  THROW 51104, N''Dừng: payment_events.attempt_id phải cho phép NULL.'', 1;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N''dbo.payment_attempts'') AND is_unique = 1 AND has_filter = 1)
  THROW 51105, N''Dừng: thiếu chỉ mục duy nhất có lọc "mỗi đơn tối đa một lần succeeded".'', 1;

COMMIT TRANSACTION;

/* ---------- 6. Xác minh sau khi chạy (chỉ đọc) ---------- */
SELECT t.name AS table_name,
       (SELECT COUNT(*) FROM sys.columns c WHERE c.object_id = t.object_id) AS column_count
FROM sys.tables t
WHERE t.name IN (N''shipping_zones'', N''provinces'', N''shipping_rates'', N''cod_collections'', N''payment_attempts'',
                 N''payment_events'', N''shipments'', N''delivery_attempts'', N''shipment_status_history'')
ORDER BY t.name;   -- Mong đợi: 9 dòng.
';
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.auth_sessions') AND name=N'FK_base_auth_sessions_1')
    ALTER TABLE dbo.auth_sessions WITH CHECK ADD CONSTRAINT FK_base_auth_sessions_1 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.password_reset_requests') AND name=N'FK_base_password_reset_requests_2')
    ALTER TABLE dbo.password_reset_requests WITH CHECK ADD CONSTRAINT FK_base_password_reset_requests_2 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_components') AND name=N'FK_base_product_components_3')
    ALTER TABLE dbo.product_components WITH CHECK ADD CONSTRAINT FK_base_product_components_3 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_images') AND name=N'FK_base_product_images_4')
    ALTER TABLE dbo.product_images WITH CHECK ADD CONSTRAINT FK_base_product_images_4 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_options') AND name=N'FK_base_product_options_5')
    ALTER TABLE dbo.product_options WITH CHECK ADD CONSTRAINT FK_base_product_options_5 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_option_values') AND name=N'FK_base_product_option_values_6')
    ALTER TABLE dbo.product_option_values WITH CHECK ADD CONSTRAINT FK_base_product_option_values_6 FOREIGN KEY (product_id,option_code) REFERENCES dbo.product_options (product_id,option_code);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.files') AND name=N'FK_base_files_7')
    ALTER TABLE dbo.files WITH CHECK ADD CONSTRAINT FK_base_files_7 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.templates') AND name=N'FK_base_templates_8')
    ALTER TABLE dbo.templates WITH CHECK ADD CONSTRAINT FK_base_templates_8 FOREIGN KEY (preview_file_id) REFERENCES dbo.files (file_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.template_products') AND name=N'FK_base_template_products_9')
    ALTER TABLE dbo.template_products WITH CHECK ADD CONSTRAINT FK_base_template_products_9 FOREIGN KEY (template_id) REFERENCES dbo.templates (template_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.template_products') AND name=N'FK_base_template_products_10')
    ALTER TABLE dbo.template_products WITH CHECK ADD CONSTRAINT FK_base_template_products_10 FOREIGN KEY (product_id,component_no) REFERENCES dbo.product_components (product_id,component_no);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.assets') AND name=N'FK_base_assets_11')
    ALTER TABLE dbo.assets WITH CHECK ADD CONSTRAINT FK_base_assets_11 FOREIGN KEY (file_id) REFERENCES dbo.files (file_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.combo_groups') AND name=N'FK_base_combo_groups_12')
    ALTER TABLE dbo.combo_groups WITH CHECK ADD CONSTRAINT FK_base_combo_groups_12 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.designs') AND name=N'FK_base_designs_13')
    ALTER TABLE dbo.designs WITH CHECK ADD CONSTRAINT FK_base_designs_13 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.designs') AND name=N'FK_base_designs_14')
    ALTER TABLE dbo.designs WITH CHECK ADD CONSTRAINT FK_base_designs_14 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.designs') AND name=N'FK_base_designs_15')
    ALTER TABLE dbo.designs WITH CHECK ADD CONSTRAINT FK_base_designs_15 FOREIGN KEY (combo_group_id) REFERENCES dbo.combo_groups (combo_group_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_base_design_versions_16')
    ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_base_design_versions_16 FOREIGN KEY (design_id) REFERENCES dbo.designs (design_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_base_design_versions_17')
    ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_base_design_versions_17 FOREIGN KEY (template_id) REFERENCES dbo.templates (template_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_base_design_versions_18')
    ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_base_design_versions_18 FOREIGN KEY (preview_file_id) REFERENCES dbo.files (file_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_versions') AND name=N'FK_base_design_versions_19')
    ALTER TABLE dbo.design_versions WITH CHECK ADD CONSTRAINT FK_base_design_versions_19 FOREIGN KEY (print_file_id) REFERENCES dbo.files (file_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_version_assets') AND name=N'FK_base_design_version_assets_20')
    ALTER TABLE dbo.design_version_assets WITH CHECK ADD CONSTRAINT FK_base_design_version_assets_20 FOREIGN KEY (version_id) REFERENCES dbo.design_versions (version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.design_version_assets') AND name=N'FK_base_design_version_assets_21')
    ALTER TABLE dbo.design_version_assets WITH CHECK ADD CONSTRAINT FK_base_design_version_assets_21 FOREIGN KEY (asset_id) REFERENCES dbo.assets (asset_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.memories') AND name=N'FK_base_memories_22')
    ALTER TABLE dbo.memories WITH CHECK ADD CONSTRAINT FK_base_memories_22 FOREIGN KEY (owner_user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.memories') AND name=N'FK_base_memories_23')
    ALTER TABLE dbo.memories WITH CHECK ADD CONSTRAINT FK_base_memories_23 FOREIGN KEY (design_id) REFERENCES dbo.designs (design_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.memory_photos') AND name=N'FK_base_memory_photos_24')
    ALTER TABLE dbo.memory_photos WITH CHECK ADD CONSTRAINT FK_base_memory_photos_24 FOREIGN KEY (memory_id) REFERENCES dbo.memories (memory_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.memory_photos') AND name=N'FK_base_memory_photos_25')
    ALTER TABLE dbo.memory_photos WITH CHECK ADD CONSTRAINT FK_base_memory_photos_25 FOREIGN KEY (file_id) REFERENCES dbo.files (file_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'FK_base_cart_items_26')
    ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT FK_base_cart_items_26 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'FK_base_cart_items_27')
    ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT FK_base_cart_items_27 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'FK_base_cart_items_28')
    ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT FK_base_cart_items_28 FOREIGN KEY (combo_group_id) REFERENCES dbo.combo_groups (combo_group_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'FK_base_cart_items_29')
    ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT FK_base_cart_items_29 FOREIGN KEY (memory_id) REFERENCES dbo.memories (memory_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'FK_base_cart_items_30')
    ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT FK_base_cart_items_30 FOREIGN KEY (design_id,version_id) REFERENCES dbo.design_versions (design_id,version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'FK_base_cart_items_31')
    ALTER TABLE dbo.cart_items WITH CHECK ADD CONSTRAINT FK_base_cart_items_31 FOREIGN KEY (preview_file_id) REFERENCES dbo.files (file_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_item_components') AND name=N'FK_base_cart_item_components_32')
    ALTER TABLE dbo.cart_item_components WITH CHECK ADD CONSTRAINT FK_base_cart_item_components_32 FOREIGN KEY (cart_item_id) REFERENCES dbo.cart_items (cart_item_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.cart_item_components') AND name=N'FK_base_cart_item_components_33')
    ALTER TABLE dbo.cart_item_components WITH CHECK ADD CONSTRAINT FK_base_cart_item_components_33 FOREIGN KEY (design_id,version_id) REFERENCES dbo.design_versions (design_id,version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.voucher_products') AND name=N'FK_base_voucher_products_34')
    ALTER TABLE dbo.voucher_products WITH CHECK ADD CONSTRAINT FK_base_voucher_products_34 FOREIGN KEY (voucher_id) REFERENCES dbo.vouchers (voucher_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.voucher_products') AND name=N'FK_base_voucher_products_35')
    ALTER TABLE dbo.voucher_products WITH CHECK ADD CONSTRAINT FK_base_voucher_products_35 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.orders') AND name=N'FK_base_orders_36')
    ALTER TABLE dbo.orders WITH CHECK ADD CONSTRAINT FK_base_orders_36 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.orders') AND name=N'FK_base_orders_37')
    ALTER TABLE dbo.orders WITH CHECK ADD CONSTRAINT FK_base_orders_37 FOREIGN KEY (voucher_id) REFERENCES dbo.vouchers (voucher_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_base_order_items_38')
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_base_order_items_38 FOREIGN KEY (order_id) REFERENCES dbo.orders (order_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_base_order_items_39')
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_base_order_items_39 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_base_order_items_40')
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_base_order_items_40 FOREIGN KEY (combo_group_id) REFERENCES dbo.combo_groups (combo_group_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_base_order_items_41')
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_base_order_items_41 FOREIGN KEY (memory_id) REFERENCES dbo.memories (memory_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_base_order_items_42')
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_base_order_items_42 FOREIGN KEY (design_id,version_id) REFERENCES dbo.design_versions (design_id,version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_items') AND name=N'FK_base_order_items_43')
    ALTER TABLE dbo.order_items WITH CHECK ADD CONSTRAINT FK_base_order_items_43 FOREIGN KEY (reviewed_by) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_components') AND name=N'FK_base_order_item_components_44')
    ALTER TABLE dbo.order_item_components WITH CHECK ADD CONSTRAINT FK_base_order_item_components_44 FOREIGN KEY (order_item_id) REFERENCES dbo.order_items (order_item_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_components') AND name=N'FK_base_order_item_components_45')
    ALTER TABLE dbo.order_item_components WITH CHECK ADD CONSTRAINT FK_base_order_item_components_45 FOREIGN KEY (design_id,version_id) REFERENCES dbo.design_versions (design_id,version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_components') AND name=N'FK_base_order_item_components_46')
    ALTER TABLE dbo.order_item_components WITH CHECK ADD CONSTRAINT FK_base_order_item_components_46 FOREIGN KEY (reviewed_by) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.voucher_redemptions') AND name=N'FK_base_voucher_redemptions_47')
    ALTER TABLE dbo.voucher_redemptions WITH CHECK ADD CONSTRAINT FK_base_voucher_redemptions_47 FOREIGN KEY (voucher_id) REFERENCES dbo.vouchers (voucher_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.voucher_redemptions') AND name=N'FK_base_voucher_redemptions_48')
    ALTER TABLE dbo.voucher_redemptions WITH CHECK ADD CONSTRAINT FK_base_voucher_redemptions_48 FOREIGN KEY (order_id) REFERENCES dbo.orders (order_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.voucher_redemptions') AND name=N'FK_base_voucher_redemptions_49')
    ALTER TABLE dbo.voucher_redemptions WITH CHECK ADD CONSTRAINT FK_base_voucher_redemptions_49 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_status_history') AND name=N'FK_base_order_status_history_50')
    ALTER TABLE dbo.order_status_history WITH CHECK ADD CONSTRAINT FK_base_order_status_history_50 FOREIGN KEY (order_id) REFERENCES dbo.orders (order_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_status_history') AND name=N'FK_base_order_status_history_51')
    ALTER TABLE dbo.order_status_history WITH CHECK ADD CONSTRAINT FK_base_order_status_history_51 FOREIGN KEY (order_item_id) REFERENCES dbo.order_items (order_item_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_status_history') AND name=N'FK_base_order_status_history_52')
    ALTER TABLE dbo.order_status_history WITH CHECK ADD CONSTRAINT FK_base_order_status_history_52 FOREIGN KEY (actor_user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_version_history') AND name=N'FK_base_order_item_version_history_53')
    ALTER TABLE dbo.order_item_version_history WITH CHECK ADD CONSTRAINT FK_base_order_item_version_history_53 FOREIGN KEY (order_item_id) REFERENCES dbo.order_items (order_item_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_version_history') AND name=N'FK_base_order_item_version_history_54')
    ALTER TABLE dbo.order_item_version_history WITH CHECK ADD CONSTRAINT FK_base_order_item_version_history_54 FOREIGN KEY (old_version_id) REFERENCES dbo.design_versions (version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_version_history') AND name=N'FK_base_order_item_version_history_55')
    ALTER TABLE dbo.order_item_version_history WITH CHECK ADD CONSTRAINT FK_base_order_item_version_history_55 FOREIGN KEY (new_version_id) REFERENCES dbo.design_versions (version_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.order_item_version_history') AND name=N'FK_base_order_item_version_history_56')
    ALTER TABLE dbo.order_item_version_history WITH CHECK ADD CONSTRAINT FK_base_order_item_version_history_56 FOREIGN KEY (actor_user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.refunds') AND name=N'FK_base_refunds_57')
    ALTER TABLE dbo.refunds WITH CHECK ADD CONSTRAINT FK_base_refunds_57 FOREIGN KEY (order_id) REFERENCES dbo.orders (order_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.refunds') AND name=N'FK_base_refunds_58')
    ALTER TABLE dbo.refunds WITH CHECK ADD CONSTRAINT FK_base_refunds_58 FOREIGN KEY (attempt_id) REFERENCES dbo.payment_attempts (attempt_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.refunds') AND name=N'FK_base_refunds_59')
    ALTER TABLE dbo.refunds WITH CHECK ADD CONSTRAINT FK_base_refunds_59 FOREIGN KEY (requested_by) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.refunds') AND name=N'FK_base_refunds_60')
    ALTER TABLE dbo.refunds WITH CHECK ADD CONSTRAINT FK_base_refunds_60 FOREIGN KEY (confirmed_by) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.reviews') AND name=N'FK_base_reviews_61')
    ALTER TABLE dbo.reviews WITH CHECK ADD CONSTRAINT FK_base_reviews_61 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.reviews') AND name=N'FK_base_reviews_62')
    ALTER TABLE dbo.reviews WITH CHECK ADD CONSTRAINT FK_base_reviews_62 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.reviews') AND name=N'FK_base_reviews_63')
    ALTER TABLE dbo.reviews WITH CHECK ADD CONSTRAINT FK_base_reviews_63 FOREIGN KEY (order_item_id) REFERENCES dbo.order_items (order_item_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.email_outbox') AND name=N'FK_base_email_outbox_64')
    ALTER TABLE dbo.email_outbox WITH CHECK ADD CONSTRAINT FK_base_email_outbox_64 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.email_outbox') AND name=N'FK_base_email_outbox_65')
    ALTER TABLE dbo.email_outbox WITH CHECK ADD CONSTRAINT FK_base_email_outbox_65 FOREIGN KEY (order_id) REFERENCES dbo.orders (order_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_views') AND name=N'FK_base_product_views_66')
    ALTER TABLE dbo.product_views WITH CHECK ADD CONSTRAINT FK_base_product_views_66 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_views') AND name=N'FK_base_product_views_67')
    ALTER TABLE dbo.product_views WITH CHECK ADD CONSTRAINT FK_base_product_views_67 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_relations') AND name=N'FK_base_product_relations_68')
    ALTER TABLE dbo.product_relations WITH CHECK ADD CONSTRAINT FK_base_product_relations_68 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_relations') AND name=N'FK_base_product_relations_69')
    ALTER TABLE dbo.product_relations WITH CHECK ADD CONSTRAINT FK_base_product_relations_69 FOREIGN KEY (related_product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.product_promotions') AND name=N'FK_base_product_promotions_70')
    ALTER TABLE dbo.product_promotions WITH CHECK ADD CONSTRAINT FK_base_product_promotions_70 FOREIGN KEY (product_id) REFERENCES dbo.products (product_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.addresses') AND name=N'FK_base_addresses_71')
    ALTER TABLE dbo.addresses WITH CHECK ADD CONSTRAINT FK_base_addresses_71 FOREIGN KEY (user_id) REFERENCES dbo.users (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.addresses') AND name=N'FK_base_addresses_72')
    ALTER TABLE dbo.addresses WITH CHECK ADD CONSTRAINT FK_base_addresses_72 FOREIGN KEY (province_code) REFERENCES dbo.provinces (province_code);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.orders') AND name=N'FK_base_orders_73')
    ALTER TABLE dbo.orders WITH CHECK ADD CONSTRAINT FK_base_orders_73 FOREIGN KEY (province_code) REFERENCES dbo.provinces (province_code);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'dbo.orders') AND name=N'FK_base_orders_74')
    ALTER TABLE dbo.orders WITH CHECK ADD CONSTRAINT FK_base_orders_74 FOREIGN KEY (shipping_zone) REFERENCES dbo.shipping_zones (zone_code);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.auth_sessions') AND name=N'IX_auth_sessions_user_id')
    CREATE INDEX IX_auth_sessions_user_id ON dbo.auth_sessions (user_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.password_reset_requests') AND name=N'IX_password_reset_requests_user')
    CREATE INDEX IX_password_reset_requests_user ON dbo.password_reset_requests (user_id,expires_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'UX_cart_single_identity')
    CREATE UNIQUE INDEX UX_cart_single_identity ON dbo.cart_items (user_id,product_id,design_id,version_id,customization_hash) WHERE combo_group_id IS NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.cart_items') AND name=N'UX_cart_combo_identity')
    CREATE UNIQUE INDEX UX_cart_combo_identity ON dbo.cart_items (user_id,product_id,combo_group_id,customization_hash) WHERE combo_group_id IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.voucher_redemptions') AND name=N'IX_voucher_redemptions_usage')
    CREATE INDEX IX_voucher_redemptions_usage ON dbo.voucher_redemptions (voucher_id,user_id,state);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.email_outbox') AND name=N'IX_email_outbox_dispatch')
    CREATE INDEX IX_email_outbox_dispatch ON dbo.email_outbox (kind,status,created_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.addresses') AND name=N'UX_addresses_one_default')
    CREATE UNIQUE INDEX UX_addresses_one_default ON dbo.addresses (user_id) WHERE is_default=1;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.addresses') AND name=N'IX_addresses_user_id')
    CREATE INDEX IX_addresses_user_id ON dbo.addresses (user_id);

-- Kiểm tra metadata trước COMMIT; sai ở bất kỳ phần nào thì rollback toàn lượt.
EXEC sys.sp_executesql N'SET NOCOUNT ON;
DECLARE @expected_columns TABLE (table_name SYSNAME, column_name SYSNAME, type_name SYSNAME,
 max_length INT, precision_value INT, scale_value INT, nullable BIT, identity_value BIT);
INSERT INTO @expected_columns VALUES
(N''users'',N''user_id'',N''int'',-2,-2,-2,0,1),
(N''users'',N''email'',N''varchar'',254,-2,-2,0,0),
(N''users'',N''password_hash'',N''varchar'',255,-2,-2,0,0),
(N''users'',N''role'',N''varchar'',16,-2,-2,0,0),
(N''users'',N''display_name'',N''nvarchar'',400,-2,-2,0,0),
(N''users'',N''phone'',N''varchar'',10,-2,-2,1,0),
(N''users'',N''status'',N''varchar'',16,-2,-2,0,0),
(N''users'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''users'',N''updated_at'',N''datetime2'',-2,-2,7,0,0),
(N''login_attempts'',N''attempt_key'',N''char'',64,-2,-2,0,0),
(N''login_attempts'',N''failure_count'',N''int'',-2,-2,-2,0,0),
(N''login_attempts'',N''window_started_at'',N''datetime2'',-2,-2,7,0,0),
(N''login_attempts'',N''blocked_until'',N''datetime2'',-2,-2,7,1,0),
(N''auth_sessions'',N''session_token_hash'',N''binary'',32,-2,-2,0,0),
(N''auth_sessions'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''auth_sessions'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''auth_sessions'',N''expires_at'',N''datetime2'',-2,-2,7,0,0),
(N''auth_sessions'',N''absolute_expires_at'',N''datetime2'',-2,-2,7,0,0),
(N''auth_sessions'',N''revoked_at'',N''datetime2'',-2,-2,7,1,0),
(N''password_reset_requests'',N''token_hash'',N''binary'',32,-2,-2,0,0),
(N''password_reset_requests'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''password_reset_requests'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''password_reset_requests'',N''expires_at'',N''datetime2'',-2,-2,7,0,0),
(N''password_reset_requests'',N''used_at'',N''datetime2'',-2,-2,7,1,0),
(N''products'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''products'',N''category_code'',N''varchar'',32,-2,-2,0,0),
(N''products'',N''name'',N''nvarchar'',400,-2,-2,0,0),
(N''products'',N''base_price'',N''decimal'',-2,19,0,0,0),
(N''products'',N''description'',N''nvarchar'',-1,-2,-2,0,0),
(N''products'',N''specs_json'',N''nvarchar'',-1,-2,-2,0,0),
(N''products'',N''detail_description_json'',N''nvarchar'',-1,-2,-2,0,0),
(N''products'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''product_components'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_components'',N''component_no'',N''tinyint'',-2,-2,-2,0,0),
(N''product_components'',N''name'',N''nvarchar'',400,-2,-2,0,0),
(N''product_components'',N''physical_size'',N''varchar'',20,-2,-2,0,0),
(N''product_components'',N''layout'',N''varchar'',32,-2,-2,0,0),
(N''product_components'',N''min_photos'',N''int'',-2,-2,-2,0,0),
(N''product_components'',N''max_photos'',N''int'',-2,-2,-2,0,0),
(N''product_components'',N''has_qr'',N''bit'',-2,-2,-2,0,0),
(N''product_images'',N''image_id'',N''int'',-2,-2,-2,0,1),
(N''product_images'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_images'',N''image_path'',N''nvarchar'',1024,-2,-2,0,0),
(N''product_images'',N''role'',N''varchar'',16,-2,-2,0,0),
(N''product_images'',N''sort_no'',N''int'',-2,-2,-2,0,0),
(N''product_options'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_options'',N''option_code'',N''varchar'',64,-2,-2,0,0),
(N''product_options'',N''label'',N''nvarchar'',400,-2,-2,0,0),
(N''product_options'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''product_option_values'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_option_values'',N''option_code'',N''varchar'',64,-2,-2,0,0),
(N''product_option_values'',N''value_code'',N''varchar'',64,-2,-2,0,0),
(N''product_option_values'',N''label'',N''nvarchar'',400,-2,-2,0,0),
(N''product_option_values'',N''surcharge'',N''decimal'',-2,19,0,0,0),
(N''product_option_values'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''files'',N''file_id'',N''int'',-2,-2,-2,0,1),
(N''files'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''files'',N''purpose'',N''varchar'',16,-2,-2,0,0),
(N''files'',N''storage_key'',N''nvarchar'',1024,-2,-2,0,0),
(N''files'',N''mime_type'',N''varchar'',100,-2,-2,0,0),
(N''files'',N''size_bytes'',N''bigint'',-2,-2,-2,0,0),
(N''files'',N''width'',N''int'',-2,-2,-2,1,0),
(N''files'',N''height'',N''int'',-2,-2,-2,1,0),
(N''files'',N''status'',N''varchar'',20,-2,-2,0,0),
(N''files'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''files'',N''deleted_at'',N''datetime2'',-2,-2,7,1,0),
(N''templates'',N''template_id'',N''int'',-2,-2,-2,0,1),
(N''templates'',N''template_code'',N''varchar'',64,-2,-2,0,0),
(N''templates'',N''template_version'',N''int'',-2,-2,-2,0,0),
(N''templates'',N''name'',N''nvarchar'',400,-2,-2,0,0),
(N''templates'',N''physical_size'',N''varchar'',20,-2,-2,0,0),
(N''templates'',N''config_json'',N''nvarchar'',-1,-2,-2,0,0),
(N''templates'',N''preview_file_id'',N''int'',-2,-2,-2,1,0),
(N''templates'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''template_products'',N''template_id'',N''int'',-2,-2,-2,0,0),
(N''template_products'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''template_products'',N''component_no'',N''tinyint'',-2,-2,-2,0,0),
(N''assets'',N''asset_id'',N''int'',-2,-2,-2,0,1),
(N''assets'',N''code'',N''varchar'',64,-2,-2,0,0),
(N''assets'',N''type'',N''varchar'',20,-2,-2,0,0),
(N''assets'',N''name'',N''nvarchar'',400,-2,-2,0,0),
(N''assets'',N''file_id'',N''int'',-2,-2,-2,0,0),
(N''assets'',N''license_source'',N''nvarchar'',2000,-2,-2,0,0),
(N''assets'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''combo_groups'',N''combo_group_id'',N''int'',-2,-2,-2,0,1),
(N''combo_groups'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''combo_groups'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''designs'',N''design_id'',N''int'',-2,-2,-2,0,1),
(N''designs'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''designs'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''designs'',N''combo_group_id'',N''int'',-2,-2,-2,1,0),
(N''designs'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''design_versions'',N''version_id'',N''int'',-2,-2,-2,0,1),
(N''design_versions'',N''design_id'',N''int'',-2,-2,-2,0,0),
(N''design_versions'',N''version_no'',N''int'',-2,-2,-2,0,0),
(N''design_versions'',N''template_id'',N''int'',-2,-2,-2,0,0),
(N''design_versions'',N''physical_size'',N''varchar'',20,-2,-2,0,0),
(N''design_versions'',N''canvas_config_json'',N''nvarchar'',-1,-2,-2,0,0),
(N''design_versions'',N''preview_file_id'',N''int'',-2,-2,-2,1,0),
(N''design_versions'',N''print_file_id'',N''int'',-2,-2,-2,1,0),
(N''design_versions'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''design_version_assets'',N''version_id'',N''int'',-2,-2,-2,0,0),
(N''design_version_assets'',N''asset_id'',N''int'',-2,-2,-2,0,0),
(N''memories'',N''memory_id'',N''int'',-2,-2,-2,0,1),
(N''memories'',N''owner_user_id'',N''int'',-2,-2,-2,0,0),
(N''memories'',N''design_id'',N''int'',-2,-2,-2,0,0),
(N''memories'',N''public_code'',N''varchar'',128,-2,-2,0,0),
(N''memories'',N''message'',N''nvarchar'',1000,-2,-2,0,0),
(N''memories'',N''share_status'',N''varchar'',16,-2,-2,0,0),
(N''memories'',N''locked_reason'',N''varchar'',32,-2,-2,1,0),
(N''memories'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''memories'',N''updated_at'',N''datetime2'',-2,-2,7,0,0),
(N''memories'',N''first_activated_at'',N''datetime2'',-2,-2,7,1,0),
(N''memories'',N''expires_at'',N''datetime2'',-2,-2,7,1,0),
(N''memory_photos'',N''memory_id'',N''int'',-2,-2,-2,0,0),
(N''memory_photos'',N''file_id'',N''int'',-2,-2,-2,0,0),
(N''memory_photos'',N''sort_no'',N''tinyint'',-2,-2,-2,0,0),
(N''cart_items'',N''cart_item_id'',N''int'',-2,-2,-2,0,1),
(N''cart_items'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''cart_items'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''cart_items'',N''options_json'',N''nvarchar'',-1,-2,-2,0,0),
(N''cart_items'',N''customization_hash'',N''binary'',32,-2,-2,0,0),
(N''cart_items'',N''quantity'',N''int'',-2,-2,-2,0,0),
(N''cart_items'',N''design_id'',N''int'',-2,-2,-2,1,0),
(N''cart_items'',N''version_id'',N''int'',-2,-2,-2,1,0),
(N''cart_items'',N''combo_group_id'',N''int'',-2,-2,-2,1,0),
(N''cart_items'',N''preview_file_id'',N''int'',-2,-2,-2,1,0),
(N''cart_items'',N''memory_id'',N''int'',-2,-2,-2,1,0),
(N''cart_items'',N''personal_note'',N''nvarchar'',2000,-2,-2,0,0),
(N''cart_items'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''cart_items'',N''updated_at'',N''datetime2'',-2,-2,7,0,0),
(N''cart_item_components'',N''cart_item_id'',N''int'',-2,-2,-2,0,0),
(N''cart_item_components'',N''component_no'',N''tinyint'',-2,-2,-2,0,0),
(N''cart_item_components'',N''design_id'',N''int'',-2,-2,-2,0,0),
(N''cart_item_components'',N''version_id'',N''int'',-2,-2,-2,0,0),
(N''vouchers'',N''voucher_id'',N''int'',-2,-2,-2,0,1),
(N''vouchers'',N''code'',N''varchar'',64,-2,-2,0,0),
(N''vouchers'',N''type'',N''varchar'',16,-2,-2,0,0),
(N''vouchers'',N''value'',N''decimal'',-2,19,2,0,0),
(N''vouchers'',N''min_order'',N''decimal'',-2,19,0,0,0),
(N''vouchers'',N''max_discount'',N''decimal'',-2,19,0,1,0),
(N''vouchers'',N''start_at'',N''datetime2'',-2,-2,7,0,0),
(N''vouchers'',N''end_at'',N''datetime2'',-2,-2,7,0,0),
(N''vouchers'',N''scope'',N''varchar'',16,-2,-2,0,0),
(N''vouchers'',N''usage_limit'',N''int'',-2,-2,-2,1,0),
(N''vouchers'',N''per_user_limit'',N''int'',-2,-2,-2,1,0),
(N''vouchers'',N''status'',N''varchar'',16,-2,-2,0,0),
(N''voucher_products'',N''voucher_id'',N''int'',-2,-2,-2,0,0),
(N''voucher_products'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''orders'',N''order_id'',N''int'',-2,-2,-2,0,1),
(N''orders'',N''order_code'',N''varchar'',64,-2,-2,0,0),
(N''orders'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''orders'',N''order_status'',N''varchar'',32,-2,-2,0,0),
(N''orders'',N''payment_method'',N''varchar'',10,-2,-2,0,0),
(N''orders'',N''payment_status'',N''varchar'',24,-2,-2,0,0),
(N''orders'',N''payment_status_updated_at'',N''datetime2'',-2,-2,7,1,0),
(N''orders'',N''payment_due_at'',N''datetime2'',-2,-2,7,1,0),
(N''orders'',N''recipient_name'',N''nvarchar'',400,-2,-2,0,0),
(N''orders'',N''recipient_phone'',N''varchar'',10,-2,-2,0,0),
(N''orders'',N''province_code'',N''varchar'',10,-2,-2,0,0),
(N''orders'',N''province'',N''nvarchar'',400,-2,-2,0,0),
(N''orders'',N''district'',N''nvarchar'',400,-2,-2,1,0),
(N''orders'',N''ward'',N''nvarchar'',400,-2,-2,0,0),
(N''orders'',N''address_detail'',N''nvarchar'',1020,-2,-2,0,0),
(N''orders'',N''delivery_note'',N''nvarchar'',510,-2,-2,1,0),
(N''orders'',N''customer_note'',N''nvarchar'',1000,-2,-2,1,0),
(N''orders'',N''subtotal'',N''decimal'',-2,19,0,0,0),
(N''orders'',N''voucher_id'',N''int'',-2,-2,-2,1,0),
(N''orders'',N''voucher_code'',N''varchar'',64,-2,-2,1,0),
(N''orders'',N''voucher_type_snapshot'',N''varchar'',16,-2,-2,1,0),
(N''orders'',N''voucher_value_snapshot'',N''decimal'',-2,19,2,1,0),
(N''orders'',N''discount_total'',N''decimal'',-2,19,0,0,0),
(N''orders'',N''shipping_zone'',N''varchar'',10,-2,-2,0,0),
(N''orders'',N''rate_version'',N''varchar'',20,-2,-2,0,0),
(N''orders'',N''shipping_fee'',N''decimal'',-2,19,0,0,0),
(N''orders'',N''grand_total'',N''decimal'',-2,19,0,0,0),
(N''orders'',N''cancel_reason'',N''nvarchar'',2000,-2,-2,1,0),
(N''orders'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''orders'',N''updated_at'',N''datetime2'',-2,-2,7,0,0),
(N''order_items'',N''order_item_id'',N''int'',-2,-2,-2,0,1),
(N''order_items'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''order_items'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''order_items'',N''product_name_snapshot'',N''nvarchar'',400,-2,-2,0,0),
(N''order_items'',N''spec_snapshot'',N''nvarchar'',-1,-2,-2,0,0),
(N''order_items'',N''options_snapshot'',N''nvarchar'',-1,-2,-2,0,0),
(N''order_items'',N''unit_price'',N''decimal'',-2,19,0,0,0),
(N''order_items'',N''surcharge_per_unit'',N''decimal'',-2,19,0,0,0),
(N''order_items'',N''quantity'',N''int'',-2,-2,-2,0,0),
(N''order_items'',N''line_total'',N''decimal'',-2,19,0,0,0),
(N''order_items'',N''design_id'',N''int'',-2,-2,-2,1,0),
(N''order_items'',N''version_id'',N''int'',-2,-2,-2,1,0),
(N''order_items'',N''combo_group_id'',N''int'',-2,-2,-2,1,0),
(N''order_items'',N''memory_id'',N''int'',-2,-2,-2,1,0),
(N''order_items'',N''personal_note'',N''nvarchar'',2000,-2,-2,0,0),
(N''order_items'',N''design_status'',N''varchar'',24,-2,-2,1,0),
(N''order_items'',N''admin_feedback'',N''nvarchar'',2000,-2,-2,1,0),
(N''order_items'',N''reviewed_by'',N''int'',-2,-2,-2,1,0),
(N''order_items'',N''reviewed_at'',N''datetime2'',-2,-2,7,1,0),
(N''order_item_components'',N''order_item_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_components'',N''component_no'',N''tinyint'',-2,-2,-2,0,0),
(N''order_item_components'',N''design_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_components'',N''version_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_components'',N''design_status'',N''varchar'',24,-2,-2,1,0),
(N''order_item_components'',N''admin_feedback'',N''nvarchar'',2000,-2,-2,1,0),
(N''order_item_components'',N''reviewed_by'',N''int'',-2,-2,-2,1,0),
(N''order_item_components'',N''reviewed_at'',N''datetime2'',-2,-2,7,1,0),
(N''voucher_redemptions'',N''voucher_id'',N''int'',-2,-2,-2,0,0),
(N''voucher_redemptions'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''voucher_redemptions'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''voucher_redemptions'',N''state'',N''varchar'',16,-2,-2,0,0),
(N''voucher_redemptions'',N''reserved_at'',N''datetime2'',-2,-2,7,0,0),
(N''voucher_redemptions'',N''consumed_at'',N''datetime2'',-2,-2,7,1,0),
(N''voucher_redemptions'',N''released_at'',N''datetime2'',-2,-2,7,1,0),
(N''order_status_history'',N''history_id'',N''int'',-2,-2,-2,0,1),
(N''order_status_history'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''order_status_history'',N''order_item_id'',N''int'',-2,-2,-2,1,0),
(N''order_status_history'',N''from_status'',N''varchar'',32,-2,-2,1,0),
(N''order_status_history'',N''to_status'',N''varchar'',32,-2,-2,0,0),
(N''order_status_history'',N''actor_type'',N''varchar'',16,-2,-2,0,0),
(N''order_status_history'',N''actor_user_id'',N''int'',-2,-2,-2,1,0),
(N''order_status_history'',N''reason'',N''nvarchar'',2000,-2,-2,1,0),
(N''order_status_history'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''order_item_version_history'',N''history_id'',N''int'',-2,-2,-2,0,1),
(N''order_item_version_history'',N''order_item_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_version_history'',N''component_no'',N''tinyint'',-2,-2,-2,1,0),
(N''order_item_version_history'',N''old_version_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_version_history'',N''new_version_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_version_history'',N''actor_user_id'',N''int'',-2,-2,-2,0,0),
(N''order_item_version_history'',N''reason'',N''nvarchar'',2000,-2,-2,0,0),
(N''order_item_version_history'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''refunds'',N''refund_id'',N''int'',-2,-2,-2,0,1),
(N''refunds'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''refunds'',N''attempt_id'',N''int'',-2,-2,-2,1,0),
(N''refunds'',N''amount'',N''decimal'',-2,19,0,0,0),
(N''refunds'',N''status'',N''varchar'',24,-2,-2,0,0),
(N''refunds'',N''reason'',N''nvarchar'',2000,-2,-2,0,0),
(N''refunds'',N''requested_by'',N''int'',-2,-2,-2,0,0),
(N''refunds'',N''requested_at'',N''datetime2'',-2,-2,7,0,0),
(N''refunds'',N''confirmed_by'',N''int'',-2,-2,-2,1,0),
(N''refunds'',N''confirmed_at'',N''datetime2'',-2,-2,7,1,0),
(N''refunds'',N''evidence_ref'',N''nvarchar'',1024,-2,-2,1,0),
(N''reviews'',N''review_id'',N''int'',-2,-2,-2,0,1),
(N''reviews'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''reviews'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''reviews'',N''order_item_id'',N''int'',-2,-2,-2,0,0),
(N''reviews'',N''rating'',N''tinyint'',-2,-2,-2,0,0),
(N''reviews'',N''comment'',N''nvarchar'',-1,-2,-2,0,0),
(N''reviews'',N''status'',N''varchar'',20,-2,-2,0,0),
(N''reviews'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''reviews'',N''updated_at'',N''datetime2'',-2,-2,7,0,0),
(N''email_outbox'',N''email_id'',N''int'',-2,-2,-2,0,1),
(N''email_outbox'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''email_outbox'',N''order_id'',N''int'',-2,-2,-2,1,0),
(N''email_outbox'',N''event_key'',N''varchar'',128,-2,-2,0,0),
(N''email_outbox'',N''kind'',N''varchar'',32,-2,-2,0,0),
(N''email_outbox'',N''status'',N''varchar'',16,-2,-2,0,0),
(N''email_outbox'',N''attempts'',N''int'',-2,-2,-2,0,0),
(N''email_outbox'',N''last_error'',N''nvarchar'',1024,-2,-2,1,0),
(N''email_outbox'',N''created_at'',N''datetime2'',-2,-2,7,0,0),
(N''email_outbox'',N''sent_at'',N''datetime2'',-2,-2,7,1,0),
(N''product_views'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''product_views'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_views'',N''last_viewed_at'',N''datetime2'',-2,-2,7,0,0),
(N''product_views'',N''view_count'',N''int'',-2,-2,-2,0,0),
(N''product_relations'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_relations'',N''related_product_id'',N''int'',-2,-2,-2,0,0),
(N''product_relations'',N''relation_type'',N''varchar'',32,-2,-2,0,0),
(N''product_relations'',N''sort_no'',N''int'',-2,-2,-2,0,0),
(N''product_promotions'',N''promotion_id'',N''int'',-2,-2,-2,0,1),
(N''product_promotions'',N''product_id'',N''int'',-2,-2,-2,0,0),
(N''product_promotions'',N''sale_price'',N''decimal'',-2,19,0,0,0),
(N''product_promotions'',N''start_at'',N''datetime2'',-2,-2,7,0,0),
(N''product_promotions'',N''end_at'',N''datetime2'',-2,-2,7,0,0),
(N''product_promotions'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''banners'',N''banner_id'',N''int'',-2,-2,-2,0,1),
(N''banners'',N''title'',N''nvarchar'',400,-2,-2,0,0),
(N''banners'',N''image_path'',N''nvarchar'',1024,-2,-2,0,0),
(N''banners'',N''target_url'',N''nvarchar'',2000,-2,-2,1,0),
(N''banners'',N''sort_no'',N''int'',-2,-2,-2,0,0),
(N''banners'',N''start_at'',N''datetime2'',-2,-2,7,1,0),
(N''banners'',N''end_at'',N''datetime2'',-2,-2,7,1,0),
(N''banners'',N''is_active'',N''bit'',-2,-2,-2,0,0),
(N''addresses'',N''address_id'',N''int'',-2,-2,-2,0,1),
(N''addresses'',N''user_id'',N''int'',-2,-2,-2,0,0),
(N''addresses'',N''recipient_name'',N''nvarchar'',400,-2,-2,0,0),
(N''addresses'',N''phone'',N''varchar'',10,-2,-2,0,0),
(N''addresses'',N''province_code'',N''varchar'',10,-2,-2,0,0),
(N''addresses'',N''district'',N''nvarchar'',400,-2,-2,1,0),
(N''addresses'',N''ward'',N''nvarchar'',400,-2,-2,0,0),
(N''addresses'',N''detail'',N''nvarchar'',1020,-2,-2,0,0),
(N''addresses'',N''is_default'',N''bit'',-2,-2,-2,0,0),
(N''shipping_zones'',N''zone_code'',N''varchar'',10,-2,-2,0,0),
(N''shipping_zones'',N''zone_name'',N''nvarchar'',200,-2,-2,0,0),
(N''shipping_zones'',N''description'',N''nvarchar'',510,-2,-2,1,0),
(N''shipping_zones'',N''created_at'',N''datetime2'',-2,-2,3,0,0),
(N''provinces'',N''province_code'',N''varchar'',10,-2,-2,0,0),
(N''provinces'',N''name'',N''nvarchar'',200,-2,-2,0,0),
(N''provinces'',N''zone_code'',N''varchar'',10,-2,-2,0,0),
(N''shipping_rates'',N''rate_id'',N''int'',-2,-2,-2,0,1),
(N''shipping_rates'',N''zone_code'',N''varchar'',10,-2,-2,0,0),
(N''shipping_rates'',N''rate_version'',N''varchar'',20,-2,-2,0,0),
(N''shipping_rates'',N''fee'',N''decimal'',-2,19,0,0,0),
(N''shipping_rates'',N''surcharge'',N''decimal'',-2,19,0,1,0),
(N''shipping_rates'',N''free_threshold'',N''decimal'',-2,19,0,1,0),
(N''shipping_rates'',N''approval_status'',N''varchar'',20,-2,-2,0,0),
(N''shipping_rates'',N''effective_from'',N''datetime2'',-2,-2,3,0,0),
(N''shipping_rates'',N''effective_to'',N''datetime2'',-2,-2,3,1,0),
(N''shipping_rates'',N''approved_by'',N''int'',-2,-2,-2,1,0),
(N''shipping_rates'',N''approved_at'',N''datetime2'',-2,-2,3,1,0),
(N''shipping_rates'',N''updated_by'',N''int'',-2,-2,-2,1,0),
(N''shipping_rates'',N''updated_at'',N''datetime2'',-2,-2,3,0,0),
(N''cod_collections'',N''cod_id'',N''int'',-2,-2,-2,0,1),
(N''cod_collections'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''cod_collections'',N''collection_status'',N''varchar'',20,-2,-2,0,0),
(N''cod_collections'',N''collected_amount'',N''decimal'',-2,19,0,1,0),
(N''cod_collections'',N''collected_at'',N''datetime2'',-2,-2,3,1,0),
(N''cod_collections'',N''confirmed_by'',N''int'',-2,-2,-2,1,0),
(N''cod_collections'',N''confirmed_at'',N''datetime2'',-2,-2,3,1,0),
(N''cod_collections'',N''evidence_ref'',N''nvarchar'',510,-2,-2,1,0),
(N''cod_collections'',N''note'',N''nvarchar'',1000,-2,-2,1,0),
(N''cod_collections'',N''created_at'',N''datetime2'',-2,-2,3,0,0),
(N''payment_attempts'',N''attempt_id'',N''int'',-2,-2,-2,0,1),
(N''payment_attempts'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''payment_attempts'',N''attempt_no'',N''int'',-2,-2,-2,0,0),
(N''payment_attempts'',N''provider'',N''varchar'',10,-2,-2,0,0),
(N''payment_attempts'',N''environment'',N''varchar'',20,-2,-2,0,0),
(N''payment_attempts'',N''txn_ref'',N''varchar'',100,-2,-2,0,0),
(N''payment_attempts'',N''amount'',N''decimal'',-2,19,0,0,0),
(N''payment_attempts'',N''currency'',N''char'',3,-2,-2,0,0),
(N''payment_attempts'',N''status'',N''varchar'',20,-2,-2,0,0),
(N''payment_attempts'',N''created_at'',N''datetime2'',-2,-2,3,0,0),
(N''payment_attempts'',N''expires_at'',N''datetime2'',-2,-2,3,0,0),
(N''payment_attempts'',N''responded_at'',N''datetime2'',-2,-2,3,1,0),
(N''payment_attempts'',N''gateway_txn_no'',N''varchar'',50,-2,-2,1,0),
(N''payment_attempts'',N''bank_code'',N''varchar'',20,-2,-2,1,0),
(N''payment_attempts'',N''response_code'',N''varchar'',10,-2,-2,1,0),
(N''payment_attempts'',N''transaction_status'',N''varchar'',10,-2,-2,1,0),
(N''payment_attempts'',N''response_message'',N''nvarchar'',510,-2,-2,1,0),
(N''payment_attempts'',N''signature_valid'',N''bit'',-2,-2,-2,1,0),
(N''payment_attempts'',N''amount_matched'',N''bit'',-2,-2,-2,1,0),
(N''payment_attempts'',N''reconciliation_status'',N''varchar'',20,-2,-2,0,0),
(N''payment_attempts'',N''reconciliation_note'',N''nvarchar'',1000,-2,-2,1,0),
(N''payment_attempts'',N''reconciled_by'',N''int'',-2,-2,-2,1,0),
(N''payment_attempts'',N''reconciled_at'',N''datetime2'',-2,-2,3,1,0),
(N''payment_events'',N''event_id'',N''int'',-2,-2,-2,0,1),
(N''payment_events'',N''attempt_id'',N''int'',-2,-2,-2,1,0),
(N''payment_events'',N''source'',N''varchar'',20,-2,-2,0,0),
(N''payment_events'',N''received_at'',N''datetime2'',-2,-2,3,0,0),
(N''payment_events'',N''raw_params'',N''nvarchar'',-1,-2,-2,0,0),
(N''payment_events'',N''signature_valid'',N''bit'',-2,-2,-2,0,0),
(N''payment_events'',N''processing_result'',N''varchar'',20,-2,-2,0,0),
(N''payment_events'',N''note'',N''nvarchar'',1000,-2,-2,1,0),
(N''shipments'',N''shipment_id'',N''int'',-2,-2,-2,0,1),
(N''shipments'',N''order_id'',N''int'',-2,-2,-2,0,0),
(N''shipments'',N''status'',N''varchar'',30,-2,-2,0,0),
(N''shipments'',N''carrier'',N''nvarchar'',100,-2,-2,1,0),
(N''shipments'',N''tracking_code'',N''varchar'',50,-2,-2,1,0),
(N''shipments'',N''shipped_at'',N''datetime2'',-2,-2,3,1,0),
(N''shipments'',N''delivered_at'',N''datetime2'',-2,-2,3,1,0),
(N''shipments'',N''attempt_count'',N''int'',-2,-2,-2,0,0),
(N''shipments'',N''updated_by'',N''int'',-2,-2,-2,1,0),
(N''shipments'',N''updated_at'',N''datetime2'',-2,-2,3,0,0),
(N''delivery_attempts'',N''delivery_attempt_id'',N''int'',-2,-2,-2,0,1),
(N''delivery_attempts'',N''shipment_id'',N''int'',-2,-2,-2,0,0),
(N''delivery_attempts'',N''attempt_no'',N''int'',-2,-2,-2,0,0),
(N''delivery_attempts'',N''attempted_at'',N''datetime2'',-2,-2,3,0,0),
(N''delivery_attempts'',N''failure_reason'',N''nvarchar'',510,-2,-2,0,0),
(N''delivery_attempts'',N''next_action'',N''nvarchar'',510,-2,-2,0,0),
(N''delivery_attempts'',N''recorded_by'',N''int'',-2,-2,-2,0,0),
(N''delivery_attempts'',N''created_at'',N''datetime2'',-2,-2,3,0,0),
(N''shipment_status_history'',N''history_id'',N''int'',-2,-2,-2,0,1),
(N''shipment_status_history'',N''shipment_id'',N''int'',-2,-2,-2,0,0),
(N''shipment_status_history'',N''from_status'',N''varchar'',30,-2,-2,1,0),
(N''shipment_status_history'',N''to_status'',N''varchar'',30,-2,-2,0,0),
(N''shipment_status_history'',N''actor_user_id'',N''int'',-2,-2,-2,1,0),
(N''shipment_status_history'',N''reason'',N''nvarchar'',510,-2,-2,1,0),
(N''shipment_status_history'',N''created_at'',N''datetime2'',-2,-2,3,0,0);
SELECT e.table_name,e.column_name,e.type_name AS expected_type,
 TYPE_NAME(c.system_type_id) AS actual_type,e.nullable AS expected_nullable,c.is_nullable AS actual_nullable
FROM @expected_columns e
LEFT JOIN sys.columns c ON c.object_id=OBJECT_ID(N''dbo.''+e.table_name) AND c.name=e.column_name
WHERE c.column_id IS NULL OR TYPE_NAME(c.system_type_id)<>e.type_name
 OR c.is_nullable<>e.nullable OR c.is_identity<>e.identity_value
 OR (e.max_length<>-2 AND c.max_length<>e.max_length)
 OR (e.precision_value<>-2 AND c.precision<>e.precision_value)
 OR (e.scale_value<>-2 AND c.scale<>e.scale_value);
IF @@ROWCOUNT>0
 THROW 51501,N''Schema thiếu hoặc khác kiểu/độ dài/NULL/IDENTITY. Không sửa hoặc ghi đè tự động.'',1;

IF EXISTS (SELECT 1 FROM sys.foreign_keys f
 JOIN (SELECT DISTINCT table_name FROM @expected_columns) e ON f.parent_object_id=OBJECT_ID(N''dbo.''+e.table_name)
 WHERE f.is_disabled=1 OR f.is_not_trusted=1)
 THROW 51502,N''Có khóa ngoại bị tắt hoặc chưa kiểm tra dữ liệu.'',1;
IF EXISTS (SELECT 1 FROM sys.check_constraints c
 JOIN (SELECT DISTINCT table_name FROM @expected_columns) e ON c.parent_object_id=OBJECT_ID(N''dbo.''+e.table_name)
 WHERE c.is_disabled=1 OR c.is_not_trusted=1)
 THROW 51503,N''Có CHECK bị tắt hoặc chưa kiểm tra dữ liệu.'',1;
DECLARE @expected_fk TABLE(table_name SYSNAME, constraint_name SYSNAME);
INSERT INTO @expected_fk VALUES
(N''auth_sessions'',N''FK_base_auth_sessions_1''),
(N''password_reset_requests'',N''FK_base_password_reset_requests_2''),
(N''product_components'',N''FK_base_product_components_3''),
(N''product_images'',N''FK_base_product_images_4''),
(N''product_options'',N''FK_base_product_options_5''),
(N''product_option_values'',N''FK_base_product_option_values_6''),
(N''files'',N''FK_base_files_7''),
(N''templates'',N''FK_base_templates_8''),
(N''template_products'',N''FK_base_template_products_9''),
(N''template_products'',N''FK_base_template_products_10''),
(N''assets'',N''FK_base_assets_11''),
(N''combo_groups'',N''FK_base_combo_groups_12''),
(N''designs'',N''FK_base_designs_13''),
(N''designs'',N''FK_base_designs_14''),
(N''designs'',N''FK_base_designs_15''),
(N''design_versions'',N''FK_base_design_versions_16''),
(N''design_versions'',N''FK_base_design_versions_17''),
(N''design_versions'',N''FK_base_design_versions_18''),
(N''design_versions'',N''FK_base_design_versions_19''),
(N''design_version_assets'',N''FK_base_design_version_assets_20''),
(N''design_version_assets'',N''FK_base_design_version_assets_21''),
(N''memories'',N''FK_base_memories_22''),
(N''memories'',N''FK_base_memories_23''),
(N''memory_photos'',N''FK_base_memory_photos_24''),
(N''memory_photos'',N''FK_base_memory_photos_25''),
(N''cart_items'',N''FK_base_cart_items_26''),
(N''cart_items'',N''FK_base_cart_items_27''),
(N''cart_items'',N''FK_base_cart_items_28''),
(N''cart_items'',N''FK_base_cart_items_29''),
(N''cart_items'',N''FK_base_cart_items_30''),
(N''cart_items'',N''FK_base_cart_items_31''),
(N''cart_item_components'',N''FK_base_cart_item_components_32''),
(N''cart_item_components'',N''FK_base_cart_item_components_33''),
(N''voucher_products'',N''FK_base_voucher_products_34''),
(N''voucher_products'',N''FK_base_voucher_products_35''),
(N''orders'',N''FK_base_orders_36''),
(N''orders'',N''FK_base_orders_37''),
(N''order_items'',N''FK_base_order_items_38''),
(N''order_items'',N''FK_base_order_items_39''),
(N''order_items'',N''FK_base_order_items_40''),
(N''order_items'',N''FK_base_order_items_41''),
(N''order_items'',N''FK_base_order_items_42''),
(N''order_items'',N''FK_base_order_items_43''),
(N''order_item_components'',N''FK_base_order_item_components_44''),
(N''order_item_components'',N''FK_base_order_item_components_45''),
(N''order_item_components'',N''FK_base_order_item_components_46''),
(N''voucher_redemptions'',N''FK_base_voucher_redemptions_47''),
(N''voucher_redemptions'',N''FK_base_voucher_redemptions_48''),
(N''voucher_redemptions'',N''FK_base_voucher_redemptions_49''),
(N''order_status_history'',N''FK_base_order_status_history_50''),
(N''order_status_history'',N''FK_base_order_status_history_51''),
(N''order_status_history'',N''FK_base_order_status_history_52''),
(N''order_item_version_history'',N''FK_base_order_item_version_history_53''),
(N''order_item_version_history'',N''FK_base_order_item_version_history_54''),
(N''order_item_version_history'',N''FK_base_order_item_version_history_55''),
(N''order_item_version_history'',N''FK_base_order_item_version_history_56''),
(N''refunds'',N''FK_base_refunds_57''),
(N''refunds'',N''FK_base_refunds_58''),
(N''refunds'',N''FK_base_refunds_59''),
(N''refunds'',N''FK_base_refunds_60''),
(N''reviews'',N''FK_base_reviews_61''),
(N''reviews'',N''FK_base_reviews_62''),
(N''reviews'',N''FK_base_reviews_63''),
(N''email_outbox'',N''FK_base_email_outbox_64''),
(N''email_outbox'',N''FK_base_email_outbox_65''),
(N''product_views'',N''FK_base_product_views_66''),
(N''product_views'',N''FK_base_product_views_67''),
(N''product_relations'',N''FK_base_product_relations_68''),
(N''product_relations'',N''FK_base_product_relations_69''),
(N''product_promotions'',N''FK_base_product_promotions_70''),
(N''addresses'',N''FK_base_addresses_71''),
(N''addresses'',N''FK_base_addresses_72''),
(N''orders'',N''FK_base_orders_73''),
(N''orders'',N''FK_base_orders_74'');
IF EXISTS (SELECT 1 FROM @expected_fk e WHERE NOT EXISTS
 (SELECT 1 FROM sys.foreign_keys f WHERE f.parent_object_id=OBJECT_ID(N''dbo.''+e.table_name) AND f.name=e.constraint_name))
 THROW 51504,N''Thiếu khóa ngoại của baseline. Đối chiếu bản SQL trước khi dùng tiếp.'',1;
SELECT e.table_name,COUNT(*) AS verified_columns
FROM @expected_columns e GROUP BY e.table_name ORDER BY e.table_name;
PRINT N''Đã đối chiếu 46 bảng. Kết quả này không thay kiểm thử chức năng/phiên bản/file/email.'';
';
IF NOT EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'MemoriaLabBaseline')
 EXEC sys.sp_addextendedproperty @name=N'MemoriaLabBaseline',@value=N'2026-12-09-v1';
COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
-- Chạy verify-schema.sql ngay sau bước này; tạo bảng không thay kiểm thử chức năng.
