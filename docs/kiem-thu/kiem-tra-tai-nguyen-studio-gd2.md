# Báo cáo kiểm tra tài nguyên Studio — Giai đoạn 2

## Đối chiếu lại với main ngày 11/12/2026

Mốc đối chiếu: `main` tại `4f105870705d2205db8395ed419ae09332df3c12`. Các nhận xét lỗi bên dưới là kết quả kiểm tra ngày 10/12 tại phiên bản bàn giao cũ, **không còn là danh sách lỗi hiện hành**. Giữ phần này để bảo toàn lịch sử kiểm tra.

| Nhận xét cũ | Kết quả đối chiếu hiện tại | Bằng chứng |
| --- | --- | --- |
| Cả 7 `background.value` sai schema | Đã sửa thành mã màu `#F7EEE8` | 7 JSON tại `assets/studio/templates/`; commit `4822123` trên main |
| BG-01..03 và FNT-01..02 thiếu `license_status` | Cả 5 đã có `confirmed` | `manifest.json`, mảng `assets`; đây là metadata khai báo, không phải thẩm định pháp lý độc lập |
| Manifest ví dụ còn `template_not_delivered` | Đã thay bằng ví dụ có template và tài nguyên | `manifest.example.json` |
| README templates/backgrounds/fonts chưa cập nhật | Đã mô tả bộ tài nguyên bàn giao | 3 README tương ứng |
| Preview chỉ là khung trống 2.4–4.5 KB | Đã thay bằng preview có ảnh minh họa; dung lượng khoảng 187–409 KB/tệp | Commit `54c248c`; 7 PNG preview. Không dùng preview để kết luận file in đã đạt |
| Chưa tích hợp tài nguyên thật vào Studio | Chưa nghiệm thu tích hợp | PR #34 còn tách biệt; báo cáo tài nguyên không chứng minh luồng Studio/API/R2 đã chạy |

Đã kiểm tra lại: parse manifest, manifest ví dụ và 7 JSON template; các đường dẫn tài nguyên được khai báo đều hiện diện; 24 SVG parse XML thành công. Không chạy lại phép kiểm glyph font hoặc thử in/QR trên thiết bị trong lần đối chiếu này. Không thay tài nguyên hoặc code Studio.

Các hạng mục đã được sửa trên main không giao sửa lại cho Cường. Khi ghép PR #34, cần kiểm tra reader Studio sử dụng cùng schema nền màu của bộ tài nguyên hiện tại.

## Kết quả kiểm tra lịch sử ngày 10/12/2026

## Thông tin chung

| Mục | Nội dung |
| --- | --- |
| Giai đoạn | Giai đoạn 2 |
| Thời điểm nhận bàn giao | 09:00 ngày 09/12/2026 |
| Người bàn giao | Cường |
| Phạm vi | Toàn bộ `assets/studio/`: manifest, templates, stickers, backgrounds và fonts |
| Thời điểm kiểm tra | 10/12/2026 |

**Lưu ý phạm vi:** Giai đoạn 2 chưa yêu cầu tích hợp toàn bộ tài nguyên thật vào Studio. Báo cáo này chỉ kiểm tra, đối chiếu tài liệu và code hiện có; không thay đổi tài nguyên hoặc code Studio.

## Bảng tổng hợp trạng thái

| Nhóm | Trạng thái | Tóm tắt |
| --- | --- | --- |
| Templates | Sai một phần | Mã, mapping sản phẩm, khổ, lề và QR phù hợp; `background.value` sai schema trong cả 7 JSON. Đủ preview nhưng preview hiện là sơ đồ khung trống. |
| Stickers | Đạt | 24/24 mã đúng quy ước; SVG hợp lệ, cùng khung 128 × 128, không phát hiện tham chiếu tài nguyên ngoài. |
| Backgrounds | Thiếu metadata | Định dạng, kích thước pixel và đường dẫn đạt; thiếu `license_status` trong manifest. |
| Fonts | Thiếu metadata | TTF hợp lệ, có OFL-1.1 và hỗ trợ glyph tiếng Việt; thiếu `license_status` trong manifest. |
| `manifest.json` | Đạt một phần | JSON hợp lệ, mã không trùng, mapping SP1–SP8 đầy đủ và không có đường dẫn tài nguyên bị thiếu. `manifest.example.json` chưa cập nhật theo manifest hiện tại. |
| Khả năng dùng trong Studio | Chưa tích hợp | Đúng với giới hạn phạm vi GĐ2; chưa có code nạp manifest/tài nguyên. Có lưu ý schema nền cần xử lý trước khi tích hợp. |

## 1. Mã định danh và mapping sản phẩm

Không phát hiện mã trùng hoặc mã sai định dạng. Mapping trong `manifest.json` khớp quy ước:

| Sản phẩm | Mã template | Thành phần |
| --- | --- | --- |
| SP1 | `TPL-PS-01` | 1 |
| SP2 | `TPL-PS-02` | 1 |
| SP3 | `TPL-PC-01` | 1 |
| SP4 | `TPL-FR-01` | 1 |
| SP5 | `TPL-CD-01` | 1 |
| SP6 | `TPL-SB-01` | 1 |
| SP7 | `TPL-QR-01` | 1 |
| SP8 | `TPL-PS-01` và `TPL-FR-01` | 1 và 2 |

Danh mục còn lại có 24 sticker mã `stk_*` theo snake_case, ba background `BG-01..03`, hai font `FNT-01..02`.

## 2. Đường dẫn và tên tệp

Đối chiếu các đường dẫn khai báo trong [manifest.json](../../assets/studio/manifest.json) với ổ đĩa:

- Đủ 7 tệp cấu hình template và 7 preview tương ứng.
- Đủ 24 sticker SVG, 3 background PNG, 2 font TTF và 2 tệp giấy phép font được tham chiếu.
- Không phát hiện đường dẫn tài nguyên được khai báo nhưng thiếu trên đĩa.
- Không phát hiện tệp media, font hoặc template chưa được khai báo trong manifest. Các README và hai tệp manifest là tài liệu/metadata, không tính là asset đầu vào.
- Không phát hiện tên tệp asset sai quy ước.

## 3. Định dạng, kích thước và quy cách in

### Background và kích thước pixel

| Mã | Tệp | Định dạng và kích thước thực tế | Kết quả |
| --- | --- | --- | --- |
| BG-01 | [bg-01-5x15.png](../../assets/studio/backgrounds/bg-01-5x15.png) | PNG RGBA, 591 × 1772 px | Đạt — 5 × 15 cm |
| BG-02 | [bg-02-10x15.png](../../assets/studio/backgrounds/bg-02-10x15.png) | PNG RGBA, 1181 × 1772 px | Đạt — 10 × 15 cm |
| BG-03 | [bg-03-a5.png](../../assets/studio/backgrounds/bg-03-a5.png) | PNG RGBA, 1748 × 2480 px | Đạt — A5 |

Các giá trị `canvas.width`, `canvas.height` và `ppi: 300` trong manifest khớp các kích thước quy định tại đặc tả in. Manifest dùng tên trường `ppi` — đúng với thuật ngữ trong đặc tả của Vanh — thay vì `dpi`.

### Templates và lề an toàn

Các template có đúng khổ theo mapping: `TPL-PS-01`, `TPL-PS-02`, `TPL-QR-01` là 591 × 1772 px; `TPL-PC-01`, `TPL-FR-01` là 1181 × 1772 px; `TPL-CD-01`, `TPL-SB-01` là 1748 × 2480 px. Mỗi bản ghi manifest ghi `safe_margin_mm: 3`. Các vùng nội dung trong cấu hình dùng inset 36 px; 3 mm ở 300 ppi là khoảng 35.43 px, làm tròn thành 36 px.

### Vùng QR

Chỉ [qr-01.json](../../assets/studio/templates/qr-01.json) có `qr_zone`: `enabled: true`, `locked: true`, 296 × 296 px, vị trí x=259, y=1440 trên khổ 591 × 1772 px. Vùng nằm trong lề an toàn. Sáu cấu hình template còn lại đặt `qr_zone: null`; không có QR zone cho SP8.

### Sticker, font, preview và dung lượng

- 24 SVG đều parse XML thành công, có `viewBox="0 0 128 128"` và không phát hiện tham chiếu ảnh/tài nguyên ngoài.
- Hai font TTF đọc được; hai tệp OFL-1.1 hiện diện và được khai báo trong manifest.
- Bảy preview PNG đều đọc được, có tỷ lệ phù hợp với khổ tương ứng. Chúng là ảnh sơ đồ khung/ô ảnh trống được đánh số; riêng preview QR có khung ghi “QR”, không phải mã QR thật. Chúng đủ làm preview bố cục sơ bộ nhưng chưa thể hiện mẫu thiết kế hoàn chỉnh.
- Background lớn nhất khoảng 22 KB, preview khoảng 2.4–4.5 KB, font lớn nhất khoảng 301 KB. Không thấy dung lượng bất thường trong các tệp đã kiểm tra.

## 4. Cấu hình JSON và danh sách mục thiếu/sai

Manifest và cả 7 template JSON đều parse được. `source_images` khớp với `image_transforms`; `z_index` của các lớp ảnh hiện có là số nguyên dương. Các template không chứa text/sticker layer mặc định nên không có nội dung nào vi phạm giới hạn ký tự. Metadata template (`template_code`, `template_version`, `physical_size`, canvas, PPI và lề) nằm trong manifest, không lặp lại trong từng JSON canvas; cách tách này phù hợp với README prototype. Khi tích hợp, reader phải ghép bản ghi manifest với JSON cấu hình.

### Sai: `background.value` trong cả 7 template

Trong mỗi tệp dưới đây, `background.value` là chuỗi chứa JSON đã escape thay vì mã màu hoặc đường dẫn:

- [ps-01.json](../../assets/studio/templates/ps-01.json)
- [ps-02.json](../../assets/studio/templates/ps-02.json)
- [pc-01.json](../../assets/studio/templates/pc-01.json)
- [fr-01.json](../../assets/studio/templates/fr-01.json)
- [cd-01.json](../../assets/studio/templates/cd-01.json)
- [sb-01.json](../../assets/studio/templates/sb-01.json)
- [qr-01.json](../../assets/studio/templates/qr-01.json)

Giá trị hiện tại có dạng `"{\"color\":\"#F7EEE8\",\"frame_style\":\"classic\"}"`. Theo hợp đồng cấu hình, `value` phải là mã màu hoặc đường dẫn hợp lệ. Nếu đưa trực tiếp vào Canvas/Konva làm màu nền, chuỗi này không phải màu CSS hợp lệ và nền có thể không được áp dụng.

**Đề nghị Cường:** thống nhất schema; dùng `"#F7EEE8"` làm `value` nếu đây là nền màu, và chuyển `frame_style` thành trường riêng hoặc cập nhật hợp đồng/reader để xử lý cấu trúc đó.

### Thiếu: `license_status` cho background và font

Các bản ghi BG-01, BG-02, BG-03 và FNT-01, FNT-02 có `source`/`license_source` (font còn có `license`, `license_path`) nhưng chưa có `license_status`. Cần bổ sung trạng thái cho năm asset tương ứng với các tệp đã liệt kê ở trên; giữ nguyên các tệp giấy phép font.

Sticker đã có `license_status: "confirmed"`. [README sticker](../../assets/studio/stickers/README.md) ghi quyền sử dụng giới hạn trong dự án Memoria Lab; cần hiểu trạng thái này là xác nhận quyền trong phạm vi dự án, không phải giấy phép tái sử dụng tự do.

### Sai trạng thái ví dụ manifest

[manifest.example.json](../../assets/studio/manifest.example.json) vẫn có `status: "template_not_delivered"` và `assets: []`, không thể hiện schema hoặc danh mục hiện tại.

**Đề nghị Cường:** cập nhật thành ví dụ manifest theo cấu trúc đang dùng hoặc ghi rõ đây chỉ là mẫu trạng thái trước bàn giao, tránh dùng nhầm làm manifest mẫu hiện hành.

### README chưa cập nhật trạng thái

Ba README vẫn ghi “Chưa có bộ tài nguyên hoàn chỉnh” dù thư mục hiện có asset:

- [templates/README.md](../../assets/studio/templates/README.md)
- [backgrounds/README.md](../../assets/studio/backgrounds/README.md)
- [fonts/README.md](../../assets/studio/fonts/README.md)

**Đề nghị Cường:** cập nhật nội dung theo inventory/trạng thái bàn giao hiện tại. Đây là lệch tài liệu, không phải tệp asset bị thiếu.

## 5. Khả năng dùng trong Studio khi tích hợp

- [js/pages/studio.js](../../js/pages/studio.js) hiện chỉ re-export entry point. Các module như [canvas.js](../../js/studio/canvas.js), [background.js](../../js/studio/background.js), [stickers.js](../../js/studio/stickers.js), [text.js](../../js/studio/text.js) và [export.js](../../js/studio/export.js) hiện vẫn ném `notImplemented`. [Service đọc asset](../../backend/src/services/assets/catalog.service.js) cũng chưa triển khai.
- [Prototype Studio](../../prototypes/studio/README.md) là Canvas 2D độc lập, dùng ảnh placeholder; không nạp manifest hoặc bộ asset thật và không phải hiện thực Konva của Studio. Vì vậy, prototype chưa chứng minh việc tải các tài nguyên này đã hoạt động.
- Khi tích hợp, cần ghép metadata từ `manifest.json` với cấu hình tương ứng trong `templates/*.json`; không giả định metadata nằm trong JSON canvas.
- Có thể đưa SVG vào `Konva.Image` thông qua `HTMLImageElement` đã tải thành công. Cần xử lý trạng thái tải/lỗi và xác nhận ảnh đã sẵn sàng trước khi render hoặc export.
- [PlayfairDisplay-Variable.ttf](../../assets/studio/fonts/PlayfairDisplay-Variable.ttf) là variable font. Cần khai báo khoảng `font-weight` tương ứng trong `@font-face`/`FontFace` và chờ font tải xong trước khi vẽ hoặc xuất canvas. [BeVietnamPro-Regular.ttf](../../assets/studio/fonts/BeVietnamPro-Regular.ttf) là font Regular tĩnh.
- `fc-query` xác nhận cả hai font có bộ glyph tiếng Việt được kiểm tra. Prototype hiện tải font từ Google Fonts thay vì kiểm tra hai tệp TTF cục bộ.
- Preview PNG là ảnh xem trước riêng, không thay cấu hình chỉnh sửa hoặc file PNG in; preview QR hiện chỉ minh họa vị trí vùng QR.

## Phương pháp và giới hạn kiểm tra

Đã dùng Node.js kiểm tra JSON, mapping mã/sản phẩm và đường dẫn; `file` kiểm tra định dạng/kích thước; Python XML parser kiểm tra SVG; `fc-query` kiểm tra metadata và glyph font. Không chạy bộ test ứng dụng vì không thay đổi code và phạm vi của báo cáo là kiểm tra tĩnh tài nguyên. Chưa thực hiện render bằng Konva, thử in thực tế hoặc quét QR trên thiết bị.
