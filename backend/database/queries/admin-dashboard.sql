SET NOCOUNT ON;

-- Mỗi đơn chỉ tính một lần theo thanh toán Sandbox hợp lệ sớm nhất, tránh cộng trùng khi callback/lượt thử lặp.
DECLARE @verifiedSandboxPayments TABLE (
    order_id INT NOT NULL PRIMARY KEY,
    responded_at DATETIME2(3) NOT NULL,
    grand_total DECIMAL(19,0) NOT NULL
);

INSERT INTO @verifiedSandboxPayments (order_id, responded_at, grand_total)
SELECT
    o.order_id,
    MIN(a.responded_at),
    o.grand_total
FROM dbo.orders AS o
INNER JOIN dbo.payment_attempts AS a
    ON a.order_id = o.order_id
WHERE o.payment_method = 'VNPAY'
  AND a.provider = 'VNPAY'
  AND a.environment = 'sandbox'
  AND a.status = 'succeeded'
  AND a.signature_valid = 1
  AND a.amount_matched = 1
  AND a.currency = 'VND'
  AND a.response_code = '00'
  AND a.transaction_status = '00'
  AND a.responded_at IS NOT NULL
  AND a.amount = o.grand_total
GROUP BY o.order_id, o.grand_total;

SELECT
    CONVERT(VARCHAR(40), COALESCE((
        SELECT SUM(p.grand_total)
        FROM @verifiedSandboxPayments AS p
        WHERE p.responded_at >= @fromUtc AND p.responded_at < @toUtc
    ), 0)) AS gross_revenue_vnd,
    CONVERT(VARCHAR(30), (
        SELECT COUNT_BIG(*)
        FROM @verifiedSandboxPayments AS p
        WHERE p.responded_at >= @fromUtc AND p.responded_at < @toUtc
    )) AS successful_payment_orders,
    CONVERT(VARCHAR(30), (
        SELECT COUNT_BIG(*)
        FROM dbo.orders AS o
        WHERE o.order_status <> 'cancelled'
          AND o.created_at >= @fromUtc AND o.created_at < @toUtc
    )) AS total_orders,
    CONVERT(VARCHAR(30), (
        SELECT COUNT_BIG(*)
        FROM dbo.users AS u
        WHERE u.role = 'customer'
          AND u.created_at >= @fromUtc AND u.created_at < @toUtc
    )) AS new_customers,
    CONVERT(VARCHAR(30), (
        SELECT COALESCE(SUM(CONVERT(BIGINT, i.quantity)), 0)
        FROM @verifiedSandboxPayments AS p
        INNER JOIN dbo.orders AS o ON o.order_id = p.order_id
        INNER JOIN dbo.order_items AS i ON i.order_id = o.order_id
        WHERE o.order_status <> 'cancelled'
          AND p.responded_at >= @fromUtc AND p.responded_at < @toUtc
    )) AS sold_products_quantity,
    CONVERT(VARCHAR(30), (
        SELECT COUNT_BIG(*)
        FROM dbo.orders AS o
        WHERE o.order_status <> 'cancelled'
          AND o.payment_status = 'unpaid'
          AND o.created_at >= @fromUtc AND o.created_at < @toUtc
    )) AS unpaid_orders;

-- Sinh đủ ngày trong khoảng chọn; LEFT JOIN số liệu để ngày không phát sinh vẫn có hàng 0.
;WITH CalendarDays AS (
    SELECT CONVERT(DATE, @fromLocalDate, 23) AS local_date
    UNION ALL
    SELECT DATEADD(DAY, 1, local_date)
    FROM CalendarDays
    WHERE local_date < CONVERT(DATE, @toLocalDate, 23)
),
DailyRevenue AS (
    SELECT
        CONVERT(DATE, DATEADD(HOUR, 7, p.responded_at)) AS local_date,
        SUM(p.grand_total) AS revenue_vnd,
        COUNT_BIG(*) AS paid_order_count
    FROM @verifiedSandboxPayments AS p
    WHERE p.responded_at >= @fromUtc AND p.responded_at < @toUtc
    GROUP BY CONVERT(DATE, DATEADD(HOUR, 7, p.responded_at))
),
DailyOrders AS (
    SELECT
        CONVERT(DATE, DATEADD(HOUR, 7, o.created_at)) AS local_date,
        COUNT_BIG(*) AS order_count,
        COUNT_BIG(CASE WHEN o.payment_status = 'unpaid' THEN 1 END) AS unpaid_orders
    FROM dbo.orders AS o
    WHERE o.order_status <> 'cancelled'
      AND o.created_at >= @fromUtc AND o.created_at < @toUtc
    GROUP BY CONVERT(DATE, DATEADD(HOUR, 7, o.created_at))
),
DailyCustomers AS (
    SELECT
        CONVERT(DATE, DATEADD(HOUR, 7, u.created_at)) AS local_date,
        COUNT_BIG(*) AS new_customers
    FROM dbo.users AS u
    WHERE u.role = 'customer'
      AND u.created_at >= @fromUtc AND u.created_at < @toUtc
    GROUP BY CONVERT(DATE, DATEADD(HOUR, 7, u.created_at))
),
DailySold AS (
    SELECT
        CONVERT(DATE, DATEADD(HOUR, 7, p.responded_at)) AS local_date,
        SUM(CONVERT(BIGINT, i.quantity)) AS sold_products_quantity
    FROM @verifiedSandboxPayments AS p
    INNER JOIN dbo.orders AS o ON o.order_id = p.order_id
    INNER JOIN dbo.order_items AS i ON i.order_id = o.order_id
    WHERE o.order_status <> 'cancelled'
      AND p.responded_at >= @fromUtc AND p.responded_at < @toUtc
    GROUP BY CONVERT(DATE, DATEADD(HOUR, 7, p.responded_at))
)
SELECT
    CONVERT(CHAR(10), d.local_date, 23) AS local_date,
    CONVERT(VARCHAR(40), COALESCE(r.revenue_vnd, 0)) AS revenue_vnd,
    CONVERT(VARCHAR(30), COALESCE(o.order_count, 0)) AS order_count,
    CONVERT(VARCHAR(30), COALESCE(r.paid_order_count, 0)) AS paid_order_count,
    CONVERT(VARCHAR(30), COALESCE(c.new_customers, 0)) AS new_customers,
    CONVERT(VARCHAR(30), COALESCE(s.sold_products_quantity, 0)) AS sold_products_quantity,
    CONVERT(VARCHAR(30), COALESCE(o.unpaid_orders, 0)) AS unpaid_orders
FROM CalendarDays AS d
LEFT JOIN DailyRevenue AS r ON r.local_date = d.local_date
LEFT JOIN DailyOrders AS o ON o.local_date = d.local_date
LEFT JOIN DailyCustomers AS c ON c.local_date = d.local_date
LEFT JOIN DailySold AS s ON s.local_date = d.local_date
ORDER BY d.local_date
OPTION (MAXRECURSION 366);

;WITH BestSellerTotals AS (
    SELECT
        i.product_id,
        SUM(CONVERT(BIGINT, i.quantity)) AS quantity,
        SUM(i.line_total) AS product_value_vnd
    FROM @verifiedSandboxPayments AS p
    INNER JOIN dbo.orders AS o ON o.order_id = p.order_id
    INNER JOIN dbo.order_items AS i ON i.order_id = o.order_id
    WHERE o.order_status <> 'cancelled'
      AND p.responded_at >= @fromUtc AND p.responded_at < @toUtc
    GROUP BY i.product_id
)
SELECT
    totals.product_id,
    product.name AS product_name,
    image.image_path AS product_image_path,
    CONVERT(VARCHAR(30), totals.quantity) AS quantity,
    CONVERT(VARCHAR(40), totals.product_value_vnd) AS product_value_vnd
FROM BestSellerTotals AS totals
INNER JOIN dbo.products AS product ON product.product_id = totals.product_id
OUTER APPLY (
    SELECT TOP (1) image_path
    FROM dbo.product_images
    WHERE product_id = totals.product_id
    ORDER BY CASE WHEN role = 'main' THEN 0 ELSE 1 END, sort_no, image_id
) AS image
ORDER BY totals.quantity DESC, totals.product_id ASC;

;WITH ReadyOrders AS (
    SELECT o.order_id
    FROM dbo.orders AS o
    WHERE o.order_status <> 'cancelled'
      AND o.created_at >= @fromUtc AND o.created_at < @toUtc
      AND EXISTS (
          SELECT 1
          FROM dbo.shipments AS s
          WHERE s.order_id = o.order_id
            AND s.status = 'ready_to_ship'
      )
),
ReadyItems AS (
    SELECT i.product_id, SUM(CONVERT(BIGINT, i.quantity)) AS quantity
    FROM ReadyOrders AS r
    INNER JOIN dbo.order_items AS i ON i.order_id = r.order_id
    GROUP BY i.product_id
)
SELECT CONVERT(VARCHAR(30), COALESCE(SUM(quantity), 0)) AS total_quantity
FROM ReadyItems;

;WITH ReadyOrders AS (
    SELECT o.order_id
    FROM dbo.orders AS o
    WHERE o.order_status <> 'cancelled'
      AND o.created_at >= @fromUtc AND o.created_at < @toUtc
      AND EXISTS (
          SELECT 1
          FROM dbo.shipments AS s
          WHERE s.order_id = o.order_id
            AND s.status = 'ready_to_ship'
      )
)
SELECT
    i.product_id,
    MAX(i.product_name_snapshot) AS product_name,
    CONVERT(VARCHAR(30), SUM(CONVERT(BIGINT, i.quantity))) AS quantity
FROM ReadyOrders AS r
INNER JOIN dbo.order_items AS i ON i.order_id = r.order_id
GROUP BY i.product_id
ORDER BY SUM(CONVERT(BIGINT, i.quantity)) DESC, i.product_id ASC;

SELECT
    o.order_status,
    CONVERT(VARCHAR(30), COUNT_BIG(*)) AS order_count
FROM dbo.orders AS o
WHERE o.order_status <> 'cancelled'
  AND o.created_at >= @fromUtc AND o.created_at < @toUtc
GROUP BY o.order_status
ORDER BY o.order_status;

DECLARE @actions TABLE (
    action_key VARCHAR(64) NOT NULL PRIMARY KEY,
    available BIT NOT NULL,
    item_count BIGINT NULL
);
DECLARE @actionCount BIGINT;

-- Các nhóm truy vấn bên dưới đọc điều kiện riêng của từng nguồn dữ liệu. Kiểm tra bảng trước để dùng được trên môi trường chưa đủ migration.
IF OBJECT_ID(N'dbo.orders', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.order_items', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.order_item_components', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.design_versions', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.files', N'U') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'payment_status') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'order_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'order_status') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'order_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'order_item_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'product_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'design_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'version_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'order_item_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'component_no') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'design_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'version_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.design_versions', N'design_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.design_versions', N'version_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.design_versions', N'print_file_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'file_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'purpose') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'status') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'deleted_at') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'user_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'print_file_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'print_file_status') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'user_id') IS NOT NULL
BEGIN
    SET @actionCount = NULL;
    EXEC sys.sp_executesql
        N'SELECT @count = COUNT_BIG(*)
          FROM dbo.order_items AS i
          INNER JOIN dbo.orders AS o ON o.order_id = i.order_id
          WHERE o.payment_status = ''paid'' AND o.order_status <> ''cancelled''
            AND (
                (i.product_id = 7 AND i.print_file_status = ''failed'')
                OR EXISTS (
                    SELECT 1 FROM dbo.files AS f
                    WHERE f.user_id = o.user_id AND f.purpose = ''print''
                      AND f.status = ''failed'' AND f.deleted_at IS NULL
                      AND (
                          (i.product_id = 7 AND f.file_id = i.print_file_id)
                          OR (i.product_id BETWEEN 1 AND 6 AND EXISTS (
                              SELECT 1 FROM dbo.design_versions AS v
                              WHERE v.design_id = i.design_id AND v.version_id = i.version_id
                                AND v.print_file_id = f.file_id
                          ))
                          OR (i.product_id = 8 AND EXISTS (
                              SELECT 1 FROM dbo.order_item_components AS c
                              INNER JOIN dbo.design_versions AS v
                                ON v.design_id = c.design_id AND v.version_id = c.version_id
                              WHERE c.order_item_id = i.order_item_id AND c.component_no IN (1, 2)
                                AND v.print_file_id = f.file_id
                          ))
                      )
                )
            );',
        N'@count BIGINT OUTPUT',
        @count = @actionCount OUTPUT;
    INSERT INTO @actions VALUES ('failedPrintFiles', 1, @actionCount);
END
ELSE
    INSERT INTO @actions VALUES ('failedPrintFiles', 0, NULL);

IF OBJECT_ID(N'dbo.orders', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.order_items', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.order_item_components', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.design_versions', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.files', N'U') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'payment_status') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'order_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'order_status') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'order_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'order_item_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'product_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'design_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'version_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'order_item_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'component_no') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'design_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_item_components', N'version_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.design_versions', N'design_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.design_versions', N'version_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.design_versions', N'print_file_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'file_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'purpose') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'status') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'deleted_at') IS NOT NULL
   AND COL_LENGTH(N'dbo.orders', N'user_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'print_file_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.order_items', N'print_file_status') IS NOT NULL
   AND COL_LENGTH(N'dbo.files', N'user_id') IS NOT NULL
BEGIN
    SET @actionCount = NULL;
    EXEC sys.sp_executesql
        N'SELECT @count = COUNT_BIG(*)
          FROM dbo.orders AS o
          WHERE o.payment_status = ''paid''
            AND o.order_status <> ''cancelled''
            AND (
                NOT EXISTS (SELECT 1 FROM dbo.order_items AS empty_item WHERE empty_item.order_id = o.order_id)
                OR EXISTS (
                    SELECT 1
                    FROM dbo.order_items AS i
                    WHERE i.order_id = o.order_id
                      AND (
                          (i.product_id = 8 AND (
                              SELECT COUNT_BIG(DISTINCT c.component_no)
                              FROM dbo.order_item_components AS c
                              INNER JOIN dbo.design_versions AS v
                                  ON v.design_id = c.design_id AND v.version_id = c.version_id
                              INNER JOIN dbo.files AS f ON f.file_id = v.print_file_id
                              WHERE c.order_item_id = i.order_item_id
                                AND c.component_no IN (1, 2)
                                AND f.user_id = o.user_id
                                AND f.purpose = ''print''
                                AND f.status = ''ready''
                                AND f.deleted_at IS NULL
                          ) <> 2)
                          OR (i.product_id = 7 AND (
                              i.print_file_status IS NULL OR i.print_file_status <> ''ready''
                              OR NOT EXISTS (
                                  SELECT 1 FROM dbo.files AS f
                                  WHERE f.file_id = i.print_file_id AND f.user_id = o.user_id
                                    AND f.purpose = ''print'' AND f.status = ''ready''
                                    AND f.deleted_at IS NULL
                              )
                          ))
                          OR (
                              i.product_id BETWEEN 1 AND 6
                              AND (i.design_id IS NOT NULL OR i.version_id IS NOT NULL)
                              AND (
                                  i.design_id IS NULL
                                  OR i.version_id IS NULL
                                  OR NOT EXISTS (
                                      SELECT 1
                                      FROM dbo.design_versions AS v
                                      INNER JOIN dbo.files AS f ON f.file_id = v.print_file_id
                                      WHERE v.design_id = i.design_id
                                        AND v.version_id = i.version_id
                                        AND f.user_id = o.user_id
                                        AND f.purpose = ''print''
                                        AND f.status = ''ready''
                                        AND f.deleted_at IS NULL
                                  )
                              )
                          )
                      )
                )
            );',
        N'@count BIGINT OUTPUT',
        @count = @actionCount OUTPUT;
    INSERT INTO @actions VALUES ('paidOrdersMissingReadyFiles', 1, @actionCount);
END
ELSE
    INSERT INTO @actions VALUES ('paidOrdersMissingReadyFiles', 0, NULL);

-- Chỉ đọc lượt thanh toán cần đối soát ở tập cảnh báo này. Doanh thu được tổng hợp ở nhóm chỉ số trước đó.
IF OBJECT_ID(N'dbo.payment_attempts', N'U') IS NOT NULL
   AND COL_LENGTH(N'dbo.payment_attempts', N'order_id') IS NOT NULL
   AND COL_LENGTH(N'dbo.payment_attempts', N'status') IS NOT NULL
   AND COL_LENGTH(N'dbo.payment_attempts', N'reconciliation_status') IS NOT NULL
BEGIN
    SET @actionCount = NULL;
    EXEC sys.sp_executesql
        N'SELECT @count = COUNT_BIG(*)
          FROM (
              SELECT DISTINCT order_id
              FROM dbo.payment_attempts
              WHERE status = ''needs_review''
                 OR reconciliation_status IN (''pending'', ''mismatch'')
          ) AS needs_reconciliation;',
        N'@count BIGINT OUTPUT',
        @count = @actionCount OUTPUT;
    INSERT INTO @actions VALUES ('paymentsNeedingReconciliation', 1, @actionCount);
END
ELSE
    INSERT INTO @actions VALUES ('paymentsNeedingReconciliation', 0, NULL);

IF OBJECT_ID(N'dbo.contact_messages', N'U') IS NOT NULL
   AND COL_LENGTH(N'dbo.contact_messages', N'status') IS NOT NULL
BEGIN
    SET @actionCount = NULL;
    EXEC sys.sp_executesql
        N'SELECT @count = COUNT_BIG(*)
          FROM dbo.contact_messages
          WHERE status = ''new'';',
        N'@count BIGINT OUTPUT',
        @count = @actionCount OUTPUT;
    INSERT INTO @actions VALUES ('newContactRequests', 1, @actionCount);
END
ELSE
    INSERT INTO @actions VALUES ('newContactRequests', 0, NULL);

SELECT action_key, available, item_count
FROM @actions
ORDER BY CASE action_key
    WHEN 'failedPrintFiles' THEN 1
    WHEN 'paidOrdersMissingReadyFiles' THEN 2
    WHEN 'paymentsNeedingReconciliation' THEN 3
    WHEN 'newContactRequests' THEN 4
    ELSE 5
END;

-- Thứ theo giờ địa phương lấy Thứ Hai = 0, độc lập với SET DATEFIRST.
SELECT (DATEDIFF(DAY, '19000101', local_time) % 7) AS weekday,
       DATEPART(HOUR, local_time) / 3 AS slot, COUNT(*) AS orders
FROM dbo.orders AS o
CROSS APPLY (VALUES (DATEADD(HOUR, 7, o.created_at))) AS t(local_time)
WHERE o.created_at >= @fromUtc AND o.created_at < @toUtc AND o.order_status <> 'cancelled'
GROUP BY DATEDIFF(DAY, '19000101', local_time) % 7, DATEPART(HOUR, local_time) / 3;

-- order_id là khóa chính của lượt dùng voucher; tiền giảm lấy theo dữ liệu đã chốt lúc đặt hàng.
;WITH PeriodUsage AS (
    SELECT r.voucher_id, COUNT_BIG(*) AS uses, SUM(o.discount_total) AS discount
    FROM dbo.voucher_redemptions AS r
    JOIN dbo.orders AS o ON o.order_id = r.order_id
    WHERE r.state = 'consumed' AND r.consumed_at >= @fromUtc AND r.consumed_at < @toUtc
      AND o.order_status <> 'cancelled'
    GROUP BY r.voucher_id
)
, Ranked AS (
    SELECT TOP (5) v.voucher_id, v.code, v.status, v.usage_limit, p.uses,
           SUM(p.uses) OVER () AS total_uses,
           CONVERT(VARCHAR(40), SUM(p.discount) OVER ()) AS total_discount
    FROM PeriodUsage AS p JOIN dbo.vouchers AS v ON v.voucher_id = p.voucher_id
    ORDER BY p.uses DESC, v.code
), Lifetime AS (
    SELECT r.voucher_id, COUNT_BIG(*) AS used_count
    FROM dbo.voucher_redemptions AS r
    WHERE r.state IN ('reserved', 'consumed')
    GROUP BY r.voucher_id
)
SELECT ranked.*, lifetime.used_count
FROM Ranked AS ranked JOIN Lifetime AS lifetime ON lifetime.voucher_id = ranked.voucher_id
ORDER BY ranked.uses DESC, ranked.code;

SELECT rating, COUNT(*) AS reviews, SUM(CASE WHEN NULLIF(LTRIM(RTRIM(admin_reply)), N'') IS NULL THEN 1 ELSE 0 END) AS unanswered
FROM dbo.reviews
WHERE created_at >= @fromUtc AND created_at < @toUtc AND status = 'visible'
GROUP BY rating;
