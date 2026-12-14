-- Run after migration 026 with the repository's assets/studio files published.
-- First run on a private test DB. Set @verify_only to 1 for read-only verification.
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @verify_only bit = 0;
DECLARE @inserted int = 0;
DECLARE @catalog TABLE (
    code varchar(64) PRIMARY KEY,
    type varchar(20) NOT NULL,
    name nvarchar(200) NOT NULL,
    public_path nvarchar(512) NOT NULL,
    source_url nvarchar(1000) NOT NULL,
    license_source nvarchar(1000) NOT NULL,
    license_status varchar(16) NOT NULL
);

-- Snapshot of assets/studio/manifest.json. These built-in files use public_path.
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
    END;

    -- Show actual IDs and any catalog differences before returning success or error.
    SELECT c.code, c.type, a.asset_id, a.public_path, a.file_id, a.is_active, a.license_status,
           CASE WHEN a.asset_id IS NULL THEN 'missing'
                WHEN a.type <> c.type THEN 'type_conflict'
                WHEN a.file_id IS NOT NULL OR a.public_path IS NULL OR a.public_path <> c.public_path
                    THEN 'media_changed'
                WHEN a.is_active = 0 OR a.license_status <> c.license_status
                    THEN 'publication_changed'
                WHEN a.name <> c.name OR a.source_url IS NULL OR a.source_url <> c.source_url
                     OR a.license_source <> c.license_source THEN 'metadata_changed'
                ELSE 'matches_manifest' END AS verification
    FROM @catalog AS c
    LEFT JOIN dbo.assets AS a ON a.code = c.code
    ORDER BY c.type, c.code;

    IF EXISTS (
        SELECT 1 FROM @catalog AS c LEFT JOIN dbo.assets AS a ON a.code = c.code
        WHERE a.asset_id IS NULL OR a.type <> c.type
    )
        THROW 51821, 'Studio catalog code missing or associated with another asset type.', 1;

    COMMIT TRANSACTION;
    SELECT DB_NAME() AS database_name, @inserted AS inserted_assets;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
