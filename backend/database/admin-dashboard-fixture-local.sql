-- Repeatable fixture for the Admin Dashboard; insert-only and local dedicated DB only.
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() <> N'MemoriaLab_CuongGD3_AdminDashboard'
BEGIN
    ;THROW 52101, N'Fixture chỉ chạy trong database thử Admin Dashboard riêng.', 1;
END;
IF CONVERT(INT, SERVERPROPERTY('EngineEdition')) IN (5, 8)
BEGIN
    ;THROW 52102, N'Từ chối chạy fixture trên Azure SQL.', 1;
END;
IF NOT EXISTS (
    SELECT 1 FROM sys.extended_properties
    WHERE class = 0 AND name = N'MemoriaLabBaseline'
      AND CONVERT(NVARCHAR(100), value) = N'2026-12-09-v1'
)
BEGIN
    ;THROW 52103, N'Cần baseline Memoria Lab đã xác minh trước khi tạo fixture.', 1;
END;
IF EXISTS (
    SELECT required.product_id
    FROM (VALUES (1), (3), (4), (8)) AS required(product_id)
    LEFT JOIN dbo.products AS p ON p.product_id = required.product_id
    WHERE p.product_id IS NULL
)
BEGIN
    ;THROW 52104, N'Thiếu sản phẩm 1, 3, 4 hoặc 8 trong seed dùng chung.', 1;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @Users TABLE (
        email VARCHAR(254) COLLATE Latin1_General_100_BIN2 PRIMARY KEY,
        role VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL,
        display_name NVARCHAR(200) NOT NULL,
        created_at DATETIME2(3) NOT NULL
    );
    INSERT INTO @Users VALUES
        ('dashboard.cuong.customer-a@example.test', 'customer', N'Dashboard Fixture Customer A', '2026-12-10T00:00:00.000'),
        ('dashboard.cuong.customer-b@example.test', 'customer', N'Dashboard Fixture Customer B', '2026-12-11T16:59:59.000'),
        ('dashboard.cuong.customer-outside@example.test', 'customer', N'Dashboard Fixture Customer Outside', '2026-12-09T16:59:59.997'),
        ('dashboard.cuong.admin@example.test', 'admin', N'Dashboard Fixture Admin', '2026-12-10T00:00:00.000');

    IF EXISTS (
        SELECT 1
        FROM @Users AS fixture
        INNER JOIN dbo.users AS existing ON existing.email = fixture.email
        WHERE existing.role <> fixture.role OR existing.display_name <> fixture.display_name
    )
    BEGIN
        ;THROW 52105, N'Tài khoản fixture đã tồn tại nhưng khác dữ liệu dự kiến; không ghi đè.', 1;
    END;

    INSERT INTO dbo.users (email, password_hash, role, display_name, status, created_at, updated_at)
    SELECT fixture.email, 'dashboard-fixture-no-login', fixture.role, fixture.display_name, 'active',
           fixture.created_at, fixture.created_at
    FROM @Users AS fixture
    WHERE NOT EXISTS (SELECT 1 FROM dbo.users AS existing WHERE existing.email = fixture.email);

    DECLARE @customerId INT;
    DECLARE @adminId INT;
    SELECT @customerId = user_id FROM dbo.users WHERE email = 'dashboard.cuong.customer-a@example.test';
    SELECT @adminId = user_id FROM dbo.users WHERE email = 'dashboard.cuong.admin@example.test';

    DECLARE @Templates TABLE (
        template_code VARCHAR(64) PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        physical_size VARCHAR(20) NOT NULL
    );
    INSERT INTO @Templates VALUES
        ('TPL-DASHBOARD-LOCAL-STRIP', N'Dashboard fixture photostrip', '5x15cm'),
        ('TPL-DASHBOARD-LOCAL-10X15', N'Dashboard fixture 10x15', '10x15cm');

    IF EXISTS (
        SELECT 1
        FROM @Templates AS fixture
        INNER JOIN dbo.templates AS existing
            ON existing.template_code = fixture.template_code AND existing.template_version = 1
        WHERE existing.name <> fixture.name OR existing.physical_size <> fixture.physical_size
           OR existing.config_json <> N'{}'
    )
    BEGIN
        ;THROW 52106, N'Template fixture đã tồn tại nhưng khác dữ liệu dự kiến; không ghi đè.', 1;
    END;

    INSERT INTO dbo.templates (template_code, template_version, name, physical_size, config_json, is_active)
    SELECT fixture.template_code, 1, fixture.name, fixture.physical_size, N'{}', 1
    FROM @Templates AS fixture
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.templates AS existing
        WHERE existing.template_code = fixture.template_code AND existing.template_version = 1
    );

    DECLARE @Mappings TABLE (
        template_code VARCHAR(64) NOT NULL,
        product_id INT NOT NULL,
        component_no TINYINT NOT NULL,
        PRIMARY KEY (template_code, product_id, component_no)
    );
    INSERT INTO @Mappings VALUES
        ('TPL-DASHBOARD-LOCAL-STRIP', 1, 1),
        ('TPL-DASHBOARD-LOCAL-STRIP', 8, 1),
        ('TPL-DASHBOARD-LOCAL-10X15', 3, 1),
        ('TPL-DASHBOARD-LOCAL-10X15', 4, 1),
        ('TPL-DASHBOARD-LOCAL-10X15', 8, 2);

    INSERT INTO dbo.template_products (template_id, product_id, component_no)
    SELECT t.template_id, mapping.product_id, mapping.component_no
    FROM @Mappings AS mapping
    INNER JOIN dbo.templates AS t ON t.template_code = mapping.template_code AND t.template_version = 1
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.template_products AS existing
        WHERE existing.template_id = t.template_id
          AND existing.product_id = mapping.product_id
          AND existing.component_no = mapping.component_no
    );

    DECLARE @comboGroupId INT;
    SELECT @comboGroupId = combo_group_id
    FROM dbo.combo_groups
    WHERE user_id = @customerId AND created_at = '2026-12-10T00:00:00.000';
    IF @comboGroupId IS NULL
    BEGIN
        INSERT INTO dbo.combo_groups (user_id, created_at)
        VALUES (@customerId, '2026-12-10T00:00:00.000');
        SET @comboGroupId = SCOPE_IDENTITY();
    END;

    DECLARE @DesignSeeds TABLE (
        fixture_key VARCHAR(64) PRIMARY KEY,
        product_id INT NOT NULL,
        template_code VARCHAR(64) NOT NULL,
        combo_group_id INT NULL
    );
    INSERT INTO @DesignSeeds VALUES
        ('dashboard-gd3-product-1', 1, 'TPL-DASHBOARD-LOCAL-STRIP', NULL),
        ('dashboard-gd3-product-3', 3, 'TPL-DASHBOARD-LOCAL-10X15', NULL),
        ('dashboard-gd3-product-4', 4, 'TPL-DASHBOARD-LOCAL-10X15', NULL),
        ('dashboard-gd3-combo-component-1', 8, 'TPL-DASHBOARD-LOCAL-STRIP', @comboGroupId),
        ('dashboard-gd3-combo-component-2', 8, 'TPL-DASHBOARD-LOCAL-10X15', @comboGroupId);

    DECLARE @ResolvedDesigns TABLE (
        fixture_key VARCHAR(64) PRIMARY KEY,
        design_id INT NOT NULL,
        version_id INT NOT NULL
    );
    DECLARE @fixtureKey VARCHAR(64);
    DECLARE @productId INT;
    DECLARE @templateCode VARCHAR(64);
    DECLARE @designComboGroupId INT;
    DECLARE @templateId INT;
    DECLARE @physicalSize VARCHAR(20);
    DECLARE @designId INT;
    DECLARE @versionId INT;
    DECLARE design_cursor CURSOR LOCAL FAST_FORWARD FOR
        SELECT fixture_key, product_id, template_code, combo_group_id FROM @DesignSeeds;

    OPEN design_cursor;
    FETCH NEXT FROM design_cursor INTO @fixtureKey, @productId, @templateCode, @designComboGroupId;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SELECT @templateId = template_id, @physicalSize = physical_size
        FROM dbo.templates
        WHERE template_code = @templateCode AND template_version = 1;

        SELECT @designId = d.design_id, @versionId = v.version_id
        FROM dbo.designs AS d
        INNER JOIN dbo.design_versions AS v ON v.design_id = d.design_id
        WHERE d.user_id = @customerId
          AND d.product_id = @productId
          AND ((d.combo_group_id = @designComboGroupId) OR (d.combo_group_id IS NULL AND @designComboGroupId IS NULL))
          AND v.template_id = @templateId
          AND JSON_VALUE(v.canvas_config_json, '$.dashboard_fixture') = @fixtureKey;

        IF @designId IS NULL
        BEGIN
            INSERT INTO dbo.designs (user_id, product_id, combo_group_id)
            VALUES (@customerId, @productId, @designComboGroupId);
            SET @designId = SCOPE_IDENTITY();

            INSERT INTO dbo.design_versions (
                design_id, version_no, template_id, physical_size, canvas_config_json
            )
            VALUES (
                @designId, 1, @templateId, @physicalSize,
                N'{"dashboard_fixture":"' + @fixtureKey + N'"}'
            );
            SET @versionId = SCOPE_IDENTITY();
        END;

        INSERT INTO @ResolvedDesigns VALUES (@fixtureKey, @designId, @versionId);
        SET @designId = NULL;
        SET @versionId = NULL;

        FETCH NEXT FROM design_cursor INTO @fixtureKey, @productId, @templateCode, @designComboGroupId;
    END;
    CLOSE design_cursor;
    DEALLOCATE design_cursor;

    DECLARE @FixtureOrders TABLE (
        order_code VARCHAR(64) PRIMARY KEY,
        order_status VARCHAR(32) NOT NULL,
        payment_status VARCHAR(24) NOT NULL,
        created_at DATETIME2(3) NOT NULL,
        grand_total DECIMAL(19,0) NOT NULL
    );
    INSERT INTO @FixtureOrders VALUES
        ('DASH-GD3-A', 'in_production', 'paid', '2026-12-10T02:00:00.000', 289000),
        ('DASH-GD3-B', 'awaiting_payment', 'unpaid', '2026-12-10T04:00:00.000', 267000),
        ('DASH-GD3-C', 'in_production', 'paid', '2026-12-11T04:00:00.000', 498000),
        ('DASH-GD3-D', 'cancelled', 'refunded', '2026-12-11T06:00:00.000', 445000),
        ('DASH-GD3-E', 'completed', 'paid', '2026-12-09T16:00:00.000', 89000),
        ('DASH-GD3-F', 'in_production', 'paid', '2026-12-11T08:00:00.000', 516000),
        ('DASH-GD3-G', 'awaiting_payment', 'unpaid', '2026-12-11T17:00:00.000', 89000);

    IF EXISTS (
        SELECT 1
        FROM @FixtureOrders AS fixture
        INNER JOIN dbo.orders AS existing ON existing.order_code = fixture.order_code
        WHERE existing.order_status <> fixture.order_status
           OR existing.payment_status <> fixture.payment_status
           OR existing.created_at <> fixture.created_at
           OR existing.grand_total <> fixture.grand_total
    )
    BEGIN
        ;THROW 52107, N'Đơn fixture đã tồn tại nhưng khác dữ liệu dự kiến; không ghi đè.', 1;
    END;

    INSERT INTO dbo.orders (
        order_code, user_id, order_status, payment_method, payment_status,
        recipient_name, recipient_phone, province_code, province, district, ward, address_detail,
        customer_note, subtotal, discount_total, shipping_zone, rate_version, shipping_fee, grand_total,
        created_at, updated_at
    )
    SELECT
        fixture.order_code, @customerId, fixture.order_status, 'VNPAY', fixture.payment_status,
        N'Dashboard Fixture', '0900000000', '01', N'Hà Nội', N'Hoàn Kiếm', N'Phường thử',
        N'Địa chỉ dữ liệu thử, không phải địa chỉ thật', N'Dashboard local fixture',
        fixture.grand_total, 0, 'Z3', 'dashboard-fixture', 0, fixture.grand_total,
        fixture.created_at, fixture.created_at
    FROM @FixtureOrders AS fixture
    WHERE NOT EXISTS (SELECT 1 FROM dbo.orders AS existing WHERE existing.order_code = fixture.order_code);

    DECLARE @FixtureItems TABLE (
        order_code VARCHAR(64) NOT NULL,
        product_id INT NOT NULL,
        product_name NVARCHAR(200) NOT NULL,
        quantity INT NOT NULL,
        unit_price DECIMAL(19,0) NOT NULL,
        fixture_key VARCHAR(64) NOT NULL,
        is_combo BIT NOT NULL,
        PRIMARY KEY (order_code, product_id)
    );
    INSERT INTO @FixtureItems VALUES
        ('DASH-GD3-A', 4, N'Khung tranh Desktop Custom', 2, 100000, 'dashboard-gd3-product-4', 0),
        ('DASH-GD3-A', 1, N'Photostrip 1×3 – Dashboard fixture', 1, 89000, 'dashboard-gd3-product-1', 0),
        ('DASH-GD3-B', 1, N'Photostrip 1×3 – Dashboard fixture', 3, 89000, 'dashboard-gd3-product-1', 0),
        ('DASH-GD3-C', 8, N'Set quà combo Photostrip + Frame', 2, 249000, 'dashboard-gd3-combo-component-1', 1),
        ('DASH-GD3-D', 1, N'Photostrip 1×3 – Dashboard fixture', 5, 89000, 'dashboard-gd3-product-1', 0),
        ('DASH-GD3-E', 1, N'Photostrip 1×3 – Dashboard fixture', 1, 89000, 'dashboard-gd3-product-1', 0),
        ('DASH-GD3-F', 3, N'Postcard 2×2 – Dashboard fixture', 4, 129000, 'dashboard-gd3-product-3', 0),
        ('DASH-GD3-G', 1, N'Photostrip 1×3 – Dashboard fixture', 1, 89000, 'dashboard-gd3-product-1', 0);

    INSERT INTO dbo.order_items (
        order_id, product_id, product_name_snapshot, spec_snapshot, options_snapshot,
        unit_price, surcharge_per_unit, quantity, line_total,
        design_id, version_id, combo_group_id, personal_note
    )
    SELECT
        o.order_id, fixture.product_id, fixture.product_name, N'{}', N'{}',
        fixture.unit_price, 0, fixture.quantity, fixture.unit_price * fixture.quantity,
        CASE WHEN fixture.is_combo = 1 THEN NULL ELSE design.design_id END,
        CASE WHEN fixture.is_combo = 1 THEN NULL ELSE design.version_id END,
        CASE WHEN fixture.is_combo = 1 THEN @comboGroupId ELSE NULL END,
        N'DASHBOARD-GD3-FIXTURE'
    FROM @FixtureItems AS fixture
    INNER JOIN dbo.orders AS o ON o.order_code = fixture.order_code
    INNER JOIN @ResolvedDesigns AS design ON design.fixture_key = fixture.fixture_key
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.order_items AS existing
        WHERE existing.order_id = o.order_id
          AND existing.product_id = fixture.product_id
          AND existing.personal_note = N'DASHBOARD-GD3-FIXTURE'
    );

    DECLARE @ComboItemId INT;
    SELECT @ComboItemId = i.order_item_id
    FROM dbo.order_items AS i
    INNER JOIN dbo.orders AS o ON o.order_id = i.order_id
    WHERE o.order_code = 'DASH-GD3-C' AND i.product_id = 8
      AND i.personal_note = N'DASHBOARD-GD3-FIXTURE';

    INSERT INTO dbo.order_item_components (order_item_id, component_no, design_id, version_id)
    SELECT @ComboItemId, component.component_no, design.design_id, design.version_id
    FROM (VALUES
        (CONVERT(TINYINT, 1), CONVERT(VARCHAR(64), 'dashboard-gd3-combo-component-1')),
        (CONVERT(TINYINT, 2), CONVERT(VARCHAR(64), 'dashboard-gd3-combo-component-2'))
    ) AS component(component_no, fixture_key)
    INNER JOIN @ResolvedDesigns AS design ON design.fixture_key = component.fixture_key
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.order_item_components AS existing
        WHERE existing.order_item_id = @ComboItemId AND existing.component_no = component.component_no
    );

    DECLARE @Attempts TABLE (
        order_code VARCHAR(64) NOT NULL,
        attempt_no INT NOT NULL,
        txn_ref VARCHAR(100) PRIMARY KEY,
        status VARCHAR(20) NOT NULL,
        response_code VARCHAR(10) NOT NULL,
        transaction_status VARCHAR(10) NOT NULL,
        amount DECIMAL(19,0) NOT NULL,
        created_at DATETIME2(3) NOT NULL,
        responded_at DATETIME2(3) NOT NULL
    );
    INSERT INTO @Attempts VALUES
        ('DASH-GD3-A', 1, 'DASH-GD3-A-1', 'failed', '24', '02', 289000, '2026-12-10T02:30:00.000', '2026-12-10T02:50:00.000'),
        ('DASH-GD3-A', 2, 'DASH-GD3-A-2', 'succeeded', '00', '00', 289000, '2026-12-10T02:55:00.000', '2026-12-10T03:00:00.000'),
        ('DASH-GD3-B', 1, 'DASH-GD3-B-1', 'failed', '24', '02', 267000, '2026-12-10T04:10:00.000', '2026-12-10T04:20:00.000'),
        ('DASH-GD3-C', 1, 'DASH-GD3-C-1', 'succeeded', '00', '00', 498000, '2026-12-11T04:30:00.000', '2026-12-11T05:00:00.000'),
        ('DASH-GD3-D', 1, 'DASH-GD3-D-1', 'succeeded', '00', '00', 445000, '2026-12-11T09:30:00.000', '2026-12-11T10:00:00.000'),
        ('DASH-GD3-E', 1, 'DASH-GD3-E-1', 'succeeded', '00', '00', 89000, '2026-12-09T16:30:00.000', '2026-12-09T17:00:00.000'),
        ('DASH-GD3-F', 1, 'DASH-GD3-F-1', 'succeeded', '00', '00', 516000, '2026-12-11T16:30:00.000', '2026-12-11T17:00:00.000');

    IF EXISTS (
        SELECT 1
        FROM @Attempts AS fixture
        INNER JOIN dbo.payment_attempts AS existing ON existing.txn_ref = fixture.txn_ref
        INNER JOIN dbo.orders AS o ON o.order_id = existing.order_id
        WHERE o.order_code <> fixture.order_code
           OR existing.attempt_no <> fixture.attempt_no
           OR existing.status <> fixture.status
           OR existing.amount <> fixture.amount
           OR existing.responded_at <> fixture.responded_at
           OR existing.environment <> 'sandbox'
    )
    BEGIN
        ;THROW 52108, N'Payment attempt fixture đã tồn tại nhưng khác dữ liệu dự kiến; không ghi đè.', 1;
    END;

    INSERT INTO dbo.payment_attempts (
        order_id, attempt_no, provider, environment, txn_ref, amount, currency, status,
        created_at, expires_at, responded_at, response_code, transaction_status,
        signature_valid, amount_matched, reconciliation_status
    )
    SELECT
        o.order_id, fixture.attempt_no, 'VNPAY', 'sandbox', fixture.txn_ref, fixture.amount, 'VND',
        fixture.status, fixture.created_at, DATEADD(MINUTE, 15, fixture.created_at), fixture.responded_at,
        fixture.response_code, fixture.transaction_status, 1, 1, 'not_required'
    FROM @Attempts AS fixture
    INNER JOIN dbo.orders AS o ON o.order_code = fixture.order_code
    WHERE NOT EXISTS (SELECT 1 FROM dbo.payment_attempts AS existing WHERE existing.txn_ref = fixture.txn_ref);

    DECLARE @SuccessfulAttemptId INT;
    SELECT @SuccessfulAttemptId = attempt_id
    FROM dbo.payment_attempts WHERE txn_ref = 'DASH-GD3-A-2';

    INSERT INTO dbo.payment_events (attempt_id, source, received_at, raw_params, signature_valid, processing_result)
    SELECT @SuccessfulAttemptId, 'ipn', event.received_at,
           N'{"fixture":"dashboard-gd3","callback":"' + event.callback_name + N'"}', 1, 'duplicate'
    FROM (VALUES
        (CONVERT(DATETIME2(3), '2026-12-10T03:01:00.000'), CONVERT(VARCHAR(40), 'first')),
        (CONVERT(DATETIME2(3), '2026-12-10T03:02:00.000'), CONVERT(VARCHAR(40), 'duplicate'))
    ) AS event(received_at, callback_name)
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.payment_events AS existing
        WHERE existing.attempt_id = @SuccessfulAttemptId AND existing.received_at = event.received_at
          AND existing.raw_params = N'{"fixture":"dashboard-gd3","callback":"' + event.callback_name + N'"}'
    );

    DECLARE @RefundedOrderId INT;
    SELECT @RefundedOrderId = order_id FROM dbo.orders WHERE order_code = 'DASH-GD3-D';
    IF NOT EXISTS (
        SELECT 1 FROM dbo.refunds
        WHERE order_id = @RefundedOrderId AND reason = N'Dashboard gross-before-refund fixture'
    )
    BEGIN
        INSERT INTO dbo.refunds (
            order_id, attempt_id, amount, status, reason, requested_by, requested_at, confirmed_by, confirmed_at
        )
        SELECT @RefundedOrderId, a.attempt_id, 445000, 'confirmed',
               N'Dashboard gross-before-refund fixture', @adminId, '2026-12-11T10:05:00.000',
               @adminId, '2026-12-11T10:10:00.000'
        FROM dbo.payment_attempts AS a WHERE a.txn_ref = 'DASH-GD3-D-1';
    END;

    INSERT INTO dbo.shipments (order_id, status, updated_at)
    SELECT o.order_id, 'ready_to_ship', '2026-12-11T12:00:00.000'
    FROM dbo.orders AS o
    WHERE o.order_code IN ('DASH-GD3-A', 'DASH-GD3-C', 'DASH-GD3-D', 'DASH-GD3-F', 'DASH-GD3-G')
      AND NOT EXISTS (SELECT 1 FROM dbo.shipments AS existing WHERE existing.order_id = o.order_id);

    IF (
        SELECT COUNT_BIG(*)
        FROM dbo.order_items AS i
        INNER JOIN dbo.orders AS o ON o.order_id = i.order_id
        WHERE o.order_code IN (SELECT order_code FROM @FixtureOrders)
          AND i.personal_note = N'DASHBOARD-GD3-FIXTURE'
    ) <> 8
    BEGIN
        ;THROW 52109, N'Fixture phải có đúng 8 dòng sản phẩm thử.', 1;
    END;
    IF (
        SELECT COUNT(*) FROM dbo.order_item_components WHERE order_item_id = @ComboItemId
    ) <> 2
    BEGIN
        ;THROW 52110, N'Fixture SP8 phải có đúng hai thành phần.', 1;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

SELECT N'Fixture rows inserted or already present' AS result;
