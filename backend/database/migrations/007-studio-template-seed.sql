-- Điều kiện chạy: đã chạy create-tables.sql, verify-schema.sql và seed.sql.
-- Lượt thử trên MemoriaLab_SeedTest: nạp 7 mẫu v1 và 9 liên kết sản phẩm.
-- Chạy lặp trên MemoriaLab_Local: giữ nguyên 7 mẫu và 9 liên kết.
-- SP8: thành phần 1 dùng TPL-PS-01, thành phần 2 dùng TPL-FR-01.
-- Phạm vi seed: cấu hình template và liên kết sản phẩm.
-- Ảnh preview và dữ liệu assets sẽ bổ sung khi có file hợp lệ.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @config_json NVARCHAR(MAX) = N'{
  "source_images": [
    {"slot_index":1,"file_id":null,"filter":"Gốc"},
    {"slot_index":2,"file_id":null,"filter":"Gốc"},
    {"slot_index":3,"file_id":null,"filter":"Gốc"}
  ],
  "image_transforms": [
    {"slot_index":1,"x":36,"y":36,"width":519,"height":442.6666666666667,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1},
    {"slot_index":2,"x":36,"y":499.6666666666667,"width":519,"height":442.6666666666667,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":2},
    {"slot_index":3,"x":36,"y":963.3333333333334,"width":519,"height":442.6666666666667,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":3}
  ],
  "text_layers":[],
  "sticker_layers":[],
  "background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},
  "locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":519,"height":1700,"locked":true}],
  "qr_zone":{"enabled":true,"x":259,"y":1440,"width":296,"height":296,"locked":true}
}';

DECLARE @template_id INT;

BEGIN TRY
    BEGIN TRANSACTION;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.product_components
        WHERE product_id = 7 AND component_no = 1
    )
        THROW 51701, N'Thiếu SP7 thành phần 1. Hãy chạy seed baseline trước.', 1;

    SELECT @template_id = template_id
    FROM dbo.templates WITH (UPDLOCK, HOLDLOCK)
    WHERE template_code = 'TPL-QR-01' AND template_version = 1;

    IF @template_id IS NULL
    BEGIN
        INSERT INTO dbo.templates (
            template_code, template_version, name, physical_size,
            config_json, preview_file_id, is_active
        )
        VALUES (
            'TPL-QR-01', 1, N'Photostrip kèm vùng QR', '5x15',
            @config_json, NULL, 1
        );

        SET @template_id = CONVERT(INT, SCOPE_IDENTITY());
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.template_products
        WHERE template_id = @template_id
          AND product_id = 7
          AND component_no = 1
    )
        INSERT INTO dbo.template_products (template_id, product_id, component_no)
        VALUES (@template_id, 7, 1);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @config_json NVARCHAR(MAX) = N'{
  "source_images": [
    {"slot_index":1,"file_id":null,"filter":"Gốc"},
    {"slot_index":2,"file_id":null,"filter":"Gốc"},
    {"slot_index":3,"file_id":null,"filter":"Gốc"},
    {"slot_index":4,"file_id":null,"filter":"Gốc"}
  ],
  "image_transforms": [
    {"slot_index":1,"x":36,"y":36,"width":519,"height":409.25,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1},
    {"slot_index":2,"x":36,"y":466.25,"width":519,"height":409.25,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":2},
    {"slot_index":3,"x":36,"y":896.5,"width":519,"height":409.25,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":3},
    {"slot_index":4,"x":36,"y":1326.75,"width":519,"height":409.25,
     "crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":4}
  ],
  "text_layers":[],
  "sticker_layers":[],
  "background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},
  "locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":519,"height":1700,"locked":true}],
  "qr_zone":null
}';

DECLARE @template_id INT;

BEGIN TRY
    BEGIN TRANSACTION;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.product_components
        WHERE product_id = 2 AND component_no = 1
    )
        THROW 51702, N'Thiếu SP2 thành phần 1. Hãy chạy seed baseline trước.', 1;

    SELECT @template_id = template_id
    FROM dbo.templates WITH (UPDLOCK, HOLDLOCK)
    WHERE template_code = 'TPL-PS-02' AND template_version = 1;

    IF @template_id IS NULL
    BEGIN
        INSERT INTO dbo.templates (
            template_code, template_version, name, physical_size,
            config_json, preview_file_id, is_active
        )
        VALUES (
            'TPL-PS-02', 1, N'Photostrip chủ đề 1×4', '5x15',
            @config_json, NULL, 1
        );

        SET @template_id = CONVERT(INT, SCOPE_IDENTITY());
    END;

    IF NOT EXISTS (
        SELECT 1
        FROM dbo.template_products
        WHERE template_id = @template_id
          AND product_id = 2
          AND component_no = 1
    )
        INSERT INTO dbo.template_products (template_id, product_id, component_no)
        VALUES (@template_id, 2, 1);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @templates TABLE (
    template_code VARCHAR(64) PRIMARY KEY,
    name NVARCHAR(200),
    physical_size VARCHAR(20),
    config_json NVARCHAR(MAX)
);

INSERT INTO @templates (template_code, name, physical_size, config_json)
VALUES
    (N'TPL-PS-01', N'Photostrip 1x3', N'5x15', N'{"source_images":[{"slot_index":1,"file_id":null,"filter":"Gốc"},{"slot_index":2,"file_id":null,"filter":"Gốc"},{"slot_index":3,"file_id":null,"filter":"Gốc"}],"image_transforms":[{"slot_index":1,"x":36,"y":36,"width":519,"height":552.6666666666666,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1},{"slot_index":2,"x":36,"y":609.6666666666666,"width":519,"height":552.6666666666666,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":2},{"slot_index":3,"x":36,"y":1183.3333333333333,"width":519,"height":552.6666666666666,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":3}],"text_layers":[],"sticker_layers":[],"background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},"locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":519,"height":1700,"locked":true}],"qr_zone":null}'),
    (N'TPL-PC-01', N'Postcard 2x2', N'10x15', N'{"source_images":[{"slot_index":1,"file_id":null,"filter":"Gốc"},{"slot_index":2,"file_id":null,"filter":"Gốc"},{"slot_index":3,"file_id":null,"filter":"Gốc"},{"slot_index":4,"file_id":null,"filter":"Gốc"}],"image_transforms":[{"slot_index":1,"x":36,"y":36,"width":534,"height":829.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1},{"slot_index":2,"x":611,"y":36,"width":534,"height":829.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":2},{"slot_index":3,"x":36,"y":906.5,"width":534,"height":829.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":3},{"slot_index":4,"x":611,"y":906.5,"width":534,"height":829.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":4}],"text_layers":[],"sticker_layers":[],"background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},"locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":1109,"height":1700,"locked":true}],"qr_zone":null}'),
    (N'TPL-FR-01', N'Anh trong khung', N'10x15', N'{"source_images":[{"slot_index":1,"file_id":null,"filter":"Gốc"}],"image_transforms":[{"slot_index":1,"x":36,"y":36,"width":1109,"height":1700,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1}],"text_layers":[],"sticker_layers":[],"background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},"locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":1109,"height":1700,"locked":true}],"qr_zone":null}'),
    (N'TPL-CD-01', N'Thiep ky niem', N'A5', N'{"source_images":[{"slot_index":1,"file_id":null,"filter":"Gốc"}],"image_transforms":[{"slot_index":1,"x":36,"y":36,"width":1676,"height":2408,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1}],"text_layers":[],"sticker_layers":[],"background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},"locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":1676,"height":2408,"locked":true}],"qr_zone":null}'),
    (N'TPL-SB-01', N'Scrapbook A5', N'A5', N'{"source_images":[{"slot_index":1,"file_id":null,"filter":"Gốc"},{"slot_index":2,"file_id":null,"filter":"Gốc"},{"slot_index":3,"file_id":null,"filter":"Gốc"},{"slot_index":4,"file_id":null,"filter":"Gốc"}],"image_transforms":[{"slot_index":1,"x":36,"y":36,"width":807.5,"height":1173.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1},{"slot_index":2,"x":904.5,"y":36,"width":807.5,"height":1173.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":2},{"slot_index":3,"x":36,"y":1270.5,"width":807.5,"height":1173.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":3},{"slot_index":4,"x":904.5,"y":1270.5,"width":807.5,"height":1173.5,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":4}],"text_layers":[],"sticker_layers":[],"background":{"type":"color","value":"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"},"locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":1676,"height":2408,"locked":true}],"qr_zone":null}');

DECLARE @links TABLE (
    template_code VARCHAR(64),
    product_id INT,
    component_no TINYINT,
    PRIMARY KEY (template_code, product_id, component_no)
);

INSERT INTO @links (template_code, product_id, component_no)
VALUES
    ('TPL-PS-01', 1, 1),
    ('TPL-PC-01', 3, 1),
    ('TPL-FR-01', 4, 1),
    ('TPL-CD-01', 5, 1),
    ('TPL-SB-01', 6, 1),
    ('TPL-PS-01', 8, 1),
    ('TPL-FR-01', 8, 2);

BEGIN TRY
    BEGIN TRANSACTION;

    IF EXISTS (
        SELECT 1
        FROM @links AS l
        LEFT JOIN dbo.product_components AS pc
          ON pc.product_id = l.product_id
         AND pc.component_no = l.component_no
        WHERE pc.product_id IS NULL
    )
        THROW 51703, N'Missing product component. Run the baseline seed first.', 1;

    INSERT INTO dbo.templates (
        template_code, template_version, name, physical_size,
        config_json, preview_file_id, is_active
    )
    SELECT s.template_code, 1, s.name, s.physical_size, s.config_json, NULL, 1
    FROM @templates AS s
    WHERE NOT EXISTS (
        SELECT 1
        FROM dbo.templates AS t WITH (UPDLOCK, HOLDLOCK)
        WHERE t.template_code = s.template_code AND t.template_version = 1
    );

    INSERT INTO dbo.template_products (template_id, product_id, component_no)
    SELECT t.template_id, l.product_id, l.component_no
    FROM @links AS l
    JOIN dbo.templates AS t
      ON t.template_code = l.template_code AND t.template_version = 1
    WHERE NOT EXISTS (
        SELECT 1
        FROM dbo.template_products AS tp WITH (UPDLOCK, HOLDLOCK)
        WHERE tp.template_id = t.template_id
          AND tp.product_id = l.product_id
          AND tp.component_no = l.component_no
    );

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;