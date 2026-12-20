-- Chạy sau migration 026–028 và sau khi tài nguyên assets/studio của repository đã được công bố.
-- Chạy trước trên cơ sở dữ liệu thử riêng; đặt @verify_only = 1 để chỉ kiểm tra, không ghi dữ liệu.
SET NOCOUNT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET XACT_ABORT ON;
DECLARE @verify_only bit = 0;
DECLARE @inserted int = 0;
DECLARE @updated_previews int = 0;
DECLARE @catalog TABLE (
    code varchar(64) PRIMARY KEY,
    type varchar(20) NOT NULL,
    name nvarchar(200) NOT NULL,
    public_path nvarchar(512) NOT NULL,
    source_url nvarchar(1000) NOT NULL,
    license_source nvarchar(1000) NOT NULL,
    license_status varchar(16) NOT NULL
);

-- Dữ liệu đối chiếu lấy từ assets/studio/manifest.json; các tệp có sẵn dùng public_path.
INSERT INTO @catalog (code, type, name, public_path, source_url, license_source, license_status)
VALUES
    (N'stk_heart_pink', N'sticker', N'Trái tim hồng', N'assets/studio/stickers/stk_heart_pink.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_bow_ribbon', N'sticker', N'Nơ ruy-băng', N'assets/studio/stickers/stk_bow_ribbon.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_crown_gold', N'sticker', N'Vương miện', N'assets/studio/stickers/stk_crown_gold.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_cherry_blossom', N'sticker', N'Hoa anh đào', N'assets/studio/stickers/stk_cherry_blossom.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_sparkle_rainbow', N'sticker', N'Lấp lánh', N'assets/studio/stickers/stk_sparkle_rainbow.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_sunglasses', N'sticker', N'Kính râm', N'assets/studio/stickers/stk_sunglasses.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_music_note', N'sticker', N'Nốt nhạc', N'assets/studio/stickers/stk_music_note.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_rainbow', N'sticker', N'Cầu vồng', N'assets/studio/stickers/stk_rainbow.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_butterfly', N'sticker', N'Bướm', N'assets/studio/stickers/stk_butterfly.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_christmas_tree', N'sticker', N'Cây thông', N'assets/studio/stickers/stk_christmas_tree.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_snowflake', N'sticker', N'Bông tuyết', N'assets/studio/stickers/stk_snowflake.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_gold_bell', N'sticker', N'Chuông vàng', N'assets/studio/stickers/stk_gold_bell.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_gift_box', N'sticker', N'Hộp quà', N'assets/studio/stickers/stk_gift_box.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_snowman', N'sticker', N'Người tuyết', N'assets/studio/stickers/stk_snowman.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_candy_cane', N'sticker', N'Kẹo gậy', N'assets/studio/stickers/stk_candy_cane.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_gingerbread', N'sticker', N'Bánh gừng', N'assets/studio/stickers/stk_gingerbread.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_mitten', N'sticker', N'Găng tay', N'assets/studio/stickers/stk_mitten.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_ornament', N'sticker', N'Quả châu', N'assets/studio/stickers/stk_ornament.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_holly', N'sticker', N'Lá nhựa ruồi', N'assets/studio/stickers/stk_holly.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_star_gold', N'sticker', N'Ngôi sao vàng', N'assets/studio/stickers/stk_star_gold.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_moon_stars', N'sticker', N'Trăng và sao', N'assets/studio/stickers/stk_moon_stars.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_sunflower', N'sticker', N'Hoa hướng dương', N'assets/studio/stickers/stk_sunflower.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_camera', N'sticker', N'Máy ảnh', N'assets/studio/stickers/stk_camera.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'stk_confetti', N'sticker', N'Pháo giấy', N'assets/studio/stickers/stk_confetti.svg', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/a06d70de100991afa710d61a419f09cf35e3fcab/js/studio/sticker-catalog.js', N'assets/studio/stickers/README.md', N'confirmed'),
    (N'BG-01', N'background', N'Gradient Memoria Lab 5x15', N'assets/studio/backgrounds/bg-01-5x15.png', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/css/style.css', N'Original gradient created for the Memoria Lab project', N'confirmed'),
    (N'BG-02', N'background', N'Gradient Memoria Lab 10x15', N'assets/studio/backgrounds/bg-02-10x15.png', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/css/style.css', N'Original gradient created for the Memoria Lab project', N'confirmed'),
    (N'BG-03', N'background', N'Gradient Memoria Lab A5', N'assets/studio/backgrounds/bg-03-a5.png', N'https://github.com/huytran31241023748-code/Memoria-Lab/blob/main/css/style.css', N'Original gradient created for the Memoria Lab project', N'confirmed'),
    (N'FNT-01', N'font', N'Playfair Display', N'assets/studio/fonts/PlayfairDisplay-Variable.ttf', N'https://github.com/google/fonts/tree/main/ofl/playfairdisplay', N'https://github.com/google/fonts/blob/main/ofl/playfairdisplay/OFL.txt', N'confirmed'),
    (N'FNT-02', N'font', N'Be Vietnam Pro', N'assets/studio/fonts/BeVietnamPro-Regular.ttf', N'https://github.com/google/fonts/tree/main/ofl/bevietnampro', N'https://github.com/google/fonts/blob/main/ofl/bevietnampro/OFL.txt', N'confirmed');

-- Chỉ gán đường dẫn xem trước cho đúng phiên bản mẫu khởi tạo đã xác nhận ở migration 028.
-- Không tạo mẫu hoặc đổi hình học, giấy phép, liên kết hay phiên bản lịch sử.
DECLARE @template_previews TABLE (
    template_code varchar(64) NOT NULL,
    template_version int NOT NULL,
    physical_size varchar(20) NOT NULL,
    preview_path nvarchar(512) NOT NULL,
    config_hash binary(32) NOT NULL,
    PRIMARY KEY (template_code, template_version)
);
INSERT INTO @template_previews VALUES
    ('TPL-PS-01', 1, '5x15', N'assets/studio/templates/ps-01.preview.png', 0x04439166ED2F56369D17DA22E41E1B55EAFB947BF63F04AC3F2D65239974F686),
    ('TPL-PS-02', 1, '5x15', N'assets/studio/templates/ps-02.preview.png', 0x3538BD62823D34B267922D293B046F9188F71D01DA5F3337ABB8B13CEA520906),
    ('TPL-PC-01', 1, '10x15', N'assets/studio/templates/pc-01.preview.png', 0xACE855F209D4ADFBC6FE88B7E62ACE20E6757673D9FBF36C303073FFE9DBA230),
    ('TPL-FR-01', 1, '10x15', N'assets/studio/templates/fr-01.preview.png', 0x283AE701631785C6D3478AD279E8A902BB8046F749A7F185231AA07CB08F76F4),
    ('TPL-CD-01', 1, 'A5', N'assets/studio/templates/cd-01.preview.png', 0x55C09038F958B0986E542008F5C781F77B7EEE3527068202DBF2A250D6D230D7),
    ('TPL-SB-01', 2, 'A5', N'assets/studio/templates/sb-01-v2.preview.svg', 0xD265EA369BA34F351980A3ADFE3D82BBDE0252EF90EBFEF2C5A63E6617A2FA11),
    ('TPL-QR-01', 1, '5x15', N'assets/studio/templates/qr-01.preview.png', 0xE0254B5A7AB5449B97244332872AAC72496C91C56C0601A2FB677FCB0A5E7296);

IF OBJECT_ID(N'dbo.assets', N'U') IS NULL
    OR COL_LENGTH(N'dbo.assets', N'public_path') IS NULL
    OR COL_LENGTH(N'dbo.templates', N'preview_path') IS NULL
    OR COL_LENGTH(N'dbo.templates', N'license_status') IS NULL
    THROW 51822, N'Thiếu cấu trúc tài nguyên Studio. Đối chiếu migration 026-028 trước khi chạy.', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    IF @verify_only = 0
    BEGIN
        INSERT INTO dbo.assets (code, type, name, file_id, public_path, source_url,
                                license_source, license_status, is_active)
        SELECT c.code, c.type, c.name, NULL, c.public_path, c.source_url,
               c.license_source, c.license_status, 1
        FROM @catalog AS c
        WHERE NOT EXISTS (
            SELECT 1 FROM dbo.assets AS a WITH (UPDLOCK, HOLDLOCK) WHERE a.code = c.code
        );
        SET @inserted = @@ROWCOUNT;

        UPDATE t SET preview_path = p.preview_path, updated_at = SYSUTCDATETIME()
        FROM dbo.templates AS t WITH (UPDLOCK, HOLDLOCK)
        JOIN @template_previews AS p
          ON t.template_code = p.template_code AND t.template_version = p.template_version
        WHERE t.preview_file_id IS NULL
          AND NULLIF(LTRIM(RTRIM(t.preview_path)), N'') IS NULL
          AND t.license_status = 'confirmed'
          AND t.physical_size = p.physical_size
          AND HASHBYTES('SHA2_256', t.config_json) = p.config_hash;
        SET @updated_previews = @@ROWCOUNT;
    END;

    -- Hiển thị ID thực tế và mọi sai khác danh mục trước khi báo thành công hoặc lỗi.
    SELECT c.code, c.type, a.asset_id, a.public_path, a.file_id, a.is_active, a.license_status,
           CASE WHEN a.asset_id IS NULL THEN 'missing'
                WHEN a.type <> c.type THEN 'type_conflict'
                WHEN a.file_id IS NOT NULL OR a.public_path IS NULL OR a.public_path <> c.public_path
                    THEN 'media_changed'
                WHEN a.is_active = 0 OR a.license_status <> c.license_status
                    THEN 'publication_changed'
                WHEN a.name <> c.name OR a.source_url IS NULL OR a.source_url <> c.source_url
                     OR a.license_source IS NULL OR a.license_source <> c.license_source THEN 'metadata_changed'
                ELSE 'matches_manifest' END AS verification
    FROM @catalog AS c
    LEFT JOIN dbo.assets AS a ON a.code = c.code
    ORDER BY c.type, c.code;

    IF EXISTS (
        SELECT 1 FROM @catalog AS c LEFT JOIN dbo.assets AS a ON a.code = c.code
        WHERE a.asset_id IS NULL OR a.type <> c.type
    )
        THROW 51821, 'Studio catalog code missing or associated with another asset type.', 1;

    SELECT p.template_code, p.template_version, t.template_id,
           t.preview_path, t.preview_file_id, t.is_active, t.license_status,
           CASE WHEN t.template_id IS NULL THEN 'missing_template'
                WHEN t.preview_file_id IS NOT NULL THEN 'uploaded_preview'
                WHEN t.physical_size <> p.physical_size OR t.config_json IS NULL
                  OR HASHBYTES('SHA2_256', t.config_json) <> p.config_hash THEN 'config_changed'
                WHEN t.license_status <> 'confirmed' THEN 'publication_changed'
                WHEN NULLIF(LTRIM(RTRIM(t.preview_path)), N'') IS NULL THEN 'missing_preview'
                WHEN t.preview_path COLLATE Latin1_General_100_BIN2
                  <> p.preview_path COLLATE Latin1_General_100_BIN2 THEN 'preview_changed'
                ELSE 'matches_manifest_preview' END AS verification
    FROM @template_previews AS p
    LEFT JOIN dbo.templates AS t ON t.template_code = p.template_code
      AND t.template_version = p.template_version
    ORDER BY p.template_code, p.template_version;

    COMMIT TRANSACTION;
    SELECT DB_NAME() AS database_name, @inserted AS inserted_assets,
           @updated_previews AS updated_template_previews;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
