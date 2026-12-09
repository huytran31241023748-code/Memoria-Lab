# Cấu trúc SQL baseline — Huy, 09/12/2026
Nguồn thực thi: `backend/database/create-tables.sql`; seed demo: `backend/database/seed.sql`; đối chiếu metadata: `backend/database/verify-schema.sql`. 46 bảng, 377 cột. Chưa có bằng chứng đã chạy SQL Server/Azure trong lượt xây dựng này.
Đây là bản mô tả cấu trúc của baseline, không tuyên bố đã nghiệm thu 46 chức năng. Bản ERD GĐ1 của Yến giữ nguyên để đối chiếu lịch sử.

## users

| Cột | Khai báo SQL |
| --- | --- |
| `user_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `email` | `VARCHAR(254) COLLATE Latin1_General_100_BIN2 NOT NULL` |
| `password_hash` | `VARCHAR(255) NOT NULL` |
| `role` | `VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT 'customer'` |
| `display_name` | `NVARCHAR(200) NOT NULL` |
| `phone` | `VARCHAR(10) NULL` |
| `status` | `VARCHAR(16) COLLATE Latin1_General_100_BIN2 NOT NULL DEFAULT 'active'` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `updated_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## login_attempts

| Cột | Khai báo SQL |
| --- | --- |
| `attempt_key` | `CHAR(64) COLLATE Latin1_General_100_BIN2 NOT NULL PRIMARY KEY` |
| `failure_count` | `INT NOT NULL` |
| `window_started_at` | `DATETIME2 NOT NULL` |
| `blocked_until` | `DATETIME2 NULL` |

## auth_sessions

| Cột | Khai báo SQL |
| --- | --- |
| `session_token_hash` | `BINARY(32) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `created_at` | `DATETIME2 NOT NULL` |
| `expires_at` | `DATETIME2 NOT NULL` |
| `absolute_expires_at` | `DATETIME2 NOT NULL` |
| `revoked_at` | `DATETIME2 NULL` |

## password_reset_requests

| Cột | Khai báo SQL |
| --- | --- |
| `token_hash` | `BINARY(32) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `created_at` | `DATETIME2 NOT NULL` |
| `expires_at` | `DATETIME2 NOT NULL` |
| `used_at` | `DATETIME2 NULL` |

## products

| Cột | Khai báo SQL |
| --- | --- |
| `product_id` | `INT NOT NULL PRIMARY KEY` |
| `category_code` | `VARCHAR(32) NOT NULL` |
| `name` | `NVARCHAR(200) NOT NULL` |
| `base_price` | `DECIMAL(19,0) NOT NULL` |
| `description` | `NVARCHAR(MAX) NOT NULL` |
| `specs_json` | `NVARCHAR(MAX) NOT NULL` |
| `detail_description_json` | `NVARCHAR(MAX) NOT NULL` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## product_components

| Cột | Khai báo SQL |
| --- | --- |
| `product_id` | `INT NOT NULL` |
| `component_no` | `TINYINT NOT NULL` |
| `name` | `NVARCHAR(200) NOT NULL` |
| `physical_size` | `VARCHAR(20) NOT NULL` |
| `layout` | `VARCHAR(32) NOT NULL` |
| `min_photos` | `INT NOT NULL` |
| `max_photos` | `INT NOT NULL` |
| `has_qr` | `BIT NOT NULL DEFAULT 0` |

## product_images

| Cột | Khai báo SQL |
| --- | --- |
| `image_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `product_id` | `INT NOT NULL` |
| `image_path` | `NVARCHAR(512) NOT NULL` |
| `role` | `VARCHAR(16) NOT NULL` |
| `sort_no` | `INT NOT NULL` |

## product_options

| Cột | Khai báo SQL |
| --- | --- |
| `product_id` | `INT NOT NULL` |
| `option_code` | `VARCHAR(64) NOT NULL` |
| `label` | `NVARCHAR(200) NOT NULL` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## product_option_values

| Cột | Khai báo SQL |
| --- | --- |
| `product_id` | `INT NOT NULL` |
| `option_code` | `VARCHAR(64) NOT NULL` |
| `value_code` | `VARCHAR(64) NOT NULL` |
| `label` | `NVARCHAR(200) NOT NULL` |
| `surcharge` | `DECIMAL(19,0) NOT NULL DEFAULT 0` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## files

| Cột | Khai báo SQL |
| --- | --- |
| `file_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `purpose` | `VARCHAR(16) NOT NULL` |
| `storage_key` | `NVARCHAR(512) NOT NULL` |
| `mime_type` | `VARCHAR(100) NOT NULL` |
| `size_bytes` | `BIGINT NOT NULL` |
| `width` | `INT NULL` |
| `height` | `INT NULL` |
| `status` | `VARCHAR(20) NOT NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `deleted_at` | `DATETIME2 NULL` |

## templates

| Cột | Khai báo SQL |
| --- | --- |
| `template_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `template_code` | `VARCHAR(64) NOT NULL` |
| `template_version` | `INT NOT NULL` |
| `name` | `NVARCHAR(200) NOT NULL` |
| `physical_size` | `VARCHAR(20) NOT NULL` |
| `config_json` | `NVARCHAR(MAX) NOT NULL` |
| `preview_file_id` | `INT NULL` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## template_products

| Cột | Khai báo SQL |
| --- | --- |
| `template_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |
| `component_no` | `TINYINT NOT NULL` |

## assets

| Cột | Khai báo SQL |
| --- | --- |
| `asset_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `code` | `VARCHAR(64) NOT NULL` |
| `type` | `VARCHAR(20) NOT NULL` |
| `name` | `NVARCHAR(200) NOT NULL` |
| `file_id` | `INT NOT NULL` |
| `license_source` | `NVARCHAR(1000) NOT NULL` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## combo_groups

| Cột | Khai báo SQL |
| --- | --- |
| `combo_group_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## designs

| Cột | Khai báo SQL |
| --- | --- |
| `design_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |
| `combo_group_id` | `INT NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## design_versions

| Cột | Khai báo SQL |
| --- | --- |
| `version_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `design_id` | `INT NOT NULL` |
| `version_no` | `INT NOT NULL` |
| `template_id` | `INT NOT NULL` |
| `physical_size` | `VARCHAR(20) NOT NULL` |
| `canvas_config_json` | `NVARCHAR(MAX) NOT NULL` |
| `preview_file_id` | `INT NULL` |
| `print_file_id` | `INT NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## design_version_assets

| Cột | Khai báo SQL |
| --- | --- |
| `version_id` | `INT NOT NULL` |
| `asset_id` | `INT NOT NULL` |

## memories

| Cột | Khai báo SQL |
| --- | --- |
| `memory_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `owner_user_id` | `INT NOT NULL` |
| `design_id` | `INT NOT NULL` |
| `public_code` | `VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL` |
| `message` | `NVARCHAR(500) NOT NULL DEFAULT N''` |
| `share_status` | `VARCHAR(16) NOT NULL DEFAULT 'draft'` |
| `locked_reason` | `VARCHAR(32) NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `updated_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `first_activated_at` | `DATETIME2 NULL` |
| `expires_at` | `DATETIME2 NULL` |

## memory_photos

| Cột | Khai báo SQL |
| --- | --- |
| `memory_id` | `INT NOT NULL` |
| `file_id` | `INT NOT NULL` |
| `sort_no` | `TINYINT NOT NULL` |

## cart_items

| Cột | Khai báo SQL |
| --- | --- |
| `cart_item_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |
| `options_json` | `NVARCHAR(MAX) NOT NULL` |
| `customization_hash` | `BINARY(32) NOT NULL` |
| `quantity` | `INT NOT NULL` |
| `design_id` | `INT NULL` |
| `version_id` | `INT NULL` |
| `combo_group_id` | `INT NULL` |
| `preview_file_id` | `INT NULL` |
| `memory_id` | `INT NULL` |
| `personal_note` | `NVARCHAR(1000) NOT NULL DEFAULT N''` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `updated_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## cart_item_components

| Cột | Khai báo SQL |
| --- | --- |
| `cart_item_id` | `INT NOT NULL` |
| `component_no` | `TINYINT NOT NULL` |
| `design_id` | `INT NOT NULL` |
| `version_id` | `INT NOT NULL` |

## vouchers

| Cột | Khai báo SQL |
| --- | --- |
| `voucher_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `code` | `VARCHAR(64) NOT NULL` |
| `type` | `VARCHAR(16) NOT NULL` |
| `value` | `DECIMAL(19,2) NOT NULL` |
| `min_order` | `DECIMAL(19,0) NOT NULL DEFAULT 0` |
| `max_discount` | `DECIMAL(19,0) NULL` |
| `start_at` | `DATETIME2 NOT NULL` |
| `end_at` | `DATETIME2 NOT NULL` |
| `scope` | `VARCHAR(16) NOT NULL` |
| `usage_limit` | `INT NULL` |
| `per_user_limit` | `INT NULL` |
| `status` | `VARCHAR(16) NOT NULL DEFAULT 'active'` |

## voucher_products

| Cột | Khai báo SQL |
| --- | --- |
| `voucher_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |

## orders

| Cột | Khai báo SQL |
| --- | --- |
| `order_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `order_code` | `VARCHAR(64) NOT NULL` |
| `user_id` | `INT NOT NULL` |
| `order_status` | `VARCHAR(32) NOT NULL` |
| `payment_method` | `VARCHAR(10) NOT NULL` |
| `payment_status` | `VARCHAR(24) NOT NULL DEFAULT 'unpaid'` |
| `payment_status_updated_at` | `DATETIME2 NULL` |
| `payment_due_at` | `DATETIME2 NULL` |
| `recipient_name` | `NVARCHAR(200) NOT NULL` |
| `recipient_phone` | `VARCHAR(10) NOT NULL` |
| `province_code` | `VARCHAR(10) NOT NULL` |
| `province` | `NVARCHAR(200) NOT NULL` |
| `district` | `NVARCHAR(200) NULL` |
| `ward` | `NVARCHAR(200) NOT NULL` |
| `address_detail` | `NVARCHAR(510) NOT NULL` |
| `delivery_note` | `NVARCHAR(255) NULL` |
| `customer_note` | `NVARCHAR(500) NULL` |
| `subtotal` | `DECIMAL(19,0) NOT NULL` |
| `voucher_id` | `INT NULL` |
| `voucher_code` | `VARCHAR(64) NULL` |
| `voucher_type_snapshot` | `VARCHAR(16) NULL` |
| `voucher_value_snapshot` | `DECIMAL(19,2) NULL` |
| `discount_total` | `DECIMAL(19,0) NOT NULL DEFAULT 0` |
| `shipping_zone` | `VARCHAR(10) NOT NULL` |
| `rate_version` | `VARCHAR(20) NOT NULL` |
| `shipping_fee` | `DECIMAL(19,0) NOT NULL` |
| `grand_total` | `DECIMAL(19,0) NOT NULL` |
| `cancel_reason` | `NVARCHAR(1000) NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `updated_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## order_items

| Cột | Khai báo SQL |
| --- | --- |
| `order_item_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `order_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |
| `product_name_snapshot` | `NVARCHAR(200) NOT NULL` |
| `spec_snapshot` | `NVARCHAR(MAX) NOT NULL` |
| `options_snapshot` | `NVARCHAR(MAX) NOT NULL` |
| `unit_price` | `DECIMAL(19,0) NOT NULL` |
| `surcharge_per_unit` | `DECIMAL(19,0) NOT NULL DEFAULT 0` |
| `quantity` | `INT NOT NULL` |
| `line_total` | `DECIMAL(19,0) NOT NULL` |
| `design_id` | `INT NULL` |
| `version_id` | `INT NULL` |
| `combo_group_id` | `INT NULL` |
| `memory_id` | `INT NULL` |
| `personal_note` | `NVARCHAR(1000) NOT NULL DEFAULT N''` |
| `design_status` | `VARCHAR(24) NULL` |
| `admin_feedback` | `NVARCHAR(1000) NULL` |
| `reviewed_by` | `INT NULL` |
| `reviewed_at` | `DATETIME2 NULL` |

## order_item_components

| Cột | Khai báo SQL |
| --- | --- |
| `order_item_id` | `INT NOT NULL` |
| `component_no` | `TINYINT NOT NULL` |
| `design_id` | `INT NOT NULL` |
| `version_id` | `INT NOT NULL` |
| `design_status` | `VARCHAR(24) NULL` |
| `admin_feedback` | `NVARCHAR(1000) NULL` |
| `reviewed_by` | `INT NULL` |
| `reviewed_at` | `DATETIME2 NULL` |

## voucher_redemptions

| Cột | Khai báo SQL |
| --- | --- |
| `voucher_id` | `INT NOT NULL` |
| `order_id` | `INT NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `state` | `VARCHAR(16) NOT NULL` |
| `reserved_at` | `DATETIME2 NOT NULL` |
| `consumed_at` | `DATETIME2 NULL` |
| `released_at` | `DATETIME2 NULL` |

## order_status_history

| Cột | Khai báo SQL |
| --- | --- |
| `history_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `order_id` | `INT NOT NULL` |
| `order_item_id` | `INT NULL` |
| `from_status` | `VARCHAR(32) NULL` |
| `to_status` | `VARCHAR(32) NOT NULL` |
| `actor_type` | `VARCHAR(16) NOT NULL` |
| `actor_user_id` | `INT NULL` |
| `reason` | `NVARCHAR(1000) NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## order_item_version_history

| Cột | Khai báo SQL |
| --- | --- |
| `history_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `order_item_id` | `INT NOT NULL` |
| `component_no` | `TINYINT NULL` |
| `old_version_id` | `INT NOT NULL` |
| `new_version_id` | `INT NOT NULL` |
| `actor_user_id` | `INT NOT NULL` |
| `reason` | `NVARCHAR(1000) NOT NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## refunds

| Cột | Khai báo SQL |
| --- | --- |
| `refund_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `order_id` | `INT NOT NULL` |
| `attempt_id` | `INT NULL` |
| `amount` | `DECIMAL(19,0) NOT NULL` |
| `status` | `VARCHAR(24) NOT NULL` |
| `reason` | `NVARCHAR(1000) NOT NULL` |
| `requested_by` | `INT NOT NULL` |
| `requested_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `confirmed_by` | `INT NULL` |
| `confirmed_at` | `DATETIME2 NULL` |
| `evidence_ref` | `NVARCHAR(512) NULL` |

## reviews

| Cột | Khai báo SQL |
| --- | --- |
| `review_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |
| `order_item_id` | `INT NOT NULL` |
| `rating` | `TINYINT NOT NULL` |
| `comment` | `NVARCHAR(MAX) NOT NULL` |
| `status` | `VARCHAR(20) NOT NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `updated_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |

## email_outbox

| Cột | Khai báo SQL |
| --- | --- |
| `email_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `order_id` | `INT NULL` |
| `event_key` | `VARCHAR(128) COLLATE Latin1_General_100_BIN2 NOT NULL` |
| `kind` | `VARCHAR(32) NOT NULL` |
| `status` | `VARCHAR(16) NOT NULL DEFAULT 'pending'` |
| `attempts` | `INT NOT NULL DEFAULT 0` |
| `last_error` | `NVARCHAR(512) NULL` |
| `created_at` | `DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()` |
| `sent_at` | `DATETIME2 NULL` |

## product_views

| Cột | Khai báo SQL |
| --- | --- |
| `user_id` | `INT NOT NULL` |
| `product_id` | `INT NOT NULL` |
| `last_viewed_at` | `DATETIME2 NOT NULL` |
| `view_count` | `INT NOT NULL` |

## product_relations

| Cột | Khai báo SQL |
| --- | --- |
| `product_id` | `INT NOT NULL` |
| `related_product_id` | `INT NOT NULL` |
| `relation_type` | `VARCHAR(32) NOT NULL` |
| `sort_no` | `INT NOT NULL` |

## product_promotions

| Cột | Khai báo SQL |
| --- | --- |
| `promotion_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `product_id` | `INT NOT NULL` |
| `sale_price` | `DECIMAL(19,0) NOT NULL` |
| `start_at` | `DATETIME2 NOT NULL` |
| `end_at` | `DATETIME2 NOT NULL` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## banners

| Cột | Khai báo SQL |
| --- | --- |
| `banner_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `title` | `NVARCHAR(200) NOT NULL` |
| `image_path` | `NVARCHAR(512) NOT NULL` |
| `target_url` | `NVARCHAR(1000) NULL` |
| `sort_no` | `INT NOT NULL` |
| `start_at` | `DATETIME2 NULL` |
| `end_at` | `DATETIME2 NULL` |
| `is_active` | `BIT NOT NULL DEFAULT 1` |

## addresses

| Cột | Khai báo SQL |
| --- | --- |
| `address_id` | `INT IDENTITY(1,1) NOT NULL PRIMARY KEY` |
| `user_id` | `INT NOT NULL` |
| `recipient_name` | `NVARCHAR(200) NOT NULL` |
| `phone` | `VARCHAR(10) NOT NULL` |
| `province_code` | `VARCHAR(10) NOT NULL` |
| `district` | `NVARCHAR(200) NULL` |
| `ward` | `NVARCHAR(200) NOT NULL` |
| `detail` | `NVARCHAR(510) NOT NULL` |
| `is_default` | `BIT NOT NULL DEFAULT 0` |

## shipping_zones

| Cột | Khai báo SQL |
| --- | --- |
| `zone_code` | `VARCHAR(10)   NOT NULL CONSTRAINT PK_shipping_zones PRIMARY KEY` |
| `zone_name` | `NVARCHAR(100) NOT NULL` |
| `description` | `NVARCHAR(255) NULL` |
| `created_at` | `DATETIME2(3)  NOT NULL CONSTRAINT DF_shipping_zones_created_at DEFAULT SYSUTCDATETIME()` |

## provinces

| Cột | Khai báo SQL |
| --- | --- |
| `province_code` | `VARCHAR(10)   NOT NULL CONSTRAINT PK_provinces PRIMARY KEY` |
| `name` | `NVARCHAR(100) NOT NULL CONSTRAINT UQ_provinces_name UNIQUE` |
| `zone_code` | `VARCHAR(10)   NOT NULL CONSTRAINT FK_provinces_zone REFERENCES dbo.shipping_zones(zone_code)` |

## shipping_rates

| Cột | Khai báo SQL |
| --- | --- |
| `rate_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipping_rates PRIMARY KEY` |
| `zone_code` | `VARCHAR(10)    NOT NULL CONSTRAINT FK_shipping_rates_zone REFERENCES dbo.shipping_zones(zone_code)` |
| `rate_version` | `VARCHAR(20)    NOT NULL` |
| `fee` | `DECIMAL(19,0)  NOT NULL CONSTRAINT CK_shipping_rates_fee CHECK (fee >= 0)` |
| `surcharge` | `DECIMAL(19,0)  NULL     CONSTRAINT CK_shipping_rates_surcharge CHECK (surcharge IS NULL OR surcharge >= 0)` |
| `free_threshold` | `DECIMAL(19,0)  NULL     CONSTRAINT CK_shipping_rates_free_threshold CHECK (free_threshold IS NULL OR free_threshold >= 0)` |
| `approval_status` | `VARCHAR(20)    NOT NULL CONSTRAINT DF_shipping_rates_approval DEFAULT 'draft'` |
| `effective_from` | `DATETIME2(3)   NOT NULL` |
| `effective_to` | `DATETIME2(3)   NULL` |
| `approved_by` | `INT            NULL     CONSTRAINT FK_shipping_rates_approved_by REFERENCES dbo.users(user_id)` |
| `approved_at` | `DATETIME2(3)   NULL` |
| `updated_by` | `INT            NULL     CONSTRAINT FK_shipping_rates_updated_by REFERENCES dbo.users(user_id)` |
| `updated_at` | `DATETIME2(3)   NOT NULL CONSTRAINT DF_shipping_rates_updated_at DEFAULT SYSUTCDATETIME()` |

## cod_collections

| Cột | Khai báo SQL |
| --- | --- |
| `cod_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cod_collections PRIMARY KEY` |
| `order_id` | `INT            NOT NULL CONSTRAINT FK_cod_collections_order REFERENCES dbo.orders(order_id)` |
| `collection_status` | `VARCHAR(20)    NOT NULL CONSTRAINT DF_cod_collections_status DEFAULT 'not_collected'` |
| `collected_amount` | `DECIMAL(19,0)  NULL     CONSTRAINT CK_cod_collections_amount CHECK (collected_amount IS NULL OR collected_amount >= 0)` |
| `collected_at` | `DATETIME2(3)   NULL` |
| `confirmed_by` | `INT            NULL     CONSTRAINT FK_cod_collections_confirmed_by REFERENCES dbo.users(user_id)` |
| `confirmed_at` | `DATETIME2(3)   NULL` |
| `evidence_ref` | `NVARCHAR(255)  NULL` |
| `note` | `NVARCHAR(500)  NULL` |
| `created_at` | `DATETIME2(3)   NOT NULL CONSTRAINT DF_cod_collections_created_at DEFAULT SYSUTCDATETIME()` |

## payment_attempts

| Cột | Khai báo SQL |
| --- | --- |
| `attempt_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_payment_attempts PRIMARY KEY` |
| `order_id` | `INT            NOT NULL CONSTRAINT FK_payment_attempts_order REFERENCES dbo.orders(order_id)` |
| `attempt_no` | `INT            NOT NULL CONSTRAINT CK_payment_attempts_no CHECK (attempt_no >= 1)` |
| `provider` | `VARCHAR(10)    NOT NULL CONSTRAINT DF_payment_attempts_provider DEFAULT 'VNPAY'` |
| `environment` | `VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_attempts_environment CHECK (environment IN ('sandbox', 'production'))` |
| `txn_ref` | `VARCHAR(100)   NOT NULL CONSTRAINT UQ_payment_attempts_txn_ref UNIQUE` |
| `amount` | `DECIMAL(19,0)  NOT NULL CONSTRAINT CK_payment_attempts_amount CHECK (amount > 0)` |
| `currency` | `CHAR(3)        NOT NULL CONSTRAINT DF_payment_attempts_currency DEFAULT 'VND'` |
| `status` | `VARCHAR(20)    NOT NULL CONSTRAINT DF_payment_attempts_status DEFAULT 'pending'` |
| `created_at` | `DATETIME2(3)   NOT NULL` |
| `expires_at` | `DATETIME2(3)   NOT NULL` |
| `responded_at` | `DATETIME2(3)   NULL` |
| `gateway_txn_no` | `VARCHAR(50)    NULL` |
| `bank_code` | `VARCHAR(20)    NULL` |
| `response_code` | `VARCHAR(10)    NULL` |
| `transaction_status` | `VARCHAR(10)    NULL` |
| `response_message` | `NVARCHAR(255)  NULL` |
| `signature_valid` | `BIT            NULL` |
| `amount_matched` | `BIT            NULL` |
| `reconciliation_status` | `VARCHAR(20)    NOT NULL CONSTRAINT DF_payment_attempts_reconciliation DEFAULT 'not_required'` |
| `reconciliation_note` | `NVARCHAR(500)  NULL` |
| `reconciled_by` | `INT            NULL     CONSTRAINT FK_payment_attempts_reconciled_by REFERENCES dbo.users(user_id)` |
| `reconciled_at` | `DATETIME2(3)   NULL` |

## payment_events

| Cột | Khai báo SQL |
| --- | --- |
| `event_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_payment_events PRIMARY KEY` |
| `attempt_id` | `INT            NULL     CONSTRAINT FK_payment_events_attempt REFERENCES dbo.payment_attempts(attempt_id)` |
| `source` | `VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_events_source CHECK (source IN ('ipn', 'return', 'manual_query'))` |
| `received_at` | `DATETIME2(3)   NOT NULL CONSTRAINT DF_payment_events_received_at DEFAULT SYSUTCDATETIME()` |
| `raw_params` | `NVARCHAR(MAX)  NOT NULL CONSTRAINT CK_payment_events_raw_json CHECK (ISJSON(raw_params) = 1)` |
| `signature_valid` | `BIT            NOT NULL` |
| `processing_result` | `VARCHAR(20)    NOT NULL CONSTRAINT CK_payment_events_result CHECK (processing_result IN ('applied', 'duplicate', 'rejected'))` |
| `note` | `NVARCHAR(500)  NULL` |

## shipments

| Cột | Khai báo SQL |
| --- | --- |
| `shipment_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipments PRIMARY KEY` |
| `order_id` | `INT            NOT NULL CONSTRAINT FK_shipments_order REFERENCES dbo.orders(order_id)` |
| `status` | `VARCHAR(30)    NOT NULL CONSTRAINT DF_shipments_status DEFAULT 'not_ready'` |
| `carrier` | `NVARCHAR(50)   NULL` |
| `tracking_code` | `VARCHAR(50)    NULL` |
| `shipped_at` | `DATETIME2(3)   NULL` |
| `delivered_at` | `DATETIME2(3)   NULL` |
| `attempt_count` | `INT            NOT NULL CONSTRAINT DF_shipments_attempt_count DEFAULT 0` |
| `updated_by` | `INT            NULL     CONSTRAINT FK_shipments_updated_by REFERENCES dbo.users(user_id)` |
| `updated_at` | `DATETIME2(3)   NOT NULL CONSTRAINT DF_shipments_updated_at DEFAULT SYSUTCDATETIME()` |

## delivery_attempts

| Cột | Khai báo SQL |
| --- | --- |
| `delivery_attempt_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_delivery_attempts PRIMARY KEY` |
| `shipment_id` | `INT            NOT NULL CONSTRAINT FK_delivery_attempts_shipment REFERENCES dbo.shipments(shipment_id)` |
| `attempt_no` | `INT            NOT NULL CONSTRAINT CK_delivery_attempts_no CHECK (attempt_no >= 1)` |
| `attempted_at` | `DATETIME2(3)   NOT NULL` |
| `failure_reason` | `NVARCHAR(255)  NOT NULL` |
| `next_action` | `NVARCHAR(255)  NOT NULL` |
| `recorded_by` | `INT            NOT NULL CONSTRAINT FK_delivery_attempts_recorded_by REFERENCES dbo.users(user_id)` |
| `created_at` | `DATETIME2(3)   NOT NULL CONSTRAINT DF_delivery_attempts_created_at DEFAULT SYSUTCDATETIME()` |

## shipment_status_history

| Cột | Khai báo SQL |
| --- | --- |
| `history_id` | `INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_shipment_status_history PRIMARY KEY` |
| `shipment_id` | `INT            NOT NULL CONSTRAINT FK_shipment_history_shipment REFERENCES dbo.shipments(shipment_id)` |
| `from_status` | `VARCHAR(30)    NULL     CONSTRAINT CK_shipment_history_from CHECK (from_status IS NULL OR from_status IN ('not_ready', 'ready_to_ship', 'shipping', 'delivered', 'delivery_failed'))` |
| `to_status` | `VARCHAR(30)    NOT NULL CONSTRAINT CK_shipment_history_to CHECK (to_status IN ('not_ready', 'ready_to_ship', 'shipping', 'delivered', 'delivery_failed'))` |
| `actor_user_id` | `INT            NULL     CONSTRAINT FK_shipment_history_actor REFERENCES dbo.users(user_id)` |
| `reason` | `NVARCHAR(255)  NULL` |
| `created_at` | `DATETIME2(3)   NOT NULL CONSTRAINT DF_shipment_history_created_at DEFAULT SYSUTCDATETIME()` |

## Khóa và quan hệ

Khóa chính/UNIQUE/CHECK và toàn bộ tên FK thực thi nằm trong create-tables.sql; không dùng danh sách cột thay script. Các quan hệ lõi:

| Bảng con | Cột | Bảng cha | Cột cha |
| --- | --- | --- | --- |
| `auth_sessions` | `user_id` | `users` | `user_id` |
| `password_reset_requests` | `user_id` | `users` | `user_id` |
| `product_components` | `product_id` | `products` | `product_id` |
| `product_images` | `product_id` | `products` | `product_id` |
| `product_options` | `product_id` | `products` | `product_id` |
| `product_option_values` | `product_id,option_code` | `product_options` | `product_id,option_code` |
| `files` | `user_id` | `users` | `user_id` |
| `templates` | `preview_file_id` | `files` | `file_id` |
| `template_products` | `template_id` | `templates` | `template_id` |
| `template_products` | `product_id,component_no` | `product_components` | `product_id,component_no` |
| `assets` | `file_id` | `files` | `file_id` |
| `combo_groups` | `user_id` | `users` | `user_id` |
| `designs` | `user_id` | `users` | `user_id` |
| `designs` | `product_id` | `products` | `product_id` |
| `designs` | `combo_group_id` | `combo_groups` | `combo_group_id` |
| `design_versions` | `design_id` | `designs` | `design_id` |
| `design_versions` | `template_id` | `templates` | `template_id` |
| `design_versions` | `preview_file_id` | `files` | `file_id` |
| `design_versions` | `print_file_id` | `files` | `file_id` |
| `design_version_assets` | `version_id` | `design_versions` | `version_id` |
| `design_version_assets` | `asset_id` | `assets` | `asset_id` |
| `memories` | `owner_user_id` | `users` | `user_id` |
| `memories` | `design_id` | `designs` | `design_id` |
| `memory_photos` | `memory_id` | `memories` | `memory_id` |
| `memory_photos` | `file_id` | `files` | `file_id` |
| `cart_items` | `user_id` | `users` | `user_id` |
| `cart_items` | `product_id` | `products` | `product_id` |
| `cart_items` | `combo_group_id` | `combo_groups` | `combo_group_id` |
| `cart_items` | `memory_id` | `memories` | `memory_id` |
| `cart_items` | `design_id,version_id` | `design_versions` | `design_id,version_id` |
| `cart_items` | `preview_file_id` | `files` | `file_id` |
| `cart_item_components` | `cart_item_id` | `cart_items` | `cart_item_id` |
| `cart_item_components` | `design_id,version_id` | `design_versions` | `design_id,version_id` |
| `voucher_products` | `voucher_id` | `vouchers` | `voucher_id` |
| `voucher_products` | `product_id` | `products` | `product_id` |
| `orders` | `user_id` | `users` | `user_id` |
| `orders` | `voucher_id` | `vouchers` | `voucher_id` |
| `order_items` | `order_id` | `orders` | `order_id` |
| `order_items` | `product_id` | `products` | `product_id` |
| `order_items` | `combo_group_id` | `combo_groups` | `combo_group_id` |
| `order_items` | `memory_id` | `memories` | `memory_id` |
| `order_items` | `design_id,version_id` | `design_versions` | `design_id,version_id` |
| `order_items` | `reviewed_by` | `users` | `user_id` |
| `order_item_components` | `order_item_id` | `order_items` | `order_item_id` |
| `order_item_components` | `design_id,version_id` | `design_versions` | `design_id,version_id` |
| `order_item_components` | `reviewed_by` | `users` | `user_id` |
| `voucher_redemptions` | `voucher_id` | `vouchers` | `voucher_id` |
| `voucher_redemptions` | `order_id` | `orders` | `order_id` |
| `voucher_redemptions` | `user_id` | `users` | `user_id` |
| `order_status_history` | `order_id` | `orders` | `order_id` |
| `order_status_history` | `order_item_id` | `order_items` | `order_item_id` |
| `order_status_history` | `actor_user_id` | `users` | `user_id` |
| `order_item_version_history` | `order_item_id` | `order_items` | `order_item_id` |
| `order_item_version_history` | `old_version_id` | `design_versions` | `version_id` |
| `order_item_version_history` | `new_version_id` | `design_versions` | `version_id` |
| `order_item_version_history` | `actor_user_id` | `users` | `user_id` |
| `refunds` | `order_id` | `orders` | `order_id` |
| `refunds` | `attempt_id` | `payment_attempts` | `attempt_id` |
| `refunds` | `requested_by` | `users` | `user_id` |
| `refunds` | `confirmed_by` | `users` | `user_id` |
| `reviews` | `user_id` | `users` | `user_id` |
| `reviews` | `product_id` | `products` | `product_id` |
| `reviews` | `order_item_id` | `order_items` | `order_item_id` |
| `email_outbox` | `user_id` | `users` | `user_id` |
| `email_outbox` | `order_id` | `orders` | `order_id` |
| `product_views` | `user_id` | `users` | `user_id` |
| `product_views` | `product_id` | `products` | `product_id` |
| `product_relations` | `product_id` | `products` | `product_id` |
| `product_relations` | `related_product_id` | `products` | `product_id` |
| `product_promotions` | `product_id` | `products` | `product_id` |
| `addresses` | `user_id` | `users` | `user_id` |
| `addresses` | `province_code` | `provinces` | `province_code` |
| `orders` | `province_code` | `provinces` | `province_code` |
| `orders` | `shipping_zone` | `shipping_zones` | `zone_code` |
