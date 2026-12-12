-- Scope ảnh SP4/SP6. Chạy sau seed.sql, 007 và 008; không chạy lại create-tables.
-- Không sửa design_versions/orders/file cũ. Mẫu SP6 v1 được giữ nguyên.
-- Chạy toàn bộ file một lần; chạy lại được nếu dữ liệu vẫn khớp.
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @config NVARCHAR(MAX) = N'{"source_images":[{"slot_index":1,"file_id":null,"filter":"Gốc"},{"slot_index":2,"file_id":null,"filter":"Gốc"},{"slot_index":3,"file_id":null,"filter":"Gốc"}],"image_transforms":[{"slot_index":1,"x":36,"y":36,"width":1676,"height":770,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":1},{"slot_index":2,"x":36,"y":855,"width":1676,"height":770,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":2},{"slot_index":3,"x":36,"y":1674,"width":1676,"height":770,"crop":{"x":0,"y":0,"width":1,"height":1},"rotation":0,"z_index":3}],"text_layers":[],"sticker_layers":[],"background":{"type":"color","value":"#F7EEE8"},"locked_zones":[{"id":"safe-margin","x":36,"y":36,"width":1676,"height":2408,"locked":true}],"qr_zone":null}';
BEGIN TRY
    BEGIN TRANSACTION;
    IF NOT EXISTS (SELECT 1 FROM dbo.product_components WITH (UPDLOCK,HOLDLOCK)
        WHERE product_id=4 AND component_no=1 AND min_photos=1 AND max_photos IN (1,4) AND layout='single')
        THROW 51240, N'Quy cách SP4 khác dự kiến; dừng để đối chiếu.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.product_components WITH (UPDLOCK,HOLDLOCK)
        WHERE product_id=6 AND component_no=1 AND
            ((min_photos=4 AND max_photos=8 AND layout='grid-2')
             OR (min_photos=3 AND max_photos=3 AND layout='stack-3')))
        THROW 51241, N'Quy cách SP6 khác dự kiến; dừng để đối chiếu.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.templates WHERE template_code='TPL-SB-01' AND template_version=1)
        THROW 51242, N'Thiếu mẫu SP6 v1; cần chạy 007 trước.', 1;
    IF EXISTS (SELECT 1 FROM dbo.templates WITH (UPDLOCK,HOLDLOCK)
        WHERE template_code='TPL-SB-01' AND template_version=2
          AND (config_json<>@config OR physical_size<>'A5' OR is_active<>1))
        THROW 51243, N'Mẫu SP6 v2 đã có nhưng khác cấu hình; không ghi đè.', 1;
    IF NOT EXISTS (SELECT 1 FROM dbo.templates WHERE template_code='TPL-SB-01' AND template_version=2)
        INSERT INTO dbo.templates (template_code,template_version,name,physical_size,config_json,is_active)
        VALUES ('TPL-SB-01',2,N'Scrapbook A5 — 3 ảnh','A5',@config,1);
    DECLARE @template_id INT = (SELECT template_id FROM dbo.templates
        WHERE template_code='TPL-SB-01' AND template_version=2);
    IF NOT EXISTS (SELECT 1 FROM dbo.template_products
        WHERE template_id=@template_id AND product_id=6 AND component_no=1)
        INSERT INTO dbo.template_products (template_id,product_id,component_no) VALUES (@template_id,6,1);
    UPDATE dbo.product_components SET min_photos=1,max_photos=1
        WHERE product_id=4 AND component_no=1;
    UPDATE dbo.product_components SET min_photos=3,max_photos=3,layout='stack-3'
        WHERE product_id=6 AND component_no=1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
SELECT product_id,component_no,layout,min_photos,max_photos
FROM dbo.product_components WHERE product_id IN (4,6,8) ORDER BY product_id,component_no;
SELECT template_code,template_version,is_active FROM dbo.templates
WHERE template_code='TPL-SB-01' ORDER BY template_version;
