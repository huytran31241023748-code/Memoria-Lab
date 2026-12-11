-- Memoria Lab: dữ liệu demo theo QUY ƯỚC CHUNG, không phải giao dịch thật.
-- Nguồn sản phẩm: js/products.js tại main 41098c9. Giữ ID 1..8 và giá đã chốt.
-- Nguồn mã tỉnh: Quyết định 19/2025/QĐ-TTg, Phụ lục I (URL trong migrations/README.md).
-- Voucher demo có hiệu lực trong tháng 12/2026; không tạo account, đơn, thiết kế hoặc file giả.
-- Biểu phí demo để DRAFT: không giả có người phê duyệt hoặc có thanh toán thật.
-- Chạy sau create-tables.sql, trên DB phát triển đã chọn. Gặp dữ liệu khác -> rollback, không ghi đè.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF NOT EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'MemoriaLabBaseline' AND CONVERT(NVARCHAR(100),value)=N'2026-12-09-v1')
 THROW 51600,N'Chưa có baseline đúng phiên bản. Chạy create-tables.sql và verify-schema.sql trước.',1;
BEGIN TRY
BEGIN TRANSACTION;

DECLARE @seed_products TABLE (product_id INT,category_code VARCHAR(32),name NVARCHAR(200),base_price DECIMAL(19,0),description NVARCHAR(MAX),specs_json NVARCHAR(MAX),detail_description_json NVARCHAR(MAX),is_active BIT);
INSERT INTO @seed_products VALUES
(1,N'photostrip',N'Photostrip 1×3 – Hàn Quốc',89000,N'Dải ảnh cá nhân hóa 3 khung, phong cách Hàn Quốc; phù hợp lưu giữ khoảnh khắc cùng bạn bè hoặc người thương.',N'{"Loại sản phẩm":"Dải ảnh Photobooth cá nhân hóa","Kích thước / quy cách":"5 × 15 cm","Bố cục / thành phần":"1 cột × 3 ô ảnh","Chất liệu":"Giấy ảnh bóng hoặc giấy mỹ thuật nhám","Cá nhân hóa":"Tải ảnh, chọn template, thêm chữ và sticker.","filterAttributes":{"materials":["Giấy ảnh bóng","Giấy mỹ thuật nhám"],"sizes":["5 × 15 cm"],"styles":["Hàn Quốc"]}}',N'["Lưu giữ những khoảnh khắc đáng nhớ trong một dải ảnh nhỏ xinh mang phong cách Hàn Quốc. Photostrip 1×3 cho phép bạn chọn ba bức ảnh yêu thích, thêm lời nhắn, sticker và khung trang trí để tạo nên món quà mang dấu ấn riêng.","Bạn có thể xem trước thiết kế trước khi đặt in."]',1),
(2,N'photostrip',N'Photostrip 1×4 – Vintage',99000,N'Bốn khung ảnh, tông màu hoài cổ và một lời nhắn dành riêng cho người bạn trân quý.',N'{"Loại sản phẩm":"Dải ảnh Photostrip phong cách vintage","Kích thước / quy cách":"5 × 15 cm","Bố cục / thành phần":"1 cột × 4 ô ảnh","Chất liệu":"Giấy ảnh mờ","Cá nhân hóa":"Tông màu vintage; chọn ảnh và thêm lời nhắn.","filterAttributes":{"materials":["Giấy ảnh mờ"],"sizes":["5 × 15 cm"],"styles":["Vintage"]}}',N'["Dải ảnh 4 khung với phong cách hoài cổ, phù hợp sinh nhật, hẹn hò và những dịp đáng nhớ. Chọn bốn bức ảnh, phối cùng tông màu vintage và lời nhắn để kể lại câu chuyện của bạn.","Dải ảnh khổ 5 × 15 cm, in trên giấy ảnh mờ."]',1),
(3,N'cards',N'Postcard 2×2 – Y2K',129000,N'Bốn khoảnh khắc trong một tấm postcard Y2K, kết hợp ảnh và lời nhắn mang dấu ấn riêng.',N'{"Loại sản phẩm":"Bưu thiếp ảnh cá nhân hóa","Kích thước / quy cách":"10 × 15 cm","Bố cục / thành phần":"2 × 2 ô ảnh; thiết kế một mặt","Chất liệu":"Giấy ảnh","Cá nhân hóa":"Tùy chỉnh nền, chữ và sticker.","filterAttributes":{"materials":["Giấy ảnh"],"sizes":["10 × 15 cm"],"styles":["Y2K"]}}',N'["Bưu thiếp ảnh bố cục 2×2, kết hợp ảnh và lời nhắn ngắn theo phong cách Y2K. Bốn ô ảnh trên cùng một mặt giúp bạn lưu giữ nhiều khoảnh khắc trong một tấm postcard.","Khổ 10 × 15 cm, in trên giấy ảnh; bạn có thể tùy chỉnh nền, chữ và sticker theo thiết kế."]',1),
(4,N'frames',N'Khung tranh Desktop Custom',159000,N'Mang bộ ảnh hoặc scrapbook ngắn lên chiếc khung để bàn dành cho góc nhỏ của bạn.',N'{"Loại sản phẩm":"Khung tranh để bàn cá nhân hóa","Kích thước / quy cách":"Ảnh 10 × 15 cm","Bố cục / thành phần":"Khung để bàn; thiết kế một mặt","Chất liệu":"Khung gỗ MDF, mặt trong suốt","Cá nhân hóa":"Cá nhân hóa nội dung ảnh hoặc scrapbook ngắn.","Màu khung":"Vân gỗ sáng","filterAttributes":{"materials":["Gỗ MDF"],"sizes":["10 × 15 cm"],"styles":[]}}',N'["Khung tranh để bàn lưu giữ một bộ ảnh hoặc scrapbook ngắn, phù hợp làm quà tặng cá nhân hóa. Một thiết kế nhỏ để đặt trên bàn học hoặc góc làm việc và gợi nhắc những khoảnh khắc đáng nhớ.","Khung vân gỗ sáng phù hợp với ảnh khổ 10 × 15 cm."]',1),
(5,N'cards',N'Thiệp kỷ niệm cá nhân hóa',69000,N'Thêm ảnh và lời chúc để gửi một lời cảm ơn, lời chúc mừng hoặc điều bạn muốn nói.',N'{"Loại sản phẩm":"Thiệp ảnh và lời chúc cá nhân hóa","Kích thước / quy cách":"A5 (14,8 × 21 cm), thiệp phẳng","Bố cục / thành phần":"In một mặt","Chất liệu":"Giấy bìa mỹ thuật","Cá nhân hóa":"Thêm ảnh, thông điệp và nội dung lời chúc.","Phong bì":"Phong bì giấy kraft tùy chọn","filterAttributes":{"materials":["Giấy bìa mỹ thuật"],"sizes":["A5"],"styles":[]}}',N'["Thiệp dành cho sinh nhật, kỷ niệm hoặc lời cảm ơn; bạn có thể thêm ảnh và thông điệp riêng. Biến lời chúc của mình thành một món quà nhỏ có thể lưu giữ.","Thiệp phẳng khổ A5 có chỗ cho ảnh và lời chúc, với tùy chọn phong bì giấy kraft."]',1),
(6,N'frames',N'Scrapbook để bàn',149000,N'Một trang kỷ niệm khổ A5 kèm đế trưng bày, kết hợp ảnh, ghi chú và sticker theo chủ đề của bạn.',N'{"Loại sản phẩm":"Ấn phẩm scrapbook cá nhân hóa","Kích thước / quy cách":"Khổ A5","Bố cục / thành phần":"Ấn phẩm phẳng, in một mặt, kèm đế trưng bày","Chất liệu":"Giấy mỹ thuật nhám","Cá nhân hóa":"Chọn template; tùy chỉnh ảnh, văn bản và sticker.","filterAttributes":{"materials":["Giấy mỹ thuật nhám"],"sizes":["A5"],"styles":[]}}',N'["Ấn phẩm scrapbook nhỏ gọn kết hợp nhiều ảnh, ghi chú và sticker theo một chủ đề kỷ niệm. Tự tay sắp xếp những khoảnh khắc và lời nhắn thành một câu chuyện của riêng bạn.","Ảnh, ghi chú và hình trang trí được bố trí trên một mặt giấy khổ A5."]',1),
(7,N'photostrip',N'Dải ảnh + QR Digital Keepsake',119000,N'Một dải ảnh 5 × 15 cm và mã QR kết nối những khoảnh khắc, lời nhắn, nhạc nền.',N'{"Loại sản phẩm":"Dải ảnh kết hợp trang kỷ niệm số","Kích thước / quy cách":"5 × 15 cm","Bố cục / thành phần":"Dải ảnh in kèm mã QR","Chất liệu":"Giấy ảnh bóng","Cá nhân hóa":"Ảnh, lời nhắn và nhạc nền","Kỷ niệm số":"Mã QR dẫn đến trang kỷ niệm","filterAttributes":{"materials":["Giấy ảnh bóng"],"sizes":["5 × 15 cm"],"styles":[]}}',N'["Dải ảnh in kèm mã QR dẫn đến trang kỷ niệm số có ảnh, lời nhắn và nhạc nền. Kết hợp món quà có thể cầm nắm với những nội dung số dành riêng cho người nhận.","Mã QR nằm trên dải ảnh khổ 5 × 15 cm để người nhận có thể quét và mở trang kỷ niệm."]',1),
(8,N'combo',N'Set quà combo Photostrip + Frame',249000,N'Một photostrip và một khung để bàn, đồng bộ phong cách để trao tặng kỷ niệm.',N'{"Loại sản phẩm":"Bộ quà Photostrip và khung để bàn","Kích thước / quy cách":"Dải ảnh 5 × 15 cm, khung ảnh 10 × 15 cm","Bố cục / thành phần":"01 photostrip + 01 khung để bàn","Chất liệu":"Dải ảnh giấy ảnh bóng, khung gỗ MDF","Cá nhân hóa":"Lựa chọn phong cách đồng bộ cho photostrip và khung.","Hộp quà":"Hộp giấy kraft tùy chọn","filterAttributes":{"materials":["Giấy ảnh bóng","Gỗ MDF"],"sizes":["5 × 15 cm","10 × 15 cm"],"styles":[]}}',N'["Bộ quà kết hợp dải ảnh và khung để bàn, phù hợp tặng người thân, bạn bè hoặc người thương. Lựa chọn phong cách đồng bộ để hai thành phần cùng kể một câu chuyện.","Mỗi bộ gồm một dải ảnh 5 × 15 cm và một khung để bàn cho ảnh 10 × 15 cm. Có thể chọn thêm hộp giấy kraft."]',1);
IF EXISTS(SELECT 1 FROM dbo.products t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_products s ON t.product_id=s.product_id WHERE EXISTS(SELECT t.product_id,t.category_code,t.name,t.base_price,t.description,t.specs_json,t.detail_description_json,t.is_active EXCEPT SELECT s.product_id,s.category_code,s.name,s.base_price,s.description,s.specs_json,s.detail_description_json,s.is_active))
 THROW 51601,N'Dữ liệu products đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.products (product_id,category_code,name,base_price,description,specs_json,detail_description_json,is_active)
SELECT s.product_id,s.category_code,s.name,s.base_price,s.description,s.specs_json,s.detail_description_json,s.is_active FROM @seed_products s WHERE NOT EXISTS(SELECT 1 FROM dbo.products t WITH(UPDLOCK,HOLDLOCK) WHERE t.product_id=s.product_id);

DECLARE @seed_product_components TABLE (product_id INT,component_no TINYINT,name NVARCHAR(200),physical_size VARCHAR(20),layout VARCHAR(32),min_photos INT,max_photos INT,has_qr BIT);
INSERT INTO @seed_product_components VALUES
(1,1,N'Ảnh cho dải Photostrip (1×3)',N'5x15cm',N'strip-3',3,3,0),
(2,1,N'Ảnh cho dải Photostrip (1×4)',N'5x15cm',N'strip-4',4,4,0),
(3,1,N'Ảnh cho Postcard (2×2)',N'10x15cm',N'grid-2',4,4,0),
(4,1,N'Ảnh cho khung để bàn',N'10x15cm',N'single',1,1,0),
(5,1,N'Ảnh mặt trước thiệp',N'A5',N'single',1,1,0),
(6,1,N'Ảnh cho Scrapbook A5',N'A5',N'stack-3',3,3,0),
(7,1,N'Ảnh cho dải ảnh + QR',N'5x15cm',N'strip-3',3,3,1),
(8,1,N'Ảnh cho Photostrip (1×3)',N'5x15cm',N'strip-3',3,3,0),
(8,2,N'Ảnh cho khung để bàn',N'10x15cm',N'single',1,1,0);
IF EXISTS(SELECT 1 FROM dbo.product_components t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_product_components s ON t.product_id=s.product_id AND t.component_no=s.component_no WHERE EXISTS(SELECT t.product_id,t.component_no,t.name,t.physical_size,t.layout,t.min_photos,t.max_photos,t.has_qr EXCEPT SELECT s.product_id,s.component_no,s.name,s.physical_size,s.layout,s.min_photos,s.max_photos,s.has_qr))
 THROW 51602,N'Dữ liệu product_components đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.product_components (product_id,component_no,name,physical_size,layout,min_photos,max_photos,has_qr)
SELECT s.product_id,s.component_no,s.name,s.physical_size,s.layout,s.min_photos,s.max_photos,s.has_qr FROM @seed_product_components s WHERE NOT EXISTS(SELECT 1 FROM dbo.product_components t WITH(UPDLOCK,HOLDLOCK) WHERE t.product_id=s.product_id AND t.component_no=s.component_no);

DECLARE @seed_product_images TABLE (product_id INT,image_path NVARCHAR(512),role VARCHAR(16),sort_no INT);
INSERT INTO @seed_product_images VALUES
(1,N'images/products/gallery/photostrip-overview.webp',N'main',0),
(1,N'images/products/gallery/photostrip-detail.webp',N'gallery',1),
(1,N'images/products/gallery/photostrip-lifestyle.webp',N'gallery',2),
(2,N'images/products/gallery/vintage-overview.webp',N'main',0),
(2,N'images/products/gallery/vintage-detail.webp',N'gallery',1),
(2,N'images/products/gallery/vintage-lifestyle.webp',N'gallery',2),
(3,N'images/products/gallery/postcard-overview.webp',N'main',0),
(3,N'images/products/gallery/postcard-detail.webp',N'gallery',1),
(3,N'images/products/gallery/postcard-lifestyle.webp',N'gallery',2),
(4,N'images/products/gallery/frame-overview.webp',N'main',0),
(4,N'images/products/gallery/frame-detail.webp',N'gallery',1),
(4,N'images/products/gallery/frame-lifestyle.webp',N'gallery',2),
(5,N'images/products/gallery/card-overview.webp',N'main',0),
(5,N'images/products/gallery/card-detail.webp',N'gallery',1),
(5,N'images/products/gallery/card-lifestyle.webp',N'gallery',2),
(6,N'images/products/gallery/scrapbook-overview.webp',N'main',0),
(6,N'images/products/gallery/scrapbook-detail.webp',N'gallery',1),
(6,N'images/products/gallery/scrapbook-lifestyle.webp',N'gallery',2),
(7,N'images/products/gallery/keepsake-overview.webp',N'main',0),
(7,N'images/products/gallery/keepsake-detail.webp',N'gallery',1),
(7,N'images/products/gallery/keepsake-lifestyle.webp',N'gallery',2),
(8,N'images/products/gallery/combo-overview.webp',N'main',0),
(8,N'images/products/gallery/combo-detail.webp',N'gallery',1),
(8,N'images/products/gallery/combo-lifestyle.webp',N'gallery',2);
IF EXISTS(SELECT 1 FROM dbo.product_images t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_product_images s ON t.product_id=s.product_id AND t.role=s.role AND t.sort_no=s.sort_no WHERE EXISTS(SELECT t.product_id,t.image_path,t.role,t.sort_no EXCEPT SELECT s.product_id,s.image_path,s.role,s.sort_no))
 THROW 51603,N'Dữ liệu product_images đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.product_images (product_id,image_path,role,sort_no)
SELECT s.product_id,s.image_path,s.role,s.sort_no FROM @seed_product_images s WHERE NOT EXISTS(SELECT 1 FROM dbo.product_images t WITH(UPDLOCK,HOLDLOCK) WHERE t.product_id=s.product_id AND t.role=s.role AND t.sort_no=s.sort_no);

DECLARE @seed_product_options TABLE (product_id INT,option_code VARCHAR(64),label NVARCHAR(200),is_active BIT);
INSERT INTO @seed_product_options VALUES
(1,N'material',N'Chất liệu',1),
(5,N'envelope',N'Phong bì',1),
(8,N'gift_box',N'Hộp quà',1);
IF EXISTS(SELECT 1 FROM dbo.product_options t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_product_options s ON t.product_id=s.product_id AND t.option_code=s.option_code WHERE EXISTS(SELECT t.product_id,t.option_code,t.label,t.is_active EXCEPT SELECT s.product_id,s.option_code,s.label,s.is_active))
 THROW 51604,N'Dữ liệu product_options đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.product_options (product_id,option_code,label,is_active)
SELECT s.product_id,s.option_code,s.label,s.is_active FROM @seed_product_options s WHERE NOT EXISTS(SELECT 1 FROM dbo.product_options t WITH(UPDLOCK,HOLDLOCK) WHERE t.product_id=s.product_id AND t.option_code=s.option_code);

DECLARE @seed_product_option_values TABLE (product_id INT,option_code VARCHAR(64),value_code VARCHAR(64),label NVARCHAR(200),surcharge DECIMAL(19,0),is_active BIT);
INSERT INTO @seed_product_option_values VALUES
(1,N'material',N'MATERIAL_GLOSSY',N'Giấy ảnh bóng',0,1),
(1,N'material',N'MATERIAL_MATTE',N'Giấy mỹ thuật nhám',0,1),
(5,N'envelope',N'CARD_ENVELOPE_NONE',N'Không thêm phong bì',0,1),
(5,N'envelope',N'CARD_ENVELOPE_KRAFT',N'Thêm phong bì giấy kraft',5000,1),
(8,N'gift_box',N'COMBO_GIFTBOX_NONE',N'Không thêm hộp quà',0,1),
(8,N'gift_box',N'COMBO_GIFTBOX_KRAFT',N'Thêm hộp giấy kraft',20000,1);
IF EXISTS(SELECT 1 FROM dbo.product_option_values t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_product_option_values s ON t.product_id=s.product_id AND t.option_code=s.option_code AND t.value_code=s.value_code WHERE EXISTS(SELECT t.product_id,t.option_code,t.value_code,t.label,t.surcharge,t.is_active EXCEPT SELECT s.product_id,s.option_code,s.value_code,s.label,s.surcharge,s.is_active))
 THROW 51605,N'Dữ liệu product_option_values đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.product_option_values (product_id,option_code,value_code,label,surcharge,is_active)
SELECT s.product_id,s.option_code,s.value_code,s.label,s.surcharge,s.is_active FROM @seed_product_option_values s WHERE NOT EXISTS(SELECT 1 FROM dbo.product_option_values t WITH(UPDLOCK,HOLDLOCK) WHERE t.product_id=s.product_id AND t.option_code=s.option_code AND t.value_code=s.value_code);

DECLARE @seed_vouchers TABLE (code VARCHAR(64),type VARCHAR(16),value DECIMAL(19,2),min_order DECIMAL(19,0),max_discount DECIMAL(19,0),start_at DATETIME2,end_at DATETIME2,scope VARCHAR(16),usage_limit INT,per_user_limit INT,status VARCHAR(16));
INSERT INTO @seed_vouchers VALUES
(N'MEMORIA10',N'percent',10,200000,50000,N'2026-12-01T00:00:00',N'2027-01-01T00:00:00',N'all',100,1,N'active'),
(N'MEMORIA20K',N'fixed',20000,250000,NULL,N'2026-12-01T00:00:00',N'2027-01-01T00:00:00',N'all',100,1,N'active');
IF EXISTS(SELECT 1 FROM dbo.vouchers t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_vouchers s ON t.code=s.code WHERE EXISTS(SELECT t.code,t.type,t.value,t.min_order,t.max_discount,t.start_at,t.end_at,t.scope,t.usage_limit,t.per_user_limit,t.status EXCEPT SELECT s.code,s.type,s.value,s.min_order,s.max_discount,s.start_at,s.end_at,s.scope,s.usage_limit,s.per_user_limit,s.status))
 THROW 51606,N'Dữ liệu vouchers đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.vouchers (code,type,value,min_order,max_discount,start_at,end_at,scope,usage_limit,per_user_limit,status)
SELECT s.code,s.type,s.value,s.min_order,s.max_discount,s.start_at,s.end_at,s.scope,s.usage_limit,s.per_user_limit,s.status FROM @seed_vouchers s WHERE NOT EXISTS(SELECT 1 FROM dbo.vouchers t WITH(UPDLOCK,HOLDLOCK) WHERE t.code=s.code);

DECLARE @seed_shipping_zones TABLE (zone_code VARCHAR(10),zone_name NVARCHAR(100));
INSERT INTO @seed_shipping_zones VALUES
(N'Z1',N'TP.HCM'),
(N'Z2',N'Miền Nam còn lại'),
(N'Z3',N'Miền Trung, Tây Nguyên và miền Bắc');
IF EXISTS(SELECT 1 FROM dbo.shipping_zones t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_shipping_zones s ON t.zone_code=s.zone_code WHERE EXISTS(SELECT t.zone_code,t.zone_name EXCEPT SELECT s.zone_code,s.zone_name))
 THROW 51607,N'Dữ liệu shipping_zones đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.shipping_zones (zone_code,zone_name)
SELECT s.zone_code,s.zone_name FROM @seed_shipping_zones s WHERE NOT EXISTS(SELECT 1 FROM dbo.shipping_zones t WITH(UPDLOCK,HOLDLOCK) WHERE t.zone_code=s.zone_code);

DECLARE @seed_provinces TABLE (province_code VARCHAR(10),name NVARCHAR(100),zone_code VARCHAR(10));
INSERT INTO @seed_provinces VALUES
(N'01',N'Hà Nội',N'Z3'),
(N'04',N'Cao Bằng',N'Z3'),
(N'08',N'Tuyên Quang',N'Z3'),
(N'11',N'Điện Biên',N'Z3'),
(N'12',N'Lai Châu',N'Z3'),
(N'14',N'Sơn La',N'Z3'),
(N'15',N'Lào Cai',N'Z3'),
(N'19',N'Thái Nguyên',N'Z3'),
(N'20',N'Lạng Sơn',N'Z3'),
(N'22',N'Quảng Ninh',N'Z3'),
(N'24',N'Bắc Ninh',N'Z3'),
(N'25',N'Phú Thọ',N'Z3'),
(N'31',N'Hải Phòng',N'Z3'),
(N'33',N'Hưng Yên',N'Z3'),
(N'37',N'Ninh Bình',N'Z3'),
(N'38',N'Thanh Hóa',N'Z3'),
(N'40',N'Nghệ An',N'Z3'),
(N'42',N'Hà Tĩnh',N'Z3'),
(N'44',N'Quảng Trị',N'Z3'),
(N'46',N'Huế',N'Z3'),
(N'48',N'Đà Nẵng',N'Z3'),
(N'51',N'Quảng Ngãi',N'Z3'),
(N'52',N'Gia Lai',N'Z3'),
(N'56',N'Khánh Hòa',N'Z3'),
(N'66',N'Đắk Lắk',N'Z3'),
(N'68',N'Lâm Đồng',N'Z3'),
(N'75',N'Đồng Nai',N'Z2'),
(N'79',N'TP. Hồ Chí Minh',N'Z1'),
(N'80',N'Tây Ninh',N'Z2'),
(N'82',N'Đồng Tháp',N'Z2'),
(N'86',N'Vĩnh Long',N'Z2'),
(N'91',N'An Giang',N'Z2'),
(N'92',N'Cần Thơ',N'Z2'),
(N'96',N'Cà Mau',N'Z2');
IF EXISTS(SELECT 1 FROM dbo.provinces t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_provinces s ON t.province_code=s.province_code WHERE EXISTS(SELECT t.province_code,t.name,t.zone_code EXCEPT SELECT s.province_code,s.name,s.zone_code))
 THROW 51608,N'Dữ liệu provinces đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.provinces (province_code,name,zone_code)
SELECT s.province_code,s.name,s.zone_code FROM @seed_provinces s WHERE NOT EXISTS(SELECT 1 FROM dbo.provinces t WITH(UPDLOCK,HOLDLOCK) WHERE t.province_code=s.province_code);

DECLARE @seed_shipping_rates TABLE (zone_code VARCHAR(10),rate_version VARCHAR(20),fee DECIMAL(19,0),free_threshold DECIMAL(19,0),surcharge DECIMAL(19,0),approval_status VARCHAR(20),effective_from DATETIME2(3),effective_to DATETIME2(3),approved_by INT,approved_at DATETIME2(3),updated_by INT);
INSERT INTO @seed_shipping_rates VALUES
(N'Z1',N'demo-v1',20000,300000,NULL,N'draft',N'2026-12-01T00:00:00',NULL,NULL,NULL,NULL),
(N'Z2',N'demo-v1',30000,300000,NULL,N'draft',N'2026-12-01T00:00:00',NULL,NULL,NULL,NULL),
(N'Z3',N'demo-v1',40000,300000,NULL,N'draft',N'2026-12-01T00:00:00',NULL,NULL,NULL,NULL);
IF EXISTS(SELECT 1 FROM dbo.shipping_rates t WITH(UPDLOCK,HOLDLOCK) JOIN @seed_shipping_rates s ON t.zone_code=s.zone_code AND t.rate_version=s.rate_version WHERE EXISTS(SELECT t.zone_code,t.rate_version,t.fee,t.free_threshold,t.surcharge,t.approval_status,t.effective_from,t.effective_to,t.approved_by,t.approved_at,t.updated_by EXCEPT SELECT s.zone_code,s.rate_version,s.fee,s.free_threshold,s.surcharge,s.approval_status,s.effective_from,s.effective_to,s.approved_by,s.approved_at,s.updated_by))
 THROW 51609,N'Dữ liệu shipping_rates đã có nhưng khác bộ demo. Không ghi đè; đối chiếu và dùng migration riêng.',1;
INSERT INTO dbo.shipping_rates (zone_code,rate_version,fee,free_threshold,surcharge,approval_status,effective_from,effective_to,approved_by,approved_at,updated_by)
SELECT s.zone_code,s.rate_version,s.fee,s.free_threshold,s.surcharge,s.approval_status,s.effective_from,s.effective_to,s.approved_by,s.approved_at,s.updated_by FROM @seed_shipping_rates s WHERE NOT EXISTS(SELECT 1 FROM dbo.shipping_rates t WITH(UPDLOCK,HOLDLOCK) WHERE t.zone_code=s.zone_code AND t.rate_version=s.rate_version);
COMMIT TRANSACTION;
END TRY
BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 THROW;
END CATCH;
SELECT product_id,name,base_price FROM dbo.products WHERE product_id BETWEEN 1 AND 8 ORDER BY product_id;
SELECT code,type,value,min_order,max_discount,usage_limit,per_user_limit FROM dbo.vouchers WHERE code IN('MEMORIA10','MEMORIA20K');
SELECT zone_code,COUNT(*) AS province_count FROM dbo.provinces GROUP BY zone_code ORDER BY zone_code;
SELECT zone_code,fee,free_threshold,approval_status FROM dbo.shipping_rates WHERE rate_version='demo-v1';
-- Mong đợi: 8 sản phẩm; 2 voucher; Z1=1/Z2=7/Z3=26; 3 biểu phí draft.
-- Không giả đã seed tài khoản, template/file hoặc đã kiểm thử thanh toán/checkout.
