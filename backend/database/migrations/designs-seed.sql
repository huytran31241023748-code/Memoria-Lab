-- Tạo bản nháp Studio thử cho khách A và sản phẩm 7, có thể chạy lại.
-- Giữ dữ liệu người dùng, sản phẩm, mẫu, tệp và trang kỷ niệm đã có; chỉ tạo dữ liệu bản nháp.
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
   OR OBJECT_ID(N'dbo.products', N'U') IS NULL
   OR OBJECT_ID(N'dbo.templates', N'U') IS NULL
   OR OBJECT_ID(N'dbo.template_products', N'U') IS NULL
   OR OBJECT_ID(N'dbo.designs', N'U') IS NULL
   OR OBJECT_ID(N'dbo.design_versions', N'U') IS NULL
    THROW 52010, N'Run the approved baseline and prerequisite module scripts first.', 1;

DECLARE @user_id INT;
DECLARE @product_id INT;
DECLARE @template_id INT;
DECLARE @physical_size VARCHAR(20);
DECLARE @design_id INT;
DECLARE @version_id INT;
DECLARE @new_design TABLE (design_id INT);
DECLARE @new_version TABLE (version_id INT);

SELECT @user_id = user_id
FROM dbo.users
WHERE email = 'khach.a@example.test'
  AND role = 'customer'
  AND status = 'active';

IF @user_id IS NULL
    THROW 52011, N'Active Customer A (khach.a@example.test) is required.', 1;

SELECT @product_id = product_id FROM dbo.products WHERE product_id = 7;
IF @product_id IS NULL
BEGIN
    PRINT N'SKIPPED: product 7 is absent; no Studio fixture was inserted.';
    RETURN;
END;

-- Schema ban đầu yêu cầu design_versions.template_id có giá trị và tham chiếu bảng templates.
-- Chỉ dùng mẫu đã nạp. Dừng khi thiếu mẫu để giữ đúng quan hệ khóa ngoại.
SELECT TOP (1)
    @template_id = t.template_id,
    @physical_size = t.physical_size
FROM dbo.templates AS t
JOIN dbo.template_products AS tp ON tp.template_id = t.template_id
WHERE t.template_code = 'TPL-QR-01'
  AND t.is_active = 1
  AND tp.product_id = @product_id
ORDER BY t.template_version DESC, t.template_id DESC;

IF @template_id IS NULL
BEGIN
    PRINT N'SKIPPED: active TPL-QR-01 for product 7 is absent; baseline requires a real template_id.';
    RETURN;
END;

DECLARE @canvas_config_json NVARCHAR(MAX) =
N'{
  "source_images": [
    {"slot_index": 1, "file_id": null, "filter": "none"},
    {"slot_index": 2, "file_id": null, "filter": "warm"},
    {"slot_index": 3, "file_id": null, "filter": "none"}
  ],
  "image_transforms": [
    {"slot_index": 1, "x": 40, "y": 40, "width": 320, "height": 190, "crop": {"x": 0, "y": 0, "width": 1, "height": 1}, "rotation": 0, "z_index": 1},
    {"slot_index": 2, "x": 40, "y": 260, "width": 320, "height": 190, "crop": {"x": 0, "y": 0, "width": 1, "height": 1}, "rotation": 0, "z_index": 2},
    {"slot_index": 3, "x": 40, "y": 480, "width": 320, "height": 190, "crop": {"x": 0, "y": 0, "width": 1, "height": 1}, "rotation": 0, "z_index": 3}
  ],
  "text_layers": [
    {"content": "MEMORIA_STUDIO_SEED_V1", "zone": "caption", "font_family": "Be Vietnam Pro", "font_size": 20, "color": "#392F32", "x": 40, "y": 700, "rotation": 0, "z_index": 4}
  ],
  "sticker_layers": [],
  "background": {"type": "color", "value": "#F7EEE8"},
  "locked_zones": [
    {"id": "qr", "x": 80, "y": 780, "width": 296, "height": 296, "locked": true}
  ],
  "qr_zone": {"enabled": true, "x": 80, "y": 780, "width": 296, "height": 296, "locked": true}
}';

IF ISJSON(@canvas_config_json) <> 1
    THROW 52012, N'Studio fixture canvas_config_json is invalid.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF NOT EXISTS (
      SELECT 1
      FROM dbo.designs AS d WITH (UPDLOCK, HOLDLOCK)
      JOIN dbo.design_versions AS v WITH (UPDLOCK, HOLDLOCK) ON v.design_id = d.design_id
      WHERE d.user_id = @user_id
        AND d.product_id = @product_id
        AND d.combo_group_id IS NULL
        AND v.template_id = @template_id
        AND JSON_VALUE(v.canvas_config_json, '$.text_layers[0].content') = N'MEMORIA_STUDIO_SEED_V1'
        AND v.version_no = 1
    )
    BEGIN
        INSERT INTO dbo.designs (user_id, product_id, combo_group_id)
        OUTPUT INSERTED.design_id INTO @new_design(design_id)
        VALUES (@user_id, @product_id, NULL);
        SELECT @design_id = design_id FROM @new_design;

        INSERT INTO dbo.design_versions (
            design_id, version_no, template_id, physical_size,
            canvas_config_json, preview_file_id, print_file_id
        )
        OUTPUT INSERTED.version_id INTO @new_version(version_id)
        VALUES (
            @design_id, 1, @template_id, @physical_size,
            @canvas_config_json, NULL, NULL
        );
        SELECT @version_id = version_id FROM @new_version;
    END;

    IF @design_id IS NULL
    BEGIN
      SELECT TOP (1) @design_id = d.design_id, @version_id = v.version_id
    FROM dbo.designs AS d WITH (UPDLOCK, HOLDLOCK)
    JOIN dbo.design_versions AS v ON v.design_id = d.design_id
    WHERE d.user_id = @user_id
      AND d.product_id = @product_id
      AND d.combo_group_id IS NULL
      AND v.template_id = @template_id
      AND JSON_VALUE(v.canvas_config_json, '$.text_layers[0].content') = N'MEMORIA_STUDIO_SEED_V1'
      AND v.version_no = 1;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

SELECT
    d.design_id,
    d.user_id,
    d.product_id,
    d.combo_group_id,
    v.version_id,
    v.version_no,
    v.template_id,
    v.physical_size,
    v.canvas_config_json,
    v.preview_file_id,
    v.print_file_id
FROM dbo.designs AS d
JOIN dbo.design_versions AS v ON v.design_id = d.design_id
WHERE d.design_id = @design_id
  AND v.version_id = @version_id;
